#!/usr/bin/env node
/**
 * Append an HQ assistant reply to the Notes OS Agent chat pipe.
 *
 * Usage:
 *   node scripts/hq-chat-reply.mjs "Your reply text"
 *   echo "reply" | node scripts/hq-chat-reply.mjs
 *   HQ_CHAT_BASE=http://127.0.0.1:43129 node scripts/hq-chat-reply.mjs "ok"
 *
 * Or curl:
 *   curl -s -X POST http://127.0.0.1:43129/api/hq-chat/reply \
 *     -H "Content-Type: application/json" \
 *     -d "{\"content\":\"Your reply text\"}"
 */

const BASE =
  process.env.HQ_CHAT_BASE?.replace(/\/$/, "") || "http://127.0.0.1:43129";

async function readContent() {
  const fromArgs = process.argv.slice(2).join(" ").trim();
  if (fromArgs) return fromArgs;
  if (process.stdin.isTTY) {
    console.error("Usage: node scripts/hq-chat-reply.mjs \"reply text\"");
    process.exit(1);
  }
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8").trim();
}

const content = await readContent();
if (!content) {
  console.error("Empty reply content");
  process.exit(1);
}

const res = await fetch(`${BASE}/api/hq-chat/reply`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ content }),
});
const data = await res.json();
if (!res.ok) {
  console.error("Reply failed:", data.detail || data.error || res.status);
  process.exit(1);
}
console.log(
  JSON.stringify(
    {
      ok: true,
      messageId: data.message?.id,
      waiting: data.waiting,
      pendingCount: data.pending?.items?.length ?? 0,
      path: data.path,
    },
    null,
    2,
  ),
);
