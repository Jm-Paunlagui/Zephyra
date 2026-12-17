/**
 * @fileoverview Proves a custom product name (`APP_NAME`) reaches every email
 * consumer of `getProductName()` (src/constants/brand.ts):
 *   - ServerNotificationService: subject `[<name>][<SEVERITY>] <channel>: <headline>`
 *     and the first line of the plain-text body
 *   - AdminAccessEmailService: subject, headline, intro, sign-in label, steps,
 *     safety note and the plain-text footer (both `reset` and `granted`)
 *   - BackupEmailService: purge-completed subject and plain-text first line
 *
 * Every service module is imported statically at the top of this file, and
 * `APP_NAME` is stubbed INSIDE each test, i.e. after import. A service that read
 * the name once at module load (the pre-rebrand behaviour of AdminAccessEmailService
 * and BackupEmailService) would keep the value seen at import time and fail here.
 * Tests that switch the name twice in one case also catch a memoise-on-first-call
 * regression.
 *
 * HTML scope: the logo alt text and the footer ("<name> · Monitoring",
 * "Automated message from <name> Monitoring") of each service's template take
 * `{{productName}}` (see the "HTML templates" block at the bottom).
 */

import type { SendMailOptions } from "nodemailer";

import ServerNotificationService from "../../../../src/services/email/ServerNotificationService";
import RecipientResolver from "../../../../src/services/email/RecipientResolver";
import AdminAccessEmailService from "../../../../src/services/AdminAccessEmailService";
import BackupEmailService from "../../../../src/services/BackupEmailService";
import SharedTransporter from "../../../../src/services/email/SharedTransporter";
import AdminModel from "../../../../src/models/admin.model";
import { logger } from "../../../../src/utils/logger";

const NAME = "Acme Portal";
const NAME_2 = "Beta Desk";

/** Captures the options each service hands to the (mocked) transporter. */
const sendMail = vi.fn<(opts: SendMailOptions) => Promise<unknown>>();
const lastMail = (): SendMailOptions => sendMail.mock.calls[sendMail.mock.calls.length - 1][0];
const firstLine = (text: SendMailOptions["text"]): string => String(text).split("\n")[0];

beforeEach(() => {
    sendMail.mockReset().mockResolvedValue({ messageId: "m" });
    // AdminAccess / Backup fetch the transporter per send.
    vi.spyOn(SharedTransporter, "getTransporter").mockReturnValue({ sendMail } as never);
    vi.spyOn(SharedTransporter, "getDefaultFrom").mockReturnValue("from@x.test");
    // ServerNotificationService holds the singleton it got at construction:
    // replace sendMail on that same object (serverNotification.test.ts precedent).
    const held: { sendMail: (o: SendMailOptions) => Promise<unknown> } = Reflect.get(ServerNotificationService, "_transporter");
    vi.spyOn(held, "sendMail").mockImplementation((o: SendMailOptions) => sendMail(o));
    for (const lvl of ["info", "warning", "notice"] as const) vi.spyOn(logger, lvl).mockImplementation(() => undefined as never);
    RecipientResolver.invalidate();
    vi.spyOn(AdminModel, "findServerNotifyRecipients").mockResolvedValue([]);
});

afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    RecipientResolver.invalidate();
});

// ─────────────────────────────────────────────────────────────────────────────
// ServerNotificationService
// ─────────────────────────────────────────────────────────────────────────────

