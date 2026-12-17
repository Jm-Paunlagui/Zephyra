# Backend dependency audit — accepted advisories

Every entry here is an advisory that `bun audit` reports and that we have
consciously triaged. The order of preference is **upgrade > patch > vendor
mitigation > suppress**. An entry reaches "suppress" only after the first three
are ruled out, and must record the reachability analysis that justified it.

This file is deliberately not empty-and-missing. A register that is *known* to be
current is a different artifact from no register at all: it records that the
audit was run, on what date, and what was decided.

Last reviewed: **2026-12-18**

---

## Current status: 1 moderate, suppressed (no critical/high)

Baseline on 2026-12-17 (before this pass): 6 advisories (1 critical, 1 high, 3 moderate, 1 low).
After: 1 moderate.

```
bun audit         -> 1 moderate (glob)
bun audit --prod  -> 1 moderate (glob)
```

### Fixed (removed from the register)

| Package | Advisory | Severity | Fix |
|---|---|---|---|
| `vite` | GHSA-p4f5-76q4-ffq7 (network-exposed dev server RCE, `>=8.3.0 <8.3.7`) | critical (dev only, via `vitest > @vitest/mocker`) | `bun audit fix`: 8.3.5 -> 8.3.7 |
| `unzipper` | GHSA-2756-j7rr-9464 (Zip Slip, sibling-prefix bypass, `<=0.12.4`) | high (transitive via `exceljs`) | `"overrides": { "unzipper": "^0.12.5" }` -> 0.12.5. exceljs 4.4.0 asks for `^0.10.11`; it only uses `unzipper.Parse` (stream reader), which 0.12.5 still exports. 0.12.x lazily `require`s optional `@aws-sdk/client-s3`, so `scripts/build.ts` passes `--external @aws-sdk/client-s3` to `bun build --compile` (verified: bundle + compile succeed). |
| `semver` | GHSA-rfgr-cjwv-66j6 (range-parsing ReDoS) | moderate | `bun audit fix`: 7.7.4 -> 7.8.6, 6.3.1 -> 6.3.2 |
| `minimatch` | GHSA-3924-r96c-gp9w (`>=11.0.6 <=11.0.9`) | low (dev only) | `bun audit fix`: 11.0.9 -> 11.0.10 |
| `cross-spawn` | GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f | critical/high | earlier: `"overrides": { "cross-spawn": "^7.1.2" }` (7.1.2) |

### Suppressed (reachability analysis recorded)

| Package | Advisory | Severity | Installed | Why suppressed | Re-evaluate |
|---|---|---|---|---|---|
| `glob` | GHSA-c6wh-w8c3-cv3g (absolute `ignore` pattern bypassed when `root`/`cwd` contains braces, `<=14.0.5`) | moderate | 8.1.0 (via `archiver 6 > archiver-utils`), 7.2.3 (via `exceljs > archiver 5 > archiver-utils`) | **No non-breaking fix (2026-12-18)**: archiver 8.0.0 drops glob but is ESM-only with a changed API (`ZipArchive` class, no default export; `bun run typecheck` fails in AuditLogService/BackupArchiveService/BackupStoreService against `@types/archiver@8`), and exceljs (latest 4.4.0, still `archiver ^5`) calls `archiver("zip", ...)` so even a bump here leaves glob 7.2.3. archiver 7 uses glob 10, also `<=14.0.5`; glob `>=14.0.6` is ESM/promise API, incompatible with archiver-utils. Tried and reverted. **Not reachable**: `src/` never calls `glob` or `archiver.glob` (grep 2026-12-18: no hits; archiver is used only for `append`/`finalize` in BackupArchiveService / BackupStoreService), so no caller-controlled `ignore` pattern exists. | 2027-03-18, or when exceljs moves to archiver `>=8` |

Reachability of the fixed-but-notable transitives (2026-12-17 grep): `src/` and `scripts/` import neither
`unzipper` nor `semver` directly; exceljs reaches `unzipper` only through its streaming `WorkbookReader`
(`stream.xlsx`), which `src/` does not use (the app writes workbooks and does not read uploaded archives).

---

## Verifying this file is still accurate

```bash
cd Backend
bun audit                 # every reported advisory should appear above
bun audit --prod          # production-only view — this is the one that gates a release
```

If `bun audit` reports a package **not** listed here, it is unreviewed — triage
it, do not assume it is covered. Record: package, installed version, advisory,
severity, vulnerable range, fix availability, **reachability analysis**,
decision, and a re-evaluation date.
