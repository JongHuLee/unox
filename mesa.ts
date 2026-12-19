import { env } from "cloudflare:workers";
import { act, create, tick, view, prune, type Room } from "./lib/game";
const reply = (v: unknown, status = 200) =>
  Response.json(v, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(req: Request) {
  try {
    if (!req.headers.get("content-type")?.startsWith("application/json"))
      return reply({ error: "Formato inválido." }, 400);
    const raw = await req.text();
    if (raw.length > 16000)
      return reply({ error: "Mensaje demasiado largo." }, 400);
    const a = JSON.parse(raw);
    if (!/^[a-f0-9-]{36}$/.test(a.token))
      return reply({ error: "Sesión inválida." }, 400);
    const key = Array.from(
      new Uint8Array(
        await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(a.token),
        ),
      ),
    ).join(".");
    const db = env.DB!;
    const limit = Date.now() - 86400000;
    if (a.type === "create" || a.type === "solo") {
      await db
        .prepare("DELETE FROM relay WHERE at < ?")
        .bind(Date.now() - 2000)
        .run();
      await db.prepare("DELETE FROM rooms WHERE touched < ?").bind(limit).run();
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      for (let k = 0; k < 5; k++) {
        const code = Array.from(
          crypto.getRandomValues(new Uint8Array(5)),
          (x) => chars[x % 32],
        ).join("");
        const r = create(code, !!a.hard, a.rules);
        act(r, key, { ...a, type: "join" });
        if (a.theme !== undefined)
          act(r, key, { type: "theme", theme: a.theme });
        if (a.type === "solo") {
          for (let b = 0; b < 3; b++) act(r, key, { type: "bot" });
          act(r, key, { type: "start" });
        }
        r.rev = 1;
        const add = await db
          .prepare(
            "INSERT OR IGNORE INTO rooms (code,version,body,touched) VALUES (?,?,?,?)",
          )
          .bind(code, r.rev, JSON.stringify(r), Date.now())
          .run();
        if (add.meta.changes) return reply(view(r, key));
      }
      throw Error("Intentá crear la sala de nuevo.");
    }
    if (!/^[A-Z2-9]{5}$/.test(a.code))
      throw Error("Revisá el código de 5 caracteres.");
    for (let tries = 0; tries < 12; tries++) {
      const row = await db
        .prepare("SELECT body FROM rooms WHERE code=? AND touched>=?")
        .bind(a.code, limit)
        .first<{ body: string }>();
      if (!row) throw Error("La sala no existe o caducó.");
      const r: Room = JSON.parse(row.body);
      const cleaned = prune(r);
      act(r, key, a);
      const moved = tick(r);
      if (a.type !== "sync" || moved || cleaned) {
        const rev = r.rev++;
        const result =
          r.host === -1
            ? await db
                .prepare("DELETE FROM rooms WHERE code=? AND version=?")
                .bind(a.code, rev)
                .run()
            : await db
                .prepare(
                  "UPDATE rooms SET body=?,version=?,touched=? WHERE code=? AND version=?",
                )
                .bind(JSON.stringify(r), r.rev, Date.now(), a.code, rev)
                .run();
        if (!result.meta.changes) continue;
      }
      if (a.type === "leave" || a.type === "hangup" || cleaned) {
        await db
          .prepare(
            "DELETE FROM relay WHERE (code=? AND source NOT IN (SELECT json_extract(value, '$.voice.id') FROM json_each(?) WHERE json_extract(value,'$.voice.id') IS NOT NULL)) OR at<?",
          )
          .bind(
            a.code,
            JSON.stringify(r.players.map((p) => ({ voice: p.voice }))),
            Date.now() - 2000,
          )
          .run();
      }
      if (a.type === "leave") return reply({ left: true });
      return reply(view(r, key));
    }
    throw Error("La sala está ocupada. Volvé a intentar.");
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Error de conexión.";
    return reply(
      { error: msg.startsWith("D1") ? "No se pudo consultar la sala." : msg },
      400,
    );
  }
}
