import { expect, test, type Page, type Route } from "@playwright/test";
import { L } from "./locale";

const APP = "http://localhost:5173";
const ok = <T>(data: T) => ({ status: "success", code: 200, message: "OK", requestId: "e2e", data });
const user = { id: 1, userId: "100001", username: "100001", userLevel: 3, roleSource: "admin", firstName: "E2E", lastName: "User", email: "e2e@example.com", role: "SUPER_ADMIN", requiresPasswordChange: false, permissions: {} };

/** Mocked backend; `logoutStatus` is what POST auth/logout answers. */
async function mock(page: Page, logoutStatus: number) {
    await page.route("**/api/**", async (route: Route) => {
        const req = route.request(); const url = new URL(req.url());
        if (url.origin === APP) return route.continue();
        const cors = { "access-control-allow-origin": APP, "access-control-allow-credentials": "true", "access-control-allow-headers": "content-type, x-client-username, x-csrf-token", "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS" };
        const ep = url.pathname.replace(/^.*\/api\/v1\//, "");
        const reply = (s: number, b: unknown) => route.fulfill({ status: s, headers: cors, contentType: "application/json", body: JSON.stringify(b) });
        if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
        if (ep.startsWith("csrf/token") || ep.startsWith("csrf/refresh")) return reply(200, { success: true, token: "t", expiresIn: 3600000 });
        if (ep === "csrf/status") return reply(200, { success: true, isValid: true });
        if (ep === "auth/me") return reply(200, ok(user));
        if (ep === "auth/logout") return reply(logoutStatus, logoutStatus === 200 ? ok(null) : { status: "error", code: logoutStatus, message: "x" });
        return reply(200, ok([]));
    });
}

/**
 * Regression: the profile menu closed itself in the capture phase of the click, unmounting the
 * "Sign out" item before its own onClick ran, so signing out did nothing.
 */
for (const status of [200, 500]) {
    test(`profile menu "Sign out" calls auth/logout and lands on /auth (server ${status})`, async ({ page }) => {
        await mock(page, status);
        await page.addInitScript(() => {
            if (sessionStorage.getItem("seeded")) return;
            sessionStorage.setItem("seeded", "1");
            localStorage.setItem("user_session", "1");
            localStorage.setItem("user_display", JSON.stringify({ firstName: "E2E", lastName: "User", userId: "100001" }));
            localStorage.setItem("zephyra-layout", "top");
        });
        await page.goto(L("/support/dev-docs"));
        await page.waitForLoadState("networkidle");
        await page.locator("button[aria-haspopup='menu']").first().click();
        const logout = page.waitForRequest((r) => r.method() === "POST" && r.url().includes("/auth/logout"));
        await page.getByRole("menuitem", { name: /sign out/i }).click();
        await logout;
        await expect(page).toHaveURL(/\/en\/auth\/?$/, { timeout: 30_000 });
    });
}
