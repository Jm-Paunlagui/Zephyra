/**
 * brandSurfaceContrast.test.ts — the hand-tuned Zephyra defaults in index.css:
 *   1. `--surface-0..4` (light + dark) equal the brand ladders palette code uses for contrast,
 *      and both equal brand spec 1.5;
 *   2. every brand spec 2.1 text/UI pair clears WCAG 2.2 AA (4.5 text, 3 UI) using the
 *      ACTUAL CSS values (var() chains resolved), not the spec's hand-computed ratios;
 *   3. the brand anchors `--color-primary-400` / `--color-secondary-400`.
 * Parses the stylesheet as text (jsdom resolves neither custom properties nor @layer).
 */
import { describe, expect, it } from "vitest";

import { BRAND_PALETTE_IDS, DEFAULT_PALETTE_ID } from "@/config/brand";
import { PALETTES, computeSurfaceLevelsForContrast, getContrastRatio, type PaletteColors } from "@/features/personalize/personalize.palettes";

import { block, declarations, rule } from "./cssSource";

const THEME = block("@theme {");
const LIGHT = rule(":root");
const DARK = rule('[data-theme="dark"]');

type Scheme = "light" | "dark";

/** First declaration of `token` in `body`, or undefined. */
function raw(body: string, token: string): string | undefined {
    return declarations(body, token)[0];
}

/**
 * Resolve a custom property to a lowercase #rrggbb the way the cascade would for <html>:
 * own scheme block, then light :root (dark inherits it), then @theme, then the var() fallback.
 */
