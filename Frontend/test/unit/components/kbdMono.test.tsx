import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { KBD } from "@/components/ui/KBD";

describe("KBD", () => {
    it("renders each key in the mono face, not the !important brand face", () => {
        const { container } = render(<KBD keys={["Ctrl", "K"]} />);
        const kbds = container.querySelectorAll("kbd");
        expect(kbds).toHaveLength(2);
        for (const k of kbds) {
            expect(k.className).toContain("font-mono");
            expect(k.className).not.toMatch(/font-brand/);
        }
    });
});
