import {
  create,
  act,
  view,
  tick,
  can,
  deck,
  info,
  prune,
  turnChoice,
} from "../lib/game.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
function match(hard, n = 2) {
  const room = create("ABCDZ", hard);
  for (let i = 0; i < n; i++)
    act(room, "p" + i, { type: "join", name: "Jugador " + (i + 1) });
  act(room, "p0", { type: "start" });
  return room;
}
test("Sala, chat, privacidad y anfitrión", () => {
  const r = match(false, 3);
  act(r, "p0", { type: "chat", text: "hola!" });
  const b = view(r, "p1");
  assert.equal(b.messages[0].text, "hola!");
  assert.equal(b.players[0].hand, undefined);
  assert.equal(b.players[0].key, undefined);
  assert.equal(b.pile, undefined);
  assert.equal(b.deck, undefined);
  assert.throws(() => act(r, "p1", { type: "draw", seq: r.seq }));
  assert.throws(() => view(r, "outsider"));
  act(r, "p0", { type: "leave" });
  assert.equal(r.host, 1);
  assert(r.players[0].bot);
});
test("Solo No Mercy exige robos de igual o mayor valor", () => {
  for (const hard of [true, false]) {
    const r = match(hard);
    r.floor = 4;
    r.pending = 8;
    const b = view(r, "p0");
    assert.equal(can(b, { c: 1, v: "+2", id: 0 }), !hard);
    assert(can(b, { c: -1, v: "+6", id: 1 }));
    act(r, "p0", { type: "draw", seq: r.seq });
    assert.equal(r.players[0].hand.length, 15);
    assert.equal(r.turn, 1);
  }
});
test("Eliminación y revancha", () => {
  const r = match(true);
  r.pending = 26;
  r.floor = 10;
  act(r, "p0", { type: "draw", seq: r.seq });
  assert(r.players[0].out);
  assert.equal(r.phase, "over");
  assert.equal(r.winner, 1);
  act(r, "p0", { type: "start" });
  assert.equal(r.round, 2);
  assert.equal(r.players[0].hand.length, 7);
  assert.equal(r.players[0].out, false);
});
for (const hard of [false, true])
  test(
    (hard ? "No Mercy" : "Clásico") + " · 250 rondas con 2 a 6 jugadores",
    () => {
      for (let j = 0; j < 250; j++) {
        const r = match(hard, (j % 5) + 2);
        const count = r.players.length * 7 + r.deck.length + 1;
        for (let i = 0; i < 5000 && r.phase === "game"; i++) {
          assert(!r.players[r.turn].out);
          if (r.race) r.race.until = 0;
          r.at = 0;
          assert(tick(r));
          const cards = [
            ...r.deck,
            ...r.pile,
            ...r.players.flatMap((x) => x.hand),
          ];
          assert.equal(cards.length, count);
          assert.equal(new Set(cards.map((c) => c.id)).size, count);
        }
        assert.equal(r.phase, "over");
        assert(r.winner >= 0);
      }
    },
  );

