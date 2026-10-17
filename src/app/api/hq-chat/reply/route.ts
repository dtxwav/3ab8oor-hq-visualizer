import { connection } from "next/server";
import { NextResponse } from "next/server";
import { appendMessage } from "@/lib/hq-chat";

/**
 * POST — HQ / worker appends an assistant reply to the shared thread.
 * Localhost pipe only — no browser LLM.
 */
export async function POST(request: Request) {
  await connection();
  try {
    const body = (await request.json()) as { content?: unknown };
    const content = typeof body.content === "string" ? body.content : "";
    const { thread, message, path, root } = appendMessage("assistant", content);
    return NextResponse.json({ thread, message, path, root });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const status = message.includes("empty") || message.includes("too long") ? 400 : 500;
    return NextResponse.json(
      { error: "Failed to append HQ reply", detail: message },
      { status },
    );
  }
}
