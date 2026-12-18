import { readFileSync } from "node:fs";
import path from "node:path";

import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import LoginPage from "@/features/auth/Login.page";
import { getAuthText } from "@/features/auth/i18n";
import { ART_THEMES, buildPairs, sharesWords } from "@/features/auth/i18n/headlines/pairing";
import type { ArtTheme, ThemeLines, ThemedLoginArtPair } from "@/features/auth/i18n/headlines/types";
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
        /** Pairs per locale; every pair uses one unique headline and one unique tagline. */
        const MIN_ENTRIES = { en: 500, it: 150, es: 150, fr: 150, de: 150 } as const;
        type Pool = {
            LINES: Readonly<Record<ArtTheme, ThemeLines>>;
            HEADLINES: readonly string[];
            TAGLINES: readonly string[];
            PAIRS: readonly ThemedLoginArtPair[];
            HEADLINE_MAX_CHARS: number;
            TAGLINE_MAX_CHARS: number;
        };
        const POOLS: Record<(typeof LOCALES)[number], () => Promise<Pool>> = {
            en: () => import("@/features/auth/i18n/headlines/en-US"),
            it: () => import("@/features/auth/i18n/headlines/it"),
            es: () => import("@/features/auth/i18n/headlines/es"),
            fr: () => import("@/features/auth/i18n/headlines/fr"),
            de: () => import("@/features/auth/i18n/headlines/de"),
        };
        const GREETING = /^(welcome|willkommen|bienvenid|bienvenue|benvenut|bentornat|content de vous|buenos|bonjour|buongiorno|guten|hello|hi\b|hey|ahoy|ahoi|hola|salut|ciao)/i;
        const LEGACY = new RegExp(["au", "movio"].join("") + "|" + ["cather", "ine"].join(""), "i");
        /** Product, security, privacy and performance promises never belong in a template login tagline. */
        const CLAIMS: Record<(typeof LOCALES)[number], RegExp> = {
            en: /\b(secur\w*|privat\w*|privacy|data|complian\w*|encrypt\w*|safe\w*|trust\w*|fast|reliab\w*|enterprise|dashboards?|tools?|workflows?|features?|automat\w*|inbox|notifications?|accounts?|sessions?|passwords?|guarantee\w*|protect\w*|undo|backups?|files?)\b/i,
            de: /\b(sicher\w*|privat\w*|daten\w*|schnell\w*|zuverlässig\w*|vertrau\w*|geschützt\w*|schutz\w*|werkzeug\w*|konto|sitzung|passwort|funktion\w*|feature\w*|datei\w*|benachricht\w*|automat\w*|garant\w*)\b/i,
            es: /\b(segur\w*|privad\w*|dato\w*|rápid\w*|fiab\w*|fiable|confian\w*|protegid\w*|herramienta\w*|cuenta|sesión|contraseña|archivo\w*|notificacion\w*|automat\w*|garant\w*)\b/i,
            fr: /\b(sécuri\w*|privé\w*|donn[ée]es|rapide\w*|fiable\w*|confian\w*|protég\w*|outils?|votre compte|session|mot de passe|fichier\w*|notification\w*|automat\w*|garant\w*)/i,
            it: /\b(sicur\w*|priva\w*|dati|veloc\w*|rapid\w*|affidab\w*|fidu\w*|protett\w*|strument\w*|account|sessione|password|file|notific\w*|automa\w*|garan\w*)\b/i,
        };

        const load = (locale: (typeof LOCALES)[number]): Promise<Pool> => POOLS[locale]();

        afterEach(() => vi.restoreAllMocks());

        it("meets the minimum size per locale; headlines and taglines are each used once; capped, greeting-free, brand-clean", async () => {
            for (const locale of LOCALES) {
                const { PAIRS, HEADLINE_MAX_CHARS, TAGLINE_MAX_CHARS } = await load(locale);
                expect(PAIRS.length, `${locale} size`).toBeGreaterThanOrEqual(MIN_ENTRIES[locale]);
                expect(new Set(PAIRS.map((pair) => pair.headline.toLowerCase())).size, `${locale} unique headlines`).toBe(PAIRS.length);
                expect(new Set(PAIRS.map((pair) => pair.tagline.toLowerCase())).size, `${locale} each tagline used once`).toBe(PAIRS.length);
                for (const { headline, tagline } of PAIRS) {
                    expect(headline.trim().length, `${locale} empty headline`).toBeGreaterThan(0);
                    expect(tagline.trim().length, `${locale} empty tagline`).toBeGreaterThan(0);
                    expect(headline.length, `${locale} "${headline}" over cap`).toBeLessThanOrEqual(HEADLINE_MAX_CHARS);
                    expect(tagline.length, `${locale} "${tagline}" over cap`).toBeLessThanOrEqual(TAGLINE_MAX_CHARS);
                    expect(headline, `${locale} headline greeting`).not.toMatch(GREETING);
                    expect(tagline, `${locale} tagline greeting`).not.toMatch(GREETING);
                    expect(headline, `${locale} headline brand`).not.toMatch(LEGACY);
                    expect(tagline, `${locale} tagline brand`).not.toMatch(LEGACY);
                    expect(tagline, `${locale} "${tagline}" trailing full stop`).not.toMatch(/\.$/);
                }
            }
        });

        it("every entry carries a theme and every pair is theme-matched (headline and tagline filed under the same theme)", async () => {
            for (const locale of LOCALES) {
                const { PAIRS, LINES } = await load(locale);
                const themes = Object.keys(LINES).sort();
                expect(themes, `${locale} theme set`).toEqual([...ART_THEMES].sort());
                for (const theme of ART_THEMES) {
                    expect(LINES[theme].headlines.length, `${locale} ${theme} headlines`).toBeGreaterThan(0);
                    expect(LINES[theme].taglines.length, `${locale} ${theme} taglines`).toBeGreaterThan(0);
                    expect(PAIRS.some((pair) => pair.theme === theme), `${locale} ${theme} has pairs`).toBe(true);
                }
                for (const [index, pair] of PAIRS.entries()) {
                    expect(ART_THEMES, `${locale} pair ${index} theme`).toContain(pair.theme);
                    if (index === 0) continue; // pinned first-paint pair, checked against the dictionary below
                    expect(LINES[pair.theme].headlines, `${locale} "${pair.headline}" filed under ${pair.theme}`).toContain(pair.headline);
                    expect(LINES[pair.theme].taglines, `${locale} "${pair.tagline}" filed under ${pair.theme}`).toContain(pair.tagline);
                    for (const other of ART_THEMES) {
                        if (other === pair.theme) continue;
                        expect(LINES[other].headlines, `${locale} headline in two themes`).not.toContain(pair.headline);
                        expect(LINES[other].taglines, `${locale} tagline in two themes`).not.toContain(pair.tagline);
                    }
                }
            }
        });

        it("a tagline never repeats a content word of its headline or restates it", async () => {
            for (const locale of LOCALES) {
                const { PAIRS } = await load(locale);
                for (const { headline, tagline } of PAIRS) {
                    expect(sharesWords(headline, tagline), `${locale} "${headline}" / "${tagline}" repeat a word`).toBe(false);
                    expect(tagline.toLowerCase(), `${locale} repeats headline`).not.toContain(headline.replace(/[.!?]$/, "").toLowerCase());
                    // independent of the builder's stemming: no identical long word either
                    const long = (text: string): string[] => (text.toLowerCase().match(/\p{L}{6,}/gu) ?? []);
                    const used = new Set(long(headline));
                    for (const word of long(tagline)) expect(used.has(word), `${locale} "${headline}" / "${tagline}" share "${word}"`).toBe(false);
                }
            }
        });

        it("pairs are built deterministically from the authored lines", async () => {
            for (const locale of LOCALES) {
                const { PAIRS, LINES } = await load(locale);
                const first = PAIRS[0];
                if (!first) throw new Error(`${locale} has no pairs`);
                expect(buildPairs(LINES, first), `${locale} rebuild`).toEqual(PAIRS);
                const [ownHead, ownTag] = [new Set(Object.values(LINES).flatMap((t) => t.headlines)), new Set(Object.values(LINES).flatMap((t) => t.taglines))];
                // nothing authored is left unpaired: unmatched lines are dropped when the data is generated
                expect(ownHead.size + 1, `${locale} headlines all paired`).toBe(PAIRS.length);
                expect(ownTag.size + 1, `${locale} taglines all paired`).toBe(PAIRS.length);
            }
        });

        it("taglines are mood lines: no feature, security, privacy or performance claims, no trailing full stop", async () => {
            for (const locale of LOCALES) {
                const { TAGLINES, HEADLINES } = await load(locale);
                expect(new Set(TAGLINES.map((tagline) => tagline.toLowerCase())).size, `${locale} unique taglines`).toBe(TAGLINES.length);
                expect(new Set(HEADLINES.map((headline) => headline.toLowerCase())).size, `${locale} unique headlines`).toBe(HEADLINES.length);
                for (const tagline of TAGLINES) {
                    expect(tagline, `${locale} "${tagline}" is a claim`).not.toMatch(CLAIMS[locale]);
                    expect(tagline, `${locale} trailing full stop`).not.toMatch(/\.$/);
                }
            }
        });

        it("English caps are 30 (headline) and 70 (tagline) characters", async () => {
            const { HEADLINE_MAX_CHARS, TAGLINE_MAX_CHARS } = await load("en");
            expect(HEADLINE_MAX_CHARS).toBe(30);
            expect(TAGLINE_MAX_CHARS).toBe(70);
        });

        it("dictionary fallback pair is pair [0] of its pool, and a theme-matched pair", async () => {
            for (const locale of LOCALES) {
                const { PAIRS } = await load(locale);
                const { headline, tagline } = getAuthText(locale).login.welcome;
                expect({ headline, tagline }, locale).toEqual({ headline: PAIRS[0]?.headline, tagline: PAIRS[0]?.tagline });
                expect(PAIRS[0]?.theme, `${locale} first pair theme`).toBe("breeze");
                expect(sharesWords(headline, tagline), `${locale} first pair repeats a word`).toBe(false);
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
