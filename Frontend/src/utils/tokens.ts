/**
 * @fileoverview JS mirror of the Zephyra brand-anchor colours.
 *
 * WHY THIS FILE EXISTS
 *   ApexCharts options are a plain JavaScript object built before render, so they
 *   cannot consume CSS custom properties (`var(--color-*)`) the way Tailwind
 *   utilities do. `chartDefaults.ts` and a few canvas/SVG surfaces need concrete
 *   hex strings, so this file mirrors the `@theme` brand anchors defined in
 *   `src/assets/styles/index.css`. These anchors and the chart series are the ONLY
 *   hard-coded hex values permitted in JS land; every other surface must use design tokens.
 *
 *   Keep in sync with index.css: each TOKENS value is the `*-400` anchor.
 */

/**
 * Brand-anchor colours (the `*-400` step of each scale in index.css `@theme`).
 * @type {{ primary: string, secondary: string, blue: string, turquoise: string, yellow: string, success: string, danger: string, warn: string }}
 */
export const TOKENS = {
    primary: "#1a97a5", // --color-primary-400 (Westwind teal, brand anchor)
    secondary: "#701e89", // --color-secondary-400 (Orchid, brand anchor)
    blue: "#5c9ff3", // --color-blue-400
    turquoise: "#30c79d", // --color-turquoise-400 (jade)
    yellow: "#c2c640", // --color-yellow-400 (citron)
    success: "#32cb70", // --color-success-400
    danger: "#d82822", // --color-danger-400
    warn: "#ffd600", // --color-warn-400
} as const;

/** Categorical chart series, light surfaces (brand spec 2.3, order is significant). */
export const CHART_SERIES_LIGHT = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"] as const;

/** Categorical chart series, dark surfaces (brand spec 2.3, order is significant). */
export const CHART_SERIES_DARK = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"] as const;

export default TOKENS;
