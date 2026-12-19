import { env } from "cloudflare:workers";
import { POST as mesa } from "./mesa";
import { POST as voz } from "./voz";

let ready = false;
async function ensureSchema() {
  if (ready) return;
  const db = env.DB;
  const sql = [
    "CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY NOT NULL, version INTEGER NOT NULL, body TEXT NOT NULL, touched INTEGER NOT NULL)",
    "CREATE INDEX IF NOT EXISTS last_active ON rooms(touched)",
    "CREATE TABLE IF NOT EXISTS relay (serial INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, code TEXT NOT NULL, source TEXT NOT NULL, packet TEXT NOT NULL, at INTEGER NOT NULL)",
    "CREATE INDEX IF NOT EXISTS by_room ON relay(code,serial)",
    "CREATE INDEX IF NOT EXISTS expires ON relay(at)",
  ];
  await db.batch(sql.map((statement) => db.prepare(statement)));
  ready = true;
}

export default {
  async fetch(request: Request) {
    const path = new URL(request.url).pathname;
    if (path === "/healthz" && request.method === "GET")
      return Response.json({ ok: true });
    if (path !== "/api/mesa" && path !== "/api/voz")
      return new Response(null, { status: 404 });
    if (request.method !== "POST")
      return new Response(null, { status: 405, headers: { Allow: "POST" } });
    await ensureSchema();
    return path === "/api/mesa" ? mesa(request) : voz(request);
  },
};