test("Mazos sin Supernova en los dos modos", () => {
  for (const hard of [false, true]) {
    const cards = deck(hard);
    assert.equal(cards.length, hard ? 176 : 108);
    assert.equal(cards.filter((c) => c.v === "nova").length, 0);
    assert.equal(cards.filter((c) => c.v === "spin").length, hard ? 8 : 0);
    assert.equal(cards.filter((c) => c.v === "r+4").length, hard ? 8 : 0);
  }
});
test("Al acumular, el bot conserva el robo más alto", () => {
  const r = match(true);
  r.floor = 4;
  r.pending = 4;
  r.at = 0;
  r.players[0].hand = [
    { id: 700, c: -1, v: "+10" },
    { id: 701, c: 2, v: "+4" },
  ];
  tick(r);
  assert.equal(r.pending, 8);
  assert.equal(r.players[0].hand[0].v, "+10");
});
test("La selección de mesa es del anfitrión y no altera el turno ni el modo", () => {
  const room = match(true, 3);
  const prev = room.seq;
  assert.throws(() => act(room, "p1", { type: "theme", theme: 1 }));
  assert.throws(() => act(room, "p0", { type: "theme", theme: 99 }));
  act(room, "p0", { type: "theme", theme: 2 });
  assert.equal(view(room, "p2").theme, 2);
  assert.equal(room.hard, true);
  assert.equal(room.seq, prev);
});
test("Los mensajes de conexión son solo para el destinatario en voz", () => {
  const r = match(false, 3);
  const a = crypto.randomUUID(),
    b = crypto.randomUUID(),
    pub = "A".repeat(87) + "=";
  act(r, "p0", { type: "mic", voiceId: a, pub });
  act(r, "p1", { type: "mic", voiceId: b, pub });
  const msg = {
    type: "signal",
    voiceId: a,
    to: b,
    kind: "offer",
    sdp: "v=0\r\nm=audio 9",
  };
  act(r, "p0", msg);
  assert.equal(view(r, "p1").signals.length, 1);
  assert.equal(view(r, "p0").signals.length, 0);
  assert.equal(view(r, "p2").signals.length, 0);
  assert.equal(view(r, "p2").players[0].voice.pub, "");
  assert.throws(() => act(r, "p2", msg));
  act(r, "p1", { type: "mic", voiceId: b, pub, muted: true });
  assert(view(r, "p0").players[1].voice.muted);
  act(r, "p0", { type: "hangup", voiceId: a });
  assert.equal(view(r, "p1").signals.length, 0);
  assert.throws(() => act(r, "p0", msg));
});
test("La tensión crece con cuatro robos encadenados y se reinicia al robar", () => {
  const r = match(true, 5);
  const values = ["+2", "+4", "+6", "+10"];
  for (let i = 0; i < 4; i++) {
    r.players[i].hand.push({
      v: values[i],
      c: i < 2 ? r.color : -1,
      id: i + 800,
    });
    act(r, "p" + i, { type: "play", card: i + 800, color: 0, seq: r.seq });
    assert.equal(r.pending, [2, 6, 12, 22][i]);
  }
  assert.equal(view(r, "p4").pending, 22);
  act(r, "p4", { type: "draw", seq: r.seq });
  assert.equal(r.players[4].hand.length, 29);
  assert.equal(r.pending, 0);
});

test("Captura de +4 clásico sin cartas para sumar: 4 a 8, un solo robo, cede turno", () => {
  const r = match(false);
  r.pile = [{ id: 300, v: "+4", c: -1 }];
  r.color = 0;
  r.pending = 4;
  r.floor = 4;
  r.players[0].hand = [
    { c: 1, v: "3", id: 301 },
    { c: 0, v: "6", id: 302 },
    { c: -1, v: "wild", id: 303 },
    { c: 0, v: "5", id: 304 },
  ];
  const draw = { type: "draw", seq: r.seq };
  const ui = turnChoice(view(r, "p0"));
  assert.equal(ui.type, "debt");
  assert.equal(ui.required, true);
  assert.equal(ui.label, "Robar 4 cartas");
  assert.equal(turnChoice(view(r, "p1")), null);
  assert.throws(() =>
    act(r, "p0", { type: "play", card: 303, color: 1, seq: r.seq }),
  );
  const left = r.deck.length;
  act(r, "p0", draw);
  assert.equal(r.deck.length, left - 4);
  assert.equal(r.players[0].hand.length, 8);
  assert.equal(r.pending, 0);
  assert.equal(r.floor, 0);
  assert.equal(r.drawn, 0);
  assert.equal(r.turn, 1);
  assert.equal(r.color, 0);
  assert.throws(() => act(r, "p0", draw));
  assert.equal(r.players[0].hand.length, 8);
});
test("Se puede aceptar el acumulado aun con cartas para sumar", () => {
  for (const hard of [false, true]) {
    const r = match(hard);
    r.pending = 14;
    r.floor = 10;
    r.players[0].hand = [
      { id: 401, c: 1, v: "+2" },
      { id: 402, c: -1, v: hard ? "+10" : "+4" },
    ];
    const ui = turnChoice(view(r, "p0"));
    assert.equal(ui.required, false);
    assert.equal(
      ui.help,
      hard ? "Podés sumar con +10." : "Podés sumar con +2 o +4.",
    );
    assert.equal(ui.label, "Robar 14 cartas");
    act(r, "p0", { type: "draw", seq: r.seq });
    assert.equal(r.players[0].hand.length, 16);
    assert.equal(r.turn, 1);
  }
});
test("Si no da el mínimo en No Mercy, no se ofrece apilar y se advierte la eliminación", () => {
  const r = match(true);
  r.pending = 22;
  r.floor = 10;
  r.players[0].hand = Array.from({ length: 8 }, (_, i) => ({
    id: 500 + i,
    c: -1,
    v: i % 2 ? "+6" : "r+8",
  }));
  const ui = turnChoice(view(r, "p0"));
  assert.equal(ui.required, true);
  assert.equal(ui.loss, true);
  act(r, "p0", { type: "draw", seq: r.seq });
  assert(r.players[0].out);
  assert.equal(turnChoice(view(r, "p0")), null);
});
test("Robar, jugar la nueva o pasar, y ruleta muestran la acción correcta", () => {
  const r = match(false);
  r.pile = [{ id: 600, c: 0, v: "9" }];
  r.color = 0;
  r.players[0].hand = [{ id: 601, c: 1, v: "4" }];
  r.deck.push({ id: 602, c: 0, v: "5" });
  assert.equal(turnChoice(view(r, "p0")).required, true);
  act(r, "p0", { type: "draw", seq: r.seq });
  assert.equal(turnChoice(view(r, "p0")).type, "pass");
  assert.equal(view(r, "p1").drawn, 0);
  assert.throws(() => act(r, "p0", { type: "draw", seq: r.seq }));
  act(r, "p0", { type: "pass", seq: r.seq });
  r.roulette = true;
  assert.equal(turnChoice(view(r, "p1")).type, "roulette");
});

