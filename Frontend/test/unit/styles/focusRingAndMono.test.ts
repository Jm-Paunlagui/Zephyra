/**
 * focusRingAndMono.test.ts — source guards.
 *  1. Focus rings are neutral ink (FOCUS_RING / --btn-focus-ring), never a brand colour.
 *  2. A monospace element never also carries `font-brand*`: `.font-brand-bold` is `!important`
 *     and would defeat `font-mono`.
 */
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const SRC = path.resolve(process.cwd(), "src");

function walk(dir: string, out: string[] = []): string[] {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) walk(full, out);
        else if (/\.(tsx?|jsx?)$/.test(e.name)) out.push(full);
    }
    return out;
}

const FILES = walk(SRC).map((f) => ({ rel: path.relative(SRC, f).split(path.sep).join("/"), text: fs.readFileSync(f, "utf8") }));

/** Brand-coloured focus ring utilities (any variant prefix chain ending in focus / focus-visible). */
const BRAND_FOCUS_RING = /focus(?:-visible)?:ring-(?:primary|secondary|\(--accent\))/;

/** Files allowed to keep a brand-coloured focus ring, with the reason. */
const FOCUS_ALLOWLIST: Record<string, string> = {
    "assets/styles/pre-set-styles.ts": "defines FOCUS_RING and documents it",
    "components/forms/SearchInput.tsx": "form field: focus halo + --field-focus-border accent is the intended field focus treatment (spec: fields keep brand accent border)",
};

describe("focus ring colour", () => {
    it("no brand-coloured focus ring utility outside the allow-list", () => {
        const offenders = FILES.filter((f) => !(f.rel in FOCUS_ALLOWLIST) && BRAND_FOCUS_RING.test(f.text)).map((f) => f.rel);
        expect(offenders).toEqual([]);
    });
});

describe("monospace vs brand font", () => {
    it("no string literal combines font-mono with font-brand*", () => {
        const literal = /(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;
        const offenders: string[] = [];
        for (const f of FILES) {
            for (const m of f.text.matchAll(literal)) {
                const body = m[2] ?? "";
                if (/(^|\s)font-mono(\s|$)/.test(body) && /(^|\s)font-brand(-bold)?(\s|$)/.test(body)) offenders.push(`${f.rel}: ${body.slice(0, 80)}`);
            }
        }
        expect(offenders).toEqual([]);
    });
});
