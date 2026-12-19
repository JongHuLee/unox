export const colors = ["Rojo", "Azul", "Verde", "Amarillo"];
export type Card = { id: number; c: number; v: string };
export type Seat = {
  voice?: Voice;
  key: string;
  name: string;
  avatar: number;
  bot: boolean;
  hand: Card[];
  out: boolean;
};
export const reactions = {
  Humor: ["😂", "🤣", "🤡", "😜", "🙃", "😎"],
  Sustos: ["😱", "🫣", "😰", "😨", "😵", "👻"],
  Frustración: ["😤", "😫", "🤦", "😭", "😡", "💀"],
  "Elogios y sorpresa": ["👏", "🔥", "🤯", "😍", "🏆", "😮"],
};
export type Message = {
  emoji?: boolean;
  name: string;
  avatar: number;
  text: string;
  time: number;
};
export const effectLabels = {
  normal: "Normal",
  swap: "Intercambio",
  rotate: "Rotación",
  skip: "Salta",
  rev: "Reversa",
  again: "Repetir turno",
};
export type Effect = keyof typeof effectLabels;
export const numbers = (hard: boolean) =>
  Array.from({ length: hard ? 11 : 10 }, (_, i) => String(i));
export const matchLengths = [0, 5, 10, 15, 20, 30, 45, 60];
export const raceMs = 4000;
export const avatarCount = 12 * 6 * 4 * 4;

export type Rules = {
  minutes: number;
  extra: Record<string, Effect>;
  zero: Effect;
  seven: Effect;
  early: boolean;
  stack: boolean;
  initial: number;
  seconds: number;
};
export const defaults: Rules = {
  minutes: 15,
  extra: {},
  zero: "normal",
  seven: "normal",
  early: true,
  stack: true,
  initial: 7,
  seconds: 60,
};
function validate({
  zero,
  seven,
  early,
  stack,
  initial,
  seconds,
  minutes = 15,
  extra = {},
}: Rules): Rules {
  const valid = (v: unknown) =>
    typeof v === "string" && Object.hasOwn(effectLabels, v);
  check(
    extra &&
      typeof extra === "object" &&
      !Array.isArray(extra) &&
      Object.entries(extra).every(
        ([k, v]) => /^(?:[1-689]|10)$/.test(k) && valid(v),
      ) &&
      matchLengths.includes(minutes),
    "Revisá los números y la duración.",
  );
  check(
    [zero, seven].every(valid) &&
      typeof early === "boolean" &&
      typeof stack === "boolean" &&
      [5, 7, 10].includes(initial) &&
      [30, 60, 90].includes(seconds),
    "Reglas inválidas.",
  );
  return {
    zero,
    seven,
    early,
    stack,
    initial,
    seconds,
    minutes,
    extra: { ...extra },
  };
}
export function effectOf(v: string, r?: Rules) {
  return (
    (v === "0" ? r?.zero : v === "7" ? r?.seven : r?.extra?.[v]) ?? "normal"
  );
}
export type Room = {
  startedAt?: number;
  lastMove?: string;
  lastActor?: number;
  endsAt?: number;
  timedWinners?: string[];
  race?: { seat: number; until: number };
  reaction?: { seat: number; at: number };
  unoResult?: { seq: number; message: string };
  rules: Rules;
  penalty?: { id: number; seat: number; message: string };
  transfer?: { seq: number; routes: [number, number][] };
  deckVersion?: number;
  theme?: number;
  signals?: Signal[];
  code: string;
  hard: boolean;
  phase: "lobby" | "game" | "over";
  players: Seat[];
  host: number;
  messages: Message[];
  deck: Card[];
  pile: Card[];
  turn: number;
  dir: number;
  color: number;
  pending: number;
  floor: number;
  roulette: boolean;
  drawn: number;
  at: number;
  event: string;
  seq: number;
  winner: number;
  rev: number;
  round: number;
};
export type Action = {
  rules?: Rules;
  pub?: string;
  theme?: number;
  voiceId?: string;
  muted?: boolean;
  to?: string;
  sdp?: string;
  kind?: "offer" | "answer";
  type: string;
  name?: string;
  avatar?: number;
  card?: number;
  color?: number;
  text?: string;
  seat?: number;
  seq?: number;
  hard?: boolean;
};
export const power = (v: string) =>
  v.includes("+") ? Number(v.split("+")[1]) : 0;
