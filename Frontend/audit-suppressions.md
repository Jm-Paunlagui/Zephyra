# Frontend dependency audit — accepted advisories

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

Baseline on 2026-12-18 (before this pass): 2 advisories (1 high, 1 moderate).
After: 1 moderate.

```
bun audit         -> 1 moderate (glob)
bun audit --prod  -> 1 moderate (glob)
```

### Fixed (removed from the register)

| Package | Advisory | Severity | Fix |
|---|---|---|---|
| `vite` | GHSA-p4f5-76q4-ffq7 (network-exposed dev server RCE, `>=8.3.0 <8.3.7`) | critical (dev only, direct devDependency) | range raised to `^8.3.7`; 8.3.5 -> 8.3.7 |
| `semver` | GHSA-rfgr-cjwv-66j6 (range-parsing ReDoS) | moderate | `bun audit fix`: 6.3.1 -> 6.3.2, 7.8.5 -> 7.8.6 |

| `unzipper` | GHSA-2756-j7rr-9464 (Zip Slip, sibling-prefix bypass, `<=0.12.4`) | high (transitive via `exceljs`) | 2026-12-18: `"overrides": { "unzipper": "^0.12.5" }` (0.10.14 -> 0.12.5) plus `turbopack.resolveAlias` in `next.config.ts` mapping optional `@aws-sdk/client-s3` to `src/lib/stubs/emptyModule.ts`. The S3 branch is Node-only and never taken in the browser. Verified: `bun run build` (incl. verify-export exceljs eval-free, 147 chunks), `bun run test` (2744), `bun run test:built` (95). |

### Suppressed (reachability analysis recorded)

| Package | Advisory | Severity | Installed | Why suppressed | Re-evaluate |
|---|---|---|---|---|---|
| `glob` | GHSA-c6wh-w8c3-cv3g (absolute `ignore` pattern bypassed when `root`/`cwd` contains braces, `<=14.0.5`) | moderate | 7.2.3 (via `exceljs > archiver > glob`; exceljs 3.10.0 pins archiver 5-era, latest exceljs 4.4.0 still `archiver ^5`) | **No non-breaking fix (2026-12-18)**: archiver 8.0.0 drops glob entirely but is ESM-only with a changed API (`ZipArchive` class, no callable default export), while exceljs calls `archiver("zip", ...)`; archiver 7 uses glob 10, also `<=14.0.5`; glob `>=14.0.6` is ESM/promise API and incompatible with archiver-utils. exceljs 4.4.0 does not help. Not force-overridden. **Not reachable**: static export, `archiver` never runs on a server; `src/` never imports `glob` or `archiver` (grep 2026-12-18: no hits), so no caller-controlled `ignore` pattern exists. | 2027-03-18, or when exceljs moves to archiver `>=8` |

Earlier pass: re-checked 2026-11-21 after moving the package manager from npm to Bun (`bun.lock`
replaces `package-lock.json`). Rows closed in that pass:

- `uuid` / `exceljs` (GHSA-w5hq-g745-h8pq) — resolved; `overrides.uuid` pins `^11.1.1`
  (flattened from the npm-style nested override, which Bun does not support).
- `@humanfs/node` (GHSA-p498-v437-472g, dev-only) — resolved by the fresh resolution.
- `follow-redirects` 1.16.1 (GHSA-mrwp-f3q8-3g9p, high, under `axios`) — fixed with
  `bun audit fix` → 1.16.2 (within `axios`'s range).

---

## Verifying this file is still accurate

```bash
cd Frontend
bun audit                 # every reported advisory should appear above
bun audit --prod          # production-only view — this is the one that gates a release
```

If `bun audit` reports a package **not** listed here, it is unreviewed — triage
it, do not assume it is covered. Record: package, installed version, advisory,
severity, vulnerable range, fix availability, **reachability analysis**,
decision, and a re-evaluation date.
