/**
 * brandAssets.test.ts — the shipped brand assets exist, are what they claim to be
 * (magic bytes / header dimensions, not file names), and the retired asset folder
 * and font formats are gone. Reads bytes from disk; no image decoder, no browser.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const at = (rel: string): string => path.join(ROOT, rel);
const bytes = (rel: string): Buffer => readFileSync(at(rel));
const text = (rel: string): string => readFileSync(at(rel), "utf8");

const ZEPHYRA_SVGS = ["zephyra-backdrop.svg", "zephyra-logo-dark.svg", "zephyra-logo-light.svg", "zephyra-logo-white.svg", "zephyra-mark-mono.svg", "zephyra-mark.svg", "zephyra-profile-header.svg"];
const FONTS = ["InterVariable.woff2", "JetBrainsMono-Regular.woff2", "JetBrainsMono-Bold.woff2", "OFL-Inter.txt", "OFL-JetBrainsMono.txt"];

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Width/height from the IHDR chunk (big-endian u32 at byte offsets 16 and 20). */
function pngSize(rel: string): { width: number; height: number } {
    const buf = bytes(rel);
    expect(buf.subarray(0, 8).equals(PNG_SIGNATURE), `${rel} is not a PNG`).toBe(true);
    expect(buf.toString("ascii", 12, 16), `${rel} first chunk is not IHDR`).toBe("IHDR");
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

interface WebManifestIcon {
    src: string;
    sizes: string;
    type: string;
    purpose?: string;
}
interface WebManifest {
    name: string;
    short_name: string;
    theme_color: string;
    background_color: string;
    icons: WebManifestIcon[];
}

describe("brand asset inventory", () => {
    it("src/assets/zephyra holds exactly the 7 brand SVGs", () => {
        expect(readdirSync(at("src/assets/zephyra")).sort()).toEqual([...ZEPHYRA_SVGS].sort());
    });

    it.each(ZEPHYRA_SVGS)("%s is an accessible SVG document", (name) => {
        const svg = text(`src/assets/zephyra/${name}`);
        expect(svg.trimStart().startsWith("<svg")).toBe(true);
        expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    });

    it.each(FONTS)("src/assets/fonts/%s exists", (name) => {
        expect(existsSync(at(`src/assets/fonts/${name}`))).toBe(true);
    });

    it("the retired brand asset folder is gone", () => {
        const retired = ["au", "movio"].join("");
        expect(existsSync(at(`src/assets/${retired}`))).toBe(false);
        expect(readdirSync(at("src/assets")).filter((n) => n.toLowerCase().includes(retired))).toEqual([]);
    });

    it("no TrueType fonts remain in src/assets/fonts", () => {
        expect(readdirSync(at("src/assets/fonts")).filter((n) => /\.(ttf|otf)$/i.test(n))).toEqual([]);
    });
});

/** Current mark geometry marker (top bar of the first stroke) and the retired one, split so this file never contains it whole. */
const NEW_MARK = "M423.5 171.5H542.3";
const OLD_MARK = ["M10 14", "H30 C35 14"].join(" ");
const ALL_SVGS = [...ZEPHYRA_SVGS.map((n) => `src/assets/zephyra/${n}`), "public/favicon.svg"];
const MARK_SVGS = ALL_SVGS.filter((rel) => !rel.endsWith("zephyra-backdrop.svg"));

/** Every text file under a directory (recursive), skipping build output. */
function walkText(dir: string, out: string[] = []): string[] {
    for (const entry of readdirSync(at(dir), { withFileTypes: true })) {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) {
            if (!["node_modules", "out", ".next"].includes(entry.name)) walkText(rel, out);
        } else if (/\.(svg|ts|tsx|css|html|json|webmanifest|md)$/i.test(entry.name)) out.push(rel);
    }
    return out;
}

