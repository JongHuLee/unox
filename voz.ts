import { env } from "cloudflare:workers";
import type { Room } from "./lib/game";
const invalid = () => new Response(null, { status: 400 });
export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return invalid();
  try {
    const text = await req.text();
    if (text.length > 24000) return invalid();
    const { code, token, id, after, data } = JSON.parse(text);
    if (
      !/^[A-Z2-9]{5}$/.test(code) ||
      !/^[a-f0-9-]{36}$/.test(token) ||
      !/^[a-f0-9-]{36}$/.test(id) ||
      !Number.isSafeInteger(after) ||
      after < 0
    )
      return invalid();
    const key = Array.from(
      new Uint8Array(
        await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
      ),
    ).join(".");
    const db = env.DB!,
      now = Date.now();
    const state = await db
      .prepare("SELECT body FROM rooms WHERE code=?")
      .bind(code)
      .first<{ body: string }>();
    if (!state) return invalid();
    const r: Room = JSON.parse(state.body);
    const voices = r.players.filter(
      (p) => p.voice && now - p.voice.time < 45000,
    );
    const me = voices.find((p) => p.key === key && p.voice?.id === id);
    if (!me) return invalid();
    const active = new Set(voices.map((p) => p.voice!.id));
    const inbox = db
      .prepare(
        "SELECT serial,source,json_extract(packet,?) as audio FROM relay WHERE code=? AND serial>? AND at>? AND source<>? ORDER BY serial LIMIT 48",
      )
      .bind('$."' + id + '"', code, after, now - 1550, id);
    const ops = [inbox];
    if (data && !me.voice!.muted) {
      const only: Record<string, string> = {};
      for (const [dest, frame] of Object.entries(data)) {
        if (
          active.has(dest) &&
          typeof frame === "string" &&
          frame.length < 4000 &&
          dest !== id
        )
          only[dest] = frame;
      }
      if (Object.keys(only).length)
        ops.push(
          db
            .prepare(
              "INSERT INTO relay (code,source,packet,at) VALUES (?,?,?,?)",
            )
            .bind(code, id, JSON.stringify(only), now),
        );
    }
    if (Math.random() < 0.2)
      ops.push(db.prepare("DELETE FROM relay WHERE at < ?").bind(now - 2000));
    const [box] = await db.batch<{
      serial: number;
      source: string;
      audio: string | null;
    }>(ops);
    return Response.json(
      {
        after: box.results.at(-1)?.serial ?? after,
        entries: box.results.filter((p) => p.audio && active.has(p.source)),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return invalid();
  }
}
