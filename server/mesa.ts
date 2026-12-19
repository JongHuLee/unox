import { db, sessionKey, roomByCode, ttl } from "./db.ts";
import {
  act,
  create,
  tick,
  view,
  prune,
  type Room,
  type Action,
} from "../lib/game.ts";
const insert = db.prepare(
  "INSERT OR IGNORE INTO rooms (code,version,body,touched) VALUES (?,?,?,?)",
);
const update = db.prepare(
  "UPDATE rooms SET body=?,version=?,touched=? WHERE code=? AND version=?",
);
const remove = db.prepare("DELETE FROM rooms WHERE code=? AND version=?");
const cleanVoice = db.prepare(
  "DELETE FROM relay WHERE code=? AND source NOT IN (SELECT value FROM json_each(?))",
);
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// En una sola instancia, la lectura, jugada y escritura ocurren sin ceder el turno al siguiente pedido.
export function mesa(a: Action & { code: string; token: string }) {
  if (
    typeof a?.token !== "string" ||
    !/^[a-f0-9-]{36}$/.test(a.token) ||
    typeof a.type !== "string"
  )
    throw Error("Sesión inválida.");
  const key = sessionKey(a.token);
  if (a.type === "create" || a.type === "solo") {
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = Array.from(
        crypto.getRandomValues(new Uint8Array(5)),
        (x) => alphabet[x % 32],
      ).join("");
      const r = create(code, !!a.hard, a.rules);
      act(r, key, { ...a, type: "join" });
      if (a.theme !== undefined) act(r, key, { type: "theme", theme: a.theme });
      if (a.type === "solo") {
        for (let b = 0; b < 3; b++) act(r, key, { type: "bot" });
        act(r, key, { type: "start" });
      }
      r.rev = 1;
      if (insert.run(code, r.rev, JSON.stringify(r), Date.now()).changes)
        return view(r, key);
    }
    throw Error("Intentá crear la sala de nuevo.");
  }
  if (typeof a.code !== "string" || !/^[A-Z2-9]{5}$/.test(a.code))
    throw Error("Revisá el código de 5 caracteres.");
  const row = roomByCode.get(a.code, Date.now() - ttl);
  if (!row) throw Error("La sala no existe o caducó.");
  const r: Room = JSON.parse(String(row.body));
  const cleaned = prune(r);
  act(r, key, a);
  const moved = tick(r);
  if (a.type !== "sync" || moved || cleaned) {
    const rev = r.rev++;
    const result =
      r.host === -1
        ? remove.run(a.code, rev)
        : update.run(JSON.stringify(r), r.rev, Date.now(), a.code, rev);
    if (!result.changes) throw Error("La mesa cambió. Probá de nuevo.");
  }
  if (a.type === "leave" || a.type === "hangup" || cleaned)
    cleanVoice.run(
      a.code,
      JSON.stringify(r.players.flatMap((p) => (p.voice ? [p.voice.id] : []))),
    );
  if (a.type === "leave") return { left: true };
  return view(r, key);
}
