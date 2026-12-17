/** @fileoverview errorDetails never throws, whatever was thrown. */
import { errorDetails } from "../../../src/utils/errorDetails";

describe("errorDetails under non-Error throws", () => {
    it.each([null, undefined, 0, "text", true, Symbol("s"), 10n, [], () => 1])("returns no fields for %s", (thrown) => {
        expect(errorDetails(thrown).message).toBeUndefined();
        expect(errorDetails(thrown).code).toBeUndefined();
    });
});
