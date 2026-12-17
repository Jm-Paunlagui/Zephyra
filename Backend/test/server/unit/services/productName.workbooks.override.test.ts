/**
 * @fileoverview Proves a custom product name (`APP_NAME`) reaches the `creator`
 * metadata (`<name> System`, docProps/core.xml dc:creator) of every Excel workbook
 * the backend produces:
 *   - AuditLogService.exportToExcel and AuditLogService.exportTraceExcel (public)
 *   - BackupArchiveService._buildReadableWorkbook / _buildReadableWorkbookFromRows
 *   - BackupStoreService._buildSummaryWorkbook
 *
 * The backup builders are only reachable publicly through full archive / restore
 * flows, so they are driven directly, following the existing precedent of calling
 * underscore builders in unit tests (e.g. `_buildRow`, `_buildVars`).
 *
 * The services are imported statically; `APP_NAME` is stubbed inside each test
 * (after import), and each workbook is round-tripped through ExcelJS so the
 * assertion is on the written file, not on an in-memory property.
 */

import ExcelJS from "exceljs";

import AuditLogService from "../../../../src/services/AuditLogService";
import AuditLogModel from "../../../../src/models/audit.log.model";
import BackupArchiveService from "../../../../src/services/BackupArchiveService";
import BackupStoreService from "../../../../src/services/BackupStoreService";
import { logger } from "../../../../src/utils/logger";

const NAME = "Acme Portal";
const NAME_2 = "Beta Desk";
const REQ_ID = "0078812966528-0448-0000";
const TABLE = "T_SAMPLE";

/** Reads the creator back out of a written workbook buffer. */
async function creatorOf(buf: Buffer | ArrayBuffer | Uint8Array): Promise<string> {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as never); // exceljs declares its own Buffer type
    return wb.creator;
}

/** Each workbook producer, driven with minimal valid input. */
const producers: ReadonlyArray<readonly [string, () => Promise<Buffer | ArrayBuffer | Uint8Array>]> = [
    ["AuditLogService.exportToExcel", () => AuditLogService.exportToExcel({ fromDate: "2026-01-01", toDate: "2026-01-02" })],
    ["AuditLogService.exportTraceExcel", () => AuditLogService.exportTraceExcel(REQ_ID, "2026-01-01")],
    ["BackupArchiveService._buildReadableWorkbook", () => BackupArchiveService._buildReadableWorkbook([], {})],
    [
        "BackupArchiveService._buildReadableWorkbookFromRows",
        () => BackupArchiveService._buildReadableWorkbookFromRows([TABLE], { [TABLE]: [{ ID: 1 }] }),
    ],
    [
        "BackupStoreService._buildSummaryWorkbook",
        () => BackupStoreService._buildSummaryWorkbook([TABLE], { [TABLE]: [{ ID: 1 }] }, { [TABLE]: 1 }),
    ],
];

beforeEach(() => {
    for (const lvl of ["info", "notice", "warning"] as const) vi.spyOn(logger, lvl).mockImplementation(() => undefined as never);
    vi.spyOn(AuditLogModel, "findPaginated").mockResolvedValue([
        { REQUEST_ID: "r1", USERNAME: "u", METHOD: "GET", ENDPOINT: "/x", STATUS_CODE: 200, RESPONSE_TIME_MS: 5, CLIENT_IP: "1.1.1.1", CREATED_AT: new Date("2026-01-01T00:00:00Z") },
    ] as never);
    vi.spyOn(AuditLogModel, "aggregate").mockResolvedValue({
        total: 1, success: 1, redirect: 0, clientError: 0, serverError: 0, uniqueUsers: 1, avgResponseTime: 5,
    } as never);
    vi.spyOn(AuditLogService, "getRequestLogs").mockResolvedValue({ requestId: REQ_ID, lines: [] });
});

afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
});

describe("workbook creator honours APP_NAME at call time", () => {
    it.each(producers)("%s writes '<override> System' as the creator", async (_name, produce) => {
        vi.stubEnv("APP_NAME", NAME);
        expect(await creatorOf(await produce())).toBe(`${NAME} System`);
    });

    it.each(producers)("%s follows a change of APP_NAME between two calls (no caching)", async (_name, produce) => {
        vi.stubEnv("APP_NAME", NAME);
        const first = await creatorOf(await produce());
        vi.stubEnv("APP_NAME", NAME_2);
        const second = await creatorOf(await produce());
        expect([first, second]).toEqual([`${NAME} System`, `${NAME_2} System`]);
    });

    it.each(producers)("%s falls back to 'Zephyra System' when APP_NAME is unset", async (_name, produce) => {
        vi.stubEnv("APP_NAME", undefined);
        expect(await creatorOf(await produce())).toBe("Zephyra System");
    });
});
