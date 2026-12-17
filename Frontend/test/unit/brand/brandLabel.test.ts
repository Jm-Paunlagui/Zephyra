/**
 * brandLabel.test.ts — the header text label never repeats the brand name already in the logo.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { BRAND, resolveBrandLabel } from "@/config/brand";

describe("resolveBrandLabel", () => {
    it("hides the label when unset or blank", () => {
        expect(resolveBrandLabel(undefined)).toBeNull();
        expect(resolveBrandLabel(null)).toBeNull();
        expect(resolveBrandLabel("   ")).toBeNull();
    });

    it("hides the label when it equals the brand name, case-insensitively", () => {
        expect(resolveBrandLabel(BRAND.name)).toBeNull();
        expect(resolveBrandLabel(BRAND.name.toUpperCase())).toBeNull();
        expect(resolveBrandLabel(`  ${BRAND.name.toLowerCase()} `)).toBeNull();
    });

    it("keeps a distinct product label", () => {
        expect(resolveBrandLabel("Zephyra Ops")).toBe("Zephyra Ops");
    });
});

describe("header brand label wiring", () => {
    it.each(["src/components/layout/Navbar.tsx", "src/components/layout/SidebarHeader.tsx"])("%s routes the label through resolveBrandLabel and blanks the logo alt when a label shows", (rel) => {
        const src = readFileSync(path.join(process.cwd(), rel), "utf8");
        expect(src).toContain("resolveBrandLabel(process.env.NEXT_PUBLIC_APP_NAME)");
        expect(src).not.toMatch(/APP_DISPLAY_NAME\s*=\s*process\.env/);
        expect(src).toContain('alt={APP_DISPLAY_NAME ? "" : undefined}');
    });
});
