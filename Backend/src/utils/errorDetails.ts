/**
 * @fileoverview Reads the usual Error fields off a caught value, which is
 * `unknown`: anything can be thrown. A field is returned only when it has the
 * expected type, and a thrown null or primitive yields an empty result instead
 * of a second error inside the catch block. No imports, so the logger can use it.
 */

export type ErrorDetails = {
    message?: string;
    name?: string;
    stack?: string;
    /** errno string (`ENOENT`) or a numeric driver code. */
    code?: string | number;
};

export function errorDetails(value: unknown): ErrorDetails {
    if (typeof value !== "object" || value === null) return {};
    const { message, name, stack, code } = value as Record<string, unknown>;
    return {
        message: typeof message === "string" ? message : undefined,
        name: typeof name === "string" ? name : undefined,
        stack: typeof stack === "string" ? stack : undefined,
        code: typeof code === "string" || typeof code === "number" ? code : undefined,
    };
}
