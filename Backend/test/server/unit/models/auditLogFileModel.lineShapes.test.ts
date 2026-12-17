/**
 * @fileoverview AuditLogFileModel against lines that are valid JSON but not the
 * shape the model writes (hand edits, corruption): one bad line or field must
 * not blank a whole query. The filesystem is a virtual map behind fs spies.
 */

import { promises as fs } from "fs";

import AuditLogFileModel from "../../../../src/models/audit.log.file.model";
import { logger } from "../../../../src/utils/logger";

const GOOD = { REQUEST_ID: "good", USER_ID: 7, STATUS_CATEGORY: "2xx", RESPONSE_TIME_MS: 10, CREATED_AT: "2026-03-05T04:00:00.000Z" };
const range = { CREATED_AT: { $gte: new Date("2026-03-05T00:00:00Z"), $lte: new Date("2026-03-05T10:00:00Z") } };

/** One day directory holding one audit.log with exactly these lines. */
function serve(...lines: string[]) {
    const content = lines.join("\n") + "\n";
    vi.spyOn(fs, "readdir").mockImplementation((async () => ["audit.log"]) as never);
    vi.spyOn(fs, "stat").mockImplementation((async () => ({ size: content.length })) as never);
    vi.spyOn(fs, "readFile").mockImplementation((async () => content) as never);
}

describe("AuditLogFileModel unexpected line shapes", () => {
    beforeEach(() => {
        vi.spyOn(logger, "warning").mockImplementation(async () => {});
    });
    afterEach(() => vi.restoreAllMocks());

    it.each(["null", "42", '"text"', "[1,2]"])("skips a non-object line (%s) and keeps the rest", async (bad) => {
        serve(bad, JSON.stringify(GOOD));
        await expect(AuditLogFileModel.findPaginated(range, 1, 10)).resolves.toEqual([GOOD]);
        await expect(AuditLogFileModel.countTotal(range)).resolves.toBe(1);
    });

    it("aggregates past a non-string STATUS_CATEGORY and a non-numeric RESPONSE_TIME_MS", async () => {
        serve(JSON.stringify(GOOD), JSON.stringify({ ...GOOD, STATUS_CATEGORY: 500, RESPONSE_TIME_MS: "99" }));
        await expect(AuditLogFileModel.aggregate(range)).resolves.toMatchObject({ total: 2, success: 1, avgResponseTime: 5 });
    });

    it("keeps a record that lacks most fields", async () => {
        const sparse = { CREATED_AT: GOOD.CREATED_AT };
        serve(JSON.stringify(sparse));
        await expect(AuditLogFileModel.findPaginated(range, 1, 10)).resolves.toEqual([sparse]);
    });
});
