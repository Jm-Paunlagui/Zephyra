/**
 * @fileoverview CWE-93 / CWE-113 (CRLF / email header injection) through the
 * product name. `APP_NAME` is operator-controlled config, interpolated into the
 * subject of every outbound email (ServerNotificationService,
 * AdminAccessEmailService, BackupEmailService).
 *
 * Where the defence lives: the services do NOT sanitise the name. They hand
 * Nodemailer a plain options object whose `subject` is one string value, and
 * Nodemailer's header encoder replaces CR/LF inside a header value with a space
 * (verified against nodemailer 10.2.1 below). These tests therefore assert two
 * things and invent nothing:
 *   1. What the service hands over: the mail-options object keeps exactly its
 *      fixed key set; a hostile name cannot add `bcc` / `cc` / `headers` / an
 *      extra recipient, and `to` is unchanged.
 *   2. That the real Nodemailer (stream transport, no network) turns those exact
 *      options into a message with one `Subject:` header, no injected `Bcc:`
 *      header, and an envelope that holds only the intended recipient.
 * If Nodemailer ever stopped folding CR/LF, (2) fails and points at the gap.
 */

import nodemailer from "nodemailer";
import type { SendMailOptions } from "nodemailer";

import ServerNotificationService from "../../../src/services/email/ServerNotificationService";
import RecipientResolver from "../../../src/services/email/RecipientResolver";
import AdminAccessEmailService from "../../../src/services/AdminAccessEmailService";
import BackupEmailService from "../../../src/services/BackupEmailService";
import SharedTransporter from "../../../src/services/email/SharedTransporter";
import AdminModel from "../../../src/models/admin.model";
import { logger } from "../../../src/utils/logger";

const HOSTILE = "Acme Portal\r\nBcc: evil@attacker.test\r\nX-Injected: 1";
const MAIL_KEYS = ["attachments", "from", "html", "subject", "text", "to"];
const RCPT = "ops@x.test";

const sendMail = vi.fn<(opts: SendMailOptions) => Promise<unknown>>();
const lastMail = (): SendMailOptions => sendMail.mock.calls[sendMail.mock.calls.length - 1][0];

/** Builds the raw RFC 5322 message with the real Nodemailer, no network. */
async function render(opts: SendMailOptions): Promise<{ header: string; envelopeTo: string[] }> {
    const transport = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: "unix" });
    // Logo attachments are irrelevant to the header block; drop them to keep this fast.
    const info = await transport.sendMail({ ...opts, attachments: [] });
    const raw = String(info.message);
    return { header: raw.slice(0, raw.indexOf("\n\n")), envelopeTo: info.envelope.to };
}

/** Shared assertions for one captured mail. */
async function expectNoInjectedHeader(mail: SendMailOptions): Promise<void> {
    // 1. What the service hands over.
    expect(Object.keys(mail).sort()).toEqual(MAIL_KEYS);
    expect(typeof mail.subject).toBe("string");
    expect(mail.subject).toContain("Acme Portal");
    expect(mail.to).toBe(RCPT);

    // 2. What Nodemailer (the defence) turns it into.
    const { header, envelopeTo } = await render(mail);
    expect(header.match(/^Subject:/gim)).toHaveLength(1);
    expect(header).not.toMatch(/^Bcc:/im);
    expect(header).not.toMatch(/^X-Injected:/im);
    expect(header).not.toMatch(/\r/);
    expect(envelopeTo).toEqual([RCPT]);
}

beforeEach(() => {
    sendMail.mockReset().mockResolvedValue({ messageId: "m" });
    vi.spyOn(SharedTransporter, "getTransporter").mockReturnValue({ sendMail } as never);
    vi.spyOn(SharedTransporter, "getDefaultFrom").mockReturnValue("from@x.test");
    const held: { sendMail: (o: SendMailOptions) => Promise<unknown> } = Reflect.get(ServerNotificationService, "_transporter");
    vi.spyOn(held, "sendMail").mockImplementation((o: SendMailOptions) => sendMail(o));
    for (const lvl of ["info", "warning", "notice"] as const) vi.spyOn(logger, lvl).mockImplementation(() => undefined as never);
    RecipientResolver.invalidate();
    vi.spyOn(AdminModel, "findServerNotifyRecipients").mockResolvedValue([]);
    vi.stubEnv("APP_NAME", HOSTILE);
});

afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    RecipientResolver.invalidate();
});

describe("APP_NAME with CR/LF cannot inject an email header", () => {
    it("ServerNotificationService digest", async () => {
        vi.stubEnv("ENABLE_SERVER_NOTIFICATIONS", "true");
        vi.stubEnv("SERVER_NOTIFY_TO", RCPT);
        await ServerNotificationService.sendChannelDigest("server-system-notification", {
            severity: "WARNING", headline: "h", summary: "s", rows: [],
        });
        expect(sendMail).toHaveBeenCalledTimes(1);
        await expectNoInjectedHeader(lastMail());
    });

    it("AdminAccessEmailService temporary-password mail", async () => {
        await AdminAccessEmailService.sendTemporaryPassword({
            to: RCPT, source: "PROFILE", username: "bob", role: "ADMIN", tempPassword: "Pw1", expiresAt: 1_700_000_000_000, kind: "reset",
        });
        expect(sendMail).toHaveBeenCalledTimes(1);
        await expectNoInjectedHeader(lastMail());
    });

    it("BackupEmailService purge-completed mail", async () => {
        vi.stubEnv("BACKUP_EMAIL_ENABLED", "true");
        vi.spyOn(AdminModel, "findAll").mockResolvedValue([{ ID: 1, ROLE: "ADMIN", EMAIL: RCPT }] as never);
        await BackupEmailService.sendPurgeNotification({ scopeLabel: "S", totalRows: 1, tableCount: 1, adminId: 1, requestId: "r" });
        expect(sendMail).toHaveBeenCalledTimes(1);
        await expectNoInjectedHeader(lastMail());
    });
});