export function info(
  v: string,
  hard: boolean,
  rules?: Rules,
): [string, string] {
  const effect = effectOf(v, rules);
  if (effect === "rev" || effect === "skip" || effect === "again")
    return [v + " · " + effectLabels[effect], info(effect, hard)[1]];
  if (effect === "swap")
    return [
      v + " · Intercambio",
      "Elegí un rival. Recibís toda su mano y le das la tuya. Si es tu última carta, ganás.",
    ];
  if (effect === "rotate")
    return [
      v + " · Rotación",
      "Todos pasan su mano al siguiente jugador en el sentido del juego. Si es tu última carta, ganás.",
    ];
  const n = power(v);
  if (n)
    return [
      v.startsWith("r")
        ? "Comodín reversa toma " + n
        : n === 2 || (hard && n === 4)
          ? "Toma " + n
          : (hard ? "Comodín toma " : "Comodín Toma ") + n,
      (v === "r+8" ? "Variante de UNOX. " : "") +
        (v.startsWith("r") ? "Invierte el sentido. " : "") +
        "El siguiente roba " +
        n +
        (rules?.stack === false
          ? " y pierde el turno."
          : hard
            ? " o acumula con un +" + n + " o mayor."
            : " o acumula con otra carta de robo.") +
        (["+6", "+10", "r+4", "r+8"].includes(v) || (v === "+4" && !hard)
          ? " Elegís el color."
          : ""),
    ];
  switch (v) {
    case "rev":
      return [
        "Reversa",
        "Invierte el sentido del juego. Entre dos jugadores, repetís turno.",
      ];
    case "skip":
      return ["Salta", "El siguiente jugador pierde su turno."];
    case "wild":
      return ["Comodín multicolor", "Elegí el color que continúa en la mesa."];
    case "again":
      return [
        "Salta a todos",
        "Todos tus rivales pierden un turno. Volvés a jugar.",
      ];
    case "clean":
      return [
        "Tira un color",
        "Descartá también todas las cartas de este color que tengas.",
      ];
    case "spin":
      return [
        "Comodín ruleta de color",
        "El siguiente jugador elige un color y roba hasta que salga. Los comodines no cuentan. Se queda con todas las cartas y pierde el turno.",
      ];
    default:
      return [
        "Número " + v,
        "Jugala sobre un " + v + " o una carta del mismo color.",
      ];
  }
}
export function can(
  r: Pick<
    Room,
    "roulette" | "pending" | "floor" | "hard" | "color" | "drawn"
  > & { top: Card; rules?: Rules },
  c: Card,
) {
  if (r.roulette) return false;
  if (r.pending)
    return r.rules?.stack !== false && power(c.v) >= (r.hard ? r.floor : 1);
  return c.c === -1 || c.c === r.color || c.v === r.top.v;
}
function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// Composición de referencia: AMDEVDESIGN/avalancha, internal/engine/deck.go
// (22439bb).
export function deck(hard: boolean) {
  const a: Card[] = [];
  function add(c: number, v: string) {
    a.push({ c, v, id: a.length + 1 });
  }
  for (let c = 0; c < 4; c++) {
    add(c, "0");
    if (hard) for (const v of ["0", "rev", "skip", "clean"]) add(c, v);
    for (let i = 0; i < 2; i++) {
      for (let v of "123456789") add(c, v);
      for (let v of [
        "rev",
        "skip",
        "+2",
        ...(hard ? ["10", "+4", "again", "clean"] : []),
      ])
        add(c, v);
    }
    for (let v of hard
      ? ["r+4", "r+4", "+6", "r+8", "+10", "spin", "spin"]
      : ["wild", "+4"])
      add(-1, v);
  }
  return shuffle(a);
}
function seat(key: string, name: string, avatar: number, bot = false): Seat {
  return { key, name, avatar, bot, hand: [], out: false };
}
export function create(
  code: string,
  hard: boolean,
  rules: Rules = defaults,
): Room {
  return {
    rules: validate(rules),
    code,
    hard,
    phase: "lobby",
    players: [],
    host: 0,
    messages: [],
    deck: [],
    pile: [],
    turn: 0,
    dir: 1,
    color: 0,
    pending: 0,
    floor: 0,
    roulette: false,
    drawn: 0,
    at: 0,
    event: "",
    seq: 0,
    winner: -1,
    rev: 0,
    round: 0,
  };
}
function check(condition: unknown, why: string): asserts condition {
  if (!condition) throw Error(why);
}
const top = (r: Room) => r.pile[r.pile.length - 1];
const alive = (r: Room) => r.players.filter((p) => !p.out);
function next(r: Room, i = r.turn) {
  for (let j = 0; j < r.players.length; j++) {
    i = (i + r.dir + r.players.length) % r.players.length;
    if (!r.players[i].out) return i;
  }
  return i;
}
function give(r: Room, p: Seat) {
  if (!r.deck.length && r.pile.length > 1)
    r.deck = shuffle(r.pile.splice(0, r.pile.length - 1));
  const card = r.deck.pop();
  if (card) p.hand.push(card);
  if (r.hard && p.hand.length >= 30) p.out = true;
  return card;
}
function schedule(r: Room) {
  r.seq++;
  r.at = Date.now() + (r.players[r.turn]?.bot ? 1550 : r.rules.seconds * 1000);
}
function start(r: Room) {
  check(r.players.length >= 2, "Agregá un bot o invitá a alguien.");
  Object.assign(r, {
    phase: "game",
    startedAt: Date.now(),
    lastMove: undefined,
    lastActor: undefined,
    endsAt: r.rules.minutes ? Date.now() + r.rules.minutes * 60000 : undefined,
    timedWinners: undefined,
    race: undefined,
    reaction: undefined,
    unoResult: undefined,
    deckVersion: 2,
    deck: deck(r.hard),
    dir: 1,
    turn: r.host,
    pending: 0,
    floor: 0,
    roulette: false,
    drawn: 0,
    winner: -1,
    event: "Se repartieron " + r.rules.initial + " cartas por jugador.",
    penalty: undefined,
    transfer: undefined,
    round: r.round + 1,
  });
  r.pile = r.deck.splice(
    r.deck.findIndex((c) => /^\d/.test(c.v)),
    1,
  );
  r.color = top(r).c;
  for (const p of r.players) {
    p.out = false;
    p.hand = [];
    for (let j = 0; j < r.rules.initial; j++) give(r, p);
  }
  schedule(r);
}
function finish(r: Room, idx: number, steps = 1) {
  const p = r.players[idx],
    live = alive(r);
  r.drawn = 0;
  if ((!p.hand.length && !p.out) || live.length <= 1) {
    r.winner = !p.hand.length && !p.out ? idx : r.players.indexOf(live[0]);
    r.phase = "over";
    r.seq++;
    return;
  }
  if (p.out) {
    steps = 1;
    r.event += " " + p.name + " quedó fuera.";
  }
  for (let j = 0; j < steps; j++) r.turn = next(r);
  schedule(r);
}
function expire(r: Room) {
  if (r.phase !== "game" || !r.endsAt || Date.now() < r.endsAt) return false;
  const live = alive(r);
  const n = Math.min(...live.map((p) => p.hand.length));
  const winners = live.filter((p) => p.hand.length === n);
  r.timedWinners = winners.map((p) => p.name);
  r.winner = winners.length === 1 ? r.players.indexOf(winners[0]) : -1;
  r.event =
    "Tiempo agotado. " +
    (winners.length === 1 ? "Ganó " : "Empataron ") +
    r.timedWinners.join(", ") +
    " con " +
    n +
    (n === 1 ? " carta." : " cartas.");
  r.phase = "over";
  r.seq++;
  r.race = undefined;
  r.reaction = undefined;
  return true;
}
function openRace(r: Room, seat: number) {
  const now = Date.now();
  r.race = { seat, until: now + raceMs };
  r.at = r.race.until;
  r.reaction = undefined;
  // Bots react with a delay. Their planned response is private.
  r.players.forEach((p, i) => {
    if (!p.bot || p.out) return;
    const at =
      now + (seat === i ? 1700 : 2550) + Math.floor(Math.random() * 1250);
    if (!r.reaction || at < r.reaction.at) r.reaction = { seat: i, at };
  });
}
function resolveRace(r: Room, caller?: number) {
  const seat = r.race!.seat;
  const target = r.players[seat];
  if (caller === undefined) r.event = "Nadie cantó ¡UNO! Sigue la partida.";
  else if (caller === seat) r.event = target.name + " cantó ¡UNO! a tiempo.";
  else {
    const before = target.hand.length;
    give(r, target);
    give(r, target);
    const count = target.hand.length - before;
    r.event =
      r.players[caller].name +
      " se adelantó. " +
      target.name +
      " robó " +
      count +
      (count === 1 ? " carta." : " cartas.");
    r.penalty = { seat, id: (r.penalty?.id ?? 0) + 1, message: r.event };
  }
  r.race = undefined;
  r.reaction = undefined;
  schedule(r);
  r.unoResult = { seq: r.seq, message: r.event };
}
function advanceClock(r: Room) {
  if (expire(r)) return true;
  if (r.phase !== "game" || !r.race) return false;
  if (r.reaction && r.reaction.at <= Date.now())
    resolveRace(r, r.reaction.seat);
  else if (Date.now() >= r.race.until) resolveRace(r);
  else return false;
  return true;
}
function play(r: Room, i: number, a: Action) {
  const p = r.players[i];
  check(r.phase === "game" && !p.out, "No estás en la ronda.");
  if (i !== r.turn) {
    check(
      a.type === "play" && r.rules.early && p.hand.some((c) => c.id === a.card),
      "Esperá tu turno.",
    );
    const n = p.hand.length;
    for (let j = 0; j < 2 && !p.out; j++) give(r, p);
    r.event =
      "¡Precoz! " +
      p.name +
      " robó " +
      (p.hand.length - n) +
      (p.hand.length - n === 1 ? " carta" : " cartas") +
      (p.out ? " y quedó fuera." : " por jugar fuera de turno.");
    r.penalty = { id: (r.penalty?.id ?? 0) + 1, seat: i, message: r.event };
    if (p.out && alive(r).length === 1) finish(r, i);
    return;
  }
  const legal = (c: Card) => can({ ...r, top: top(r) }, c);
  if (a.type === "pass") {
    check(r.drawn, "Primero robá una carta.");
    r.lastMove = undefined;
    r.lastActor = i;
    r.event = p.name + " pasó.";
    return finish(r, i);
  }
  if (a.type === "draw") {
    check(!r.drawn, "Jugá una carta válida o pasá.");
    const roulette = r.roulette,
      debt = r.pending;
    if (roulette) {
      check(Number.isInteger(a.color) && colors[a.color!], "Elegí un color.");
      r.color = a.color!;
    }
    let n = 0,
      card: Card | undefined;
    do {
      card = give(r, p);
      if (!card) break;
      n++;
    } while (!p.out && (roulette ? card.c !== r.color : n < debt));
    r.lastMove = undefined;
    r.lastActor = i;
    r.event = p.name + " robó " + n + (n === 1 ? " carta." : " cartas.");
    r.roulette = false;
    r.pending = r.floor = 0;
    if (!p.out && !debt && !roulette && card && legal(card)) {
      r.drawn = card.id;
      schedule(r);
      return;
    }
    if (!debt && !roulette && card && !p.out)
      r.event = p.name + " robó una carta y pasó.";
    return finish(r, i);
  }
  check(a.type === "play", "Acción desconocida.");
  const card = p.hand.find((c) => c.id === a.card);
  check(card && legal(card), "Esa carta no se puede jugar ahora.");
  const v = card.v;
  if (card.c === -1 && v !== "spin")
    check(
      Number.isInteger(a.color) && colors[a.color!],
      "Elegí el próximo color.",
    );
  const effect = p.hand.length > 1 ? effectOf(v, r.rules) : "normal";
  const others = alive(r).filter((o) => o !== p);
  const target = others.length === 1 ? others[0] : r.players[a.seat!];
  if (effect === "swap")
    check(others.includes(target), "Elegí un rival que siga en juego.");
  p.hand.splice(p.hand.indexOf(card), 1);
  if (v === "clean") {
    r.pile.push(...p.hand.filter((c) => c.c === card.c));
    p.hand = p.hand.filter((c) => c.c !== card.c);
  }
  r.pile.push(card);
  r.color = card.c === -1 ? (v === "spin" ? r.color : a.color!) : card.c;
  r.event = p.name + " jugó " + info(v, r.hard)[0] + ".";
  const leftOne = p.hand.length === 1;
  let single = i;
  if (effect === "swap" || effect === "rotate") {
    const routes: [number, number][] = [];
    if (effect === "swap") {
      const j = r.players.indexOf(target);
      routes.push([i, j], [j, i]);
      r.event = p.name + " intercambió su mano con " + target.name + ".";
    } else {
      r.players.forEach((o, j) => {
        if (!o.out) routes.push([j, next(r, j)]);
      });
      r.event = p.name + " rotó todas las manos " + (r.dir === 1 ? "↻" : "↺");
    }
    const hands = r.players.map((o) => o.hand);
    for (const [from, to] of routes) r.players[to].hand = hands[from];
    if (leftOne) single = routes.find(([from]) => from === i)![1];
    r.transfer = { seq: r.seq + 1, routes };
  }
  if (effect === "again" || effect === "skip" || effect === "rev")
    r.event = p.name + " jugó " + info(v, r.hard, r.rules)[0] + ".";
  let steps = 1;
  if (power(v)) {
    r.pending += power(v);
    r.floor = power(v);
  }
  if (v.startsWith("r") || effect === "rev") {
    r.dir *= -1;
    if ((v === "rev" || effect === "rev") && alive(r).length === 2) steps = 0;
  }
  if (v === "again" || effect === "again") steps = 0;
  if (v === "skip" || effect === "skip") steps = 2;
  if (v === "spin") r.roulette = true;
  if (v.startsWith("r") || effect === "rev")
    r.event =
      p.name +
      " invirtió el sentido" +
      (power(v) ? " · +" + r.pending : "") +
      ".";
  else if (steps === 2)
    r.event = p.name + " saltó a " + r.players[next(r)].name + ".";
  else if (!steps) r.event = p.name + " vuelve a jugar.";
  else if (v === "wild")
    r.event = p.name + " eligió " + colors[r.color].toLowerCase() + ".";
  else if (power(v))
    r.event = p.name + " sumó +" + power(v) + " · Total +" + r.pending;
  else if (v === "spin") r.event = p.name + " activó la ruleta de color.";
  else if (effect === "normal" && /^\d+$/.test(v))
    r.event = p.name + " jugó " + v + " · " + colors[r.color];
  r.lastMove = r.event;
  r.lastActor = i;
  finish(r, i, steps);
  if (r.phase === "game" && (leftOne || p.hand.length === 1))
    openRace(r, single);
}
export type Signal = {
  from: string;
  to: string;
  type: "offer" | "answer";
  sdp: string;
  time: number;
};
type Voice = { pub: string; id: string; muted: boolean; time: number };
function removeVoice(r: Room, p: Seat) {
  const id = p.voice?.id;
  if (!id) return;
  delete p.voice;
  r.signals = (r.signals || []).filter((s) => s.from !== id && s.to !== id);
}
export function prune(r: Room) {
  let change = false;
  // Drop the previous deck at the next sync, keeping the room and its seats.
  if (!r.deckVersion && (r.phase !== "lobby" || r.pile.length)) {
    const fresh = create(r.code, r.hard);
    Object.assign(r, fresh, {
      players: r.players,
      messages: r.messages,
      host: r.host,
      round: r.round,
      rev: r.rev,
      seq: r.seq + 1,
    });
    for (const p of r.players) {
      p.hand = [];
      p.out = false;
    }
    change = true;
  }
  if (!r.rules) {
    r.rules = { ...defaults, zero: "normal", seven: "normal", early: false };
    change = true;
  }
  if (r.rules.minutes === undefined) {
    r.rules = validate({
      ...r.rules,
      minutes: r.phase === "game" ? 0 : 15,
      extra: {},
    });
    change = true;
  }
  for (const p of r.players)
    if (p.voice && Date.now() - p.voice.time > 45000) {
      removeVoice(r, p);
      change = true;
    }
  if (r.signals?.some((s) => Date.now() - s.time > 30000)) {
    r.signals = r.signals.filter((s) => Date.now() - s.time <= 30000);
    change = true;
  }
  return change;
}
function voiceAction(r: Room, p: Seat, a: Action) {
  const id = a.voiceId;
  check(
    typeof id === "string" && /^[a-f0-9-]{36}$/.test(id),
    "Código de voz inválido.",
  );
  if (a.type === "mic") {
    if (!p.voice || id !== p.voice.id) {
      check(
        !r.players.some((o) => o.voice?.id === id),
        "Sesión de voz en uso.",
      );
      removeVoice(r, p);
    }
    check(
      typeof a.pub === "string" && /^[A-Za-z0-9+/]{87}=$/.test(a.pub),
      "Clave de voz inválida.",
    );
    check(!p.voice || p.voice.pub === a.pub, "Sesión de voz inválida.");
    p.voice = { id, pub: a.pub, muted: !!a.muted, time: Date.now() };
    return;
  }
  if (a.type === "hangup") {
    if (p.voice?.id === id) removeVoice(r, p);
    return;
  }
  check(id === p.voice?.id, "Voz desconectada.");
  const { to, sdp, kind } = a;
  check(
    typeof to === "string" &&
      to !== id &&
      r.players.some((o) => o.voice?.id === to),
    "Participante desconectado.",
  );
  check(
    typeof sdp === "string" &&
      sdp.length < 11900 &&
      sdp.startsWith("v=0") &&
      sdp.includes("m=audio ") &&
      !/m=(video|application) /.test(sdp),
    "Audio no compatible.",
  );
  check(kind === "offer" || kind === "answer", "Señal inválida.");
  const signals = (r.signals || []).filter((s) => s.from !== id || s.to !== to);
  signals.push({ from: id, to, sdp, type: kind, time: Date.now() });
  r.signals = signals;
}

