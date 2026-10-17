import { connection } from "next/server";
import { NextResponse } from "next/server";
import { appendMessage, clearPending, loadPending } from "@/lib/hq-chat";

/**
 * POST — HQ / worker appends an assistant reply to the shared thread.
 * Localhost pipe only — no browser LLM.
 * Clears hq-chat/pending.json after a successful append.
 */
export async function POST(request: Request) {
  await connection();
  try {
    const body = (await request.json()) as { content?: unknown };
    const content = typeof body.content === "string" ? body.content : "";
    const { thread, message, path, root } = appendMessage("assistant", content);
    const pending = clearPending();
    return NextResponse.json({
      thread,
      message,
      path,
      root,
      pending,
      waiting: false,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const status =
      message.includes("empty") || message.includes("too long") ? 400 : 500;
    return NextResponse.json(
      {
        error: "Failed to append HQ reply",
        detail: message,
        pending: loadPending(),
      },
      { status },
    );
  }
}
