/**
 * @fileoverview Product brand constants
 * @description Single source of truth for the product name used in email
 * subjects and bodies, export metadata and the process title. `APP_NAME`
 * (see `.env.example`) overrides the code default.
 *
 * Read at call time, not at module load, so an `APP_NAME` that is set or
 * changed after import is honoured. Most callers already read it per call;
 * AdminAccessEmailService and BackupEmailService read it once at module load
 * before the rebrand and now read it per call, which is identical in production
 * because `bootEnv` loads `.env` before any service module is imported.
 */

/** Product display name. `APP_NAME` env override, otherwise "Zephyra". */
export function getProductName(): string {
    return process.env.APP_NAME || "Zephyra";
}