test("Los nombres distinguen el +4 de color del comodín clásico", () => {
  assert.equal(info("+4", false)[0], "Comodín Toma 4");
  assert.equal(info("+4", true)[0], "Toma 4");
  assert.equal(info("wild", false)[0], "Comodín multicolor");
  assert.equal(info("r+4", true)[0], "Comodín reversa toma 4");
  assert.equal(info("spin", true)[0], "Comodín ruleta de color");
  assert.equal(info("skip", true)[0], "Salta");
  assert.equal(info("clean", true)[0], "Tira un color");
  assert.equal(info("again", true)[0], "Salta a todos");
});

test("Las rondas de la versión anterior vuelven a la sala sin sustituir cartas", () => {
  for (const hard of [false, true]) {
    const r = match(hard);
    act(r, "p0", { type: "chat", text: "¿Otra?" });
    delete r.deckVersion;
    r.players[0].hand[0] = { id: 700, v: "nova", c: -1 };
    r.pending = 4;
    r.rev = 15;
    r.theme = 2;
    assert.equal(prune(r), true);
    assert.equal(prune(r), false);
    assert.equal(r.phase, "lobby");
    assert.equal(r.rev, 15);
    assert.equal(r.theme, 2);
    assert.equal(r.code, "ABCDZ");
    assert.equal(r.pending, 0);
    assert.equal(r.deck.length + r.pile.length, 0);
    assert(r.players.every((p) => p.hand.length === 0));
    assert.equal(view(r, "p1").messages[0].text, "¿Otra?");
    act(r, "p0", { type: "start" });
    assert.equal(prune(r), false);
    assert.equal(r.phase, "game");
    assert.equal(r.deck.length + 15, hard ? 176 : 108);
  }
});

test("En la ruleta el siguiente jugador elige, recibe hasta la coincidencia y pierde turno", () => {
  const r = match(true, 3);
  r.players[0].hand[0] = { id: 701, c: -1, v: "spin" };
  r.deck.push(
    { id: 702, c: 2, v: "4" },
    { id: 703, c: -1, v: "+6" },
    { id: 704, c: 0, v: "1" },
  );
  act(r, "p0", { type: "play", seq: r.seq, card: 701 });
  assert.equal(r.turn, 1);
  assert.equal(r.roulette, true);
  assert.throws(() => act(r, "p1", { type: "draw", seq: r.seq }));
  act(r, "p1", { type: "draw", seq: r.seq, color: 2 });
  assert.equal(r.players[1].hand.length, 10);
  assert.deepEqual(
    r.players[1].hand.slice(-3).map((c) => c.id),
    [704, 703, 702],
  );
  assert.equal(r.color, 2);
  assert.equal(r.turn, 2);
  assert.equal(r.roulette, false);
});

