import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast.utils";
import AuthService from "@/lib/auth/AuthService";
import { MemoryNavigationProvider } from "@/lib/navigation";
import { changelogApi } from "@/features/support/changelog/changelog.api";
import { useChangelog } from "@/features/support/changelog/changelog.hook";
import changelogText from "@/features/support/changelog/i18n/en-US";

vi.mock("@/contexts/version/VersionContext", () => ({
    useVersion: () => ({ refresh: async () => {} }),
}));

function makeWrapper(entry = "/about/changelog") {
    return function Wrapper({ children }: { children: ReactNode }) {
        return <MemoryNavigationProvider initialEntries={[entry]}>{children}</MemoryNavigationProvider>;
    };
}

function renderChangelog(entry?: string) {
    return renderHook(() => useChangelog(changelogText.hook, changelogText.typeLabels), { wrapper: makeWrapper(entry) });
}

/** Minimal entry — only the fields the date journey reads. */
function entryOn(displayDate: string, id = displayDate) {
    return { id, displayDate, type: "feat", version: "1.0.0", title: id } as never;
}

afterEach(() => vi.restoreAllMocks());

describe("useChangelog localized hook fallbacks", () => {
    it("uses the localized load fallback when neither API error envelope nor exception has a message", async () => {
        vi.spyOn(AuthService, "isAuth").mockResolvedValue(false);
        vi.spyOn(changelogApi, "list").mockRejectedValue({ response: { status: 500, data: {} } });

        const { result } = renderChangelog();

        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(result.current.apiError?.message).toBe(changelogText.hook.loadFailed);
    });

    it("keeps the API message precedence and uses the localized success fallback only for nullish messages", async () => {
        vi.spyOn(AuthService, "isAuth").mockResolvedValue(false);
        const list = vi.spyOn(changelogApi, "list").mockResolvedValue({ data: { data: [] } } as never);
        const create = vi
            .spyOn(changelogApi, "create")
            .mockResolvedValueOnce({ data: { message: "Server created entry." } } as never)
            .mockResolvedValueOnce({ data: { message: "" } } as never)
            .mockResolvedValueOnce({ data: { message: undefined } } as never);
        vi.spyOn(changelogApi.release, "current").mockResolvedValue({ data: { data: null } } as never);
        const success = vi.spyOn(toast, "success").mockImplementation(() => "toast-id");

        const { result } = renderChangelog();
        await waitFor(() => expect(result.current.loading).toBe(false));

        await act(async () => {
            await result.current.handleCreate();
            await result.current.handleCreate();
            await result.current.handleCreate();
        });

        expect(create).toHaveBeenCalledTimes(3);
        expect(list).toHaveBeenCalledTimes(4);
        expect(success).toHaveBeenNthCalledWith(1, "Server created entry.");
        expect(success).toHaveBeenNthCalledWith(2, "");
        expect(success).toHaveBeenNthCalledWith(3, changelogText.hook.createSuccess);
    });
});

