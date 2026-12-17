/**
 * chartDefaults.test.ts — ApexCharts base options use the brand chart series and
 * inherit the page font (Inter via next/font) instead of naming a font family.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { chartBase, darkChartBase } from "@/utils/chartDefaults";
import { CHART_SERIES_DARK, CHART_SERIES_LIGHT } from "@/utils/tokens";

/** Every `fontFamily` value found anywhere in a nested options object, with its path. */
function fontFamilies(node: unknown, at = "options"): Array<[string, unknown]> {
    if (node === null || typeof node !== "object") return [];
    const found: Array<[string, unknown]> = [];
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
        const here = `${at}.${key}`;
        if (key === "fontFamily") found.push([here, value]);
        found.push(...fontFamilies(value, here));
    }
    return found;
}

const CHARTS_DIR = path.resolve(process.cwd(), "src/components/charts");
const chartFiles = readdirSync(CHARTS_DIR).filter((n) => n.endsWith(".tsx"));

describe("chart series colours", () => {
    it("light base uses CHART_SERIES_LIGHT in order", () => {
        expect(chartBase.colors).toEqual([...CHART_SERIES_LIGHT]);
        expect(chartBase.colors?.[0]).toBe("#257de0");
    });

    it("dark base uses CHART_SERIES_DARK in order", () => {
        expect(darkChartBase.colors).toEqual([...CHART_SERIES_DARK]);
        expect(darkChartBase.colors?.[0]).toBe("#338ced");
    });

    it("light and dark series are not the same array (dark is re-tuned, not shared)", () => {
        expect(darkChartBase.colors).not.toEqual(chartBase.colors);
    });

    it("bases are copies, so a consumer mutating colors cannot corrupt the exported series", () => {
        expect(chartBase.colors).not.toBe(CHART_SERIES_LIGHT);
        expect(darkChartBase.colors).not.toBe(CHART_SERIES_DARK);
    });
});

describe("font family", () => {
    it.each([
        ["chartBase", chartBase],
        ["darkChartBase", darkChartBase],
    ] as const)("%s sets fontFamily only to 'inherit' (deep walk)", (_name, options) => {
        const families = fontFamilies(options);
        expect(families.length).toBeGreaterThanOrEqual(3); // chart, tooltip.style, legend
        expect(families.filter(([, v]) => v !== "inherit")).toEqual([]);
    });

    it("the chart component directory is non-empty (guard below scans real files)", () => {
        expect(chartFiles.length).toBeGreaterThanOrEqual(7);
    });

    it.each(chartFiles)("src/components/charts/%s names no font family other than inherit", (name) => {
        const source = readFileSync(path.join(CHARTS_DIR, name), "utf8");
        const literals = [...source.matchAll(/fontFamily\s*:\s*(["'`])([^"'`]*)\1/g)].map((m) => m[2]);
        expect(literals.filter((v) => v !== "inherit")).toEqual([]);
        // Any fontFamily not written as a quoted literal (e.g. a const) would hide a family name from the check above.
        const total = [...source.matchAll(/fontFamily\s*:/g)].length;
        expect(literals.length).toBe(total);
        expect(source).not.toMatch(/font-family\s*:/i);
    });
});
