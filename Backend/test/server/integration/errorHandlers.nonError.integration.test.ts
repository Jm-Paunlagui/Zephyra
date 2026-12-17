/** @fileoverview A handler whose dependency throws a non-Error still answers the request. */
import type { Request, Response } from "express";

import { CsrfMiddleware } from "../../../src/middleware/security/CsrfMiddleware";

describe("CSRF token handler when a non-Error is thrown", () => {
    it.each([null, "boom", 42])("answers 500 on a thrown %s without a second error", (thrown) => {
        const csrf = new CsrfMiddleware({ secret: "s".repeat(32) });
        csrf._generateCsrfToken = () => {
            throw thrown;
        };
        const json = vi.fn();
        const status = vi.fn(() => ({ json }));
        const req = { ip: "1.1.1.1", originalUrl: "/csrf", get: () => "test" };

        csrf.tokenHandler(req as unknown as Request, { status } as unknown as Response);

        expect(status).toHaveBeenCalledWith(500);
        expect(json).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
    });
});
