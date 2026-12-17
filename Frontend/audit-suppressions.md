# Frontend dependency audit — accepted advisories

Every entry here is an advisory that `bun audit` reports and that we have
consciously triaged. The order of preference is **upgrade > patch > vendor
mitigation > suppress**. An entry reaches "suppress" only after the first three
are ruled out, and must record the reachability analysis that justified it.

This file is deliberately not empty-and-missing. A register that is *known* to be
current is a different artifact from no register at all: it records that the
audit was run, on what date, and what was decided.

Last reviewed: **2026-12-17**

---

## Current status: 1 high + 1 moderate, both suppressed (no critical)

Baseline on 2026-12-17 (before this pass): 5 advisories (1 critical, 1 high, 3 moderate).
After: 1 high, 1 moderate.

```
bun audit         -> 1 high (unzipper), 1 moderate (glob)
bun audit --prod  -> 1 high (unzipper), 1 moderate (glob)
```

### Fixed (removed from the register)

| Package | Advisory | Severity | Fix |
|---|---|---|---|
| `vite` | GHSA-p4f5-76q4-ffq7 (network-exposed dev server RCE, `>=8.3.0 <8.3.7`) | critical (dev only, direct devDependency) | range raised to `^8.3.7`; 8.3.5 -> 8.3.7 |
| `semver` | GHSA-rfgr-cjwv-66j6 (range-parsing ReDoS) | moderate | `bun audit fix`: 6.3.1 -> 6.3.2, 7.8.5 -> 7.8.6 |

### Suppressed (reachability analysis recorded)

| Package | Advisory | Severity | Installed | Why suppressed | Re-evaluate |
|---|---|---|---|---|---|
| `unzipper` | GHSA-2756-j7rr-9464 (Zip Slip arbitrary file write, sibling-prefix path bypass, `<=0.12.4`) | high | 0.10.14 (via `exceljs > unzipper`, exceljs 3.10.0 wants `^0.10.11`) | **Override attempted and rolled back 2026-12-17**: forcing `unzipper@^0.12.5` makes `bun run build` fail (Turbopack: `Module not found: Can't resolve '@aws-sdk/client-s3'` from `unzipper/lib/Open/index.js`, reached through `exceljs.nodejs.js > workbook-reader.js`). Fixing needs a bundler alias/stub or the S3 SDK; deferred. **Not reachable**: `src/` never imports `unzipper` (grep 2026-12-17: no hits); exceljs is dynamic-imported in `src/utils/excelUtils.ts` and used in-memory in the browser; `unzipper` is only required by exceljs's Node-only streaming `WorkbookReader`, and the static export has no server runtime to extract archives to disk (`verify-export` confirms exceljs eval-free chunks). | 2027-03-17, or when exceljs drops/bumps unzipper, or a Turbopack alias for `@aws-sdk/client-s3` is added |
| `glob` | GHSA-c6wh-w8c3-cv3g (absolute `ignore` pattern bypassed when `root`/`cwd` contains braces, `<=14.0.5`) | moderate | 7.2.3 (via `exceljs > archiver > glob`) | **No override possible**: archiver calls glob 7's callback API; the only fixed line is `>=14.0.6` (ESM, promise API) and would break it. **Not reachable**: the app is a static export and `archiver` never runs in the browser; `src/` never imports `glob` or `archiver` (grep 2026-12-17: no hits), so no caller-controlled `ignore` pattern exists. | 2027-03-17, or when archiver / exceljs ship glob `>=14.0.6` |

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
