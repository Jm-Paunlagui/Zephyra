import { readFileSync } from "node:fs";
import path from "node:path";

import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import LoginPage from "@/features/auth/Login.page";
import { getAuthText } from "@/features/auth/i18n";
import { pickLoginArtPair } from "@/features/auth/loginArtPair";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

const PAGE_FILE = path.resolve(__dirname, "../../../src/features/auth/Login.page.tsx");

describe("Login.page (server shell)", () => {
    it("renders English copy and shakes on empty username submit", async () => {
        const user = userEvent.setup();
        const { container } = renderWithProviders(<LoginPage lang="en" />, {
            route: "/auth",
            withVersion: false,
        });

        expect(screen.getByRole("heading", { name: /^Sign in to / })).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Sign In" }));
        expect(await screen.findByText("Username is required")).toBeInTheDocument();
        expect(container.querySelector(".animate-shake")).not.toBeNull();
    });

    it("renders German labels", () => {
        renderWithProviders(<LoginPage lang="de" />, {
            route: "/auth",
            locale: "de",
            withVersion: false,
        });

        expect(screen.getByRole("heading", { name: /^Anmelden bei / })).toBeInTheDocument();
        expect(screen.getByLabelText("Benutzername")).toBeInTheDocument();
        expect(screen.getByLabelText("Passwort")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Anmelden" })).toBeInTheDocument();
    });

    it("form side is just logo, title, two fields and the button: no subtitle, no credentials hint", () => {
        const { container } = renderWithProviders(<LoginPage lang="en" />, { route: "/auth", withVersion: false });

        const form = container.querySelector("form");
        expect(form?.querySelectorAll("input")).toHaveLength(2);
        expect(screen.queryByText(/account credentials/i)).toBeNull();
        expect(screen.getByRole("heading", { level: 1 }).nextElementSibling).toBe(form);
    });

    it("renders the art panel copy and keeps the logo inside the card (no fixed top-left logo)", () => {
        const { container } = renderWithProviders(<LoginPage lang="en" />, { route: "/auth", withVersion: false });

        const text = getAuthText("en").login.welcome;
        expect(screen.getByTestId("login-art-headline")).toHaveTextContent(text.headline);
        expect(screen.getByTestId("login-art-tagline")).toHaveTextContent(text.tagline);
        expect(screen.queryByTestId("login-art-support")).toBeNull();
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^Sign in to /);
        expect(container.querySelector(".fixed.top-2.left-2")).toBeNull();
        expect(container.querySelectorAll("img[alt]").length).toBeGreaterThan(0);
        const art = container.querySelector("svg[aria-hidden='true']");
        expect(art).not.toBeNull();
        expect(art?.closest("form")).toBeNull();
    });

    describe("art-panel headline + tagline pool", () => {
        const LOCALES = ["en", "it", "es", "fr", "de"] as const;
        const MIN_ENTRIES = { en: 1000, it: 300, es: 300, fr: 300, de: 300 } as const;
        type Pool = { HEADLINES: readonly string[]; TAGLINES: readonly string[]; PAIRS: readonly { headline: string; tagline: string }[]; HEADLINE_MAX_CHARS: number; TAGLINE_MAX_CHARS: number };
        const POOLS: Record<(typeof LOCALES)[number], () => Promise<Pool>> = {
            en: () => import("@/features/auth/i18n/headlines/en-US"),
            it: () => import("@/features/auth/i18n/headlines/it"),
            es: () => import("@/features/auth/i18n/headlines/es"),
            fr: () => import("@/features/auth/i18n/headlines/fr"),
            de: () => import("@/features/auth/i18n/headlines/de"),
        };
        const GREETING = /^(welcome|willkommen|bienvenid|bienvenue|benvenut|bentornat|content de vous|buenos|bonjour|buongiorno|guten)/i;
        const LEGACY = new RegExp(["au", "movio"].join("") + "|" + ["cather", "ine"].join(""), "i");

        const load = (locale: (typeof LOCALES)[number]): Promise<Pool> => POOLS[locale]();

        afterEach(() => vi.restoreAllMocks());

        it("meets the minimum size per locale, headlines unique (case-insensitive), non-empty, capped, greeting-free, brand-clean", async () => {
            for (const locale of LOCALES) {
                const { PAIRS, HEADLINE_MAX_CHARS } = await load(locale);
                expect(PAIRS.length, `${locale} size`).toBeGreaterThanOrEqual(MIN_ENTRIES[locale]);
                expect(new Set(PAIRS.map((pair) => pair.headline.toLowerCase())).size, `${locale} unique headlines`).toBe(PAIRS.length);
                expect(new Set(PAIRS.map((pair) => `${pair.headline}|${pair.tagline}`.toLowerCase())).size, `${locale} unique pairs`).toBe(PAIRS.length);
                for (const { headline } of PAIRS) {
                    expect(headline.trim().length, `${locale} empty`).toBeGreaterThan(0);
                    expect(headline.length, `${locale} "${headline}" over cap`).toBeLessThanOrEqual(HEADLINE_MAX_CHARS);
                    expect(headline, `${locale} greeting`).not.toMatch(GREETING);
                    expect(headline, `${locale} brand`).not.toMatch(LEGACY);
                }
            }
        });

        it("taglines: unique, non-empty, capped, greeting-free, brand-clean, never repeat their headline, same sentence style", async () => {
            for (const locale of LOCALES) {
                const { PAIRS, TAGLINES, TAGLINE_MAX_CHARS } = await load(locale);
                expect(new Set(TAGLINES.map((tagline) => tagline.toLowerCase())).size, `${locale} unique taglines`).toBe(TAGLINES.length);
                expect(TAGLINES.length, `${locale} tagline count`).toBeGreaterThanOrEqual(MIN_ENTRIES[locale]);
                // as shown: distinct taglines across the pairs meet the target and none repeats more than twice
                const shown = new Map<string, number>();
                for (const { tagline } of PAIRS) shown.set(tagline.toLowerCase(), (shown.get(tagline.toLowerCase()) ?? 0) + 1);
                expect(shown.size, `${locale} distinct shown taglines`).toBeGreaterThanOrEqual(MIN_ENTRIES[locale]);
                expect(Math.max(...shown.values()), `${locale} max tagline repeats`).toBeLessThanOrEqual(2);
                for (const { tagline } of PAIRS) expect(tagline.trim().length, `${locale} empty paired tagline`).toBeGreaterThan(0);
                for (const tagline of TAGLINES) {
                    expect(tagline.trim().length, `${locale} empty tagline`).toBeGreaterThan(0);
                    expect(tagline.length, `${locale} "${tagline}" over cap`).toBeLessThanOrEqual(TAGLINE_MAX_CHARS);
                    expect(tagline, `${locale} greeting`).not.toMatch(GREETING);
                    expect(tagline, `${locale} brand`).not.toMatch(LEGACY);
                    expect(tagline, `${locale} trailing full stop`).not.toMatch(/\.$/);
                }
                for (const { headline, tagline } of PAIRS) expect(tagline.toLowerCase(), `${locale} repeats headline`).not.toContain(headline.replace(/[.!?]$/, "").toLowerCase());
            }
        });

        it("English caps are 30 (headline) and 70 (tagline) characters", async () => {
            const { HEADLINE_MAX_CHARS, TAGLINE_MAX_CHARS } = await load("en");
            expect(HEADLINE_MAX_CHARS).toBe(30);
            expect(TAGLINE_MAX_CHARS).toBe(70);
        });

        it("dictionary fallback pair is pair [0] of its pool", async () => {
            for (const locale of LOCALES) {
                const { PAIRS } = await load(locale);
                expect(getAuthText(locale).login.welcome, locale).toEqual(PAIRS[0]);
            }
        });

        it("pick is deterministic with an injected random and clamps the edges", () => {
            const pool = ["a", "b", "c"];
            expect(pickLoginArtPair(pool, () => 0)).toBe("a");
            expect(pickLoginArtPair(pool, () => 0.5)).toBe("b");
            expect(pickLoginArtPair(pool, () => 0.999999)).toBe("c");
            expect(pickLoginArtPair(pool, () => 0.5)).toBe(pickLoginArtPair(pool, () => 0.5));
        });

        it("first pass shows the fixed fallback pair; after the pool loads one random pair latches, headline and tagline together", async () => {
            vi.spyOn(Math, "random").mockReturnValue(0.9999999);
            const { PAIRS } = await load("en");
            const last = PAIRS[PAIRS.length - 1];
            const fallback = getAuthText("en").login.welcome;
            renderWithProviders(<LoginPage lang="en" />, { route: "/auth", withVersion: false });
            expect(screen.getByTestId("login-art-headline")).toHaveTextContent(fallback.headline);
            expect(screen.getByTestId("login-art-tagline")).toHaveTextContent(fallback.tagline);
            await waitFor(() => expect(screen.getByTestId("login-art-headline")).toHaveTextContent(last?.headline ?? ""));
            expect(screen.getByTestId("login-art-tagline")).toHaveTextContent(last?.tagline ?? "");
            expect(screen.queryByTestId("login-art-support")).toBeNull();
        });

        it("renders a German pair from the German pool", async () => {
            renderWithProviders(<LoginPage lang="de" />, { route: "/auth", locale: "de", withVersion: false });
            const { PAIRS } = await load("de");
            await waitFor(() => expect(PAIRS.map((pair) => pair.headline)).toContain(screen.getByTestId("login-art-headline").textContent));
            const headline = screen.getByTestId("login-art-headline").textContent;
            expect(PAIRS.find((pair) => pair.headline === headline)?.tagline).toBe(screen.getByTestId("login-art-tagline").textContent);
        });
    });

    it("static: keeps credentials and auth logic out of the server shell", () => {
        const source = readFileSync(PAGE_FILE, "utf8");
        expect(source).not.toMatch(/^\s*["']use client["']/m);
        expect(source).not.toMatch(/\buseAuth\b|\bhttpClient\b|useState[^\n]*password/i);
    });
});