describe("useChangelog date journey (selection derived during render)", () => {
    const listWith = (dates: string[]) => vi.spyOn(changelogApi, "list").mockResolvedValue({ data: { data: dates.map((d) => entryOn(d)) } } as never);

    it("selects the newest date once entries land, and null while the list is empty", async () => {
        vi.spyOn(AuthService, "isAuth").mockResolvedValue(false);
        listWith(["2026-01-02", "2026-03-04", "2026-02-03"]);

        const { result } = renderChangelog();
        expect(result.current.selectedDate).toBeNull();
        await waitFor(() => expect(result.current.selectedDate).toBe("2026-03-04"));
        expect(result.current.olderDate).toBe("2026-02-03");
        expect(result.current.newerDate).toBeNull();
    });

    it("prefers a valid ?date= from the URL and falls back to the newest when it does not exist", async () => {
        vi.spyOn(AuthService, "isAuth").mockResolvedValue(false);
        listWith(["2026-01-02", "2026-03-04"]);

        const deepLink = renderChangelog("/about/changelog?date=2026-01-02");
        await waitFor(() => expect(deepLink.result.current.selectedDate).toBe("2026-01-02"));
        deepLink.unmount();

        const bogus = renderChangelog("/about/changelog?date=1999-01-01");
        await waitFor(() => expect(bogus.result.current.selectedDate).toBe("2026-03-04"));
    });

    it("selectDate overrides the default selection and closes the mobile rail", async () => {
        vi.spyOn(AuthService, "isAuth").mockResolvedValue(false);
        listWith(["2026-01-02", "2026-03-04"]);

        const { result } = renderChangelog();
        await waitFor(() => expect(result.current.selectedDate).toBe("2026-03-04"));
        act(() => result.current.selectDate("2026-01-02"));
        expect(result.current.selectedDate).toBe("2026-01-02");
        expect(result.current.navOpen).toBe(false);
        expect(result.current.newerDate).toBe("2026-03-04");
    });

    it("jumps to the date just written once the refetched list contains it (queued jump kept until then)", async () => {
        vi.spyOn(AuthService, "isAuth").mockResolvedValue(false);
        const list = vi.spyOn(changelogApi, "list").mockResolvedValueOnce({ data: { data: [entryOn("2026-03-04")] } } as never);
        vi.spyOn(changelogApi.release, "current").mockResolvedValue({ data: { data: null } } as never);
        vi.spyOn(toast, "success").mockImplementation(() => "toast-id");
        vi.spyOn(changelogApi, "create").mockResolvedValue({ data: { message: "ok" } } as never);

        const { result } = renderChangelog();
        await waitFor(() => expect(result.current.selectedDate).toBe("2026-03-04"));

        list.mockResolvedValue({ data: { data: [entryOn("2026-03-04"), entryOn("2026-01-15")] } } as never);
        act(() => result.current.handleFormChange("displayDate", "2026-01-15"));
        await act(async () => {
            await result.current.handleCreate();
        });

        await waitFor(() => expect(result.current.selectedDate).toBe("2026-01-15"));
    });

    it("falls back to the next available date when the selected date disappears after a refetch", async () => {
        vi.spyOn(AuthService, "isAuth").mockResolvedValue(false);
        const list = vi.spyOn(changelogApi, "list").mockResolvedValueOnce({ data: { data: [entryOn("2026-03-04"), entryOn("2026-01-02")] } } as never);
        vi.spyOn(changelogApi, "create").mockResolvedValue({ data: { message: "ok" } } as never);
        vi.spyOn(changelogApi.release, "current").mockResolvedValue({ data: { data: null } } as never);
        vi.spyOn(toast, "success").mockImplementation(() => "toast-id");

        const { result } = renderChangelog();
        await waitFor(() => expect(result.current.selectedDate).toBe("2026-03-04"));

        // 2026-03-04 vanishes (and the create's own date is also absent) => reconcile to the newest remaining.
        list.mockResolvedValue({ data: { data: [entryOn("2026-01-02")] } } as never);
        await act(async () => {
            await result.current.handleCreate();
        });
        await waitFor(() => expect(result.current.selectedDate).toBe("2026-01-02"));
    });

    it("loads the release state for SUPER_ADMIN and ignores a response that lands after unmount", async () => {
        vi.spyOn(AuthService, "isAuth").mockResolvedValue({ role: "SUPER_ADMIN" } as never);
        listWith([]);
        let resolve!: (v: unknown) => void;
        const current = vi.spyOn(changelogApi.release, "current").mockReturnValue(new Promise((r) => (resolve = r)) as never);

        const { result, unmount } = renderChangelog();
        await waitFor(() => expect(current).toHaveBeenCalledTimes(1));
        expect(result.current.releaseState).toBeNull();
        unmount();
        // Resolving after unmount must not throw or warn (cancelled flag).
        await act(async () => resolve({ data: { data: { version: "1.0.0" } } }));
    });
});
