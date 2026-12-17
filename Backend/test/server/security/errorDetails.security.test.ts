/** @fileoverview errorDetails must not carry extra error properties into logs or responses. */
import { errorDetails } from "../../../src/utils/errorDetails";

describe("errorDetails leaks nothing extra", () => {
    it("copies only message, name, stack and code", () => {
        const err = Object.assign(new Error("failed"), { password: "hunter2", sql: "SELECT 1" });
        const out = errorDetails(err);
        expect(Object.keys(out).sort()).toEqual(["code", "message", "name", "stack"]);
        expect(JSON.stringify(out)).not.toContain("hunter2");
    });
});
