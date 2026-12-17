/** @fileoverview errorDetails: typed reads off a caught `unknown`. */
import { errorDetails } from "../../../../src/utils/errorDetails";

describe("errorDetails", () => {
    it("reads message, name and code from an Error", () => {
        const err = Object.assign(new TypeError("boom"), { code: "ENOENT" });
        expect(errorDetails(err)).toEqual({ message: "boom", name: "TypeError", code: "ENOENT", stack: err.stack });
    });

    it("keeps a numeric code from a plain object", () => {
        expect(errorDetails({ code: 942 }).code).toBe(942);
    });

    it("drops fields of the wrong type", () => {
        expect(errorDetails({ message: 1, name: {}, code: true })).toEqual({});
    });
});
