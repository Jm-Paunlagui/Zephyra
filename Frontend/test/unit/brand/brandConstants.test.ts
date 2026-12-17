/**
 * brandConstants.test.ts — the brand module, the palette registry and every locale
 * dictionary agree on one product name and one pair of brand palette ids.
 * Expected values are literals from the Zephyra brand spec, never re-read from the
 * module under test, so a drifted constant fails here instead of passing by tautology.
 */
import { describe, expect, it } from "vitest";

import { BRAND, BRAND_PALETTE_IDS, DEFAULT_PALETTE_ID } from "@/config/brand";
import { PALETTES } from "@/features/personalize/personalize.palettes";
import { LOCALES } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { titleTemplate } from "@/i18n/metadata";
import { CHART_SERIES_DARK, CHART_SERIES_LIGHT, TOKENS } from "@/utils/tokens";

describe("BRAND constants", () => {
    it("BRAND deep-equals the spec product strings", () => {
        expect(BRAND).toEqual({ name: "Zephyra", shortName: "Zephyra", wordmark: "zephyra" });
    });

    it("default palette id is zephyra", () => {
        expect(DEFAULT_PALETTE_ID).toBe("zephyra");
    });

    it("brand palette ids are exactly zephyra and zephyra-orchid, default first", () => {
        expect(BRAND_PALETTE_IDS).toEqual(["zephyra", "zephyra-orchid"]);
        expect(BRAND_PALETTE_IDS[0]).toBe(DEFAULT_PALETTE_ID);
    });
});

describe("dictionaries carry the brand", () => {
    it("covers exactly the five shipped locales", () => {
        expect([...LOCALES]).toEqual(["en", "it", "es", "fr", "de"]);
    });

    it.each([...LOCALES])("%s: meta.title is BRAND.name and meta.description names it", (locale) => {
        const dict = getDictionary(locale);
        expect(dict.meta.title).toBe("Zephyra");
        expect(dict.meta.title).toBe(BRAND.name);
        expect(dict.meta.description).toContain(BRAND.name);
    });

    it.each([...LOCALES])("%s: paletteNames labels both brand palettes", (locale) => {
        const names: Record<string, string> = getDictionary(locale).personalize.paletteNames;
        for (const id of BRAND_PALETTE_IDS) {
            expect(names[id], `${locale} paletteNames.${id}`).toEqual(expect.any(String));
            expect(names[id]?.trim().length, `${locale} paletteNames.${id} is blank`).toBeGreaterThan(0);
        }
    });

    it("en title template is '%s · Zephyra'", () => {
        expect(titleTemplate(getDictionary("en"))).toBe("%s · Zephyra");
    });
});

describe("palette registry agrees with the brand module and TOKENS", () => {
    it("every brand palette id exists in PALETTES with concrete colours", () => {
        for (const id of BRAND_PALETTE_IDS) {
            const entry = PALETTES.find((p) => p.id === id);
            expect(entry, `PALETTES is missing ${id}`).toBeDefined();
            expect(entry?.colors).not.toBeNull();
        }
    });

    it("the default palette is the registry's first entry (findPalette fallback target)", () => {
        expect(PALETTES[0]?.id).toBe(DEFAULT_PALETTE_ID);
    });

    it("zephyra palette anchors equal TOKENS", () => {
        const zephyra = PALETTES.find((p) => p.id === DEFAULT_PALETTE_ID);
        expect(zephyra?.colors).toEqual({
            primary: TOKENS.primary,
            secondary: TOKENS.secondary,
            blue: TOKENS.blue,
            turquoise: TOKENS.turquoise,
            yellow: TOKENS.yellow,
        });
    });

    it("zephyra-orchid swaps primary and secondary", () => {
        const orchid = PALETTES.find((p) => p.id === "zephyra-orchid");
        expect(orchid?.colors?.primary).toBe(TOKENS.secondary);
        expect(orchid?.colors?.secondary).toBe(TOKENS.primary);
    });
});

describe("TOKENS and chart series match the spec literals", () => {
    it("TOKENS anchors equal the WP7 values", () => {
        expect(TOKENS).toEqual({
            primary: "#1a97a5",
            secondary: "#701e89",
            blue: "#5c9ff3",
            turquoise: "#30c79d",
            yellow: "#c2c640",
            success: "#32cb70",
            danger: "#d82822",
            warn: "#ffd600",
        });
    });

    it("CHART_SERIES_LIGHT equals spec 2.3 light column, order kept", () => {
        expect(CHART_SERIES_LIGHT).toEqual(["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"]);
    });

    it("CHART_SERIES_DARK equals spec 2.3 dark column, order kept", () => {
        expect(CHART_SERIES_DARK).toEqual(["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"]);
    });
});
