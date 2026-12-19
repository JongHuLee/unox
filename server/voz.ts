import { db, sessionKey, roomByCode, ttl } from "./db.ts";
import type { Room } from "../lib/game.ts";
const inbox = db.prepare(
  "SELECT serial,source,json_extract(packet,?) as audio FROM relay WHERE code=? AND serial>? AND at>? AND source<>? ORDER BY serial LIMIT 48",
);
const publish = db.prepare(
  "INSERT INTO relay (code,source,packet,at) VALUES (?,?,?,?)",
);
const validId = (s: unknown) =>
  typeof s === "string" && /^[a-f0-9-]{36}$/.test(s);
export function voz(a: {
  code: string;
  token: string;
  id: string;
  after: number;
  data?: Record<string, string>;
}) {
  if (
    !a ||
    typeof a.code !== "string" ||
    !/^[A-Z2-9]{5}$/.test(a.code) ||
    !validId(a.token) ||
    !validId(a.id) ||
    !Number.isSafeInteger(a.after) ||
    a.after < 0
  )
    throw Error("Datos de audio inválidos.");
  const { code, token, id, after, data } = a;
  const key = sessionKey(token);
  const now = Date.now();
  const state = roomByCode.get(code, now - ttl);
  if (!state) throw Error("Sala no disponible.");
  const r: Room = JSON.parse(String(state.body));
  const voices = r.players.filter((p) => p.voice && now - p.voice.time < 45000);
  const me = voices.find((p) => p.key === key && p.voice?.id === id);
  if (!me) throw Error("Voz desconectada.");
  const active = new Set(voices.map((p) => p.voice!.id));
  const rows = inbox.all('$."' + id + '"', code, after, now - 1550, id);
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
      publish.run(code, id, JSON.stringify(only), now);
  }
  return {
    after: rows.at(-1)?.serial ?? after,
    entries: rows.filter((p) => p.audio && active.has(String(p.source))),
  };
}