describe("ServerNotificationService honours APP_NAME at call time", () => {
    const CHANNEL = "server-dependencies-notification";
    const HEADLINE = 'Oracle pool "appDb" unhealthy';
    const send = () =>
        ServerNotificationService.sendChannelDigest(CHANNEL, { severity: "CRITICAL", headline: HEADLINE, summary: "s", rows: [] });

    beforeEach(() => {
        vi.stubEnv("ENABLE_SERVER_NOTIFICATIONS", "true");
        vi.stubEnv("SERVER_NOTIFY_TO", "ops@x.test");
    });

    it("puts the override in the subject and the plain-text first line", async () => {
        vi.stubEnv("APP_NAME", NAME);
        const res = await send();
        expect(res.sent).toBe(true);
        const mail = lastMail();
        expect(mail.subject).toBe(`[${NAME}][CRITICAL] ${CHANNEL}: ${HEADLINE}`);
        expect(firstLine(mail.text)).toBe(`[${NAME}] ${HEADLINE}`);
    });

    it("follows a change of APP_NAME between two sends (no caching)", async () => {
        vi.stubEnv("APP_NAME", NAME);
        await send();
        vi.stubEnv("APP_NAME", NAME_2);
        await send();
        expect(sendMail.mock.calls.map((c) => c[0].subject)).toEqual([
            `[${NAME}][CRITICAL] ${CHANNEL}: ${HEADLINE}`,
            `[${NAME_2}][CRITICAL] ${CHANNEL}: ${HEADLINE}`,
        ]);
    });

    it("falls back to Zephyra when APP_NAME is unset or empty", async () => {
        vi.stubEnv("APP_NAME", undefined);
        await send();
        vi.stubEnv("APP_NAME", "");
        await send();
        for (const [mail] of sendMail.mock.calls) {
            expect(mail.subject).toBe(`[Zephyra][CRITICAL] ${CHANNEL}: ${HEADLINE}`);
            expect(firstLine(mail.text)).toBe(`[Zephyra] ${HEADLINE}`);
        }
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// AdminAccessEmailService (moved from a load-time to a call-time read)
// ─────────────────────────────────────────────────────────────────────────────

describe("AdminAccessEmailService honours APP_NAME at call time", () => {
    const base = { to: "bob@x.test", source: "PROFILE" as const, username: "bob", role: "ADMIN", tempPassword: "Pw1", expiresAt: 1_700_000_000_000 };
    const footer = (name: string) => `Automated message from ${name}. Do not reply to this email.`;

    beforeEach(() => {
        // No sign-in URL, so the label takes the branded fallback.
        vi.stubEnv("FRONTEND_BASE_URL", undefined);
    });

    it("reset: subject, headline, sign-in label, steps, safety note and plain-text footer carry the override", async () => {
        vi.stubEnv("APP_NAME", NAME);
        expect(await AdminAccessEmailService.sendTemporaryPassword({ ...base, kind: "reset" })).toEqual({ delivered: true });
        const mail = lastMail();
        expect(mail.subject).toBe(`[${NAME}] Your password was reset`);
        const lines = String(mail.text).split("\n");
        expect(lines[0]).toBe(`Your ${NAME} password was reset`);
        expect(lines).toContain(`Sign in at the ${NAME} sign-in page.`);
        expect(String(mail.text)).toContain(`until you do, nothing else in ${NAME} is available.`);
        expect(String(mail.text)).toContain(`tell your ${NAME} administrator.`);
        expect(lines[lines.length - 1]).toBe(footer(NAME));
    });

    it("granted: subject, headline and intro carry the override", async () => {
        vi.stubEnv("APP_NAME", NAME);
        await AdminAccessEmailService.sendTemporaryPassword({ ...base, kind: "granted" });
        const mail = lastMail();
        expect(mail.subject).toBe(`[${NAME}] Your access and temporary password`);
        const lines = String(mail.text).split("\n");
        expect(lines[0]).toBe(`You now have access to ${NAME}`);
        expect(lines[2]).toBe(`An administrator granted account bob the Admin role in ${NAME}.`);
        expect(lines[lines.length - 1]).toBe(footer(NAME));
    });

    it("every branded var built by _buildVars follows a change of APP_NAME (no caching)", () => {
        const args = { username: "bob", role: "ADMIN", tempPassword: "Pw1", expiresAt: 1_700_000_000_000, kind: "reset" as const };
        vi.stubEnv("APP_NAME", NAME);
        const a = AdminAccessEmailService._buildVars(args);
        vi.stubEnv("APP_NAME", NAME_2);
        const b = AdminAccessEmailService._buildVars(args);
        for (const key of ["subject", "headline", "signInLabel", "steps", "safetyNote"] as const) {
            expect(a[key]).toContain(NAME);
            expect(b[key]).toContain(NAME_2);
            expect(b[key]).not.toContain(NAME);
        }
        // The plain-text footer is built by _buildPlainText, not stored in vars.
        expect(AdminAccessEmailService._buildPlainText(b).endsWith(footer(NAME_2))).toBe(true);
    });

    it("falls back to Zephyra when APP_NAME is unset", async () => {
        vi.stubEnv("APP_NAME", undefined);
        await AdminAccessEmailService.sendTemporaryPassword({ ...base, kind: "reset" });
        const mail = lastMail();
        expect(mail.subject).toBe("[Zephyra] Your password was reset");
        const lines = String(mail.text).split("\n");
        expect(lines[0]).toBe("Your Zephyra password was reset");
        expect(lines[lines.length - 1]).toBe(footer("Zephyra"));
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// BackupEmailService (moved from a load-time to a call-time read)
// ─────────────────────────────────────────────────────────────────────────────

describe("BackupEmailService honours APP_NAME at call time", () => {
    const args = { scopeLabel: "Everything", totalRows: 12, tableCount: 3, adminId: 1, requestId: "req-1" };
    const subjectFor = (name: string) => `[${name}] Data purge completed — 3 table(s), 12 row(s) deleted`;

    beforeEach(() => {
        vi.stubEnv("BACKUP_EMAIL_ENABLED", "true");
        vi.spyOn(AdminModel, "findAll").mockResolvedValue([{ ID: 1, ROLE: "ADMIN", EMAIL: "a@x.test" }] as never);
    });

    it("puts the override in the purge-completed subject and the plain-text first line", async () => {
        vi.stubEnv("APP_NAME", NAME);
        expect(await BackupEmailService.sendPurgeNotification(args)).toEqual({ sent: true, recipientCount: 1 });
        const mail = lastMail();
        expect(mail.subject).toBe(subjectFor(NAME));
        expect(firstLine(mail.text)).toBe(subjectFor(NAME));
    });

    it("follows a change of APP_NAME between two sends (no caching)", async () => {
        vi.stubEnv("APP_NAME", NAME);
        await BackupEmailService.sendPurgeNotification(args);
        vi.stubEnv("APP_NAME", NAME_2);
        await BackupEmailService.sendPurgeNotification(args);
        expect(sendMail.mock.calls.map((c) => c[0].subject)).toEqual([subjectFor(NAME), subjectFor(NAME_2)]);
        expect(sendMail.mock.calls.map((c) => firstLine(c[0].text))).toEqual([subjectFor(NAME), subjectFor(NAME_2)]);
    });

    it("falls back to Zephyra when APP_NAME is unset", async () => {
        vi.stubEnv("APP_NAME", undefined);
        await BackupEmailService.sendPurgeNotification(args);
        const mail = lastMail();
        expect(mail.subject).toBe(subjectFor("Zephyra"));
        expect(firstLine(mail.text)).toBe(subjectFor("Zephyra"));
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// HTML templates: logo alt + footer follow APP_NAME (and are escaped)
// ─────────────────────────────────────────────────────────────────────────────

describe("HTML templates honour APP_NAME at call time", () => {
    const html = (): string => String(lastMail().html);
    const altOf = (name: string) => `alt="${name}"`;
    const wordmarkOf = (name: string) => `>${name} &nbsp;<span`;
    const autoOf = (name: string) => `Automated message from ${name} Monitoring.`;
    const expectBranded = (h: string, name: string) => {
        expect(h).toContain(altOf(name));
        expect(h).toContain(wordmarkOf(name));
        expect(h).toContain(autoOf(name));
        expect(h).not.toContain("{{productName}}");
    };

    const sendServer = () =>
        ServerNotificationService.sendChannelDigest("server-dependencies-notification", {
            severity: "CRITICAL",
            headline: "h",
            summary: "s",
            rows: [],
        });
    const sendAdmin = () =>
        AdminAccessEmailService.sendTemporaryPassword({
            to: "bob@x.test",
            source: "PROFILE",
            username: "bob",
            role: "ADMIN",
            tempPassword: "Pw1",
            expiresAt: 1_700_000_000_000,
            kind: "reset",
        });
    const sendBackup = () =>
        BackupEmailService.sendPurgeNotification({ scopeLabel: "Everything", totalRows: 12, tableCount: 3, adminId: 1, requestId: "r" });

    beforeEach(() => {
        vi.stubEnv("ENABLE_SERVER_NOTIFICATIONS", "true");
        vi.stubEnv("SERVER_NOTIFY_TO", "ops@x.test");
        vi.stubEnv("BACKUP_EMAIL_ENABLED", "true");
        vi.spyOn(AdminModel, "findAll").mockResolvedValue([{ ID: 1, ROLE: "ADMIN", EMAIL: "a@x.test" }] as never);
    });

    const cases: Array<[string, () => Promise<unknown>]> = [
        ["ServerNotificationService", sendServer],
        ["AdminAccessEmailService", sendAdmin],
        ["BackupEmailService", sendBackup],
    ];

    it.each(cases)("%s: override reaches logo alt and footer", async (_n, send) => {
        vi.stubEnv("APP_NAME", NAME);
        await send();
        expectBranded(html(), NAME);
        expect(html()).not.toContain("Zephyra");
    });

    it.each(cases)("%s: follows a change of APP_NAME (no caching)", async (_n, send) => {
        vi.stubEnv("APP_NAME", NAME);
        await send();
        vi.stubEnv("APP_NAME", NAME_2);
        await send();
        expectBranded(String(sendMail.mock.calls[0][0].html), NAME);
        expectBranded(String(sendMail.mock.calls[1][0].html), NAME_2);
    });

    it.each(cases)("%s: default output keeps the Zephyra wordmark when APP_NAME is unset", async (_n, send) => {
        vi.stubEnv("APP_NAME", undefined);
        await send();
        expectBranded(html(), "Zephyra");
    });

    it.each(cases)("%s: HTML-escapes the product name", async (_n, send) => {
        vi.stubEnv("APP_NAME", 'A"><script>x</script>');
        await send();
        const h = html();
        expect(h).not.toContain("<script>x</script>");
        expect(h).toContain('alt="A&quot;&gt;&lt;script&gt;x&lt;/script&gt;"');
    });

    it("BackupEmailService: HTML <title> carries the product name like the subject", async () => {
        vi.stubEnv("APP_NAME", NAME);
        await sendBackup();
        expect(html()).toContain(`<title>[${NAME}] Data purge completed`);
    });
});