function token(scheme: Scheme, name: string, depth = 0): string {
    if (depth > 8) throw new Error(`var() cycle at ${name}`);
    const scopes = scheme === "dark" ? [DARK, LIGHT, THEME] : [LIGHT, THEME];
    const value = scopes.map((body) => raw(body, name)).find((v) => v !== undefined);
    if (value === undefined) throw new Error(`token not declared: ${name} (${scheme})`);
    const ref = /^var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)$/.exec(value);
    if (ref) {
        const [, inner, fallback] = ref;
        try {
            return token(scheme, inner ?? "", depth + 1);
        } catch (error) {
            if (fallback && /^#[\da-f]{6}$/i.test(fallback.trim())) return fallback.trim().toLowerCase();
            throw error;
        }
    }
    if (!/^#[\da-f]{6}$/i.test(value)) throw new Error(`${name} (${scheme}) is not a plain hex: ${value}`);
    return value.toLowerCase();
}

/** sRGB-space mix: `fg` over `bg` at `alpha` (how a translucent tint composites). */
function mix(bg: string, fg: string, alpha: number): string {
    const ch = (hex: string, i: number): number => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
    return `#${[0, 1, 2]
        .map((i) =>
            Math.round(ch(bg, i) + (ch(fg, i) - ch(bg, i)) * alpha)
                .toString(16)
                .padStart(2, "0"),
        )
        .join("")}`;
}

const L = (name: string): string => token("light", name);
const D = (name: string): string => token("dark", name);
const surface = (scheme: Scheme, level: 0 | 1 | 2 | 3 | 4): string => token(scheme, `--surface-${level}`);

const TEXT = 4.5;
const UI = 3;

describe("token resolver (self-check)", () => {
    it("follows var() into @theme and into :root from the dark block", () => {
        expect(L("--field-border")).toBe("#c5cad1"); // var(--color-grey-300)
        expect(D("--text-accent")).toBe("#62bdc9"); // var(--accent-on-dark, …) declared in :root
        expect(D("--text-primary")).toBe("#e8eef4"); // var(--color-dark-text, …) declared in dark block
    });

    it("throws on an undeclared token instead of passing silently", () => {
        expect(() => L("--definitely-not-a-token")).toThrow(/not declared/);
    });
});

describe("surface ladders", () => {
    const SPEC: Record<Scheme, readonly string[]> = {
        light: ["#ffffff", "#f8fafb", "#f3f5f8", "#edf0f4", "#ffffff"],
        dark: ["#0b1016", "#111821", "#18212c", "#202b38", "#283545"],
    };
    const zephyra = PALETTES.find((p) => p.id === DEFAULT_PALETTE_ID)?.colors as PaletteColors;

    it.each(["light", "dark"] as const)("%s CSS --surface-0..4 equal brand spec 1.5", (scheme) => {
        expect(([0, 1, 2, 3, 4] as const).map((n) => surface(scheme, n))).toEqual(SPEC[scheme]);
    });

    it.each(["light", "dark"] as const)("%s CSS ladder equals the brand ladder used by contrast code, for every brand palette", (scheme) => {
        const css = ([0, 1, 2, 3, 4] as const).map((n) => surface(scheme, n));
        for (const id of BRAND_PALETTE_IDS) {
            const colors = PALETTES.find((p) => p.id === id)?.colors as PaletteColors;
            expect([...computeSurfaceLevelsForContrast(colors, scheme === "dark", id)], id).toEqual(css);
        }
        expect([...computeSurfaceLevelsForContrast(zephyra, scheme === "dark", DEFAULT_PALETTE_ID)]).toEqual(SPEC[scheme]);
    });
});

describe("brand anchors", () => {
    it("--color-primary-400 is #1A97A5 (Westwind teal)", () => {
        expect(raw(THEME, "--color-primary-400")?.toUpperCase()).toBe("#1A97A5");
    });

    it("--color-secondary-400 is #701E89 (Orchid)", () => {
        expect(raw(THEME, "--color-secondary-400")?.toUpperCase()).toBe("#701E89");
    });
});

/** [label, foreground, background, threshold] — every row is a brand spec 2.1 pair. */
type Pair = readonly [string, () => string, () => string, number];

const LIGHT_PAIRS: readonly Pair[] = [
    ["text-primary on white", () => L("--text-primary"), () => surface("light", 0), TEXT],
    ["text-secondary on white", () => L("--text-secondary"), () => surface("light", 0), TEXT],
    ["text-muted on white", () => L("--text-muted"), () => surface("light", 0), TEXT],
    ["text-muted on surface-2", () => L("--text-muted"), () => surface("light", 2), TEXT],
    ["text-muted on surface-3", () => L("--text-muted"), () => surface("light", 3), TEXT],
    ["accent-foreground on white", () => L("--accent-foreground"), () => surface("light", 0), TEXT],
    ["accent-foreground on surface-3", () => L("--accent-foreground"), () => surface("light", 3), TEXT],
    ["text-accent on white", () => L("--text-accent"), () => surface("light", 0), TEXT],
    ["accent-icon on white", () => L("--accent-icon"), () => surface("light", 0), UI],
    ["accent-icon on surface-3", () => L("--accent-icon"), () => surface("light", 3), UI],
    ["primary-400 vs white (border/dot/spinner)", () => L("--color-primary-400"), () => surface("light", 0), UI],
    ["btn-primary-on on btn-primary-bg", () => L("--btn-primary-on"), () => L("--btn-primary-bg"), TEXT],
    ["btn-accent-on on btn-accent-bg", () => L("--btn-accent-on"), () => L("--btn-accent-bg"), TEXT],
    ["white on BTN_GRADIENT sRGB midpoint", () => L("--btn-primary-on"), () => mix(L("--btn-primary-bg"), L("--btn-accent-bg"), 0.5), TEXT],
    ["secondary-foreground on white", () => L("--secondary-foreground"), () => surface("light", 0), TEXT],
    ["secondary-foreground on surface-3", () => L("--secondary-foreground"), () => surface("light", 3), TEXT],
    ["secondary-foreground on its 12% tint", () => L("--secondary-foreground"), () => mix(surface("light", 0), L("--color-secondary-400"), 0.12), TEXT],
    ["accent-foreground on its 12% tint", () => L("--accent-foreground"), () => mix(surface("light", 0), L("--color-primary-400"), 0.12), TEXT],
    ["success-foreground on surface-3", () => L("--success-foreground"), () => surface("light", 3), TEXT],
    ["warn-foreground on surface-3", () => L("--warn-foreground"), () => surface("light", 3), TEXT],
    ["danger-foreground on surface-3", () => L("--danger-foreground"), () => surface("light", 3), TEXT],
    ["info (blue-foreground) on white", () => L("--blue-foreground"), () => surface("light", 0), TEXT],
    ["turquoise-foreground on white", () => L("--turquoise-foreground"), () => surface("light", 0), TEXT],
    ["yellow-foreground on white", () => L("--yellow-foreground"), () => surface("light", 0), TEXT],
    ["ink on blue-400", () => L("--text-primary"), () => L("--color-blue-400"), TEXT],
    ["focus ring on white", () => L("--btn-focus-ring"), () => surface("light", 0), UI],
    ["focus ring on surface-3", () => L("--btn-focus-ring"), () => surface("light", 3), UI],
];

const DARK_PAIRS: readonly Pair[] = [
    ["text-primary on surface-0", () => D("--text-primary"), () => surface("dark", 0), TEXT],
    ["text-primary on surface-4", () => D("--text-primary"), () => surface("dark", 4), TEXT],
    ["text-secondary on surface-4", () => D("--text-secondary"), () => surface("dark", 4), TEXT],
    ["text-muted on surface-0", () => D("--text-muted"), () => surface("dark", 0), TEXT],
    ["text-muted on surface-4", () => D("--text-muted"), () => surface("dark", 4), TEXT],
    ["accent-foreground on surface-0", () => D("--accent-foreground"), () => surface("dark", 0), TEXT],
    ["accent-foreground on surface-4", () => D("--accent-foreground"), () => surface("dark", 4), TEXT],
    ["text-accent on surface-4", () => D("--text-accent"), () => surface("dark", 4), TEXT],
    ["accent-icon on surface-0 (icon only)", () => D("--accent-icon"), () => surface("dark", 0), UI],
    ["accent-icon on surface-4 (icon only)", () => D("--accent-icon"), () => surface("dark", 4), UI],
    ["on-accent-icon-text (ink) on accent-icon", () => D("--on-accent-icon-text"), () => D("--accent-icon"), TEXT],
    ["btn-primary-bg vs surface-0 (UI edge)", () => D("--btn-primary-bg"), () => surface("dark", 0), UI],
    ["btn-primary-on on btn-primary-bg", () => D("--btn-primary-on"), () => D("--btn-primary-bg"), TEXT],
    ["btn-accent-on on btn-accent-bg", () => D("--btn-accent-on"), () => D("--btn-accent-bg"), TEXT],
    ["white on BTN_GRADIENT sRGB midpoint", () => D("--btn-primary-on"), () => mix(D("--btn-primary-bg"), D("--btn-accent-bg"), 0.5), TEXT],
    ["secondary-foreground on surface-0", () => D("--secondary-foreground"), () => surface("dark", 0), TEXT],
    ["secondary-foreground on surface-4", () => D("--secondary-foreground"), () => surface("dark", 4), TEXT],
    ["success-foreground on surface-4", () => D("--success-foreground"), () => surface("dark", 4), TEXT],
    ["warn-foreground on surface-4", () => D("--warn-foreground"), () => surface("dark", 4), TEXT],
    ["danger-foreground on surface-4", () => D("--danger-foreground"), () => surface("dark", 4), TEXT],
    ["info (blue-foreground) on surface-4", () => D("--blue-foreground"), () => surface("dark", 4), TEXT],
    ["field-border on surface-2", () => D("--field-border"), () => surface("dark", 2), UI],
    ["field-border on surface-3", () => D("--field-border"), () => surface("dark", 3), UI],
    ["focus ring on surface-0", () => D("--btn-focus-ring"), () => surface("dark", 0), UI],
];

describe("brand spec 2.1 pairs clear WCAG 2.2 AA from the actual CSS", () => {
    it.each(LIGHT_PAIRS)("light: %s", (label, fg, bg, min) => {
        const ratio = getContrastRatio(fg(), bg());
        expect(ratio, `${label}: ${fg()} on ${bg()} = ${ratio.toFixed(2)}:1, needs ${min}`).toBeGreaterThanOrEqual(min);
    });

    it.each(DARK_PAIRS)("dark: %s", (label, fg, bg, min) => {
        const ratio = getContrastRatio(fg(), bg());
        expect(ratio, `${label}: ${fg()} on ${bg()} = ${ratio.toFixed(2)}:1, needs ${min}`).toBeGreaterThanOrEqual(min);
    });

    it("known exception, brand spec 2.1: dark field-border on surface-4 is below 3:1 (~2.77), so inputs must not sit on surface-4", () => {
        // Brand spec 2.1 row "dark field border on surface-4 | 2.77 | 3 | NO: inputs must not sit on surface-4".
        // This documents the accepted gap. If this starts passing 3:1, the exception is resolved: update spec 2.1
        // and move the pair into DARK_PAIRS. If it drops further, the dark field border regressed.
        const ratio = getContrastRatio(D("--field-border"), surface("dark", 4));
        expect(ratio).toBeLessThan(UI);
        expect(ratio).toBeGreaterThan(2.7);
    });
});