test("Precoz conserva la carta y suma dos sin mover turno, acumulado ni reloj", () => {
  for (const hard of [true, false]) {
    const r = match(hard, 3);
    r.pending = r.floor = 4;
    const c = { id: 898, c: -1, v: "+4" };
    r.players[1].hand[0] = c;
    const { at, seq, turn } = r,
      top = r.pile.at(-1);
    act(r, "p1", { type: "play", card: c.id, seq });
    assert.equal(r.players[1].hand.length, 9);
    assert.equal(r.players[1].hand[0], c);
    assert.equal(r.at, at);
    assert.equal(r.seq, seq);
    assert.equal(r.turn, turn);
    assert.equal(r.pending, 4);
    assert.equal(r.pile.at(-1), top);
    assert.match(view(r, "p2").penalty.message, /Precoz/);
    assert.throws(() => act(r, "p1", { type: "play", card: 9999, seq }));
    assert.throws(() =>
      act(r, "p1", { type: "play", card: c.id, seq: seq - 1 }),
    );
    r.rules.early = false;
    assert.throws(() => act(r, "p1", { type: "play", card: c.id, seq }));
    assert.equal(r.players[1].hand.length, 9);
  }
});
test("Precoz respeta la ruleta y la eliminación", () => {
  const r = match(true);
  r.roulette = true;
  r.players[1].hand.push(...r.deck.splice(0, 21));
  act(r, "p1", { type: "play", card: r.players[1].hand[0].id, seq: r.seq });
  assert.equal(r.players[1].hand.length, 30);
  assert.equal(r.phase, "over");
  assert.equal(r.winner, 0);
});
test("El 0 intercambia con el rival elegido y nunca revela manos ajenas", () => {
  const r = match(false, 3);
  r.rules.zero = "swap";
  r.players[0].hand[0] = { id: 800, c: r.color, v: "0" };
  const hands = r.players.map((p) => [...p.hand]);
  const play = { type: "play", card: 800, seq: r.seq };
  assert.throws(() => act(r, "p0", { ...play, seat: 0 }));
  assert.throws(() => act(r, "p0", play));
  act(r, "p0", { ...play, seat: 2 });
  assert.deepEqual(view(r, "p0").hand, hands[2]);
  assert.deepEqual(view(r, "p2").hand, hands[0].slice(1));
  assert.deepEqual(view(r, "p1").hand, hands[1]);
  assert.equal(view(r, "p1").players[2].hand, undefined);
  assert.equal(r.turn, 1);
});
test("El 7 rota en ambos sentidos y salta a quien quedó fuera", () => {
  for (const dir of [1, -1]) {
    const r = match(true, 4);
    r.dir = dir;
    r.players[1].out = true;
    r.rules.seven = "rotate";
    r.players[0].hand[0] = { id: 807, c: r.color, v: "7" };
    const hands = r.players.map((p) => [...p.hand]);
    act(r, "p0", { type: "play", card: 807, seq: r.seq });
    assert.equal(r.turn, dir === 1 ? 2 : 3);
    assert.deepEqual(r.players[r.turn].hand, hands[0].slice(1));
    assert.deepEqual(r.players[0].hand, hands[dir === 1 ? 3 : 2]);
    assert.deepEqual(r.players[1].hand, hands[1]);
  }
});
test("Solo el anfitrión configura la sala, el reparto y el reloj antes de jugar", () => {
  const r = create("TEST2", true);
  for (const k of ["a", "b"]) act(r, k, { type: "join", name: k });
  const settings = {
    type: "mode",
    hard: false,
    rules: {
      ...r.rules,
      initial: 10,
      seconds: 30,
      stack: false,
      zero: "normal",
      seven: "swap",
    },
  };
  assert.throws(() => act(r, "b", settings));
  assert.throws(() =>
    act(r, "a", { ...settings, rules: { ...settings.rules, initial: 57 } }),
  );
  act(r, "a", settings);
  const then = Date.now();
  act(r, "a", { type: "start" });
  assert.throws(() => act(r, "a", settings));
  assert.equal(view(r, "b").hand.length, 10);
  assert(r.at >= then + 30000 && r.at <= Date.now() + 30000);
  assert.deepEqual(view(r, "b").rules, settings.rules);
  r.pending = 2;
  r.floor = 2;
  assert(!can(view(r, "a"), { v: "+4", c: -1, id: 777 }));
  r.pending = 0;
  r.floor = 0;
  const hand = r.players[1].hand;
  r.players[0].hand[0] = { id: 888, c: r.color, v: "7" };
  act(r, "a", { type: "play", card: 888, seq: r.seq });
  assert.equal(r.players[0].hand, hand);
});
test("El 0 o el 7 como última carta ganan sin regalar la victoria", () => {
  for (const v of ["0", "7"]) {
    const r = match(false, 4);
    r.rules.zero = "swap";
    r.rules.seven = "rotate";
    r.players[0].hand = [{ id: 702, c: r.color, v }];
    act(r, "p0", { type: "play", card: 702, seq: r.seq });
    assert.equal(r.winner, 0);
  }
});

