import { connection } from "next/server";
import { NextResponse } from "next/server";
import { saveChatAudio } from "@/lib/hq-chat";

/** POST — save a voice blob under vault `hq-chat/audio/`. */
export async function POST(request: Request) {
  await connection();
  try {
    const contentType = request.headers.get("content-type") || "";
    let bytes: Buffer;
    let mimeType = "audio/webm";

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("audio");
      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "Missing audio file field" },
          { status: 400 },
        );
      }
      mimeType = file.type || "audio/webm";
      bytes = Buffer.from(await file.arrayBuffer());
    } else {
      const body = (await request.json()) as {
        audioBase64?: unknown;
        mimeType?: unknown;
      };
      const b64 =
        typeof body.audioBase64 === "string" ? body.audioBase64.trim() : "";
      if (!b64) {
        return NextResponse.json(
          { error: "Missing audioBase64" },
          { status: 400 },
        );
      }
      mimeType =
        typeof body.mimeType === "string" && body.mimeType
          ? body.mimeType
          : "audio/webm";
      bytes = Buffer.from(b64, "base64");
    }

    const saved = saveChatAudio(bytes, mimeType);
    return NextResponse.json(saved);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const status =
      message.includes("empty") || message.includes("too large") ? 400 : 500;
    return NextResponse.json(
      { error: "Failed to save voice audio", detail: message },
      { status },
    );
  }
}
