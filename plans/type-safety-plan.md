# Type-safety fix plan

Date: 2026-12-16. Status: phases 1, 1b and 2 done, phase 3 done (`useUnknownInCatchVariables` on), phase 4 done (type-aware `any` rules report zero hits in Backend `src` + `server.ts` and Frontend `src`), phase 5 done (`noUncheckedIndexedAccess` on); phase 6 done (lint gate on); `nanoidLoader.ts` deleted. Test-config flags stay off. Baseline numbers below were measured before phase 1.

Follows `Backend/plans/ts-conversion-open-items.md`. That file counts 17 explicit `any` lines outside the Oracle wrapper and marks several as kept on purpose (`CacheStore.get`/`getOrSet`, the audit file model's filter emulation, `demoStore._toComparable`, the nodemailer `to`, the lockout IPC reply). This plan also counts `any` that arrives without being written (`require`, `catch`, `JSON.parse`).

## Baseline (measured)

| Measure | Value |
|---|---|
| `bun run typecheck`, Backend and Frontend | pass |
| Backend `any` lint hits (`src` + `server.ts`) | 748 in 86 of 233 files |
| Frontend `any` lint hits (`src`) | 10 in 6 of 435 files |

Errors if a flag is switched on (Backend):

| Flag | `tsconfig.json` total | of which `src` + `server.ts` | `tsconfig.test.json` total |
|---|---|---|---|
| `useUnknownInCatchVariables` | 169 | 168 (52 files) | 202 |
| `noUncheckedIndexedAccess` | 185 | 168 (47 files) | 609 |

Lint command (changes nothing in the repo), run from `Backend/`:

```bash
R=(); for r in no-explicit-any no-unsafe-assignment no-unsafe-member-access no-unsafe-call no-unsafe-argument no-unsafe-return; do R+=(--rule "{\"@typescript-eslint/$r\":\"warn\"}"); done
bun --bun eslint src server.ts --parser-options=projectService:true "${R[@]}"
```

CI today: `backend-ci.yml` and `frontend-ci.yml` already run typecheck, lint and tests with coverage on pull requests. Lint is not type-aware, so new `any` leaks pass.

## Rules for every phase

- One changelog entry per shipped release, as the repo requires.
- Coverage thresholds stay met.
- `tsconfig.test.json` extends `tsconfig.json`. When a phase switches a flag on, set it to `false` in the test config, as is already done for `noImplicitAny`.

## Phase 1: CryptoVault requires

Owner: `senior-nodejs-engineer`. Review: `code-reviewer-cwe-cve` (password hashing).

File: `Backend/src/utils/encryption/CryptoVault.ts` (60 lint hits).

1. Cast all 13 `argon2` / `bcryptjs` requires, as `Backend/CLAUDE.md` TypeScript rule 6 requires:
   ```ts
   const argon2 = require("argon2") as typeof import("argon2");
   const bcrypt = require("bcryptjs") as typeof import("bcryptjs");
   ```
   Keep them lazy. Do not turn them into static imports.
2. Change `let _bcryptRounds: unknown` to `let _bcryptRounds: number | null`.
   Step 1 alone gives 4 compile errors: `bcrypt.hash` receives `unknown`. The untyped require was hiding this. The runtime value is already a number, so it is not a live bug.

Proof already run on an in-memory copy: both steps give 0 `tsc` errors (production config), and Bun emits identical JavaScript before and after.

Done when:
- `bun run typecheck` passes.
- The only lint hits left in the file are the two `catch` ones (lines 175 and 206, phase 3).
- Existing CryptoVault suites pass. No new tests: the emitted code is unchanged.

## Phase 1b: other untyped requires

- `src/services/AuditLogService.ts`: cast `require("stream")`.
- `server.ts`: cast `require("crypto")`. The bare `require("argon2")` discards its value, so leave it.
- `src/utils/nanoidLoader.ts`: deleted with its test. The `nanoid` and `uuid` dependencies were removed (the `uuid` override stays).

## Phase 2: audit log file model

Owner: `senior-nodejs-engineer`, then `senior-test-engineer`.

File: `src/models/audit.log.file.model.ts` (56 hits).

- Do not reuse `AuditRecord` (`src/models/audit.log.model.ts`) as is. It types `CREATED_AT` as `Date`, and a line read with `JSON.parse` holds a string. Define an on-disk line type derived from it.
- `JSON.parse` output is `unknown`; narrow with a type guard. Check what existing log lines look like first. A strict guard would silently drop records.
- Type the filter argument and the `aggregate` return.

Tests: unit (guard), integration (audit read and export), reliability (malformed and legacy lines), security (hostile line content), performance (guard cost on large files). Chaos: only if file read error handling changes.

## Phase 3: `catch` variables to `unknown`

- Add one shared narrowing helper (check `src/utils` for an existing one first).
- Fix in batches by folder. 168 errors in `src` + `server.ts`, 1 more elsewhere in the main config.
- In the last batch, remove `useUnknownInCatchVariables: false` from `tsconfig.json` and add it to `tsconfig.test.json`.
- A thrown non-`Error` must log and respond as it does today.

Tests: unit (helper), integration (error responses), reliability and chaos (non-`Error` and missing-property throws), security (no stack or secret in responses). Performance: not applicable.

## Phase 4: remaining `any`

Re-run the lint, then take files by hit count: `AlertNotifierService`, `server.ts`, `CsrfMiddleware`, `DataRestoreService`, `RateLimiterMiddleware`, `EmailProtectionService`. Then the explicit `any` still marked typeable in the old plan (`ArchitectureService.getMap`, `AdminAccessEmailService._normaliseOverride`, `critRelay`, `ClusterRpcClient.call`). Revisit the kept-on-purpose ones only if the lint gate needs it; otherwise give each an inline disable with its reason. Also the 10 Frontend hits.

## Phase 5: `noUncheckedIndexedAccess`

Enable in Backend, matching Frontend. Fix the 185 main-config errors with real guards, not blanket `!`. Keep it off in `tsconfig.test.json`.

## Phase 6: lint gate

Turn on the type-aware rules and `no-explicit-any` in `eslint.config.ts`, folder by folder as each becomes clean, starting right after phase 1. CI already runs lint, so no new workflow is needed.

## Out of scope

- Test-code typing (`noImplicitAny: false`, `as never`, typed `require` in tests).
- Runtime validation of request bodies and database rows.

## Order

One PR per phase (phase 3 may need several). Phases 1 and 1b can ship together.