function penultimate(hard = false, v = "4") {
  const r = match(hard, 3);
  if (v === "7") r.rules.seven = "rotate";
  r.players[0].hand = [
    { id: 910, v, c: r.color },
    { id: 911, v: "1", c: 2 },
  ];
  act(r, "p0", { type: "play", card: 910, seq: r.seq });
  return r;
}
test("¡UNO! protege a quien canta primero y cierra la ventana a reclamos tardíos", () => {
  const r = penultimate();
  const seq = r.seq;
  assert.equal(view(r, "p2").race.seat, 0);
  assert.equal(turnChoice(view(r, "p1")), null);
  assert.throws(() => act(r, "p1", { type: "draw", seq }));
  act(r, "p0", { type: "uno", seq });
  assert(!r.race);
  assert.throws(() => act(r, "p1", { type: "uno", seq }));
  assert.equal(r.players[0].hand.length, 1);
  assert.equal(r.turn, 1);
});
test("Dos acusaciones sobre la misma jugada solo suman dos cartas y mantienen el acumulado", () => {
  const r = penultimate(true, "+2");
  const seq = r.seq;
  act(r, "p2", { type: "uno", seq });
  assert.throws(() => act(r, "p1", { type: "uno", seq }));
  assert.throws(() => act(r, "p0", { type: "uno", seq }));
  assert.equal(r.players[0].hand.length, 3);
  assert.equal(r.turn, 1);
  assert.equal(r.pending, 2);
  assert.equal(r.floor, 2);
  assert.equal(r.players[2].hand.length, 7);
});
test("Al vencer el plazo sin reclamo no se penaliza ni se cambia el turno", () => {
  const r = penultimate();
  r.race.until = Date.now() - 1;
  assert(tick(r));
  assert(!r.race);
  assert.equal(r.players[0].hand.length, 1);
  assert.equal(r.turn, 1);
  assert.throws(() => act(r, "p2", { type: "uno", seq: r.seq }));
});
test("La última carta rotada queda a nombre de quien la recibe y los bots reaccionan con retraso", () => {
  const r = penultimate(true, "7");
  assert.equal(r.race.seat, 1);
  act(r, "p0", { type: "uno", seq: r.seq });
  assert.equal(r.players[1].hand.length, 3);
  const b = match(false, 2);
  b.players[1].bot = true;
  b.players[0].hand = [
    { id: 650, v: "8", c: b.color },
    { id: 651, v: "6", c: 2 },
  ];
  act(b, "p0", { type: "play", seq: b.seq, card: 650 });
  assert.equal(view(b, "p0").reaction, undefined);
  assert(b.reaction.at > Date.now());
  assert(!tick(b));
  b.reaction.at = 0;
  assert(tick(b));
  assert.equal(b.players[0].hand.length, 3);
});
test("El tiempo global impide cerrar con una jugada tardía y excluye a eliminados", () => {
  const r = match(true, 3);
  r.players[1].hand.length = 2;
  r.players[2].hand.length = 1;
  r.players[2].out = true;
  const n = r.players[0].hand.length;
  r.endsAt = Date.now();
  act(r, "p0", { type: "draw", seq: r.seq });
  assert.equal(r.phase, "over");
  assert.equal(r.winner, 1);
  assert.equal(r.players[0].hand.length, n);
  act(r, "p0", { type: "start" });
  assert(r.endsAt > Date.now() + 14 * 60000);
  assert.equal(r.timedWinners, undefined);
});
test("El empate por tiempo comparte el resultado y el límite prevalece sobre UNO", () => {
  const r = penultimate();
  r.players[1].hand.length = 1;
  r.endsAt = 1;
  act(r, "p2", { type: "uno", seq: r.seq });
  assert.equal(r.winner, -1);
  assert.equal(r.phase, "over");
  assert.deepEqual(r.timedWinners, ["Jugador 1", "Jugador 2"]);
  assert.equal(r.players[0].hand.length, 1);
  assert.equal(r.race, undefined);
});
test("Se pueden cambiar las habilidades del 5 y el 10, y jugar sin reloj general", () => {
  for (const [v, e, next] of [
    ["5", "skip", 2],
    ["10", "again", 0],
    ["5", "rev", 2],
    ["5", "normal", 1],
  ]) {
    const r = match(true, 3);
    const x = create("ABCDE", true, {
      ...r.rules,
      minutes: 0,
      extra: { [v]: e },
    });
    for (let i = 0; i < 3; i++)
      act(x, "q" + i, { type: "join", name: "J" + i, avatar: 1151 });
    act(x, "q0", { type: "start" });
    assert.equal(view(x, "q1").players[0].avatar, 1151);
    assert(!x.endsAt);
    x.players[0].hand[0] = { id: 800, c: x.color, v };
    act(x, "q0", { type: "play", seq: x.seq, card: 800 });
    assert.equal(x.turn, next);
    assert.equal(x.dir, e === "rev" ? -1 : 1);
  }
});
test("El servidor rechaza duraciones y efectos ajenos al editor", () => {
  const r = match(false);
  for (const bad of [
    { minutes: 1 },
    { extra: { 5: "win" } },
    { extra: { "+2": "skip" } },
    { zero: "magic" },
  ])
    assert.throws(() => create("ABCDE", false, { ...r.rules, ...bad }));
});

