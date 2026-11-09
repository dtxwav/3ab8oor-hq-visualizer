import { connection } from "next/server";
import { NextResponse } from "next/server";
import {
  appendMessage,
  appendUserWithAck,
  loadPending,
  loadThread,
} from "@/lib/hq-chat";

/** GET — current HQ chat thread (vault-backed). */
export async function GET() {
  await connection();
  try {
    const { thread, path, root, live, exists } = loadThread();
    const pending = loadPending();
    return NextResponse.json({
      thread,
      path,
      root,
      live,
      exists,
      pending,
      waiting: pending.items.length > 0,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: "Failed to load HQ chat thread", detail: message },
      { status: 500 },
    );
  }
}

/**
 * POST — append a user message from the Notes OS Agent tab.
 * Also writes an immediate HQ ack so the UI is never stuck on a spinner,
 * and records the message in hq-chat/pending.json for the HQ worker.
 */
export async function POST(request: Request) {
  await connection();
  try {
    const body = (await request.json()) as {
      content?: unknown;
      role?: unknown;
      audioRel?: unknown;
    };
    const content = typeof body.content === "string" ? body.content : "";
    const audioRel =
      typeof body.audioRel === "string" && body.audioRel.trim()
        ? body.audioRel.trim()
        : undefined;
    if (body.role === "system") {
      const { thread, message, path, root } = appendMessage("system", content);
      return NextResponse.json({
        thread,
        message,
        path,
        root,
        pending: loadPending(),
      });
    }
    const { thread, message, ack, path, root, pending } = appendUserWithAck(
      content,
      undefined,
      audioRel ? { audioRel } : undefined,
    );
    return NextResponse.json({
      thread,
      message,
      ack,
      path,
      root,
      pending,
      waiting: pending.items.length > 0,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const status =
      message.includes("empty") || message.includes("too long") ? 400 : 500;
    return NextResponse.json(
      { error: "Failed to append message", detail: message },
      { status },
    );
  }
}
