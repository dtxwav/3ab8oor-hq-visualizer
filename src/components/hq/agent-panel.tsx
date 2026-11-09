"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  startTransition,
} from "react";
import { Check, Mic, MicOff, X } from "lucide-react";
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

/** idle → requesting → recording (✓/✗) → reviewing (optional) → committing → idle */
type VoiceStatus =
  | "idle"
  | "requesting"
  | "recording"
  | "reviewing"
  | "committing"
  | "error";

type SpeechRec = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: SpeechRecEvent) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

type SpeechRecEvent = {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
};

function getSpeechRecognitionCtor(): (new () => SpeechRec) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRec;
    webkitSpeechRecognition?: new () => SpeechRec;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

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
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("idle");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [liveTranscript, setLiveTranscript] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRec | null>(null);
  const transcriptRef = useRef("");
  /** pending take waiting for ✓ — never auto-sent */
  const pendingBlobRef = useRef<Blob | null>(null);
  const pendingMimeRef = useRef("audio/webm");
  const commitIntentRef = useRef(false);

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

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      mediaRecorderRef.current?.stop();
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const postMessage = async (content: string, audioRel?: string) => {
    const res = await fetch("/api/hq-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, ...(audioRel ? { audioRel } : {}) }),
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
    setThread(data.thread);
    setHqPending(
      Boolean(data.waiting) ||
        (Array.isArray(data.pending?.items) && data.pending.items.length > 0),
    );
    if (data.path && data.root) {
      setMeta((m) => ({
        path: data.path!,
        root: data.root!,
        live: m?.live ?? true,
      }));
    }
    setStatus("ready");
    return data.thread;
  };

  const send = async () => {
    const content = draft.trim();
    if (!content || sending || voiceStatus === "recording" || voiceStatus === "reviewing")
      return;
    setSending(true);
    setError(null);
    try {
      await postMessage(content);
      setDraft("");
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
    } finally {
      setSending(false);
    }
  };

  const stopHardwareOnly = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      /* ignore */
    }
    recognitionRef.current = null;
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== "inactive") {
      try {
        rec.stop();
      } catch {
        /* ignore */
      }
    }
  };

  const releaseStream = () => {
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
    mediaRecorderRef.current = null;
  };

  const clearTake = () => {
    pendingBlobRef.current = null;
    chunksRef.current = [];
    transcriptRef.current = "";
    setLiveTranscript("");
    commitIntentRef.current = false;
  };

  /** ✗ — discard take; no message posted */
  const discardVoice = () => {
    commitIntentRef.current = false;
    setVoiceError(null);
    stopHardwareOnly();
    releaseStream();
    clearTake();
    setVoiceStatus("idle");
  };

  const commitTake = useEffectEvent(async (blob: Blob | null) => {
    setVoiceStatus("committing");
    setVoiceError(null);
    const spoken = transcriptRef.current.trim();
    let audioRel: string | undefined;
    let text = spoken;

    try {
      if (blob && blob.size > 0) {
        const form = new FormData();
        const ext = blob.type.includes("ogg")
          ? "ogg"
          : blob.type.includes("mp4")
            ? "m4a"
            : "webm";
        form.append("audio", blob, `voice.${ext}`);
        const res = await fetch("/api/hq-chat/audio", {
          method: "POST",
          body: form,
        });
        const data = (await res.json()) as {
          audioRel?: string;
          error?: string;
          detail?: string;
        };
        if (!res.ok || !data.audioRel) {
          throw new Error(data.detail || data.error || "Audio save failed");
        }
        audioRel = data.audioRel;

        // Server STT fallback when Web Speech produced nothing
        if (!text) {
          try {
            const tr = await fetch("/api/hq-chat/transcribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ audioRel }),
            });
            const trData = (await tr.json()) as {
              text?: string;
              error?: string;
              detail?: string;
            };
            if (tr.ok && trData.text?.trim()) {
              text = trData.text.trim();
            }
          } catch {
            /* keep audio-only placeholder */
          }
        }
      }

      if (!text && !audioRel) {
        setVoiceError("Nothing to send — empty take.");
        setVoiceStatus("error");
        return;
      }

      const content =
        text ||
        `[Voice note — STT unavailable; audio saved at ${audioRel}]`;
      await postMessage(content, audioRel);
      clearTake();
      setDraft("");
      setVoiceStatus("idle");
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setVoiceError(message);
      setVoiceStatus("error");
      if (spoken) setDraft(spoken);
    } finally {
      releaseStream();
    }
  });

  /** Capture recorder stop into pending take — never auto-sends */
  const onRecorderStop = useEffectEvent(() => {
    const type = pendingMimeRef.current;
    const blob = new Blob(chunksRef.current, { type });
    chunksRef.current = [];
    pendingBlobRef.current = blob.size > 0 ? blob : null;

    if (commitIntentRef.current) {
      void commitTake(pendingBlobRef.current);
      return;
    }
    // Parked for review (✓ / ✗ still shown)
    setVoiceStatus("reviewing");
    releaseStream();
  });

  /** ✓ — accept → stop if needed → transcribe → send */
  const acceptVoice = () => {
    if (voiceStatus === "committing" || voiceStatus === "requesting") return;
    setVoiceError(null);
    commitIntentRef.current = true;

    if (voiceStatus === "reviewing") {
      void commitTake(pendingBlobRef.current);
      return;
    }

    if (voiceStatus === "recording") {
      // Stop hardware; onRecorderStop will commit because commitIntentRef is set
      stopHardwareOnly();
      return;
    }
  };

  const startVoice = async () => {
    if (
      voiceStatus === "recording" ||
      voiceStatus === "reviewing" ||
      voiceStatus === "committing" ||
      sending
    ) {
      return;
    }
    setVoiceError(null);
    clearTake();
    setVoiceStatus("requesting");

    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceError("Microphone API not available in this browser.");
      setVoiceStatus("error");
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setVoiceError(
          "Microphone permission denied — allow mic access for this site, then try again.",
        );
      } else if (name === "NotFoundError") {
        setVoiceError("No microphone found on this device.");
      } else {
        setVoiceError(
          err instanceof Error ? err.message : "Could not open microphone.",
        );
      }
      setVoiceStatus("error");
      return;
    }

    mediaStreamRef.current = stream;

    const mimeCandidates = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/ogg;codecs=opus",
      "audio/mp4",
    ];
    const mimeType =
      mimeCandidates.find((m) =>
        typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported
          ? MediaRecorder.isTypeSupported(m)
          : false,
      ) || "";
    pendingMimeRef.current = mimeType || "audio/webm";

    let recorder: MediaRecorder;
    try {
      recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
    } catch (err) {
      stream.getTracks().forEach((t) => t.stop());
      setVoiceError(
        err instanceof Error
          ? err.message
          : "MediaRecorder not supported in this browser.",
      );
      setVoiceStatus("error");
      return;
    }

    mediaRecorderRef.current = recorder;
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunksRef.current.push(ev.data);
    };
    recorder.onstop = () => {
      onRecorderStop();
    };

    const SpeechCtor = getSpeechRecognitionCtor();
    if (SpeechCtor) {
      const recognition = new SpeechCtor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";
      recognition.onresult = (ev) => {
        let finalText = "";
        let interim = "";
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const piece = ev.results[i][0]?.transcript || "";
          if (ev.results[i].isFinal) finalText += piece;
          else interim += piece;
        }
        if (finalText) {
          transcriptRef.current = `${transcriptRef.current} ${finalText}`.trim();
        }
        setLiveTranscript(
          `${transcriptRef.current}${interim ? ` ${interim}` : ""}`.trim(),
        );
      };
      recognition.onerror = (ev) => {
        const code = ev.error || "speech";
        if (code === "not-allowed") {
          setVoiceError(
            "Speech recognition blocked. You can still ✓ to save audio (server STT may fill transcript).",
          );
        } else if (code !== "aborted" && code !== "no-speech") {
          setVoiceError(`Speech recognition: ${code}`);
        }
      };
      recognition.onend = () => {
        /* keep parked transcript */
      };
      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch {
        setVoiceError(
          "Web Speech could not start — ✓ still saves audio for server STT.",
        );
      }
    } else {
      setVoiceError(
        "Web Speech API unavailable (use Chromium for live transcript). ✓ still saves audio for server STT.",
      );
    }

    recorder.start(250);
    setVoiceStatus("recording");
  };

  const lastIsUser =
    Boolean(thread) &&
    thread!.messages.length > 0 &&
    thread!.messages[thread!.messages.length - 1]?.role === "user";
  const waitingForHq = lastIsUser || hqPending;
  const inVoiceTake =
    voiceStatus === "recording" || voiceStatus === "reviewing";
  const voiceBusy =
    voiceStatus === "requesting" || voiceStatus === "committing";

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col">
      <header className="shrink-0 border-b border-[var(--hq-line)] px-4 py-3 sm:px-6">
        <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--brand-yellow)]">
          HQ chat
        </p>
        <h1 className="mt-0.5 font-[family-name:var(--font-hq-display)] text-xl text-[var(--hq-cream)]">
          Agent
        </h1>
        <p className="mt-1 text-xs text-[var(--hq-muted)]">
          Pipe to HQ — mic uses ✓ to send / ✗ to discard (never auto-sends on
          stop). Audio →{" "}
          <span className="text-[var(--hq-fog)]">hq-chat/audio/</span>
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
              className="mt-2 rounded border border-[var(--hq-line)] px-3 py-1.5 text-xs text-[var(--hq-fog)] hover:border-[var(--brand-yellow)] hover:text-[var(--hq-cream)]"
            >
              Retry
            </button>
          </div>
        )}

        {thread && thread.messages.length === 0 && status !== "error" && (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <p className="text-sm text-[var(--hq-fog)]">No messages yet</p>
            <p className="max-w-sm text-xs text-[var(--hq-muted)]">
              Write or speak to HQ below. Messages land in{" "}
              <span className="text-[var(--hq-fog)]">hq-chat/</span> on this PC.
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
        {inVoiceTake && (
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "text-xs",
                voiceStatus === "recording"
                  ? "text-[var(--brand-red)]"
                  : "text-[var(--hq-fog)]",
              )}
            >
              {voiceStatus === "recording" ? "Recording…" : "Review take —"}
              {liveTranscript ? (
                <span className="ml-1 text-[var(--hq-fog)]">{liveTranscript}</span>
              ) : (
                <span className="ml-1 text-[var(--hq-muted)]">
                  {voiceStatus === "recording" ? "listening" : "no live transcript yet"}
                </span>
              )}
            </span>
          </div>
        )}
        {voiceStatus === "committing" && (
          <p className="mb-2 text-xs text-[var(--hq-muted)]">
            Accepting — saving audio, transcribing, posting to HQ…
          </p>
        )}
        {voiceError && (
          <p className="mb-2 text-xs text-[var(--hq-warn)]" role="alert">
            {voiceError}
          </p>
        )}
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
          disabled={
            sending ||
            status === "loading" ||
            inVoiceTake ||
            voiceStatus === "committing"
          }
          className="w-full resize-none rounded border border-[var(--hq-line)] bg-[var(--hq-panel)]/80 px-3 py-2 text-sm text-[var(--hq-cream)] placeholder:text-[var(--hq-muted)] focus:border-[var(--brand-yellow)] focus:outline-none disabled:opacity-60"
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="truncate text-[10px] text-[var(--hq-muted)]">
            {meta?.path ? meta.path : "thread path unresolved"}
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            {inVoiceTake ? (
              <>
                <button
                  type="button"
                  onClick={discardVoice}
                  aria-label="Discard voice take"
                  title="Discard / restart"
                  className="inline-flex size-8 items-center justify-center rounded-full border border-[var(--hq-line)] text-[var(--hq-fog)] hover:border-[var(--brand-red)]/50 hover:text-[var(--brand-red)]"
                >
                  <X className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={acceptVoice}
                  aria-label="Accept voice take and send"
                  title="Accept → transcribe → send"
                  className={cn(
                    "inline-flex size-8 items-center justify-center rounded-full border border-[var(--brand-yellow)]/50 bg-[var(--brand-yellow)]/20 text-[var(--brand-yellow)] hover:bg-[var(--brand-yellow)]/30",
                    voiceStatus === "recording" && "hq-mic-recording",
                  )}
                >
                  <Check className="size-4" aria-hidden />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void startVoice()}
                disabled={voiceBusy || sending}
                aria-label="Start voice message"
                title="Record voice (✓ to send, ✗ to discard)"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs transition-colors",
                  voiceStatus === "error"
                    ? "border-[var(--hq-warn)]/40 text-[var(--hq-warn)] hover:bg-[var(--hq-warn)]/10"
                    : "border-[var(--hq-line)] text-[var(--hq-fog)] hover:border-[var(--brand-yellow)]/50 hover:text-[var(--brand-yellow)]",
                  (voiceBusy || sending) && "opacity-50",
                )}
              >
                {voiceStatus === "error" ? (
                  <>
                    <MicOff className="size-3.5" aria-hidden />
                    Retry mic
                  </>
                ) : voiceStatus === "requesting" ||
                  voiceStatus === "committing" ? (
                  <>
                    <Mic className="size-3.5" aria-hidden />
                    …
                  </>
                ) : (
                  <>
                    <Mic className="size-3.5" aria-hidden />
                    Mic
                  </>
                )}
              </button>
            )}
            <button
              type="submit"
              disabled={
                sending ||
                !draft.trim() ||
                inVoiceTake ||
                voiceStatus === "committing"
              }
              className={cn(
                "rounded border px-3 py-1.5 text-xs transition-colors",
                draft.trim() &&
                  !sending &&
                  !inVoiceTake &&
                  voiceStatus !== "committing"
                  ? "border-[var(--brand-yellow)]/50 bg-[var(--brand-yellow)]/15 text-[var(--brand-yellow)] hover:bg-[var(--brand-yellow)]/25"
                  : "border-[var(--hq-line)] text-[var(--hq-muted)]",
              )}
            >
              {sending ? "Sending…" : "Send"}
            </button>
          </div>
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
              ? "text-[var(--brand-yellow)]"
              : isSystem
                ? "text-[var(--hq-muted)]"
                : "text-[var(--brand-sky)]",
          )}
        >
          {label}
        </span>
        {message.audioRel && (
          <span className="text-[var(--brand-red)]">voice</span>
        )}
        <span>{time}</span>
      </div>
      <div
        className={cn(
          "max-w-[90%] whitespace-pre-wrap rounded border px-3 py-2 text-sm leading-relaxed",
          isUser
            ? "border-[var(--brand-yellow)]/30 bg-[var(--brand-yellow)]/10 text-[var(--hq-cream)]"
            : isSystem
              ? "border-[var(--hq-line)] bg-[var(--hq-ink)]/50 text-[var(--hq-fog)]"
              : "border-[var(--hq-line)] bg-[var(--hq-panel)] text-[var(--hq-cream)]",
        )}
      >
        {message.content}
        {message.audioRel && (
          <p className="mt-1.5 font-mono text-[10px] text-[var(--hq-muted)]">
            {message.audioRel}
          </p>
        )}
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
