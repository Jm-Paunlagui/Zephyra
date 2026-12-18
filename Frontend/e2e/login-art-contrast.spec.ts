/**
 * login-art-contrast.spec.ts — the copy laid over the sign-in art panel clears WCAG 4.5:1 on EVERY
 * registered palette, light and dark, at desktop (headline) and mobile (headline banner).
 *
 * Method: hide the copy, screenshot its box, and take the WORST pixel of the artwork behind it against
 * the copy's computed colour. Worst-case over every pixel (not one sample), so a shape drifting under
 * the text would fail.
 *
 * The headline + tagline are a theme-matched per-locale pool picked at random after hydration. The specs force an entry by
 * overriding Math.random before the page loads (test-only; nothing is shipped for it): every palette is
 * checked with the LONGEST English pair (worst case: most pixels covered; the tagline is desktop-only), the default palette with a
 * spread sample, and a layout test proves the headline box and the card keep their size from the shortest to
 * the longest entry of every locale.
 */
import { expect, test, type Page } from "@playwright/test";

import { DEFAULT_PALETTE_ID } from "../src/config/brand";
import { PAIRS as DE } from "../src/features/auth/i18n/headlines/de";
import { PAIRS as EN } from "../src/features/auth/i18n/headlines/en-US";
import { PAIRS as ES } from "../src/features/auth/i18n/headlines/es";
import { PAIRS as FR } from "../src/features/auth/i18n/headlines/fr";
import { PAIRS as IT } from "../src/features/auth/i18n/headlines/it";
import { PALETTES } from "../src/features/personalize/personalize.palettes";
import type { LoginArtPair } from "../src/features/auth/i18n/headlines/types";
import type { Locale } from "../src/i18n/config";
import { L } from "./locale";

const MIN = 4.5;
const THEMES = ["light", "dark"] as const;
const IDS = PALETTES.filter((palette) => palette.colors !== null).map(({ id }) => id);
const VIEWPORTS = [
    { name: "desktop", width: 1440, height: 900, targets: ["login-art-headline", "login-art-tagline"] },
    { name: "mobile", width: 390, height: 844, targets: ["login-art-headline"] },
] as const;

async function stubBackend(page: Page): Promise<void> {
    await page.route(/\/csrf\/(token|refresh)/, (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, token: "e2e-art-token", expiresIn: 3_600_000 }) }));
    await page.route(/\/api\/v1\/(?!csrf\/)/, (route) => route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ status: "error", code: 401, message: "unauthenticated" }) }));
}

/** Worst contrast of `testId`'s colour against the pixels under it, with the copy itself hidden. */
async function worstContrast(page: Page, testId: string): Promise<{ ratio: number; color: string }> {
    const target = page.getByTestId(testId);
    const box = await target.boundingBox();
    if (!box) throw new Error(`${testId} has no box (hidden at this viewport?)`);
    const color = await target.evaluate((el) => getComputedStyle(el).color);
    await target.evaluate((el) => ((el as HTMLElement).style.visibility = "hidden"));
    const png = await page.screenshot({ clip: { x: box.x, y: box.y, width: box.width, height: box.height }, animations: "disabled" });
    await target.evaluate((el) => ((el as HTMLElement).style.visibility = ""));
    const ratio = await page.evaluate(
        async ({ b64, css }) => {
            const image = new Image();
            image.src = `data:image/png;base64,${b64}`;
            await image.decode();
            const canvas = document.createElement("canvas");
            canvas.width = image.width;
            canvas.height = image.height;
            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            if (!ctx) throw new Error("no 2d context");
            ctx.drawImage(image, 0, 0);
            ctx.fillStyle = css;
            ctx.fillRect(0, 0, 1, 1);
            const fg = ctx.getImageData(0, 0, 1, 1).data;
            ctx.clearRect(0, 0, 1, 1);
            ctx.drawImage(image, 0, 0);
            const lin = (v: number) => {
                const c = v / 255;
                return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
            };
            const lum = (r: number, g: number, bl: number) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(bl);
            const lf = lum(fg[0] ?? 0, fg[1] ?? 0, fg[2] ?? 0);
            const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            let worst = Infinity;
            for (let i = 0; i < data.length; i += 4) {
                const lb = lum(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0);
                const r = (Math.max(lf, lb) + 0.05) / (Math.min(lf, lb) + 0.05);
                if (r < worst) worst = r;
            }
            return worst;
        },
        { b64: png.toString("base64"), css: color },
    );
    return { ratio, color };
}

const POOLS: Readonly<Record<Locale, readonly LoginArtPair[]>> = { en: EN, de: DE, es: ES, fr: FR, it: IT };

const size = (pair: LoginArtPair | undefined): number => (pair ? pair.headline.length + pair.tagline.length : 0);

/** Index of the longest (headline + tagline characters; first on ties) and shortest pair of a pool. */
function extremes(pool: readonly LoginArtPair[]): { longest: number; shortest: number } {
    let longest = 0;
    let shortest = 0;
    pool.forEach((pair, i) => {
        if (size(pair) > size(pool[longest])) longest = i;
        if (size(pair) < size(pool[shortest])) shortest = i;
    });
    return { longest, shortest };
}

/** Force the pool pick: Math.random() returns the middle of `index`'s slot, so floor(r * length) === index. */
async function forceHeadline(page: Page, index: number, length: number): Promise<void> {
    await page.addInitScript(
        ({ r }: { r: number }) => {
            Math.random = () => r;
        },
        { r: (index + 0.5) / length },
    );
}

