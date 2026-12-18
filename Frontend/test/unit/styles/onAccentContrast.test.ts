/**
 * onAccentContrast.test.ts — text on solid accent fills clears WCAG 4.5:1 for EVERY registered
 * palette and a spread of custom colours, light and dark, and the hand-set CSS defaults for the
 * brand palette byte-match the solver. Also guards the call sites against bare `text-white`.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

import { DEFAULT_PALETTE_ID } from "@/config/brand";
import { PALETTES, applyPaletteVars, generateCustomColors, generateScale, getContrastRatio, pickOnFillText, type PaletteColors } from "@/features/personalize/personalize.palettes";

import { block, declarations, rule } from "./cssSource";

const MIN = 4.5;
const PALETTE_LIST = PALETTES.filter((p): p is typeof p & { colors: PaletteColors } => p.colors !== null);
const root = document.documentElement;
const read = (name: string): string => root.style.getPropertyValue(name).trim();

function applyAndRead(colors: PaletteColors, isDark: boolean, id: string): Record<string, string> {
    const before = root.style.cssText;
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
        expect(applyPaletteVars(colors, isDark, id)).toBe(true);
        const names = ["--on-accent-text", "--text-on-accent", "--on-accent-deep-text", "--on-accent-darkest-text", "--on-secondary-text", "--accent", "--color-primary-400", "--color-primary-600", "--color-secondary-400"];
        return Object.fromEntries(names.map((n) => [n, read(n)]));
    } finally {
        root.style.cssText = before;
        error.mockRestore();
    }
}

function assertAll(colors: PaletteColors, isDark: boolean, id: string): void {
    const v = applyAndRead(colors, isDark, id);
    expect(getContrastRatio(v["--on-accent-text"]!, v["--accent"]!), `${id} on-accent on --accent`).toBeGreaterThanOrEqual(MIN);
    expect(getContrastRatio(v["--on-accent-text"]!, v["--color-primary-400"]!), `${id} on-accent on primary-400`).toBeGreaterThanOrEqual(MIN);
    expect(getContrastRatio(v["--text-on-accent"]!, v["--accent"]!), `${id} text-on-accent`).toBeGreaterThanOrEqual(MIN);
    expect(getContrastRatio(v["--on-accent-deep-text"]!, v["--color-primary-600"]!), `${id} on-accent-deep on primary-600`).toBeGreaterThanOrEqual(MIN);
    expect(getContrastRatio(v["--on-accent-darkest-text"]!, generateScale(colors.primary)[800]), `${id} on-accent-darkest on primary-800`).toBeGreaterThanOrEqual(MIN);
    expect(getContrastRatio(v["--on-secondary-text"]!, v["--color-secondary-400"]!), `${id} on-secondary on secondary-400`).toBeGreaterThanOrEqual(MIN);
}

describe("on-accent text contrast (solver)", () => {
    it("registry is non-trivial", () => expect(PALETTE_LIST.length).toBeGreaterThan(10));

    for (const palette of PALETTE_LIST) {
        for (const isDark of [false, true]) {
            it(`${palette.id}/${isDark ? "dark" : "light"}: on-accent text >= 4.5:1 on its fill`, () => assertAll(palette.colors, isDark, palette.id));
        }
    }

    const seeds = ["#00ff00", "#ffff00", "#ffffff", "#000000", "#808080", "#1a97a5", "#ff0000", "#00ffff", "#7f7fff", "#ff8800", "#a0a000", "#2e8b57"];
    for (const hex of seeds) {
        for (const isDark of [false, true]) {
            it(`custom ${hex}/${isDark ? "dark" : "light"}: on-accent text >= 4.5:1`, () => assertAll(generateCustomColors(hex), isDark, `custom-${hex}`));
        }
    }

    it("sweeps the full lightness axis: pickOnFillText never drops below 4.5:1", () => {
        for (let v = 0; v <= 255; v++) {
            const hex = `#${v.toString(16).padStart(2, "0").repeat(3)}`;
            expect(getContrastRatio(pickOnFillText(hex), hex), hex).toBeGreaterThanOrEqual(MIN);
        }
        for (const hue of ["#1a97a5", "#ff4208", "#c2c640", "#701e89", "#30c79d"]) {
            expect(getContrastRatio(pickOnFillText(hue), hue), hue).toBeGreaterThanOrEqual(MIN);
        }
    });
});

describe("brand CSS defaults match the solver (byte-for-byte)", () => {
    const brand = PALETTE_LIST.find((p) => p.id === DEFAULT_PALETTE_ID);
    const LIGHT = rule(":root");
    const DARK = rule('[data-theme="dark"]');
    const css = (body: string, name: string): string | undefined => declarations(body, name)[0]?.replace(/\s*\/\*.*\*\/$/, "").trim();

    it("zephyra palette is registered", () => expect(brand).toBeDefined());

    for (const isDark of [false, true]) {
        it(`${isDark ? "dark" : "light"}: --on-accent-text / --text-on-accent / --on-accent-deep-text / --on-secondary-text`, () => {
            const v = applyAndRead(brand!.colors, isDark, brand!.id);
            const scope = isDark ? [DARK, LIGHT] : [LIGHT];
            const resolve = (name: string): string | undefined => scope.map((b) => css(b, name)).find((x) => x !== undefined);
            expect(resolve("--on-accent-text")).toBe(v["--on-accent-text"]);
            expect(resolve("--text-on-accent")).toBe(v["--text-on-accent"]);
            expect(resolve("--on-accent-deep-text")).toBe(v["--on-accent-deep-text"]);
            expect(resolve("--on-accent-darkest-text")).toBe(v["--on-accent-darkest-text"]);
            expect(resolve("--on-secondary-text")).toBe(v["--on-secondary-text"]);
            // @theme anchors are what the fills really are
            const theme = block("@theme {");
            expect(css(theme, "--color-primary-400")).toBe(v["--accent"]);
            expect(getContrastRatio(resolve("--on-accent-deep-text")!, css(theme, "--color-primary-600")!)).toBeGreaterThanOrEqual(MIN);
            expect(getContrastRatio(resolve("--on-accent-darkest-text")!, css(theme, "--color-primary-800")!)).toBeGreaterThanOrEqual(MIN);
            expect(getContrastRatio(resolve("--on-accent-text")!, css(theme, "--color-primary-400")!)).toBeGreaterThanOrEqual(MIN);
        });
    }
});

describe("call sites never pair bare text-white with an accent fill", () => {
    const FILES = [
        "src/components/ui/Pagination.tsx",
        "src/components/ui/ButtonGroup.tsx",
        "src/components/ui/Tabs.tsx",
        "src/components/forms/Select.tsx",
        "src/components/forms/Timepicker.tsx",
        "src/components/forms/Radio.tsx",
        "src/components/ui/ChatBubble.tsx",
        "src/components/ui/Indicator.tsx",
        "src/views/errors/art/time.tsx",
        "src/components/ui/Datepicker.tsx",
        "src/components/ui/Avatar.tsx",
        "src/components/shared/StatusFilterPills.tsx",
        "src/components/shared/HelpAssistant/HelpAssistant.tsx",
        "src/components/feedback/ProfileModal.tsx",
    ];
    const ACCENT_FILL = /bg-(?:primary-[3-7]00|\(--accent\))(?![\w/-])/;
    for (const file of FILES) {
        it(`${file}: no text-white on an accent fill`, () => {
            const src = readFileSync(path.resolve(process.cwd(), file), "utf8");
            const offenders = src.split("\n").filter((line) => ACCENT_FILL.test(line) && /(?<![\w:-])text-white(?![\w/-])/.test(line));
            expect(offenders).toEqual([]);
        });
    }
});
