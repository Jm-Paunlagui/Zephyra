/**
 * @fileoverview In file storage mode, the audit rows the purge and restore
 * services write themselves must show up in a date-filtered audit view.
 * Those rows carry no CREATED_AT: Oracle fills it from the column default,
 * so the file store has to do the same.
 */
import { promises as fs } from "fs";
import path from "path";

import AuditLogModel from "../../../src/models/audit.log.model";
import AuditLogFileModel from "../../../src/models/audit.log.file.model";
import DataPurgeService from "../../../src/services/DataPurgeService";
import DataRestoreService from "../../../src/services/DataRestoreService";

// A far-future Manila day nothing else writes to (CONFIG.BASE_DIR is frozen).
const NOW = new Date("2034-02-07T02:00:00.000Z");
const YEAR_DIR = path.join(AuditLogFileModel.CONFIG.BASE_DIR, "2034");
const DAY_DIR = path.join(YEAR_DIR, "02", "07");
const originalEnv = { DEMO_MODE: process.env.DEMO_MODE, AUDIT_LOG_STORAGE: process.env.AUDIT_LOG_STORAGE };

/** A filter covering the last hour, as a date-filtered audit view builds it. */
const lastHour = () => ({ CREATED_AT: { $gte: new Date(Date.now() - 3_600_000), $lte: new Date(Date.now() + 60_000) } });

const writers = [
    {
        name: "purge",
        endpoint: "/api/v1/data-purge/execute",
        write: () =>
            DataPurgeService._writePostCommitAudit({
                adminId: 7,
                scope: { scopeHash: "h", tables: ["T_AUDIT_LOGS_DEV"] } as never,
                perTable: [],
                totalDeleted: 3,
                durationMs: 5,
                requestId: "purge-row",
            }),
    },
    {
        name: "restore",
        endpoint: "/api/v1/data-purge/restore",
        write: () =>
            DataRestoreService._writePostCommitAudit({
                adminId: 7,
                manifest: { scopeHash: "h" } as never,
                preflight: { kind: "server", tables: ["T_AUDIT_LOGS_DEV"] },
                perTable: [],
                totalInserted: 3,
                durationMs: 5,
                requestId: "restore-row",
            }),
    },
];

describe("service-written audit rows in file storage mode", () => {
    beforeEach(async () => {
        await fs.rm(DAY_DIR, { recursive: true, force: true });
        vi.useFakeTimers({ toFake: ["Date"], now: NOW });
        process.env.DEMO_MODE = "false";
        process.env.AUDIT_LOG_STORAGE = "file";
        AuditLogModel._resetStorageForTests();
    });

    afterEach(async () => {
        vi.useRealTimers();
        for (const [key, value] of Object.entries(originalEnv)) {
            if (value === undefined) delete process.env[key];
            else process.env[key] = value;
        }
        AuditLogModel._resetStorageForTests();
        await fs.rm(DAY_DIR, { recursive: true, force: true });
    });

    it.each(writers)("the $name row is returned by a date-filtered query", async ({ write, endpoint }) => {
        await write();

        const rows = await AuditLogFileModel.findPaginated(lastHour(), 1, 10);

        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({ ENDPOINT: endpoint });
    });
});
