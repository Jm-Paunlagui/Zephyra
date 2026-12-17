/**
 * Zephyra brand fonts, self-hosted through next/font/local.
 *
 * - brandSans: Inter variable (roman only, weight 100-900), SIL OFL 1.1.
 * - brandMono: JetBrains Mono static Regular 400 + Bold 700, SIL OFL 1.1 (no variable woff2 in v2.304).
 *
 * Declared ONCE here and applied by className on <html> in [lang]/layout.tsx and global-not-found.tsx
 * (the two roots that ship styles). Next hashes the files into out/_next/static/media, emits the
 * @font-face rules into the page CSS and a <link rel="preload" as="font" crossorigin> for preloaded
 * faces into <head>: everything is same-origin, so `font-src 'self'` holds. The classes set
 * `--font-brand` / `--font-brand-mono`; index.css points `--font-sans` / `--font-mono` at them.
 *
 * Italics stay browser-synthesised (no italic file shipped). The mono face is not preloaded: it is
 * only used in code-like UI, so it loads on demand.
 */
import localFont from "next/font/local";

export const brandSans = localFont({
    src: [{ path: "../assets/fonts/InterVariable.woff2", weight: "100 900", style: "normal" }],
    variable: "--font-brand",
    display: "swap",
});

export const brandMono = localFont({
    src: [
        { path: "../assets/fonts/JetBrainsMono-Regular.woff2", weight: "400", style: "normal" },
        { path: "../assets/fonts/JetBrainsMono-Bold.woff2", weight: "700", style: "normal" },
    ],
    variable: "--font-brand-mono",
    display: "swap",
    preload: false,
});
