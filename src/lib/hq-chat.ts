import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { resolveVaultRoot } from "@/lib/hq-data";
import type { ChatMessage, ChatRole, ChatThread } from "@/lib/hq-chat-types";

export type { ChatMessage, ChatRole, ChatThread };

const THREAD_REL = "hq-chat/thread.json";
const LOG_REL = "hq-chat/thread.md";

export function chatPaths(vaultRoot?: string): {
  root: string;
  live: boolean;
  threadPath: string;
  logPath: string;
  dir: string;
} {
  const resolved = vaultRoot
    ? { root: vaultRoot, live: true, mode: "vault" as const }
    : resolveVaultRoot();
  const dir = join(/* turbopackIgnore: true */ resolved.root, "hq-chat");
  return {
    root: resolved.root,
    live: resolved.live,
    dir,
    threadPath: join(/* turbopackIgnore: true */ resolved.root, THREAD_REL),
    logPath: join(/* turbopackIgnore: true */ resolved.root, LOG_REL),
  };
}

export function emptyThread(): ChatThread {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    messages: [],
  };
}

export function loadThread(vaultRoot?: string): {
  thread: ChatThread;
  path: string;
  root: string;
  live: boolean;
  exists: boolean;
} {
  const { root, live, threadPath, dir } = chatPaths(vaultRoot);
  if (!existsSync(/* turbopackIgnore: true */ threadPath)) {
    return { thread: emptyThread(), path: threadPath, root, live, exists: false };
  }
  try {
    const raw = JSON.parse(
      readFileSync(/* turbopackIgnore: true */ threadPath, "utf8"),
    );
    return {
      thread: normalizeThread(raw),
      path: threadPath,
      root,
      live,
      exists: true,
    };
  } catch (error) {
    // Corrupt file — return empty but keep path; caller can surface error.
    void dir;
    throw error;
  }
}

export function appendMessage(
  role: ChatRole,
  content: string,
  vaultRoot?: string,
): { thread: ChatThread; message: ChatMessage; path: string; root: string } {
  const text = content.trim();
  if (!text) {
    throw new Error("Message content is empty");
  }
  if (text.length > 20_000) {
    throw new Error("Message too long (max 20000 chars)");
  }

  const { root, threadPath, logPath, dir } = chatPaths(vaultRoot);
  let thread: ChatThread;
  if (existsSync(/* turbopackIgnore: true */ threadPath)) {
    try {
      thread = normalizeThread(
        JSON.parse(readFileSync(/* turbopackIgnore: true */ threadPath, "utf8")),
      );
    } catch {
      thread = emptyThread();
    }
  } else {
    thread = emptyThread();
  }

  const message: ChatMessage = {
    id: makeId(),
    role,
    content: text,
    createdAt: new Date().toISOString(),
  };
  thread.messages.push(message);
  thread.updatedAt = message.createdAt;

  if (!existsSync(/* turbopackIgnore: true */ dir)) {
    mkdirSync(/* turbopackIgnore: true */ dir, { recursive: true });
  }
  writeFileSync(
    /* turbopackIgnore: true */ threadPath,
    `${JSON.stringify(thread, null, 2)}\n`,
    "utf8",
  );
  writeFileSync(
    /* turbopackIgnore: true */ logPath,
    renderMarkdownLog(thread),
    "utf8",
  );

  return { thread, message, path: threadPath, root };
}

function normalizeThread(raw: unknown): ChatThread {
  const base = emptyThread();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Record<string, unknown>;
  const messages: ChatMessage[] = [];
  if (Array.isArray(obj.messages)) {
    for (const item of obj.messages) {
      const m = normalizeMessage(item);
      if (m) messages.push(m);
    }
  }
  return {
    version: 1,
    updatedAt:
      typeof obj.updatedAt === "string" && obj.updatedAt
        ? obj.updatedAt
        : messages.at(-1)?.createdAt ?? base.updatedAt,
    messages,
  };
}

function normalizeMessage(raw: unknown): ChatMessage | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const role = o.role;
  if (role !== "user" && role !== "assistant" && role !== "system") return null;
  const content = typeof o.content === "string" ? o.content.trim() : "";
  if (!content) return null;
  return {
    id: typeof o.id === "string" && o.id ? o.id : makeId(),
    role,
    content,
    createdAt:
      typeof o.createdAt === "string" && o.createdAt
        ? o.createdAt
        : new Date().toISOString(),
  };
}

function makeId(): string {
  return `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function renderMarkdownLog(thread: ChatThread): string {
  const lines = [
    "# HQ chat thread",
    "",
    "Pipe between Notes OS Agent tab and HQ. Additive log — do not hand-edit unless repairing.",
    "",
    `Updated: ${thread.updatedAt}`,
    "",
  ];
  for (const m of thread.messages) {
    const who =
      m.role === "user" ? "RAWI" : m.role === "assistant" ? "HQ" : "System";
    lines.push(`## ${who} · ${m.createdAt}`);
    lines.push("");
    lines.push(m.content);
    lines.push("");
  }
  return `${lines.join("\n")}\n`;
}
