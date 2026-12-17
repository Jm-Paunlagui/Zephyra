---
name: zephyra-frontend-conventions
description: Non-obvious frontend rules for Zephyra (three-layer feature, hook-object pattern, five locales, component tiers, design tokens)
metadata:
  type: reference
---

Zephyra frontend hard rules (full detail in `Frontend/Claude.md`):

- **Three-layer feature architecture:** `<feature>.api.ts` (HTTP only, via `httpClient` — never raw Axios), `<feature>.hook.ts` (state/logic/toasts), `<Feature>.view.tsx` (pure render, never imports the api file).
- **Hook-object pattern (mandatory):** call the hook in ONE line with NO destructuring at view level; pass the whole object as `hook={hook}` to first-level sub-components. Never build prop bundles. Cascade `hook=` only one level deep — wizard children (StepVerify/StepComplete) get individual props.
- **Next.js 16 static export, five locales** (`en`, `it`, `es`, `fr`, `de`; URLs `/<locale>/<path>/`; `en-US.ts` is the English source). Shell copy in `src/i18n/dictionaries/`, feature copy in per-feature `i18n/` modules, passed from server files to client views as props. All of it is PUBLIC in the export: never put secrets or user data there. Navigate only through `@/lib/navigation`.
- **Three-tier component sharing (rule of three):** tier 1 `features/<f>/components/` (one feature), tier 2 `features/<f>/shared/` (2+ components same feature), tier 3 `src/components/shared/` (2+ features, identical flow). Canonical tier-3 = `ExcelUploadStepper/` (`ExcelStepDropzone`, `makeUploadSteps`, `sortAndIndexRows`, `rowTintClass`, `ExcludeRestoreButton`) — never re-implement per feature.
- **Component-first:** never raw `<input>`/HTML when a design-system component exists (`Input`, `Select`, `Toggle`, `Table`, `Modal`, etc. — full map in §1 of Frontend/Claude.md).
- **Design tokens (60/30/10, Zephyra Design System v1.0):** primary `primary-400` `#1A97A5` (Westwind teal), secondary `secondary-400` `#701E89` (orchid), semantic success/danger/warn/blue. `-400` anchors are fills/borders/dots, not body text. Dark mode via `data-theme="dark"`; prefer the runtime surface tokens (`bg-(--bg-surface)`, `--surface-0..4`, dark ladder `#0B1016` → `#283545`) over literal `dark:` hex. Focus ring (`FOCUS_RING`) is neutral ink, never brand colour.
- **Contrast-safe accent tokens:** on a surface, don't use raw `text-primary-400`; use `text-(--accent-icon)` (icons, ≥3:1) / `text-(--accent-foreground)` (text, ≥4.5:1), computed per palette by `applyPaletteVars()`. Accent text must meet 4.5:1. Accent *backgrounds/borders* stay raw. Semantic colours never shift with palette.
- **Animations:** named constants/classes from `src/assets/styles/pre-set-styles.ts` + `index.css`. Never hardcode `transition: all 300ms` or raw cubic-bezier. `animate-fade-in-*` already set `opacity:0` — don't add `opacity-0`. `ANIMATE_SHAKE` for invalid submit + reset on `onAnimationEnd`. `staggerDelay(i)` for lists.
- **Security:** JWT in HTTP-only cookies only (never localStorage/state); `HttpClient` auto-injects `x-csrf-token` on mutations; no `dangerouslySetInnerHTML` w/o DOMPurify; validate `href` to `^(https?:\/\/|\/)`; `cancelled` flag in async `useEffect`.
- **Data fetching:** `useRequest` (module-scope dedupe + staleTime) preferred; raw `useEffect` fetchers need `initFiredRef` guard (React 19 Strict Mode double-fire). No Redux/Zustand. Lazy-load views only. Wrap views in `ErrorBoundary`.
- **Naming:** `PascalCase.view.tsx`, `camelCase.hook.ts`, `camelCase.api.ts`, SCREAMING_SNAKE CSS constants. Roles in `src/types/auth.ts` `ROLES`; route-group layouts under `src/app/[lang]/` apply `ProtectedRoute role={[...]} check={fn}`.

See [[zephyra-template-overview]], [[zephyra-backend-conventions]].
