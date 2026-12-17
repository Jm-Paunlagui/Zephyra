---
name: zephyra-stack-versions
description: Key dependency versions and build toolchain for Zephyra
metadata:
  type: reference
---

Zephyra stack (verify in package.json before relying on a specific minor):

**Backend** (`Backend/package.json`, CommonJS, `main: server.ts`):
- TypeScript; express ^5.2.1, oracledb ^7 via `@paunlagui/mira` ^4.1.1 (Thick mode, Thin fallback), node-cache ^5.1.2 (rate-limit + cache stores), csrf-csrf ^4.0.3, helmet ^8.1.0, jsonwebtoken ^9.
- Password hashing: both argon2 ^0.44 and bcryptjs ^3 present; `PASSWORD_HASH_MODE` env (default `argon2`; `plain` is forbidden in production).
- Excel/PDF: exceljs, pdfkit, archiver. Email: nodemailer.
- Tests: Vitest ^4 + supertest ^7. Suites under `test/server/**` split unit/integration/security/performance/reliability/chaos.
- Runtime: **Bun** (dev, tests, scripts, prod). Build: `bun build --compile` → standalone Windows `.exe` (`bun-windows-x64`), `bun run build` → `dist/<package name>.exe`.

**Frontend** (`Frontend/package.json`, ESM, strict TypeScript):
- next 16.4.6 (App Router, static export), react ^19.2, react-dom ^19.2, tailwindcss ^4.2 (`@tailwindcss/postcss`). Vite appears only in the test tooling.
- **React Compiler is enabled** — `reactCompiler: true` in `next.config.ts` (`babel-plugin-react-compiler` ^1).
- Routing: Next App Router behind `@/lib/navigation`. Charts: apexcharts ^5 + react-apexcharts. Icons: FontAwesome ^7 + Heroicons + react-icons. Upload: react-dropzone ^15 + exceljs. Cookies: js-cookie.
- Fonts: Inter (brand, `--font-brand`) and JetBrains Mono (`--font-mono`), self-hosted through `next/font/local`.

See [[zephyra-template-overview]].
