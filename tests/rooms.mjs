// Ejecutar solo en un despliegue propio. Cada prueba abre y cierra sus propias salas.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import assert from "node:assert/strict";
import { defaults, can } from "../lib/game.ts";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

let server, folder;
let url = process.argv[2];
let requests = 0;
const tables = Array.from({ length: 5 }, (_, i) => ({
  i,
  hard: !!(i % 2),
  minutes: [5, 10, 15, 20, 30][i],
  people: Array.from({ length: i + 2 }, (_, j) => ({
    name: "Prueba " + j,
    token: crypto.randomUUID(),
    id: crypto.randomUUID(),
  })),
}));
const parallel = async (arr, fn) => {
  const results = await Promise.allSettled(arr.map(fn));
  const error = results.find((x) => x.status === "rejected");
  if (error) throw error.reason;
  return results.map((x) => x.value);
};
async function post(room, user, payload, expected = 200, path = "mesa") {
  requests++;
  const res = await fetch(url + "/api/" + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token: user.token, code: room.code, ...payload }),
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  const body = text ? JSON.parse(text) : {};
  assert.equal(res.status, expected, body.error ?? "Respuesta inesperada");
  if (expected !== 200) assert.equal(body.hand, undefined);
  return body;
}
const sync = (t, p) => post(t, p, { type: "sync" });
try {
  if (!url) {
    folder = mkdtempSync(join(tmpdir(), "unox-"));
    server = spawn(process.execPath, ["server/index.ts"], {
      env: {
        ...process.env,
        HOST: "127.0.0.1",
        PORT: "0",
        UNOX_DB_PATH: join(folder, "rooms.sqlite"),
      },
      stdio: ["ignore", "pipe", "inherit"],
    });
    for await (const line of createInterface({ input: server.stdout })) {
      const match = line.match(/listening on port (\d+)/);
      if (match) {
        url = "http://127.0.0.1:" + match[1];
        break;
      }
    }
  } else {
    const origin = new URL(url);
    if (origin.hostname !== "127.0.0.1")
      assert.equal(origin.protocol, "https:");
    url = origin.origin;
  }
  assert(url);
  const health = await fetch(url + "/healthz", {
    signal: AbortSignal.timeout(120000),
  });
  assert.equal((await health.json()).ok, true);
  const page = await (await fetch(url + "/")).text();
  assert.match(page, /<title>UNOX/);
  const js = page.match(/src="(\/assets\/[^"]+\.js)"/)[1];
  const bundle = await (await fetch(url + js)).text();
  assert.ok(
    bundle.includes("Robar 1 carta") &&
      !bundle.includes("Robar hasta poder jugar"),
  );
  await parallel(tables, async (t) => {
    const [host, ...guests] = t.people;
    const r = await post(t, host, {
      type: "create",
      name: host.name,
      hard: t.hard,
      theme: t.i % 3,
      rules: { ...defaults, minutes: t.minutes },
    });
    t.code = r.code;
    await parallel(guests, (p) => post(t, p, { type: "join", name: p.name }));
  });
  assert.equal(new Set(tables.map((t) => t.code)).size, tables.length);
  console.log("5 salas activas, de 2 a 6 participantes (20 sesiones).");
  await parallel(tables, async (t) => {
    const foreign = tables[(t.i + 1) % tables.length].people[0];
    await post(t, foreign, { type: "sync" }, 400);
    await post(t, foreign, { type: "chat", text: "ajeno" }, 400);
    await parallel(t.people, (p) =>
      post(t, p, { type: "chat", text: t.code + " " + p.name }),
    );
    const started = await post(t, t.people[0], { type: "start" });
    assert.equal(started.players.length, t.people.length);
    assert.equal(started.hard, t.hard);
    assert.equal(started.rules.minutes, t.minutes);
    assert.equal(started.theme, t.i % 3);
    assert.equal(started.messages.length, t.people.length);
    assert.ok(started.messages.every((m) => m.text === t.code + " " + m.name));
    t.start = started;
  });
  console.log(
    "Modos, temporizadores, mensajes simultáneos y acceso por sesión correctos.",
  );
  await parallel(tables, async (t) => {
    const [host] = t.people;
    const b = t.start;
    const c = b.hand.find((c) => can(b, c));
    const action = c
      ? { type: "play", card: c.id, seat: 1, color: 1, seq: b.seq }
      : { type: "draw", seq: b.seq };
    const actions = await Promise.allSettled([
      post(t, host, action),
      post(t, host, action),
    ]);
    assert.equal(actions.filter((x) => x.status === "fulfilled").length, 1);
    const failure = actions.find((x) => x.status === "rejected").reason;
    assert.equal(failure.actual, 400);
    assert.match(failure.message, /mesa cambió/);
    const after = actions.find((x) => x.status === "fulfilled").value;
    if (!c) assert.equal(after.hand.length, b.hand.length + 1);
    await parallel(t.people, async (p) => {
      const state = await sync(t, p);
      assert.equal(state.rev, b.rev + 1);
      assert.equal(state.seq, after.seq);
      assert.equal(state.turn, after.turn);
      assert.equal(state.players[state.me].name, p.name);
      assert.equal(state.hand.length, state.players[state.me].n);
      assert(
        !state.deck &&
          !state.pile &&
          state.players.every((x) => !("key" in x) && !("hand" in x)),
      );
      assert.deepEqual(state.top, after.top);
      assert.equal(state.code, t.code);
    });
  });
  console.log(
    "Jugadas simultáneas, reintentos duplicados, turnos y manos privadas correctos.",
  );
  // Dos salas usan los mismos identificadores de audio para verificar el filtro por sala.
  const ids = [crypto.randomUUID(), crypto.randomUUID()];
  await parallel(tables.slice(0, 2), async (t) => {
    const [a, b] = t.people;
    await parallel([a, b], (p, i) =>
      post(t, p, { type: "mic", voiceId: ids[i], pub: "A".repeat(87) + "=" }),
    );
    const send = (p, id, data) =>
      post(t, p, { id, after: 0, data }, 200, "voz");
    await send(a, ids[0], { [ids[1]]: t.code });
    const result = await send(b, ids[1]);
    assert.deepEqual(
      result.entries.map((e) => e.audio),
      [t.code],
    );
    await post(t, tables[4].people[0], { id: ids[0], after: 0 }, 400, "voz");
  });
  console.log("Paquetes de prueba del canal de voz aislados por sala.");
} finally {
  try {
    await parallel(
      tables.filter((t) => t.code),
      async (t) => {
        await parallel(t.people, (p) => post(t, p, { type: "leave" }));
        const gone = await post(t, t.people[0], { type: "sync" }, 400);
        assert.match(gone.error, /no existe/);
      },
    );
  } finally {
    if (server && server.exitCode == null) {
      const done = once(server, "exit");
      server.kill();
      await done;
    }
    if (folder) rmSync(folder, { recursive: true, force: true });
  }
}
console.log(url, requests + " solicitudes API. Salas de prueba cerradas.");
