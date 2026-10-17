import { connection } from "next/server";
import { NextResponse } from "next/server";
import { appendMessage, loadThread } from "@/lib/hq-chat";

/** GET — current HQ chat thread (vault-backed). */
export async function GET() {
  await connection();
  try {
    const { thread, path, root, live, exists } = loadThread();
    return NextResponse.json({
      thread,
      path,
      root,
      live,
      exists,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: "Failed to load HQ chat thread", detail: message },
      { status: 500 },
    );
  }
}

/** POST — append a user message from the Notes OS Agent tab. */
export async function POST(request: Request) {
  await connection();
  try {
    const body = (await request.json()) as { content?: unknown; role?: unknown };
    const content = typeof body.content === "string" ? body.content : "";
    const role = body.role === "system" ? "system" : "user";
    const { thread, message, path, root } = appendMessage(role, content);
    return NextResponse.json({ thread, message, path, root });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const status = message.includes("empty") || message.includes("too long") ? 400 : 500;
    return NextResponse.json(
      { error: "Failed to append message", detail: message },
      { status },
    );
  }
}