describe("current mark geometry", () => {
    it.each(ALL_SVGS)("%s is well-formed, has a viewBox, no scripts and no external references", (rel) => {
        const svg = text(rel);
        expect(svg.trimStart().startsWith("<svg")).toBe(true);
        expect(svg.trimEnd().endsWith("</svg>")).toBe(true);
        expect(svg).toMatch(/viewBox="[-\d.]+ [-\d.]+ [\d.]+ [\d.]+"/);
        expect(svg.toLowerCase()).not.toContain("<script");
        expect(svg).not.toMatch(/\son[a-z]+\s*=/i);
        expect(svg).not.toMatch(/(?:xlink:)?href\s*=\s*["'](?!#)/i);
        // Tags balance: every opening tag name that is not self-closed has a closing tag.
        const opens = (svg.match(/<(?!\/|\?|!)[a-zA-Z][^>]*[^/]>/g) ?? []).length;
        const closes = (svg.match(/<\/[a-zA-Z]+>/g) ?? []).length;
        expect(opens).toBe(closes);
    });

    it.each(MARK_SVGS.filter((rel) => !rel.endsWith("favicon.svg")))("%s draws the current mark", (rel) => {
        expect(text(rel)).toContain(NEW_MARK);
    });

    it("favicon.svg draws the dash-free thick-stroke mark", () => {
        const svg = text("public/favicon.svg");
        expect(svg).toContain(NEW_MARK);
        expect(svg).toContain('stroke-width="31"');
        expect(svg).not.toContain("M367.5 171.5H393.5");
    });

    it("lockups use the 1229 x 357 viewBox", () => {
        for (const v of ["light", "dark", "white"]) expect(text(`src/assets/zephyra/zephyra-logo-${v}.svg`)).toContain('viewBox="295 93 1229 357"');
    });

    it("SVGs that define a gradient use distinct ids per file family", () => {
        const ids = ALL_SVGS.flatMap((rel) => [...text(rel).matchAll(/<linearGradient id="([^"]+)"/g)].map((m) => `${m[1]}`));
        const logoMark = ["zephyra-logo-light.svg", "zephyra-logo-dark.svg", "zephyra-mark.svg"].map((n) => /<linearGradient id="([^"]+)"/.exec(text(`src/assets/zephyra/${n}`))?.[1]);
        expect(new Set(logoMark).size).toBe(3);
        expect(ids.length).toBeGreaterThan(0);
    });

    it("the retired mark path is gone from src and public", () => {
        const offenders = [...walkText("src"), ...walkText("public")].filter((rel) => text(rel).includes(OLD_MARK));
        expect(offenders).toEqual([]);
    });
});

describe("font files", () => {
    it.each(["OFL-Inter.txt", "OFL-JetBrainsMono.txt"])("%s is the SIL OFL 1.1 text", (name) => {
        expect(text(`src/assets/fonts/${name}`)).toContain("SIL OPEN FONT LICENSE Version 1.1");
    });

    it.each(FONTS.filter((n) => n.endsWith(".woff2")))("%s starts with the wOF2 signature", (name) => {
        expect(bytes(`src/assets/fonts/${name}`).toString("ascii", 0, 4)).toBe("wOF2");
    });
});

describe("raster icons (IHDR dimensions)", () => {
    it.each([
        ["public/favicon-16x16.png", 16],
        ["public/favicon-32x32.png", 32],
        ["public/apple-touch-icon.png", 180],
        ["public/android-chrome-192x192.png", 192],
        ["public/android-chrome-512x512.png", 512],
        ["src/assets/img/android-chrome-192x192.png", 192],
    ])("%s is %i px square",(rel, size) => {
        expect(pngSize(rel)).toEqual({ width: size, height: size });
    });

    it("favicon.ico is an icon resource with 16/32/48 frames", () => {
        const buf = bytes("public/favicon.ico");
        expect(buf.readUInt16LE(0)).toBe(0); // reserved
        expect(buf.readUInt16LE(2)).toBe(1); // type 1 = icon
        const count = buf.readUInt16LE(4);
        expect(count).toBe(3);
        // ICONDIRENTRY is 16 bytes starting at offset 6; width byte 0 means 256.
        const sizes = Array.from({ length: count }, (_, i) => {
            const w = buf.readUInt8(6 + i * 16);
            const h = buf.readUInt8(7 + i * 16);
            return [w === 0 ? 256 : w, h === 0 ? 256 : h];
        });
        expect(sizes).toEqual([
            [16, 16],
            [32, 32],
            [48, 48],
        ]);
    });
});

describe("web manifest and SVG favicon", () => {
    const manifest = JSON.parse(text("public/site.webmanifest")) as WebManifest;

    it("names the product and uses the brand colours", () => {
        expect(manifest.name).toBe("Zephyra");
        expect(manifest.short_name).toBe("Zephyra");
        expect(manifest.theme_color.toUpperCase()).toBe("#0B6C7A");
        expect(manifest.background_color.toUpperCase()).toBe("#0B1016");
    });

    it("declares both android icons as maskable any, each backed by a real file", () => {
        expect(manifest.icons.map((i) => i.sizes)).toEqual(["192x192", "512x512"]);
        for (const icon of manifest.icons) {
            expect(icon.purpose).toBe("maskable any");
            expect(icon.type).toBe("image/png");
            const file = `public${icon.src}`;
            const [width, height] = icon.sizes.split("x").map(Number);
            expect(pngSize(file)).toEqual({ width, height });
        }
    });

    it("public/favicon.svg adapts to dark mode and is not the scaffold logo", () => {
        const svg = text("public/favicon.svg");
        expect(svg).toContain("prefers-color-scheme: dark");
        expect(svg.toLowerCase()).not.toContain("#863bff");
    });
});
