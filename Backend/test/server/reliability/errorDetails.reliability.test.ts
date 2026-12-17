/** @fileoverview A non-Error rejection keeps its retry metadata and reason through BatchGuard's collaborators. */
import { RetryPolicy } from "../../../src/utils/resilience/RetryPolicy";
import { errorDetails } from "../../../src/utils/errorDetails";

describe("non-Error rejection through RetryPolicy", () => {
    it("rethrows the same object, tagged with attempts", async () => {
        const thrown = { code: "X" };
        const policy = new RetryPolicy({ maxAttempts: 1 });
        const caught = await policy.execute(async () => { throw thrown; }).catch((e: unknown) => e);
        expect(caught).toBe(thrown);
        expect(errorDetails(caught).code).toBe("X");
        expect((caught as { attempts?: number }).attempts).toBe(1);
    });
});
