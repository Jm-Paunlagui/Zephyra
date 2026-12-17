/**
 * seed-guard.ts — Production refusal for the demo-account seeder.
 *
 * `scripts/seed-template.ts` creates SUPER_ADMIN / ADMIN accounts with the
 * well-known password `Demo@123`. Running it against a production environment
 * would plant default credentials (CWE-1392, CWE-798), so it refuses when
 * `NODE_ENV=production` unless `ALLOW_DEMO_SEED=1` is set explicitly.
 *
 * Kept free of side effects (no db, no logger) so it is unit-testable.
 */

/** Result of {@link checkSeedAllowed}. */
export interface SeedGuardResult {
    /** True when seeding may proceed. */
    allowed: boolean;
    /** Operator-facing error text; set only when `allowed` is false. */
    message?: string;
}

/**
 * Decide whether the demo seed may run in the given environment.
 *
 * @param env - Environment to inspect (defaults to `process.env`).
 * @returns `{ allowed: true }`, or `{ allowed: false, message }` in production without opt-in.
 */
export function checkSeedAllowed(env: NodeJS.ProcessEnv = process.env): SeedGuardResult {
    if (env.NODE_ENV === "production" && env.ALLOW_DEMO_SEED !== "1") {
        return {
            allowed: false,
            message:
                "Refusing to seed demo accounts: NODE_ENV=production. " +
                "This script creates SUPER_ADMIN/ADMIN accounts with the well-known password Demo@123. " +
                "Set ALLOW_DEMO_SEED=1 only if you really intend to do this.",
        };
    }
    return { allowed: true };
}
