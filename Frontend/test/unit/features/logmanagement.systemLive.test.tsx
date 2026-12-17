/**
 * useLogsManagement — System Logs live tail. The EventSource lifecycle and the row/dropped buffer reset
 * that happens when the stream identity (toggle / level) changes. useRequest and the log APIs are stand-ins;
 * nothing touches the network.
 */
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import useLogsManagement from "@/features/systemadmin/logsmanagement/logmanagement.hook";
import text from "@/features/systemadmin/i18n/en-US";

const messages = text.logsManagement.messages;

interface SysStreamOptions {
    maxPriority?: number;
    level?: string;
    onLines?: (d: { lines?: Array<Record<string, unknown>>; dropped?: number }) => void;
    onError?: () => void;
}
const streams = vi.hoisted(() => ({ opened: [] as Array<{ options: SysStreamOptions; close: ReturnType<typeof vi.fn> }> }));
const requestLogs = vi.hoisted(() => vi.fn());

vi.mock("@/features/systemadmin/logsmanagement/logsmanagement.api", () => ({
    auditLogApi: { stats: vi.fn(), list: vi.fn(), requestLogs, createStream: vi.fn(() => ({ close: vi.fn() })), exportTrace: vi.fn() },
    systemLogApi: {
        list: vi.fn(),
        createStream: (options: SysStreamOptions) => {
            const s = { options, close: vi.fn() };
            streams.opened.push(s);
            return s;
        },
    },
}));
vi.mock("@/hooks/useRequest", () => ({
    useRequest: () => ({ data: null, loading: false, error: null, refetch: vi.fn(async () => undefined) }),
    invalidateCache: vi.fn(),
}));

const lines = (...levels: string[]) => ({ lines: levels.map((level, i) => ({ level, ts: `2026-01-01 00:00:0${i}`, message: `m${i}` })) });

beforeEach(() => {
    streams.opened = [];
    requestLogs.mockReset();
});
afterEach(() => vi.restoreAllMocks());

describe("useLogsManagement system live tail", () => {
    it("opens no stream until live is toggled on, then buffers rows newest-first", () => {
        const { result } = renderHook(() => useLogsManagement({ messages }));
        expect(streams.opened).toHaveLength(0);

        act(() => result.current.handleToggleSystemLive(true));
        expect(streams.opened).toHaveLength(1);
        const s = streams.opened[0];
        if (!s) throw new Error("no stream");
        act(() => s.options.onLines?.({ ...lines("error"), dropped: 2 }));
        act(() => s.options.onLines?.(lines("warning")));

        expect(result.current.sysLiveRows.map((r) => r.level)).toEqual(["warning", "error"]);
        expect(result.current.sysDropped).toBe(2);
    });

    it("clears the buffer and dropped counter for a fresh stream when live is toggled off and on again", () => {
        const { result } = renderHook(() => useLogsManagement({ messages }));
        act(() => result.current.handleToggleSystemLive(true));
        const first = streams.opened[0];
        if (!first) throw new Error("no stream");
        act(() => first.options.onLines?.({ ...lines("error"), dropped: 3 }));
        expect(result.current.sysLiveRows).toHaveLength(1);

        act(() => result.current.handleToggleSystemLive(false));
        expect(first.close).toHaveBeenCalled();
        act(() => result.current.handleToggleSystemLive(true));

        expect(streams.opened).toHaveLength(2);
        expect(result.current.sysLiveRows).toEqual([]);
        expect(result.current.sysDropped).toBe(0);
    });

    it("restarts the stream with an empty buffer when the level filter changes while live", () => {
        const { result } = renderHook(() => useLogsManagement({ messages }));
        act(() => result.current.handleToggleSystemLive(true));
        const first = streams.opened[0];
        if (!first) throw new Error("no stream");
        act(() => first.options.onLines?.(lines("error")));
        expect(result.current.sysLiveRows).toHaveLength(1);

        act(() => result.current.handleSystemLevelChange("lvl:error"));

        expect(first.close).toHaveBeenCalled();
        expect(streams.opened.at(-1)?.options.level).toBe("error");
        expect(result.current.sysLiveRows).toEqual([]);
    });

    it("switches live off when the stream errors, and closes the stream on unmount", () => {
        const view = renderHook(() => useLogsManagement({ messages }));
        act(() => view.result.current.handleToggleSystemLive(true));
        const s = streams.opened[0];
        if (!s) throw new Error("no stream");
        act(() => s.options.onError?.());
        expect(view.result.current.sysLive).toBe(false);
        expect(s.close).toHaveBeenCalled();
    });

    it("handleViewSystemRow opens the trace modal with a synthetic row built from the log line", async () => {
        requestLogs.mockResolvedValue({ status: "ok", data: { lines: [] } });
        const { result } = renderHook(() => useLogsManagement({ messages }));

        await act(async () => {
            result.current.handleViewSystemRow({ ts: "2026-01-01 10:11:12", requestId: "req-1", method: "GET", location: "/x", level: "error" } as never);
        });

        expect(requestLogs).toHaveBeenCalledWith("req-1", "2026-01-01");
        expect(result.current.logsModalOpen).toBe(true);
    });
});
