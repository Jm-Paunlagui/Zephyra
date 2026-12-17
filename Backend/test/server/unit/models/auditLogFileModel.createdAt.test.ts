/**
 * @fileoverview The file store fills a missing CREATED_AT, as the column
 * default does in Oracle, and never overwrites one the caller set.
 */
import { promises as fs } from "fs";
import path from "path";

import AuditLogFileModel from "../../../../src/models/audit.log.file.model";

// A far-future Manila day nothing else writes to.
const NOW = new Date("2034-03-09T02:00:00.000Z");
const DAY_DIR = path.join(AuditLogFileModel.CONFIG.BASE_DIR, "2034", "03", "09");
const lines = async () =>
    (await fs.readFile(path.join(DAY_DIR, "audit.log"), "utf8"))
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line) as Record<string, unknown>);

describe("AuditLogFileModel — CREATED_AT", () => {
    beforeEach(async () => {
        await fs.rm(DAY_DIR, { recursive: true, force: true });
        vi.useFakeTimers({ toFake: ["Date"], now: NOW });
    });
    afterEach(async () => {
        vi.useRealTimers();
        await fs.rm(DAY_DIR, { recursive: true, force: true });
    });

    it("stamps the write time on insert and leaves the caller's object alone", async () => {
        const record = { REQUEST_ID: "a" };
        await AuditLogFileModel.insert(record);

        expect(await lines()).toEqual([{ REQUEST_ID: "a", CREATED_AT: NOW.toISOString() }]);
        expect(record).toEqual({ REQUEST_ID: "a" });
    });

    it("stamps only the batch rows that lack one", async () => {
        const earlier = new Date("2034-03-09T01:00:00.000Z");
        await AuditLogFileModel.insertBatch([
            { REQUEST_ID: "a", CREATED_AT: earlier },
            { REQUEST_ID: "b" },
            { REQUEST_ID: "c", CREATED_AT: null },
        ]);

        expect((await lines()).map((l) => l.CREATED_AT)).toEqual([earlier.toISOString(), NOW.toISOString(), NOW.toISOString()]);
    });
});
