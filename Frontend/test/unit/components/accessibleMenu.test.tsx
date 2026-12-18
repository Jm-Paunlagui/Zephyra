import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useAccessibleMenu } from "@/components/ui/useAccessibleMenu";

function MenuHarness({ onSelect }: { onSelect?: () => void }) {
    const { open, rootRef, triggerRef, triggerProps, panelProps } = useAccessibleMenu("Test actions");
    return (
        <>
            <div ref={rootRef}>
                <button {...triggerProps} ref={triggerRef}>
                    Open actions
                </button>
                {open && (
                    <div {...panelProps}>
                        <button role="menuitem" tabIndex={-1}>
                            First
                        </button>
                        <button role="menuitem" tabIndex={-1} onClick={onSelect}>
                            Second
                        </button>
                        <button role="menuitem" tabIndex={-1}>
                            Third
                        </button>
                    </div>
                )}
            </div>
            <button>Outside</button>
        </>
    );
}

describe("useAccessibleMenu", () => {
    it("opens from trigger and moves focus through menu items with arrow and boundary keys", async () => {
        render(<MenuHarness />);
        const trigger = screen.getByRole("button", { name: "Open actions" });

        fireEvent.click(trigger);

        expect(trigger).toHaveAttribute("aria-expanded", "true");
        expect(screen.getByRole("menu", { name: "Test actions" })).toBeInTheDocument();
        await waitFor(() => expect(screen.getByRole("menuitem", { name: "First" })).toHaveFocus());

        fireEvent.keyDown(screen.getByRole("menuitem", { name: "First" }), { key: "ArrowUp" });
        expect(screen.getByRole("menuitem", { name: "Third" })).toHaveFocus();

        fireEvent.keyDown(screen.getByRole("menuitem", { name: "Third" }), { key: "Home" });
        expect(screen.getByRole("menuitem", { name: "First" })).toHaveFocus();

        fireEvent.keyDown(screen.getByRole("menuitem", { name: "First" }), { key: "End" });
        expect(screen.getByRole("menuitem", { name: "Third" })).toHaveFocus();
    });

    it("opens to the requested boundary and restores trigger focus on Escape", async () => {
        render(<MenuHarness />);
        const trigger = screen.getByRole("button", { name: "Open actions" });

        fireEvent.keyDown(trigger, { key: "ArrowUp" });
        await waitFor(() => expect(screen.getByRole("menuitem", { name: "Third" })).toHaveFocus());

        fireEvent.keyDown(screen.getByRole("menuitem", { name: "Third" }), { key: "Escape" });

        await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it("closes on outside pointer and menu-item activation", async () => {
        render(<MenuHarness />);
        const trigger = screen.getByRole("button", { name: "Open actions" });

        fireEvent.click(trigger);
        await waitFor(() => expect(screen.getByRole("menuitem", { name: "First" })).toHaveFocus());
        fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));
        await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());

        fireEvent.click(trigger);
        await waitFor(() => expect(screen.getByRole("menuitem", { name: "First" })).toHaveFocus());
        fireEvent.click(screen.getByRole("menuitem", { name: "Second" }));
        await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it("runs the menu item's own onClick before the menu unmounts", async () => {
        let selected = 0;
        render(<MenuHarness onSelect={() => (selected += 1)} />);
        fireEvent.click(screen.getByRole("button", { name: "Open actions" }));
        await waitFor(() => expect(screen.getByRole("menuitem", { name: "First" })).toHaveFocus());
        fireEvent.click(screen.getByRole("menuitem", { name: "Second" }));
        expect(selected).toBe(1);
        await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    });
});
