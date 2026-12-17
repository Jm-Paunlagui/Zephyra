---
name: zephyra-template-overview
description: What Zephyra is, its monorepo layout, and where the real docs live
metadata:
  type: project
---

Zephyra is a TypeScript full-stack platform in one monorepo. Two halves:

- `Backend/` — Bun + Express v5 (TypeScript), class-based OOP, OracleDB through Mira. Package name: read `name` in `Backend/package.json` (`zephyra-backend` after the rebrand). Repo: `github.com/Jm-Paunlagui/Zephyra`.
- `Frontend/` — Next.js 16 static export + React 19 + Tailwind v4, the **Zephyra Design System v1.0**. Package name: read `name` in `Frontend/package.json`.

Key orientation facts (not obvious from a casual look):

- **`ReadMe.md` at root** holds the project showcase; `GETTING_STARTED.md` holds setup; `docs/brand.md` holds the brand summary. The deep technical documentation lives in two large CLAUDE.md files (plus `docs/features/`):
  - `Backend/CLAUDE.md` — architecture rules + full server testing guide.
  - `Frontend/Claude.md` (note the casing `Claude.md`) — component map, design tokens, feature workflow, animation system.
- The platform is **additive**: nothing product-specific is shipped; projects add their own features on top.
- Agent and skill tooling lives in `.claude/` (root, `Backend/`, `Frontend/`).
- License: root `LICENSE` (Apache-2.0 text, copyright line not filled in); both `package.json` files say Apache-2.0. Mira (`@paunlagui/mira`) is Apache-2.0, by John Moises Paunlagui.

See [[zephyra-stack-versions]], [[zephyra-backend-conventions]], [[zephyra-frontend-conventions]].
