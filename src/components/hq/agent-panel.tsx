"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  startTransition,
} from "react";
import type { ChatMessage, ChatThread } from "@/lib/hq-chat-types";
import { cn } from "@/lib/utils";

type ThreadPayload = {
  thread: ChatThread;
  path: string;
  root: string;
  live: boolean;
  exists: boolean;
  waiting?: boolean;
  pending?: { items?: unknown[] };
};

export function AgentPanel() {
  const [thread, setThread] = useState<ChatThread | null>(null);
  const [meta, setMeta] = useState<{
    path: string;
    root: string;
    live: boolean;
  } | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [hqPending, setHqPending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const applyPayload = useEffectEvent((data: ThreadPayload) => {
    setThread(data.thread);
    setMeta({ path: data.path, root: data.root, live: data.live });
    setHqPending(
      Boolean(data.waiting) ||
        (Array.isArray(data.pending?.items) && data.pending.items.length > 0),
    );
    setStatus("ready");
    setError(null);
  });

  const loadThread = useCallback(async (silent = false) => {
    if (!silent) setStatus((s) => (s === "ready" ? s : "loading"));
    try {
      const res = await fetch("/api/hq-chat", { cache: "no-store" });
      const data = (await res.json()) as ThreadPayload & {
        error?: string;
        detail?: string;
      };
      if (!res.ok) {
        throw new Error(data.detail || data.error || `HTTP ${res.status}`);
      }
      startTransition(() => {
        applyPayload(data);
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void loadThread(false);
    const id = window.setInterval(() => {
      void loadThread(true);
    }, 1500);
    return () => window.clearInterval(id);
  }, [loadThread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [thread?.messages.length]);

  const send = async () => {
    const content = draft.trim();
    if (!content || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/hq-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = (await res.json()) as {
        thread?: ChatThread;
        error?: string;
        detail?: string;
        path?: string;
        root?: string;
        waiting?: boolean;
        pending?: { items?: unknown[] };
      };
      if (!res.ok || !data.thread) {
        throw new Error(data.detail || data.error || `HTTP ${res.status}`);
      }
      setDraft("");
      setThread(data.thread);
      setHqPending(
        Boolean(data.waiting) ||
          (Array.isArray(data.pending?.items) &&
            data.pending.items.length > 0),
      );
      if (data.path && data.root) {
        setMeta((m) => ({
          path: data.path!,
          root: data.root!,
          live: m?.live ?? true,
        }));
      }
      setStatus("ready");
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
    } finally {
      setSending(false);
    }
  };

  const lastIsUser =
    Boolean(thread) &&
    thread!.messages.length > 0 &&
    thread!.messages[thread!.messages.length - 1]?.role === "user";
  const waitingForHq = lastIsUser || hqPending;

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col">
      <header className="shrink-0 border-b border-[var(--hq-line)] px-4 py-3 sm:px-6">
        <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--hq-brass)]">
          HQ chat
        </p>
        <h1 className="mt-0.5 font-[family-name:var(--font-hq-display)] text-xl text-[var(--hq-cream)]">
          Agent
        </h1>
        <p className="mt-1 text-xs text-[var(--hq-muted)]">
          Pipe to HQ — not a local model. Messages persist in the vault (
          <span className="text-[var(--hq-fog)]">hq-chat/thread.json</span>
          ).
          {meta?.live ? " · live vault" : meta ? " · mirror/seed" : ""}
        </p>
      </header>

      <div
        ref={listRef}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6"
      >
        {status === "loading" && !thread && (
          <p className="py-10 text-center text-sm text-[var(--hq-muted)]">
            Loading thread…
          </p>
        )}

        {status === "error" && !thread && (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <p className="text-[var(--hq-warn)]">Could not load chat</p>
            <p className="max-w-md text-sm text-[var(--hq-muted)]">{error}</p>
            <button
              type="button"
              onClick={() => void loadThread(false)}
              className="mt-2 rounded border border-[var(--hq-line)] px-3 py-1.5 text-xs text-[var(--hq-fog)] hover:border-[var(--hq-brass)] hover:text-[var(--hq-cream)]"
            >
              Retry
            </button>
          </div>
        )}

        {thread && thread.messages.length === 0 && status !== "error" && (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <p className="text-sm text-[var(--hq-fog)]">No messages yet</p>
            <p className="max-w-sm text-xs text-[var(--hq-muted)]">
              Write to HQ below. HQ reads{" "}
              <span className="text-[var(--hq-fog)]">hq-chat/</span> on this PC
              and can append replies via{" "}
              <span className="text-[var(--hq-fog)]">POST /api/hq-chat/reply</span>.
            </p>
          </div>
        )}

        {thread && thread.messages.length > 0 && (
          <ul className="space-y-3 pb-2">
            {thread.messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
          </ul>
        )}

        {waitingForHq && (
          <p className="mt-2 text-xs text-[var(--hq-muted)]">
            {lastIsUser ? "Waiting for HQ…" : "HQ processing…"}
          </p>
        )}

        {error && thread && (
          <p className="mt-3 text-xs text-[var(--hq-warn)]">{error}</p>
        )}

        <div ref={bottomRef} />
      </div>

      <form
        className="shrink-0 border-t border-[var(--hq-line)] px-4 py-3 sm:px-6"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <label htmlFor="hq-chat-input" className="sr-only">
          Message to HQ
        </label>
        <textarea
          id="hq-chat-input"
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          placeholder="Message HQ… (Enter to send, Shift+Enter for newline)"
          disabled={sending || status === "loading"}
          className="w-full resize-none rounded border border-[var(--hq-line)] bg-[var(--hq-panel)]/80 px-3 py-2 text-sm text-[var(--hq-cream)] placeholder:text-[var(--hq-muted)] focus:border-[var(--hq-brass)] focus:outline-none disabled:opacity-60"
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="truncate text-[10px] text-[var(--hq-muted)]">
            {meta?.path ? meta.path : "thread path unresolved"}
          </p>
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className={cn(
              "rounded border px-3 py-1.5 text-xs transition-colors",
              draft.trim() && !sending
                ? "border-[var(--hq-brass)]/50 bg-[var(--hq-brass)]/15 text-[var(--hq-brass)] hover:bg-[var(--hq-brass)]/25"
                : "border-[var(--hq-line)] text-[var(--hq-muted)]",
            )}
          >
            {sending ? "Sending…" : "Send"}
          </button>
        </div>
      </form>
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  const isSystem = message.role === "system";
  const label = isUser ? "You" : isSystem ? "System" : "HQ";
  const time = formatTime(message.createdAt);

  return (
    <li
      className={cn(
        "flex flex-col gap-0.5",
        isUser ? "items-end" : "items-start",
      )}
    >
      <div className="flex items-baseline gap-2 text-[10px] text-[var(--hq-muted)]">
        <span
          className={cn(
            "uppercase tracking-wide",
            isUser
              ? "text-[var(--hq-brass)]"
              : isSystem
                ? "text-[var(--hq-muted)]"
                : "text-[#7eb8a8]",
          )}
        >
          {label}
        </span>
        <span>{time}</span>
      </div>
      <div
        className={cn(
          "max-w-[90%] whitespace-pre-wrap rounded border px-3 py-2 text-sm leading-relaxed",
          isUser
            ? "border-[var(--hq-brass)]/30 bg-[var(--hq-brass)]/10 text-[var(--hq-cream)]"
            : isSystem
              ? "border-[var(--hq-line)] bg-[var(--hq-ink)]/50 text-[var(--hq-fog)]"
              : "border-[var(--hq-line)] bg-[var(--hq-panel)] text-[var(--hq-cream)]",
        )}
      >
        {message.content}
      </div>
    </li>
  );
}

function formatTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "America/New_York",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
