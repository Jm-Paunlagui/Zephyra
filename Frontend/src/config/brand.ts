/**
 * brand.ts: single source of truth for the product name and the brand palette ids.
 *
 * Leaf module with NO imports on purpose: themeStore and ThemeContext import it, and they must
 * never pull in `personalize.palettes.ts` (a lazy chunk, guarded by test/built/lazy-chunks.test.ts).
 * Palette colours and surface ladders live in `personalize.palettes.ts` / `index.css`.
 */
export const BRAND = {
    name: "Zephyra",
    shortName: "Zephyra",
    wordmark: "zephyra",
} as const;

/**
 * Visible app label next to the logo. Null when unset or when it equals the brand name
 * (case-insensitive): the logo already says it, so a text label would read twice.
 */
export function resolveBrandLabel(appName: string | null | undefined): string | null {
    const name = appName?.trim();
    if (!name || name.toLowerCase() === BRAND.name.toLowerCase()) return null;
    return name;
}

/** Id of the default brand palette (teal primary, orchid secondary). Persisted in localStorage. */
export const DEFAULT_PALETTE_ID = "zephyra" as const;

/** Palette ids that use the hand-tuned brand surfaces and CSS defaults. */
export const BRAND_PALETTE_IDS = ["zephyra", "zephyra-orchid"] as const;

export type BrandPaletteId = (typeof BRAND_PALETTE_IDS)[number];