const LONGEST_EN = extremes(EN).longest;
/** ~10 entries spread over the pool, plus both extremes. */
const SAMPLE = [...new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => Math.floor((n * EN.length) / 10)).concat([LONGEST_EN, extremes(EN).shortest]))];

async function setup(page: Page, theme: (typeof THEMES)[number], palette: string, index: number, locale: Locale = "en"): Promise<void> {
    await stubBackend(page);
    await page.emulateMedia({ colorScheme: theme });
    await forceHeadline(page, index, POOLS[locale].length);
    await page.addInitScript(
        ({ mode, pal }: { mode: string; pal: string }) => {
            localStorage.setItem("zephyra-personalize", JSON.stringify({ mode, transparency: true, palette: pal, customColor: null }));
            localStorage.setItem("zephyra-theme", mode);
        },
        { mode: theme, pal: palette },
    );
    await page.goto(L("/auth", locale), { waitUntil: "domcontentloaded" });
    await expect(page.locator('input[name="username"]')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("login-art-headline")).toHaveText(POOLS[locale][index]?.headline ?? "", { timeout: 15_000 });
    await expect(page.getByTestId("login-art-tagline")).toHaveText(POOLS[locale][index]?.tagline ?? "");
    await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important}" });
}

async function checkContrast(page: Page): Promise<void> {
    for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.waitForTimeout(300);
        for (const id of vp.targets) {
            const { ratio, color } = await worstContrast(page, id);
            expect(ratio, `${vp.name} ${id} ${color} on art`).toBeGreaterThanOrEqual(MIN);
        }
    }
}

// Every palette, light + dark, with the longest English entry.
for (const theme of THEMES) {
    for (const palette of IDS) {
        test(`login art copy contrast >= ${MIN}: ${theme} | ${palette} | longest pair`, async ({ page }) => {
            await setup(page, theme, palette, LONGEST_EN);
            await checkContrast(page);
        });
    }
}

// Default palette, light + dark, with a spread of entries (and both extremes).
for (const theme of THEMES) {
    for (const index of SAMPLE) {
        test(`login art copy contrast >= ${MIN}: ${theme} | default palette | pair #${index}`, async ({ page }) => {
            await setup(page, theme, DEFAULT_PALETTE_ID, index);
            await checkContrast(page);
        });
    }
}

// Layout stability: shortest vs longest entry of each locale leaves the headline box and the card the same size.
for (const locale of Object.keys(POOLS) as Locale[]) {
    for (const vp of VIEWPORTS) {
        test(`login art layout is stable across headline lengths: ${locale} | ${vp.name}`, async ({ page }) => {
            const pool = POOLS[locale];
            const { longest, shortest } = extremes(pool);
            const sizes: { headline: { width: number; height: number }; tagline: number; card: { width: number; height: number } }[] = [];
            for (const index of [shortest, longest]) {
                const fresh = await page.context().newPage();
                await fresh.setViewportSize({ width: vp.width, height: vp.height });
                await setup(fresh, "light", DEFAULT_PALETTE_ID, index, locale);
                const headline = fresh.getByTestId("login-art-headline");
                const hb = await headline.boundingBox();
                const tb = vp.name === "desktop" ? await fresh.getByTestId("login-art-tagline").boundingBox() : { height: 0 };
                const cb = await headline.locator("xpath=ancestor::div[contains(@class,'grid')][1]").boundingBox();
                if (!hb || !cb || !tb) throw new Error("headline, tagline or card has no box");
                sizes.push({ headline: { width: hb.width, height: hb.height }, tagline: tb.height, card: { width: cb.width, height: cb.height } });
                await fresh.close();
            }
            expect(sizes[0]?.headline.height, `${locale} ${vp.name} headline height (${pool[shortest]?.headline} vs ${pool[longest]?.headline})`).toBe(sizes[1]?.headline.height);
            expect(sizes[0]?.tagline, `${locale} ${vp.name} tagline height`).toBe(sizes[1]?.tagline);
            expect(sizes[0]?.card.height, `${locale} ${vp.name} card height`).toBe(sizes[1]?.card.height);
        });
    }
}

// Dark mode: the art panel sits on the deeper primary-800 shade (not the loud accent), and the logo mark is flush with the title.
for (const vp of VIEWPORTS) {
    test(`login dark art panel uses primary-800 and the logo mark aligns with the title: ${vp.name}`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await setup(page, "dark", DEFAULT_PALETTE_ID, 0);
        const panelBg = await page.getByTestId("login-art-headline").evaluate((el) => {
            const panel = el.closest("div.relative.flex") as HTMLElement;
            const probe = document.createElement("i");
            probe.style.color = "var(--color-primary-800)";
            document.body.appendChild(probe);
            const expected = getComputedStyle(probe).color;
            probe.remove();
            return { actual: getComputedStyle(panel).backgroundColor, expected };
        });
        expect(panelBg.actual, "dark panel fill").toBe(panelBg.expected);

        // Lockup SVG carries 67/357 of its height as clear space left of the mark; the view offsets it by that amount.
        const offsets = await page.evaluate(() => {
            const form = document.querySelector("form")!;
            const logo = form.parentElement!.querySelector("img")!.getBoundingClientRect();
            const range = document.createRange();
            range.selectNodeContents(document.querySelector("h1")!);
            return { markLeft: logo.left + (67 / 357) * logo.height, titleLeft: range.getClientRects()[0]!.left };
        });
        expect(Math.abs(offsets.markLeft - offsets.titleLeft), `${vp.name} mark vs title left edge`).toBeLessThanOrEqual(1);
    });
}
