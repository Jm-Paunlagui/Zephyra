/**
 * noLegacyBrand.test.ts — guard: no retired product name survives anywhere in the
 * Frontend tree, and no retired colour-family utility or @theme token comes back.
 *
 * The retired names are assembled from fragments at runtime so this file never
 * contains them and the guard cannot match itself.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { block, css } from "../styles/cssSource";

const ROOT = process.cwd();

const LEGACY = new RegExp(["au", "movio"].join("") + "|" + ["cather", "ine"].join(""), "i");

/** Top-level entries (relative to Frontend/) that are generated, vendored or documentation-only. */
const SKIP_TOP = new Set(["node_modules", ".next", "out", "docs", ".claude", "Claude.md", "test-results", "playwright-report", "coverage", "tsconfig.tsbuildinfo"]);
/** Generated folders skipped at any depth. */
const SKIP_ANY_DIR = new Set(["node_modules", "test-results"]);
const BINARY = /\.(png|jpe?g|ico|woff2?|ttf|otf|zip|gif|webp)$/i;
/** Local secrets files are never read by tests; the committed template `.env.example` is scanned. */
const ENV_SECRET = /^\.env(\..+)?$/;

function walk(dir: string, rel: string, out: string[]): void {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const relPath = rel ? `${rel}/${entry.name}` : entry.name;
        if (!rel && SKIP_TOP.has(entry.name)) continue;
        if (entry.isDirectory()) {
            if (SKIP_ANY_DIR.has(entry.name)) continue;
            walk(path.join(dir, entry.name), relPath, out);
        } else if (entry.isFile()) {
            if (BINARY.test(entry.name)) continue;
            if (ENV_SECRET.test(entry.name) && entry.name !== ".env.example") continue;
            out.push(relPath);
        }
    }
}

function listFiles(start: string): string[] {
    const files: string[] = [];
    walk(path.join(ROOT, start), start, files);
    return files;
}

describe("legacy brand guard", () => {
    it("pattern is built from fragments and actually matches the retired names", () => {
        expect(LEGACY.test(["AU", "MOVIO"].join(""))).toBe(true);
        expect(LEGACY.test(["Cather", "ine"].join(""))).toBe(true);
        expect(LEGACY.test("Zephyra")).toBe(false);
    });

    it("walks a meaningful part of the tree (src, test, public, root config)", () => {
        const files = listFiles("");
        expect(files).toContain("package.json");
        expect(files).toContain("src/config/brand.ts");
        expect(files).toContain("public/site.webmanifest");
        expect(files).toContain("test/unit/brand/noLegacyBrand.test.ts");
        expect(files.some((f) => f.startsWith("node_modules/"))).toBe(false);
        expect(files.length).toBeGreaterThan(500);
    });

    it("no file outside docs/.claude/Claude.md names a retired brand (path or content)", () => {
        const offenders: string[] = [];
        for (const rel of listFiles("")) {
            if (LEGACY.test(rel)) {
                offenders.push(`${rel} (path)`);
                continue;
            }
            const text = readFileSync(path.join(ROOT, rel), "utf8");
            const lines = text.split("\n");
            for (let i = 0; i < lines.length; i++) {
                if (LEGACY.test(lines[i] ?? "")) offenders.push(`${rel}:${i + 1}`);
            }
        }
        expect(offenders).toEqual([]);
    });
});

describe("retired colour families", () => {
    it("src/** uses no -orange-N / -purple-N utility", () => {
        const offenders: string[] = [];
        for (const rel of listFiles("src")) {
            const lines = readFileSync(path.join(ROOT, rel), "utf8").split("\n");
            for (let i = 0; i < lines.length; i++) {
                if (/-(orange|purple)-\d/.test(lines[i] ?? "")) offenders.push(`${rel}:${i + 1}`);
            }
        }
        expect(offenders).toEqual([]);
    });

    it("index.css @theme declares no --color-orange-* / --color-purple-* token", () => {
        const theme = block("@theme {");
        expect(theme).toContain("--color-primary-400");
        expect(theme).not.toMatch(/--color-orange-/);
        expect(theme).not.toMatch(/--color-purple-/);
    });

    it("no --color-orange-* / --color-purple-* declaration anywhere in index.css", () => {
        expect(css).not.toMatch(/--color-(orange|purple)-[\w-]*\s*:/);
    });
});
