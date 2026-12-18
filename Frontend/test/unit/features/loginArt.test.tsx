/**
 * loginArt.test.tsx — the sign-in art is decorative, palette-driven SVG: hidden from assistive tech and
 * coloured ONLY through CSS variables, so every palette and both themes recolour it.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import LoginArt from "@/features/auth/LoginArt";

const ART_FILE = path.resolve(__dirname, "../../../src/features/auth/LoginArt.tsx");
const HEX = /#[0-9a-fA-F]{3,8}\b/;
const FUNCTIONAL_COLOUR = /\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\(/i;
const NAMED_COLOUR = /\b(?:fill|stroke)=["'](?!none|currentColor|var\()[a-z]+["']/i;

describe("LoginArt", () => {
    it("is a single decorative svg hidden from assistive tech", () => {
        const { container } = render(<LoginArt />);
        const svgs = container.querySelectorAll("svg");
        expect(svgs).toHaveLength(1);
        expect(svgs[0]).toHaveAttribute("aria-hidden", "true");
        expect(svgs[0]).toHaveAttribute("focusable", "false");
        expect(container.querySelector("title, desc, text")).toBeNull();
        expect(container.querySelectorAll("a, button, [tabindex]")).toHaveLength(0);
    });

    it("rendered markup carries no literal colours, only var() tokens", () => {
        const { container } = render(<LoginArt />);
        const html = container.innerHTML;
        expect(html).not.toMatch(HEX);
        expect(html).not.toMatch(FUNCTIONAL_COLOUR);
        expect(html).not.toMatch(NAMED_COLOUR);
        expect(html).toContain("var(--color-primary-");
        expect(html).toContain("var(--on-accent-text)");
        expect(html).toContain("var(--color-secondary-");
    });

    it("source has no hardcoded colour literals", () => {
        const source = readFileSync(ART_FILE, "utf8");
        expect(source).not.toMatch(HEX);
        expect(source).not.toMatch(FUNCTIONAL_COLOUR);
        expect(source).toMatch(/var\(--/);
    });

    it("renders deterministically (hydration-safe: no randomness or ids)", () => {
        const a = render(<LoginArt />).container.innerHTML;
        const b = render(<LoginArt />).container.innerHTML;
        expect(a).toBe(b);
        expect(readFileSync(ART_FILE, "utf8")).not.toMatch(/Math\.random|useId|Date\.now/);
    });

    it("motion is opt-out under prefers-reduced-motion", () => {
        const { container } = render(<LoginArt />);
        const animated = [...container.querySelectorAll("[class*='animate-']")];
        expect(animated.length).toBeGreaterThan(0);
        for (const el of animated) expect(el.getAttribute("class")).toMatch(/motion-reduce:animate-none/);
    });
});
