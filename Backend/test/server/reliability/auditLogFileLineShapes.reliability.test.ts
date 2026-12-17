/** @fileoverview AuditLogFileModel line guard: reliability. The filesystem is faked. */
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

describe("audit line guard: reliability", () => {
    afterEach(() => vi.restoreAllMocks());

    it("still answers when most of a file is junk", async () => {
        serve("null", "[]", "{", "", "true", `{"CREATED_AT":"${AT}"}`);
        await expect(AuditLogFileModel.countTotal(range)).resolves.toBe(1);
        await expect(AuditLogFileModel.getLatestCreatedAt()).resolves.toBe(Date.parse(AT));
    });
});