export function act(r: Room, key: string, a: Action) {
  const i = r.players.findIndex((p) => p.key === key);
  if (a.type === "join" && i === -1) {
    check(r.phase === "lobby", "La partida ya empezó.");
    check(r.players.length < 6, "La sala está llena.");
    const name = String(a.name || "")
      .trim()
      .slice(0, 16);
    check(name, "Escribí tu nombre.");
    check(
      !r.players.some((p) => p.name.toLowerCase() === name.toLowerCase()),
      "Ese nombre ya está en uso.",
    );
    r.players.push(
      seat(
        key,
        name,
        Number.isInteger(a.avatar) && a.avatar! >= 0 && a.avatar! < avatarCount
          ? a.avatar!
          : 0,
      ),
    );
    return;
  }
  check(i !== -1, "Ya no estás en la sala.");
  const p = r.players[i];
  if (a.type === "join" || a.type === "sync") return;
  if (
    r.phase === "game" &&
    expire(r) &&
    ["resign", "settings", "play", "draw", "pass", "uno"].includes(a.type)
  )
    return;
  if (advanceClock(r) && ["uno", "play", "draw", "pass"].includes(a.type))
    return;
  if (a.type === "uno") {
    check(
      r.phase === "game" && r.race && a.seq === r.seq && !p.out,
      "Ya cerró el plazo para cantar ¡UNO!",
    );
    resolveRace(r, i);
    return;
  }
  if (["mic", "signal", "hangup"].includes(a.type)) return voiceAction(r, p, a);
  if (a.type === "settings") {
    check(
      i === r.host && r.phase === "game" && a.rules,
      "Solo el anfitrión puede editar esta partida.",
    );
    const rules = validate({ ...a.rules, initial: r.rules.initial });
    const now = Date.now();
    if (rules.seconds !== r.rules.seconds && !r.players[r.turn].bot && !r.race)
      r.at = Math.max(
        now + 1000,
        r.at + (rules.seconds - r.rules.seconds) * 1000,
      );
    if (rules.minutes !== r.rules.minutes) {
      r.startedAt ??= r.endsAt ? r.endsAt - r.rules.minutes * 60000 : now;
      const end = r.startedAt + rules.minutes * 60000;
      check(
        !rules.minutes || end > now,
        "Ese tiempo ya pasó. Elegí una duración mayor.",
      );
      r.endsAt = rules.minutes ? end : undefined;
    }
    r.rules = rules;
    return;
  }
  if (a.type === "resign") {
    check(r.phase === "game" && !p.out, "Ya no estás jugando.");
    p.out = true;
    r.event = p.name + " se rindió.";
    r.lastActor = i;
    r.lastMove = undefined;
    if (alive(r).length === 1) {
      r.race = undefined;
      r.reaction = undefined;
      finish(r, i);
      return;
    }
    const wasTurn = i === r.turn;
    if (wasTurn) {
      r.turn = next(r);
      r.drawn = 0;
    }
    if (r.race?.seat === i) {
      r.race = undefined;
      r.reaction = undefined;
      schedule(r);
    } else if (wasTurn && !r.race) schedule(r);
    return;
  }
  if (a.type === "theme") {
    check(i === r.host, "Solo el anfitrión puede cambiar la mesa.");
    check(
      Number.isInteger(a.theme) &&
        [0, 1, 2, 3, 4, 5, 6, 7, 8].includes(a.theme!),
      "Elegí una mesa.",
    );
    r.theme = a.theme;
    return;
  }
  if (a.type === "chat" || a.type === "react") {
    const message = String(a.text || "")
      .trim()
      .slice(0, 240);
    check(message, "Escribí un mensaje.");
    if (a.type === "react")
      check(
        Object.values(reactions).flat().includes(message),
        "Reacción inválida.",
      );
    const last = r.messages.findLast((m) => m.name === p.name);
    check(!last || Date.now() - last.time > 350, "Esperá un momento.");
    r.messages.push({
      name: p.name,
      avatar: p.avatar,
      text: message,
      emoji: a.type === "react",
      time: Date.now(),
    });
    if (r.messages.length > 60) r.messages.shift();
    return;
  }
  if (a.type === "leave") {
    removeVoice(r, p);
    if (r.phase === "game") {
      p.bot = true;
      p.key = "";
      p.name = "Bot " + (i + 1);
      if (r.turn === i) schedule(r);
    } else {
      r.players.splice(i, 1);
      if (r.host > i) r.host--;
      if (r.winner > i) r.winner--;
      else if (r.winner === i) r.winner = -1;
    }
    if (r.host === i) r.host = r.players.findIndex((x) => !x.bot);
    return;
  }
  if (["bot", "remove", "start", "lobby", "mode"].includes(a.type)) {
    check(i === r.host, "Solo el anfitrión puede hacerlo.");
    check(r.phase !== "game", "La partida está en curso.");
    if (a.type === "start") return start(r);
    if (a.type === "lobby") {
      r.phase = "lobby";
      return;
    }
    if (a.type === "mode") {
      if (a.rules) r.rules = validate(a.rules);
      r.hard = !!a.hard;
      return;
    }
    if (a.type === "remove") {
      check(r.players[a.seat!]?.bot, "Elegí un bot.");
      r.players.splice(a.seat!, 1);
      if (a.seat! < r.host) r.host--;
      return;
    }
    check(r.players.length < 6, "La sala está llena.");
    const names = ["Pixel", "Nova", "Cosmo", "Luna", "Astro", "Rayo", "Kiwi"];
    const j = names.findIndex((n) => !r.players.some((p) => p.name === n));
    const avatar = [1, 2, 3, 4, 5, 0].find(
      (n) => !r.players.some((p) => p.avatar === n),
    )!;
    r.players.push(seat("", names[j], avatar, true));
    return;
  }
  check(!r.race, "Primero se resuelve ¡UNO!");
  check(a.seq === r.seq, "La mesa cambió. Probá de nuevo.");
  play(r, i, a);
}
export function tick(r: Room) {
  if (advanceClock(r)) return true;
  if (r.race) return false;
  if (r.phase !== "game" || Date.now() < r.at) return false;
  const i = r.turn,
    p = r.players[i];
  const good = p.hand.filter((c) => can({ ...r, top: top(r) }, c));
  // Prioridades adaptadas de botPlay y botColor en Avalancha.
  // Reservar los comodines y, al acumular, gastar el menor robo legal.
  const cost = (c: Card) =>
    r.pending ? power(c.v) : c.c < 0 ? 2 : /^\d/.test(c.v) ? 0 : 1;
  const card = shuffle(good).sort((a, b) => cost(a) - cost(b))[0];
  const counts = colors.map((_, n) => p.hand.filter((c) => c.c === n).length);
  const max = Math.max(...counts);
  const color = max
    ? counts.indexOf(max)
    : Math.floor(Math.random() * colors.length);
  const target = alive(r)
    .filter((o) => o !== p)
    .sort((a, b) => a.hand.length - b.hand.length)[0];
  play(
    r,
    i,
    card
      ? { type: "play", card: card.id, color, seat: r.players.indexOf(target) }
      : { type: "draw", color },
  );
  return true;
}
export function view(r: Room, key: string) {
  const me = r.players.findIndex((p) => p.key === key);
  check(me >= 0, "Ya no estás en la sala.");
  const { players, pile, deck, signals, reaction, ...rest } = r;
  return {
    ...rest,
    following: r.phase === "game" ? next(r) : -1,
    drawn: r.turn === me ? r.drawn : 0,
    theme: r.theme ?? 0,
    signals: (signals || []).filter((s) => s.to === players[me].voice?.id),
    me,
    top: top(r),
    count: deck.length,
    hand: players[me].out ? [] : players[me].hand,
    now: Date.now(),
    players: players.map(({ name, avatar, bot, out, hand, voice }) => ({
      voice: voice
        ? {
            id: voice.id,
            muted: voice.muted,
            pub: players[me].voice ? voice.pub : "",
          }
        : undefined,
      name,
      avatar,
      bot,
      out,
      n: hand.length,
    })),
  };
}
export type Board = ReturnType<typeof view>;

