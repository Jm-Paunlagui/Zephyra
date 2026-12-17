/**
 * @fileoverview Proves a custom product name (`APP_NAME`) reaches the two
 * lifecycle consumers of `getProductName()`:
 *   - StartupNotifier: the "Server started" summary line
 *     (`<name> backend <version> is running ...`)
 *   - ConsoleManager: the banner subtitle (`<name> Backend Server`) and the
 *     process title
 *
 * Modules are imported statically; `APP_NAME` is stubbed inside each test, after
 * import, so a load-time read would fail. The ASCII-art wordmark above the
 * subtitle is fixed art and is deliberately not asserted.
 */

import StartupNotifier from "../../../../src/utils/lifecycle/StartupNotifier";
import { ConsoleManager } from "../../../../src/utils/consoleManager";
import { SERVER_RUN_MARKER } from "../../../../src/constants/serverRunMarker";
import { logger } from "../../../../src/utils/logger";

const NAME = "Acme Portal";
const NAME_2 = "Beta Desk";
const { VERDICTS } = SERVER_RUN_MARKER;
const NOW = 100_000_000;
const current = { pid: 2, version: "9.9", bootedAtMs: NOW };
const previous = { schema: 1, state: "STOPPED", pid: 1, stopReason: "EXIT" } as never;

afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
});

// ─────────────────────────────────────────────────────────────────────────────
// StartupNotifier
// ─────────────────────────────────────────────────────────────────────────────

describe("StartupNotifier summary honours APP_NAME at call time", () => {
    type Payload = { summary: string };
    function build() {
        const notifyLifecycleNow = vi.fn(async (_p: Payload) => ({ sent: true }));
        const n = new StartupNotifier({
            alertNotifier: { notifyLifecycleNow } as never,
            logger: { warning: vi.fn(), info: vi.fn() },
            tzOffsetMinutes: () => 0,
        });
        const announce = () => n.announce({ verdict: VERDICTS.CLEAN, previous, current, lastStartNoticeAt: null, nowMs: NOW });
        const summaries = () => notifyLifecycleNow.mock.calls.map((c) => c[0].summary);
        return { announce, summaries };
    }

    it("starts the started-notice summary with the override", async () => {
        vi.stubEnv("APP_NAME", NAME);
        const { announce, summaries } = build();
        await announce();
        expect(summaries()).toHaveLength(1);
        expect(summaries()[0].startsWith(`${NAME} backend 9.9 is running (PID 2,`)).toBe(true);
    });

    it("follows a change of APP_NAME between two boots (no caching)", async () => {
        const { announce, summaries } = build();
        vi.stubEnv("APP_NAME", NAME);
        await announce();
        vi.stubEnv("APP_NAME", NAME_2);
        await announce();
        expect(summaries().map((s) => s.split(" backend ")[0])).toEqual([NAME, NAME_2]);
    });

    it("falls back to Zephyra when APP_NAME is unset", async () => {
        vi.stubEnv("APP_NAME", undefined);
        const { announce, summaries } = build();
        await announce();
        expect(summaries()[0].startsWith("Zephyra backend 9.9 is running")).toBe(true);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// ConsoleManager
// ─────────────────────────────────────────────────────────────────────────────

describe("ConsoleManager honours APP_NAME at call time", () => {
    const origTitle = process.title;
    let consoleLog: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
        consoleLog = vi.spyOn(console, "log").mockImplementation(() => undefined);
        for (const lvl of ["notice", "warning"] as const) vi.spyOn(logger, lvl).mockImplementation(() => undefined as never);
    });
    afterEach(() => {
        process.title = origTitle;
    });

    /** Trimmed banner lines that name the backend server. */
    const subtitles = (): string[] =>
        consoleLog.mock.calls
            .map((c) => String(c[0]).trim())
            .filter((line) => line.endsWith("Backend Server"));

    it("prints the override in the banner subtitle", () => {
        vi.stubEnv("APP_NAME", NAME);
        new ConsoleManager().displayAsciiArt();
        expect(subtitles()).toEqual([`${NAME} Backend Server`]);
    });

    it("follows a change of APP_NAME between two banners (no caching)", () => {
        const m = new ConsoleManager();
        vi.stubEnv("APP_NAME", NAME);
        m.displayAsciiArt();
        vi.stubEnv("APP_NAME", NAME_2);
        m.displayAsciiArt();
        expect(subtitles()).toEqual([`${NAME} Backend Server`, `${NAME_2} Backend Server`]);
    });

    it("falls back to 'Zephyra Backend Server' when APP_NAME is unset", () => {
        vi.stubEnv("APP_NAME", undefined);
        new ConsoleManager().displayAsciiArt();
        expect(subtitles()).toEqual(["Zephyra Backend Server"]);
    });

    it("sets the process title as '<product name> Backend Server' for override and default alike", () => {
        // Contract: the title always carries the " Backend Server" suffix,
        // matching the banner subtitle (consoleManager.ts setProcessTitle).
        const m = new ConsoleManager();
        vi.stubEnv("APP_NAME", NAME);
        m.setProcessTitle();
        expect(process.title).toBe(`${NAME} Backend Server`);
        vi.stubEnv("APP_NAME", undefined);
        m.setProcessTitle();
        expect(process.title).toBe("Zephyra Backend Server");
    });
});
