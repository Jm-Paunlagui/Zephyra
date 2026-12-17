/** @fileoverview AuditLogFileModel line guard: performance. The filesystem is faked. */
import { promises as fs } from "fs";

import AuditLogFileModel from "../../../src/models/audit.log.file.model";

const AT = "2026-03-05T04:00:00.000Z";
const range = { CREATED_AT: { $gte: new Date("2026-03-05T00:00:00Z"), $lte: new Date("2026-03-05T10:00:00Z") } };

function serve(...lines: string[]) {
    const content = lines.join("\n");
    vi.spyOn(fs, "readdir").mockImplementation((async () => ["audit.log"]) as never);
    vi.spyOn(fs, "stat").mockImplementation((async () => ({ size: content.length })) as never);
    vi.spyOn(fs, "readFile").mockImplementation((async () => content) as never);
}

describe("audit line guard: performance", () => {
    afterEach(() => vi.restoreAllMocks());

    it("filters 50,000 lines, half of them junk, within 2 s", async () => {
        serve(...Array.from({ length: 50_000 }, (_, i) => (i % 2 ? "null" : `{"CREATED_AT":"${AT}"}`)));
        const start = performance.now();
        await expect(AuditLogFileModel.countTotal(range)).resolves.toBe(25_000);
        expect(performance.now() - start).toBeLessThan(2000);
    });
});