// The table, deck, and card inspector share the same turn choices.
export function turnChoice(b: Board) {
  if (b.race || b.phase !== "game" || b.me !== b.turn || b.players[b.me].out)
    return null;
  const playable = b.hand.filter((c) => can(b, c));
  if (b.roulette)
    return {
      type: "roulette",
      label: "Elegir color",
      help: "Robás hasta que salga el color que elijas.",
      required: true,
    } as const;
  if (b.pending) {
    const values = Array.from(new Set(playable.map((c) => power(c.v))))
      .sort((a, b) => a - b)
      .map((n) => "+" + n);
    const options =
      values.length < 2
        ? values[0]
        : values.slice(0, -1).join(", ") + " o " + values.at(-1);
    const help = !b.rules.stack
      ? "Esta sala no permite acumular."
      : values.length
        ? "Podés sumar con " + options + "."
        : "No tenés cartas para sumar.";
    const loss = b.hard && b.hand.length + b.pending >= 30;
    return {
      type: "debt",
      label: "Robar " + b.pending + " cartas",
      help,
      required: !values.length,
      consequence: loss
        ? "Al llegar a 30, quedás fuera."
        : "Si robás, perdés el turno.",
      loss,
    } as const;
  }
  if (b.drawn)
    return {
      type: "pass",
      label: "Pasar turno",
      help: "Jugá cualquier carta válida o pasá.",
      required: false,
    } as const;
  return {
    type: "draw",
    label: "Robar 1 carta",
    help: playable.length ? "" : "Si no sirve, pasás automáticamente.",
    required: !playable.length,
  } as const;
}
