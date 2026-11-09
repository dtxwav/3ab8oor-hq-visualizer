import {
  existsSync,
  mkdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { resolveVaultRoot } from "@/lib/hq-data";
import type { ChatMessage, ChatRole, ChatThread } from "@/lib/hq-chat-types";

export type { ChatMessage, ChatRole, ChatThread };

const THREAD_REL = "hq-chat/thread.json";
const LOG_REL = "hq-chat/thread.md";
const PENDING_REL = "hq-chat/pending.json";
const AUDIO_DIR_REL = "hq-chat/audio";

export const HQ_ACK_TEXT = "HQ got it — processing…";

export type PendingItem = {
  userMessageId: string;
  content: string;
  createdAt: string;
};

export type PendingQueue = {
  version: 1;
  updatedAt: string;
  items: PendingItem[];
};

export function chatPaths(vaultRoot?: string): {
  root: string;
  live: boolean;
  threadPath: string;
  logPath: string;
  pendingPath: string;
  dir: string;
  audioDir: string;
} {
  const resolved = vaultRoot
    ? { root: vaultRoot, live: true, mode: "vault" as const }
    : resolveVaultRoot();
  const dir = join(/* turbopackIgnore: true */ resolved.root, "hq-chat");
  const audioDir = join(
    /* turbopackIgnore: true */ resolved.root,
    AUDIO_DIR_REL,
  );
  return {
    root: resolved.root,
    live: resolved.live,
    dir,
    audioDir,
    threadPath: join(/* turbopackIgnore: true */ resolved.root, THREAD_REL),
    logPath: join(/* turbopackIgnore: true */ resolved.root, LOG_REL),
    pendingPath: join(/* turbopackIgnore: true */ resolved.root, PENDING_REL),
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
  opts?: { audioRel?: string },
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
    ...(opts?.audioRel ? { audioRel: opts.audioRel } : {}),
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

const AUDIO_MAX_BYTES = 8 * 1024 * 1024;
const AUDIO_EXT_BY_MIME: Record<string, string> = {
  "audio/webm": "webm",
  "audio/webm;codecs=opus": "webm",
  "audio/ogg": "ogg",
  "audio/ogg;codecs=opus": "ogg",
  "audio/mp4": "m4a",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
};

/** Persist a voice blob under vault `hq-chat/audio/`. */
export function saveChatAudio(
  bytes: Buffer,
  mimeType: string,
  vaultRoot?: string,
): { audioRel: string; audioPath: string; root: string } {
  if (!bytes.length) {
    throw new Error("Audio is empty");
  }
  if (bytes.length > AUDIO_MAX_BYTES) {
    throw new Error("Audio too large (max 8MB)");
  }
  const mime = mimeType.split(";")[0]?.trim().toLowerCase() || "audio/webm";
  const ext =
    AUDIO_EXT_BY_MIME[mimeType.toLowerCase()] ||
    AUDIO_EXT_BY_MIME[mime] ||
    "webm";
  const { root, audioDir } = chatPaths(vaultRoot);
  if (!existsSync(/* turbopackIgnore: true */ audioDir)) {
    mkdirSync(/* turbopackIgnore: true */ audioDir, { recursive: true });
  }
  const filename = `voice_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const audioPath = join(/* turbopackIgnore: true */ audioDir, filename);
  writeFileSync(/* turbopackIgnore: true */ audioPath, bytes);
  const audioRel = `${AUDIO_DIR_REL}/${filename}`.replace(/\\/g, "/");
  return { audioRel, audioPath, root };
}

/** Immediate ack so the Agent UI is not stuck on “Waiting for HQ…”. */
export function appendUserWithAck(
  content: string,
  vaultRoot?: string,
  opts?: { audioRel?: string },
): {
  thread: ChatThread;
  message: ChatMessage;
  ack: ChatMessage;
  path: string;
  root: string;
  pending: PendingQueue;
} {
  const { thread, message, path, root } = appendMessage(
    "user",
    content,
    vaultRoot,
    opts,
  );
  const pending = enqueuePending(
    {
      userMessageId: message.id,
      content: message.content,
      createdAt: message.createdAt,
    },
    vaultRoot,
  );
  const { thread: withAck, message: ack } = appendMessage(
    "assistant",
    HQ_ACK_TEXT,
    vaultRoot,
  );
  return { thread: withAck, message, ack, path, root, pending };
}

export function loadPending(vaultRoot?: string): PendingQueue {
  const { pendingPath } = chatPaths(vaultRoot);
  if (!existsSync(/* turbopackIgnore: true */ pendingPath)) {
    return emptyPending();
  }
  try {
    const raw = JSON.parse(
      readFileSync(/* turbopackIgnore: true */ pendingPath, "utf8"),
    );
    return normalizePending(raw);
  } catch {
    return emptyPending();
  }
}

export function enqueuePending(
  item: PendingItem,
  vaultRoot?: string,
): PendingQueue {
  const { pendingPath, dir } = chatPaths(vaultRoot);
  const queue = loadPending(vaultRoot);
  if (!queue.items.some((i) => i.userMessageId === item.userMessageId)) {
    queue.items.push(item);
  }
  queue.updatedAt = new Date().toISOString();
  if (!existsSync(/* turbopackIgnore: true */ dir)) {
    mkdirSync(/* turbopackIgnore: true */ dir, { recursive: true });
  }
  writeFileSync(
    /* turbopackIgnore: true */ pendingPath,
    `${JSON.stringify(queue, null, 2)}\n`,
    "utf8",
  );
  return queue;
}

/** Clear pending after a real HQ reply (not the auto-ack). */
export function clearPending(vaultRoot?: string): PendingQueue {
  const { pendingPath } = chatPaths(vaultRoot);
  const empty = emptyPending();
  if (existsSync(/* turbopackIgnore: true */ pendingPath)) {
    try {
      unlinkSync(/* turbopackIgnore: true */ pendingPath);
    } catch {
      writeFileSync(
        /* turbopackIgnore: true */ pendingPath,
        `${JSON.stringify(empty, null, 2)}\n`,
        "utf8",
      );
    }
  }
  return empty;
}

function emptyPending(): PendingQueue {
  return { version: 1, updatedAt: new Date().toISOString(), items: [] };
}

function normalizePending(raw: unknown): PendingQueue {
  const base = emptyPending();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Record<string, unknown>;
  const items: PendingItem[] = [];
  if (Array.isArray(obj.items)) {
    for (const item of obj.items) {
      if (!item || typeof item !== "object") continue;
      const o = item as Record<string, unknown>;
      const userMessageId =
        typeof o.userMessageId === "string" ? o.userMessageId : "";
      const content = typeof o.content === "string" ? o.content.trim() : "";
      const createdAt =
        typeof o.createdAt === "string" && o.createdAt
          ? o.createdAt
          : new Date().toISOString();
      if (userMessageId && content) {
        items.push({ userMessageId, content, createdAt });
      }
    }
  }
  return {
    version: 1,
    updatedAt:
      typeof obj.updatedAt === "string" && obj.updatedAt
        ? obj.updatedAt
        : base.updatedAt,
    items,
  };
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
  const audioRel =
    typeof o.audioRel === "string" && o.audioRel.trim()
      ? o.audioRel.trim()
      : undefined;
  return {
    id: typeof o.id === "string" && o.id ? o.id : makeId(),
    role,
    content,
    createdAt:
      typeof o.createdAt === "string" && o.createdAt
        ? o.createdAt
        : new Date().toISOString(),
    ...(audioRel ? { audioRel } : {}),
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
    if (m.audioRel) {
      lines.push("");
      lines.push(`_Audio:_ \`${m.audioRel}\``);
    }
    lines.push("");
  }
  return `${lines.join("\n")}\n`;
}