for (const hard of [false, true]) {
  const mode = hard ? "No Mercy" : "Clásico";
  function stuck() {
    const r = match(hard, 3);
    r.color = 1;
    r.pile = [{ id: 800, c: 1, v: "8" }];
    r.players[0].hand = [{ id: 801, c: 2, v: "+2" }];
    r.deck = [
      { id: 802, c: 1, v: "4" },
      { id: 803, c: 3, v: "6" },
    ];
    return r;
  }
  test(
    mode + " · una carta que no sirve se conserva y el turno pasa solo",
    () => {
      const r = stuck();
      const seq = r.seq;
      assert.equal(turnChoice(view(r, "p0")).label, "Robar 1 carta");
      act(r, "p0", { type: "draw", seq });
      assert.deepEqual(
        r.players[0].hand.map((c) => c.id),
        [801, 803],
      );
      assert.equal(r.deck.at(-1).id, 802);
      assert.equal(r.turn, 1);
      assert.equal(r.drawn, 0);
      assert.throws(() => act(r, "p0", { type: "draw", seq }));
      assert.equal(r.players[0].hand.length, 2);
    },
  );
  test(
    mode + " · la nueva jugable se puede jugar o conservar, sin repetir robo",
    () => {
      for (const pass of [true, false]) {
        const r = stuck();
        r.deck.reverse();
        act(r, "p0", { type: "draw", seq: r.seq });
        assert.equal(r.turn, 0);
        assert.equal(r.drawn, 802);
        assert.equal(turnChoice(view(r, "p0")).type, "pass");
        assert.throws(() => act(r, "p0", { type: "draw", seq: r.seq }));
        act(r, "p0", { type: pass ? "pass" : "play", card: 802, seq: r.seq });
        assert.equal(r.turn, 1);
        assert.equal(r.players[0].hand.length, pass ? 2 : 1);
        assert.equal(r.drawn, 0);
      }
    },
  );
  test(
    mode + " · el bot roba una sola carta y respeta el sentido inverso",
    () => {
      const r = stuck();
      r.dir = -1;
      r.players[0].bot = true;
      r.at = 0;
      assert(tick(r));
      assert.equal(r.turn, 2);
      assert.equal(r.players[0].hand.length, 2);
      assert.equal(r.deck.length, 1);
    },
  );
}

