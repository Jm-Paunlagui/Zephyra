/**
 * @fileoverview Real files on disk: records written by AuditLogFileModel are
 * still read and aggregated after a junk line lands in the same file.
 */
import { promises as fs } from "fs";
import path from "path";

import AuditLogFileModel from "../../../src/models/audit.log.file.model";

// A far-future Manila day nothing else writes to.
const DAY = path.join(AuditLogFileModel.CONFIG.BASE_DIR, "2034", "01", "05");
const range = { CREATED_AT: { $gte: new Date("2034-01-05T00:00:00Z"), $lte: new Date("2034-01-05T10:00:00Z") } };
const record = { REQUEST_ID: "it", STATUS_CATEGORY: "2xx", RESPONSE_TIME_MS: 4, CREATED_AT: "2034-01-05T02:00:00.000Z" };

describe("audit file read with a junk line on disk", () => {
    beforeAll(async () => {
        await fs.mkdir(DAY, { recursive: true });
        await fs.writeFile(path.join(DAY, "audit.log"), `${JSON.stringify(record)}\nnull\n{"trunc\n`, "utf8");
    });
    afterAll(async () => {
        await fs.rm(path.join(AuditLogFileModel.CONFIG.BASE_DIR, "2034"), { recursive: true, force: true });
    });

    it("returns and aggregates the good record", async () => {
        await expect(AuditLogFileModel.findPaginated(range, 1, 10)).resolves.toEqual([record]);
        await expect(AuditLogFileModel.aggregate(range)).resolves.toMatchObject({ total: 1, success: 1, avgResponseTime: 4 });
    });
});
