import { connection } from "next/server";
import { NextResponse } from "next/server";
import { loadHqSnapshot } from "@/lib/hq-data";

/** JSON snapshot for future clients / mind-map tooling. */
export async function GET() {
  await connection();
  try {
    const snapshot = loadHqSnapshot();
    return NextResponse.json(snapshot);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: "Failed to load HQ data", detail: message },
      { status: 500 },
    );
  }
}
