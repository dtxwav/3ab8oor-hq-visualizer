import { connection } from "next/server";
import { NextResponse } from "next/server";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { chatPaths } from "@/lib/hq-chat";

/**
 * POST — optional server STT for a vault-relative audioRel.
 * Primary transcript path is Web Speech in the Agent tab.
 * This endpoint stays available for fallbacks; local Whisper is not wired yet.
 */
export async function POST(request: Request) {
  await connection();
  try {
    const body = (await request.json()) as { audioRel?: unknown };
    const audioRel =
      typeof body.audioRel === "string" ? body.audioRel.trim() : "";
    if (!audioRel || audioRel.includes("..") || !audioRel.startsWith("hq-chat/audio/")) {
      return NextResponse.json(
        { error: "Invalid audioRel", text: "" },
        { status: 400 },
      );
    }

    const { root } = chatPaths();
    const audioPath = join(/* turbopackIgnore: true */ root, audioRel);
    if (!existsSync(/* turbopackIgnore: true */ audioPath)) {
      return NextResponse.json(
        { error: "Audio file not found", text: "", audioRel },
        { status: 404 },
      );
    }

    return NextResponse.json({
      text: "",
      audioRel,
      unavailable: true,
      detail:
        "Server STT not configured — use Chromium Web Speech live transcript, or paste text.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: "Failed to transcribe", detail: message, text: "" },
      { status: 500 },
    );
  }
}
