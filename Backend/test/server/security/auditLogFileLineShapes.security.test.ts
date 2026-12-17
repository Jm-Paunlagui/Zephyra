/** @fileoverview AuditLogFileModel line guard: security. The filesystem is faked. */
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

describe("audit line guard: security", () => {
    afterEach(() => vi.restoreAllMocks());

    it("does not pollute Object.prototype from a hostile line", async () => {
        serve(`{"__proto__":{"polluted":true},"CREATED_AT":"${AT}"}`);
        await expect(AuditLogFileModel.countTotal(range)).resolves.toBe(1);
        expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    });
});