test("La mesa mantiene sus asientos al invertir y salta eliminados en todos los clientes", () => {
  const r = match(true, 5);
  r.players[4].out = true;
  r.players[0].hand[0] = { id: 501, c: r.color, v: "rev" };
  act(r, "p0", { type: "play", seq: r.seq, card: 501 });
  for (let j = 0; j < 5; j++) {
    const b = view(r, "p" + j);
    assert.deepEqual(
      b.players.map((p) => p.name),
      r.players.map((p) => p.name),
    );
    assert.equal(b.turn, 3);
    assert.equal(b.following, 2);
    assert.equal(b.dir, -1);
    assert.match(b.lastMove, /invirtió/);
  }
});
test("Sin habilidades al crear. Tras robar comodín se permite la amarilla anterior o pasar", () => {
  for (const hard of [false, true])
    for (const card of [102, 103, null]) {
      const r = match(hard, 3);
      assert.deepEqual(
        [r.rules.zero, r.rules.seven, r.rules.extra],
        ["normal", "normal", {}],
      );
      r.color = 3;
      r.players[0].hand = [
        { id: 102, c: 3, v: "6" },
        { id: 101, c: 2, v: "8" },
      ];
      r.deck.push({ id: 103, c: -1, v: "wild" });
      assert.equal(turnChoice(view(r, "p0")).type, "draw");
      act(r, "p0", { type: "draw", seq: r.seq });
      assert(can(view(r, "p0"), r.players[0].hand[0]));
      assert.throws(() => act(r, "p0", { type: "draw", seq: r.seq }));
      act(r, "p0", {
        type: card ? "play" : "pass",
        seq: r.seq,
        card,
        color: 0,
      });
      assert.equal(r.turn, 1);
      assert.equal(r.players[0].hand.length, card ? 2 : 3);
    }
});
test("Rendirse sin alterar el turno ajeno, pasar una deuda y cerrar con el último activo", () => {
  const r = match(true, 4);
  const old = r.seq;
  act(r, "p1", { type: "resign" });
  assert.equal(r.seq, old);
  assert.equal(view(r, "p1").hand.length, 0);
  assert.equal(view(r, "p0").following, 2);
  r.pending = 6;
  act(r, "p0", { type: "resign" });
  assert.equal(r.turn, 2);
  assert.equal(r.pending, 6);
  assert.equal(r.drawn, 0);
  act(r, "p2", { type: "resign" });
  assert.equal(r.winner, 3);
  assert.equal(r.phase, "over");
});
test("Editar reglas en vivo conserva reparto, mesa, tiempo transcurrido y reloj general", () => {
  const r = match(false, 3);
  const prior = structuredClone(r);
  const a = {
    type: "settings",
    rules: { ...r.rules, seconds: 90, initial: 10, extra: { 5: "skip" } },
  };
  assert.throws(() => act(r, "p1", a));
  act(r, "p0", a);
  for (const k of ["players", "pile", "deck", "seq", "turn", "endsAt", "round"])
    assert.deepEqual(r[k], prior[k]);
  assert.equal(r.at, prior.at + 30000);
  assert.equal(r.rules.initial, 7);
  assert.equal(r.rules.extra[5], "skip");
});
test("Eliminación al aceptar un acumulado en No Mercy oculta la mano sin afectar el orden", () => {
  const r = match(true, 4);
  r.players[0].hand = r.deck.splice(0, 29);
  r.pending = 2;
  r.floor = 2;
  act(r, "p0", { type: "draw", seq: r.seq });
  const b = view(r, "p0");
  assert.equal(b.players[0].out, true);
  assert.equal(b.hand.length, 0);
  assert.equal(turnChoice(b), null);
  assert.equal(b.turn, 1);
  assert.equal(b.following, 2);
  assert.equal(b.pending, 0);
});
test("Reacciones válidas en el chat y en la mesa, sin alterar el turno", () => {
  const r = match(false, 3);
  const seq = r.seq;
  act(r, "p1", { type: "react", text: "😂" });
  assert.equal(view(r, "p2").messages.at(-1).emoji, true);
  assert.throws(() => act(r, "p2", { type: "react", text: "otro" }));
  assert.equal(r.seq, seq);
});
