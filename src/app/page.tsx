import { connection } from "next/server";
import { HqShell } from "@/components/hq/hq-shell";
import { loadHqSnapshot } from "@/lib/hq-data";

export default async function Home() {
  // Always read notes at request time so live Markdown edits show up.
  await connection();
  const snapshot = loadHqSnapshot();
  return <HqShell snapshot={snapshot} />;
}
