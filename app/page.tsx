"use client";
import {
  useEffect,
  useRef,
  useState,
  useLayoutEffect,
  type CSSProperties,
} from "react";
import {
  SmilePlus,
  ChevronLeft,
  ChevronRight,
  Mic,
  MicOff,
  Palette,
  Volume2,
  VolumeX,
  CircleHelp,
  CopyPlus,
  LoaderCircle,
  SkipForward,
  Pencil,
  Shuffle,
  Check,
  Plus,
  Hash,
  Bot,
  X,
  Users,
  Copy,
  Link2,
  LogOut,
  SendHorizontal,
  MessageCircle,
  Clock3,
  RotateCw,
  RotateCcw,
  Play,
  ListRestart,
  Layers3,
  Zap,
  ArrowLeftRight,
  Trash2,
  Settings2,
  Trophy,
  Crown,
} from "lucide-react";
import { Logo, Avatar, Face, ModeArt, Space } from "./art";
import {
  reactions,
  colors,
  info,
  can,
  turnChoice,
  power,
  type Card,
  type Board,
  type Action,
  defaults,
  effectOf,
  numbers,
  avatarCount,
  type Rules,
} from "@/lib/game";
import { MatchClock, UnoRace, Shortcuts } from "./clock";
import { PortraitEditor } from "./portrait";
import { RuleEditor, Summary, Duration } from "./house";
import { useCards } from "./gesture";
import { useVoice, VoiceControls, type Voice } from "./voice";
import { move, snapshot } from "./motion";
import { tone, soundMove } from "./sfx";
import { Seats, TurnLine } from "./flow";
import { Tables, Rail, styles } from "./tables";
type Modal =
  | "felt"
  | "rules"
  | "profile"
  | "join"
  | "create"
  | "exit"
  | "resign"
  | "config"
  | "chat"
  | "choose"
  | "swap"
  | "inspect"
  | "guide"
  | "";
type Request = (a: Action) => Promise<boolean>;
const modes = ["UNOX Clásico", "UNOX No Mercy"];
const swatches = ["#ff344f", "#228aff", "#13cd89", "#ffbf26"];
function title(c: Card, hard: boolean, rules?: Rules) {
  return info(c.v, hard, rules)[0] + (c.c >= 0 ? " · " + colors[c.c] : "");
}
function Emotes({ send, inside = false }: { send: Request; inside?: boolean }) {
  const [show, set] = useState(false);
  const [cat, select] = useState<keyof typeof reactions>("Humor");
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!show) return;
    const close = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) set(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") set(false);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", key);
    };
  }, [show]);
  return (
    <div ref={box} className={"emotes" + (inside ? " inChat" : "")}>
      <button
        type="button"
        aria-label="Reacciones"
        title="Reacciones"
        aria-expanded={show}
        onClick={() => set(!show)}
      >
        <SmilePlus size={21} />
      </button>
      {show && (
        <section className="emojiBox panel">
          <nav>
            {(Object.keys(reactions) as (keyof typeof reactions)[]).map((k) => (
              <button
                type="button"
                key={k}
                onClick={() => select(k)}
                aria-pressed={cat === k}
              >
                {k}
              </button>
            ))}
          </nav>
          <div>
            {reactions[cat].map((text) => (
              <button
                type="button"
                key={text}
                onClick={() => {
                  set(false);
                  void send({ type: "react", text });
                }}
              >
                {text}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
function Chat({
  room,
  send,
  voice,
}: {
  room: Board;
  send: Request;
  voice: Voice;
}) {
  const [draft, setDraft] = useState("");
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [room.messages.at(-1)?.time]);
  return (
    <aside className="chat panel">
      <h3>
        <MessageCircle size={21} />
        Chat de la sala
      </h3>
      <VoiceControls room={room} voice={voice} />
      <div className="messages" ref={list} aria-live="polite">
        {!room.messages.length && (
          <div className="empty">
            <MessageCircle size={36} />
            <b>¡Saludá a la mesa!</b>
            <span>Los mensajes quedan en esta sala.</span>
          </div>
        )}
        {room.messages.map((m, i) => (
          <div className="msg" key={i + "-" + m.time}>
            <Avatar id={m.avatar} />
            <div>
              <b>{m.name}</b>
              <time>
                {new Date(m.time).toLocaleTimeString("es-PY", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
              <p className={m.emoji ? "emojiMsg" : ""}>{m.text}</p>
            </div>
          </div>
        ))}
      </div>
      <form
        className="composer"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          const d = draft;
          setDraft("");
          if (!(await send({ type: "chat", text: d }))) setDraft(d);
        }}
      >
        <Emotes inside send={send} />
        <input
          maxLength={240}
          aria-label="Mensaje"
          placeholder="Escribí un mensaje…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button aria-label="Enviar mensaje" disabled={!draft.trim()}>
          <SendHorizontal size={21} />
        </button>
      </form>
    </aside>
  );
}
function Timer({ r }: { r: Board }) {
  const [s, setS] = useState(r.rules.seconds);
  useEffect(() => {
    const end = Date.now() + (r.at - r.now);
    const update = () =>
      setS(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    update();
    const t = setInterval(update, 250);
    return () => clearInterval(t);
  }, [r.at, r.now]);
  return (
    <span className={"timer" + (s <= 10 ? " urgent" : "")}>
      <Clock3 size={16} />
      {s} s
    </span>
  );
}
function Guide({ hard, rules }: { hard: boolean; rules: Rules }) {
  const cards = hard
    ? [
        "rev",
        "skip",
        "+2",
        "+4",
        "again",
        "clean",
        "r+4",
        "+6",
        "r+8",
        "+10",
        "spin",
      ]
    : ["rev", "skip", "+2", "wild", "+4"];
  const [index, choose] = useState(0);
  const all = [
    ...cards,
    ...numbers(hard).filter((n) => effectOf(n, rules) !== "normal"),
  ];
  const idx = Math.min(index, all.length - 1);
  const value = all[idx];
  const cardAt = (i: number) => ({
    v: all[i],
    id: i,
    c:
      i >= cards.length ? Number(all[i]) % 4 : i >= (hard ? 6 : 3) ? -1 : i % 4,
  });
  const [label, desc] = info(value, hard, rules);
  const prev = () => choose((idx + all.length - 1) % all.length);
  const next = () => choose((idx + 1) % all.length);
  useEffect(() => {
    const arrow = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", arrow);
    return () => window.removeEventListener("keydown", arrow);
  });
  return (
    <section className="atlas">
      <article aria-live="polite">
        <Face hard={hard} card={cardAt(idx)} />
        <section>
          <h3>{label}</h3>
          <p>{desc}</p>
        </section>
      </article>
      <nav>
        <button aria-label="Carta anterior" onClick={prev}>
          <ChevronLeft />
        </button>
        <b>
          {idx + 1} de {all.length} · {hard ? "No Mercy" : "Clásico"}
        </b>
        <button aria-label="Carta siguiente" onClick={next}>
          <ChevronRight />
        </button>
      </nav>
      <section className="atlasRack">
        {all.map((n, i) => (
          <button
            key={n}
            aria-label={info(n, hard, rules)[0]}
            aria-pressed={i === idx}
            onClick={() => choose(i)}
          >
            <Face hard={hard} card={cardAt(i)} />
          </button>
        ))}
      </section>
    </section>
  );
}
function Modes({ hard, set }: { hard: boolean; set: (v: boolean) => void }) {
  return (
    <div className="miniModes">
      {modes.map((m, i) => (
        <button
          key={m}
          type="button"
          aria-pressed={hard === !!i}
          onClick={() => set(!!i)}
        >
          {m}
        </button>
      ))}
    </div>
  );
}
export default function Home() {
  const [r, setR] = useState<Board | null>(null),
    [hard, setHard] = useState(false),
    [modal, open] = useState<Modal>(""),
    [name, setName] = useState("Jugador"),
    [avatar, setAvatar] = useState(0),
    [sound, setSound] = useState(true);
  const [alias, setAlias] = useState(""),
    [pic, setPic] = useState(0),
    [code, setCode] = useState(""),
    [busy, setBusy] = useState(false),
    [toast, setToast] = useState(""),
    [ruleMode, setRuleMode] = useState(false),
    [card, setCard] = useState<Card | null>(null),
    [lastRead, read] = useState(0);
  const [draft, setDraft] = useState<Rules>({ ...defaults });
  const [customize, setCustomize] = useState(false);
  const pendingPlay = useRef(false),
    quickCall = useRef(false);
  const [sorted, setSorted] = useState(false);
  const guardedUntil = useRef(0);
  const ignoreHand = () =>
    Boolean(
      lock.current ||
        (roomRef.current &&
          roomRef.current.turn !== roomRef.current.me &&
          performance.now() < guardedUntil.current),
    );
  const options = r?.rules ?? defaults;
  const { drag, tip, setTip, hint, gesture, drop } = useCards(
    r,
    modal,
    sound,
    choose,
    sorted,
    ignoreHand,
  );
  const hand =
    sorted && r
      ? [...r.hand].sort(
          (a, b) =>
            (a.c < 0 ? 4 : a.c) - (b.c < 0 ? 4 : b.c) ||
            a.v.localeCompare(b.v, "es", { numeric: true }),
        )
      : (r?.hand ?? []);
  const currentRules = r && ruleMode === r.hard ? r.rules : defaults;
  const failures = useRef(0),
    token = useRef(""),
    roomRef = useRef<Board | null>(null),
    lock = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    fx = useRef(true);
  const voice = useVoice(r, token.current);
  const [theme, setTheme] = useState(0);
  const [taking, setTaking] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const before = useRef<ReturnType<typeof snapshot> | null>(null);
  useLayoutEffect(() => {
    if (!r || r.phase === "lobby") return;
    const prev = before.current;
    before.current = null;
    if (prev || r.phase === "game") move(r, prev, fx.current);
  }, [r?.code, r?.round, r?.seq, r?.penalty?.id]);
  useEffect(() => {
    if (!finishing) return;
    const timeout = setTimeout(() => {
      setFinishing(false);
      if (fx.current) soundMove("win", 0);
    }, 1000);
    return () => clearTimeout(timeout);
  }, [finishing]);
  const notify = (msg: string) => {
    clearTimeout(timer.current);
    setToast(msg);
    timer.current = setTimeout(() => setToast(""), 3200);
  };
  function edit(m: Modal) {
    setAlias(name);
    setPic(avatar);
    setCustomize(false);
    setRuleMode(r?.hard ?? hard);
    if (m === "config" && r) setDraft({ ...r.rules });
    if (m === "create") setDraft({ ...defaults });
    open(m);
  }
  function save() {
    const n = alias.trim() || "Jugador";
    setName(n);
    setAvatar(pic);
    localStorage.setItem("unox-profile", JSON.stringify([n, pic]));
    return n;
  }
  function reset() {
    guardedUntil.current = 0;
    voice.leave();
    setFinishing(false);
    before.current = null;
    roomRef.current = null;
    setR(null);
    open("");
    sessionStorage.removeItem("unox-room");
    setCode("");
    read(0);
    setTip(null);
    history.replaceState(null, "", location.pathname);
  }
  async function send(a: Action, restore?: string) {
    const polling = a.type === "sync";
    if (!polling && lock.current) {
      notify("Esperá a que termine la jugada.");
      return false;
    }
    if (!polling) {
      pendingPlay.current =
        a.type === "play" &&
        roomRef.current?.hand.length === 2 &&
        roomRef.current.turn === roomRef.current.me;
      setTaking(a.type === "draw" || a.type === "pass");
      lock.current = true;
      setBusy(true);
    }
    const prev = roomRef.current,
      roomCode = restore || prev?.code || code.trim().toUpperCase();
    try {
      const res = await fetch("/api/mesa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: token.current,
          code: roomCode,
          seq: prev?.seq,
          ...a,
        }),
        signal: AbortSignal.timeout(10000),
      });
      const data = (await res.json()) as Board & {
        error: string;
        left?: boolean;
      };
      if (polling && !restore && roomRef.current?.code !== roomCode)
        return false;
      if (!res.ok) {
        if (
          polling &&
          (data.error.includes("caducó") || data.error.includes("Ya no estás"))
        ) {
          reset();
          notify(data.error);
        } else if (!polling) notify(data.error);
        return false;
      }
      if (failures.current >= 3) notify("Conexión restablecida.");
      failures.current = 0;
      if (data.left) {
        reset();
        return true;
      }
      const b = data as Board,
        old = roomRef.current;
      if (
        a.type === "play" &&
        prev &&
        prev.me === prev.turn &&
        b.top?.id === a.card &&
        b.seq !== prev.seq &&
        b.me !== b.turn
      )
        guardedUntil.current = performance.now() + 1000;
      if (old && old.code === b.code && old.rev > b.rev) return true;
      if (b.race && b.seq !== old?.seq) {
        if (fx.current) tone(740);
        setToast("");
        open((x) => (x === "chat" || x === "exit" ? x : ""));
      }
      if (
        b.unoResult?.seq === b.seq &&
        old?.seq !== b.seq &&
        b.penalty?.message !== b.unoResult.message
      )
        notify(b.unoResult.message);
      if (b.phase === "over" && old?.phase === "game") open("");
      if (old && b.penalty && b.penalty.id !== old.penalty?.id) {
        notify(b.penalty.message);
        if (old.phase === "game") before.current = snapshot(old);
      }
      if (old && b.seq !== old.seq) {
        setTip(null);
        open((x) => (["choose", "inspect", "swap"].includes(x) ? "" : x));
        if (old.phase === "game") {
          before.current = snapshot(old);
          if (
            drop.current &&
            b.top?.id === drop.current.id &&
            old.turn === old.me
          )
            before.current.hand.set(drop.current.id, drop.current.box);
          drop.current = null;
          if (b.phase === "over") setFinishing(true);
        }
      }
      if (!old || old.code !== b.code || old.rev !== b.rev) {
        roomRef.current = b;
        setR(b);
        setHard(b.hard);
        if (!old || old.theme !== b.theme || old.code !== b.code)
          setTheme(b.theme);
      }
      sessionStorage.setItem("unox-room", b.code);
      if (
        !polling &&
        a.type !== "chat" &&
        a.type !== "react" &&
        a.type !== "uno"
      )
        open("");
      if (
        a.type === "draw" &&
        prev?.pending &&
        b.phase === "game" &&
        b.hand.length > prev.hand.length
      ) {
        notify(
          "Robaste " +
            (b.hand.length - prev.hand.length) +
            " cartas. Turno de " +
            b.players[b.turn].name +
            ".",
        );
      }
      if (
        a.type === "draw" &&
        prev &&
        !prev.pending &&
        !prev.roulette &&
        b.phase === "game" &&
        !b.players[b.me].out &&
        b.turn !== b.me &&
        b.hand.length === prev.hand.length + 1
      )
        notify(
          "Te quedás con la carta. Turno de " + b.players[b.turn].name + ".",
        );
      if (location.search) history.replaceState(null, "", location.pathname);
      return true;
    } catch {
      if (polling && !restore && ++failures.current % 5 === 3)
        notify("Sin conexión. Intentando reconectar…");
      if (!polling || restore)
        notify("No se pudo conectar con la sala. Probá de nuevo.");
      return false;
    } finally {
      if (!polling) {
        setBusy(false);
        setTaking(false);
        const call = quickCall.current && pendingPlay.current;
        pendingPlay.current = quickCall.current = false;
        const latest = roomRef.current;
        if (call && latest && latest.race?.seat === latest.me)
          queueMicrotask(() => void send({ type: "uno", seq: latest.seq }));
        lock.current = false;
      }
    }
  }
  useEffect(() => {
    const t = sessionStorage.getItem("unox-key") || crypto.randomUUID();
    token.current = t;
    sessionStorage.setItem("unox-key", t);
    const [n, v] = JSON.parse(
      localStorage.getItem("unox-profile") || '["Jugador",0]',
    );
    setName(n);
    setAvatar(Number.isInteger(v) && v >= 0 && v < avatarCount ? v : 0);
    fx.current = localStorage.getItem("unox-sound") !== "off";
    setSound(fx.current);
    setSorted(localStorage.getItem("unox-sort") === "on");
    const invite = new URLSearchParams(location.search).get("sala"),
      stored = sessionStorage.getItem("unox-room");
    if (invite && invite !== stored) {
      setAlias(n);
      setPic(v);
      setCode(invite.toUpperCase().slice(0, 5));
      open("join");
    } else if (stored) void send({ type: "sync" }, stored);
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") open("");
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  useEffect(() => {
    if (!r) return;
    let stopped = false,
      id: ReturnType<typeof setTimeout>;
    const poll = async () => {
      if (!lock.current) await send({ type: "sync" });
      if (!stopped)
        id = setTimeout(
          poll,
          document.hidden
            ? 3200
            : roomRef.current?.race
              ? 200
              : roomRef.current?.players.some((p) => p.n <= 2 && !p.out)
                ? 320
                : 680,
        );
    };
    id = setTimeout(poll, 680);
    return () => {
      stopped = true;
      clearTimeout(id);
    };
  }, [r?.code]);
  useEffect(() => {
    if (r && modal === "chat") read(r.messages.at(-1)?.time || 0);
  }, [modal, r?.messages.at(-1)?.time]);
  function choose(c: Card) {
    if (ignoreHand()) return;
    if (
      !r ||
      busy ||
      finishing ||
      r.race ||
      r.phase !== "game" ||
      r.players[r.me].out ||
      modal
    )
      return;
    setTip(null);
    if (r.turn !== r.me) {
      if (!r.rules.early) return notify("Esperá tu turno.");
      void send({ type: "play", card: c.id, seq: r.seq });
      return;
    }
    if (!can(r, c)) {
      notify(
        choice?.type === "debt"
          ? choice.required
            ? "Robá " + r.pending + " cartas."
            : choice.help
          : choice?.help || "Esa carta no coincide con el descarte.",
      );
      return;
    }
    setCard(c);
    if (c.c === -1 && c.v !== "spin") open("choose");
    else if (
      effectOf(c.v, r.rules) === "swap" &&
      r.hand.length > 1 &&
      r.players.filter((p) => !p.out).length > 2
    )
      open("swap");
    else void send({ type: "play", card: c.id, seq: r.seq });
  }
  const host = r?.me === r?.host,
    turn = r?.turn === r?.me,
    active = r?.phase === "game" || finishing;
  const choice = r ? turnChoice(r) : null;
  const canDraw = !!choice && choice.type !== "pass";
  const prominent = choice && (choice.type !== "draw" || choice.required);
  function takeAction() {
    if (busy || !choice || !r || roomRef.current?.seq !== r.seq) return;
    setTip(null);
    if (choice.type === "roulette") {
      setCard(null);
      open("choose");
      return;
    }
    void send({ type: choice.type === "pass" ? "pass" : "draw", seq: r.seq });
  }
  function sortCards() {
    setSorted(!sorted);
    localStorage.setItem("unox-sort", sorted ? "off" : "on");
  }
  function callUno() {
    if (!busy && r?.race && !r.players[r.me].out)
      void send({ type: "uno", seq: r.seq });
  }
  useEffect(() => {
    if (!r || r.phase !== "game") return;
    function onKey(e: KeyboardEvent) {
      if (
        !r ||
        e.defaultPrevented ||
        e.repeat ||
        e.isComposing ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (e.target as HTMLElement)?.closest?.(
          "input,textarea,select,[contenteditable=true]",
        )
      )
        return;
      const k = e.key.toLowerCase();
      if (modal === "choose" && /^[1-4]$/.test(k)) {
        e.preventDefault();
        document
          .querySelectorAll<HTMLButtonElement>(".colors button")
          [Number(k) - 1]?.click();
        return;
      }
      if (k === "u" || k === "1") {
        if (r.race) {
          e.preventDefault();
          callUno();
        } else if (pendingPlay.current) quickCall.current = true;
        return;
      }
      if (modal || r.race || busy || drag) return;
      if ((k === "r" || k === "d") && canDraw) takeAction();
      else if (k === "p" && choice?.type === "pass") takeAction();
      else if (k === "o") sortCards();
      else if (k === "?") edit("guide");
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const actionButton = choice && (
    <button
      type="button"
      className={"takeAction " + (choice.type === "pass" ? "passAction" : "")}
      disabled={busy}
      aria-busy={taking}
      title={choice.type === "pass" ? "Pasar (P)" : "Robar (R o D)"}
      onClick={takeAction}
    >
      {taking ? (
        <LoaderCircle size={20} className="spinIcon" />
      ) : choice.type === "pass" ? (
        <SkipForward size={18} />
      ) : choice.type === "roulette" ? (
        <Palette size={19} />
      ) : (
        <CopyPlus size={20} strokeWidth={2.5} />
      )}
      {taking
        ? choice.type === "pass"
          ? "Pasando…"
          : "Robando…"
        : choice.label}
    </button>
  );
  const actionHelp = choice && (
    <div className="turnHelp">
      <b>{choice.help}</b>
      {choice.type === "debt" && (
        <span className={choice.loss ? "risk" : ""}>{choice.consequence}</span>
      )}
    </div>
  );
  function contextualTip(c: Card) {
    if (!r || !choice) return info(c.v, hard, options)[1];
    if (choice.type === "debt") {
      if (r.top.id === c.id)
        return "Hay +" + r.pending + " acumuladas. " + choice.help;
      if (can(r, c))
        return (
          "Si la jugás, el acumulado sube a +" +
          (r.pending + power(c.v)) +
          ". " +
          info(c.v, hard, options)[1]
        );
      return (
        info(c.v, hard, options)[1] +
        " Ahora no podés sumarla. " +
        (choice.required
          ? "Robá " + r.pending + " cartas para continuar."
          : choice.help)
      );
    }
    return info(c.v, hard, options)[1];
  }
  async function copy(link: boolean) {
    const text = link
      ? location.origin + location.pathname + "?sala=" + r!.code
      : r!.code;
    try {
      await navigator.clipboard.writeText(text);
      notify(link ? "Enlace copiado" : "Código copiado");
    } catch {
      window.prompt("Copiá para invitar a tus amigos", text);
    }
  }
  const rules = (
    <button
      className="pill how"
      onClick={() => edit("rules")}
      aria-label="Cómo jugar"
    >
      <CircleHelp size={21} />
      <span>Cómo jugar</span>
    </button>
  );
  const profile = (
    <div className="identity">
      <button
        type="button"
        className="avatarPick"
        aria-label={modal === "profile" ? "Avatar al azar" : "Cambiar avatar"}
        onClick={() =>
          modal === "profile"
            ? setPic(Math.floor(Math.random() * avatarCount))
            : setCustomize(!customize)
        }
      >
        <Avatar id={pic} />
        {modal === "profile" ? <Shuffle size={16} /> : <Pencil size={16} />}
      </button>
      <label>
        Tu nombre
        <input
          value={alias}
          maxLength={16}
          required
          onFocus={(e) => e.target.select()}
          onChange={(e) => setAlias(e.target.value)}
          placeholder="Escribí tu nombre"
        />
      </label>
    </div>
  );
  const mobileChat = r && (
    <button
      className="icon mobileChat"
      aria-label="Chat de la sala"
      onClick={() => open("chat")}
    >
      <MessageCircle size={22} />
      {(r.messages.at(-1)?.time || 0) > lastRead && <i />}
    </button>
  );
  return (
    <div
      className={"app " + (r ? "inRoom world" + r.theme : "home")}
      onClickCapture={(e) => {
        if (
          fx.current &&
          (e.target as Element).closest("button") &&
          !(e.target as Element).closest(".inhand,.stack")
        )
          tone(430);
      }}
    >
      <Space />
      <header>
        <Logo />
        {r && (
          <div className="roomLabel">
            <b>{modes[+hard]}</b>
            <button onClick={() => copy(false)}>
              {r.code}
              <Copy size={15} />
            </button>
            {(r.phase === "game" || (finishing && r.timedWinners)) &&
              r.endsAt && <MatchClock room={r} sound={sound} />}
          </div>
        )}
        <nav>
          <button
            className="icon"
            aria-label={sound ? "Silenciar efectos" : "Activar efectos"}
            title={sound ? "Silenciar efectos" : "Activar efectos"}
            onClick={() => {
              if (!sound) tone();
              setSound(!sound);
              fx.current = !sound;
              localStorage.setItem("unox-sound", sound ? "off" : "on");
            }}
          >
            {sound ? <Volume2 size={21} /> : <VolumeX size={21} />}
          </button>
          {rules}
          {r && active && host && (
            <button
              className="icon"
              title="Editar reglas"
              aria-label="Editar reglas"
              onClick={() => edit("config")}
            >
              <Settings2 size={20} />
            </button>
          )}
          {r && active && host && (
            <button
              className="icon paint"
              title="Diseño de la mesa"
              aria-label="Diseño de la mesa"
              onClick={() => {
                setTheme(r.theme);
                open("felt");
              }}
            >
              <Palette size={20} />
            </button>
          )}
          {r && voice.status === "live" && (
            <button
              className="icon liveMic"
              aria-label={
                voice.muted ? "Activar micrófono" : "Silenciar micrófono"
              }
              onClick={voice.toggle}
            >
              {voice.muted ? <MicOff size={17} /> : <Mic size={17} />}
            </button>
          )}
          {r ? (
            <>
              {mobileChat}
              <button
                className="icon"
                aria-label="Salir de la sala"
                title="Salir de la sala"
                onClick={() => open("exit")}
              >
                <LogOut size={20} />
              </button>
            </>
          ) : (
            <button className="pill player" onClick={() => edit("profile")}>
              <Avatar id={avatar} />
              <span>{name}</span>
              <Pencil size={16} />
            </button>
          )}
        </nav>
      </header>
      {!r ? (
        <main className="menu">
          <h1>
            <i />
            Elegí tu modo
            <i />
          </h1>
          <section className="modes" aria-label="Modo de juego">
            {modes.map((label, i) => (
              <button
                key={label}
                className={"mode " + (i ? "extreme" : "classic")}
                aria-pressed={hard === !!i}
                onClick={() => setHard(!!i)}
              >
                <ModeArt hard={!!i} />
                <div className="shade" />
                <span className="selected">
                  {hard === !!i && <Check size={22} strokeWidth={4} />}
                </span>
                <div className="caption">
                  <strong>{label}</strong>
                  <span>
                    {i
                      ? "Robos extremos y eliminación"
                      : "Partidas rápidas y divertidas"}
                  </span>
                </div>
              </button>
            ))}
          </section>
          <section className="menuActions">
            <button className="primary" onClick={() => edit("create")}>
              <Plus strokeWidth={3} />
              Crear sala
            </button>
            <button
              className="secondary"
              onClick={() => {
                setCode("");
                edit("join");
              }}
            >
              <Hash strokeWidth={2.7} />
              Unirme con código
            </button>
          </section>
          <button
            className="solo"
            disabled={busy}
            onClick={() => send({ type: "solo", name, avatar, hard, theme })}
          >
            <Bot size={23} />
            Jugar contra bots
          </button>
        </main>
      ) : (
        <main className={"room " + (active ? "playing" : "waiting")}>
          {r.phase === "lobby" ? (
            <section className="lobby panel">
              <div className="lobbyHead">
                <div>
                  <small>SALA DE ESPERA</small>
                  <h2>{modes[+hard]}</h2>
                </div>
                {host && (
                  <button
                    className="icon"
                    aria-label="Configurar la sala"
                    onClick={() => edit("config")}
                  >
                    <Settings2 />
                  </button>
                )}
              </div>
              <div className="invite">
                <button className="code" onClick={() => copy(false)}>
                  {r.code}
                  <Copy size={19} />
                </button>
                <button className="pill" onClick={() => copy(true)}>
                  <Link2 size={19} />
                  Invitar
                </button>
              </div>
              {host ? (
                <Tables
                  value={r.theme}
                  set={(n) => void send({ type: "theme", theme: n })}
                />
              ) : (
                <p>Mesa {styles[r.theme]}</p>
              )}
              <button
                className="lobbyRules"
                onClick={() => edit(host ? "config" : "rules")}
              >
                <span>
                  <Settings2 size={17} />
                  Reglas de la sala {host && <Pencil size={14} />}
                </span>
                <Summary rules={options} hard={hard} />
              </button>
              <h3>
                <Users size={20} />
                Jugadores ({r.players.length}/6)
              </h3>
              <div className="seats">
                {r.players.map((p, i) => (
                  <div className="seat" key={i}>
                    <Avatar id={p.avatar} />
                    <b>{p.name}</b>
                    {i === r.me && <small>Vos</small>}
                    {p.bot && <Bot size={19} />}
                    {p.voice &&
                      (p.voice.muted ? (
                        <MicOff size={17} />
                      ) : (
                        <Mic color="#60efc1" size={17} />
                      ))}
                    {i === r.host && <Crown color="#ffcf20" size={20} />}
                    {host && p.bot && (
                      <button
                        aria-label={"Quitar a " + p.name}
                        onClick={() => send({ type: "remove", seat: i })}
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {host && r.players.length < 6 && (
                <button
                  className="addBot"
                  onClick={() => send({ type: "bot" })}
                >
                  <Bot size={20} />
                  Agregar bot
                </button>
              )}
              {host ? (
                <button
                  className="primary full"
                  disabled={busy || r.players.length < 2}
                  onClick={() => send({ type: "start" })}
                >
                  <Play size={20} fill="currentColor" />
                  Empezar partida
                </button>
              ) : (
                <p>Esperando a que el anfitrión empiece la partida…</p>
              )}
            </section>
          ) : r.phase === "over" && !finishing ? (
            <section className={"end panel" + (r.timedWinners ? " award" : "")}>
              {r.timedWinners && <strong>TIEMPO AGOTADO</strong>}
              <Trophy size={70} color="#ffd62e" />
              <h2>
                {r.timedWinners && r.timedWinners.length > 1
                  ? "¡Empate!"
                  : r.winner === r.me
                    ? "¡Ganaste!"
                    : r.winner >= 0
                      ? "¡Ganó " + r.players[r.winner].name + "!"
                      : "¡Fin de la partida!"}
              </h2>
              <p>{r.event}</p>
              {r.players.map((p, i) => (
                <div
                  key={i}
                  className={
                    "seat" +
                    (r.timedWinners?.includes(p.name) ? " champion" : "")
                  }
                >
                  <Avatar id={p.avatar} />
                  <b>{p.name}</b>
                  <span>
                    {p.out ? "Fuera" : p.n === 1 ? "1 carta" : p.n + " cartas"}
                  </span>
                </div>
              ))}
              {host ? (
                <>
                  <button
                    className="primary full"
                    onClick={() => send({ type: "start" })}
                  >
                    <RotateCw />
                    Revancha
                  </button>
                  <button onClick={() => send({ type: "lobby" })}>
                    Volver a la sala
                  </button>
                </>
              ) : (
                <p>Esperando al anfitrión…</p>
              )}
            </section>
          ) : (
            <section
              className={"board t" + r.theme + (finishing ? " finishing" : "")}
            >
              <div
                className={
                  "table arena " +
                  (r.pending > 20 ? "danger" : "") +
                  (drag?.over ? " inside" : "")
                }
              >
                {r.race && (
                  <UnoRace key={r.seq} room={r} call={callUno} busy={busy} />
                )}
                {drag && (
                  <div
                    className={
                      "dropZone" + (!turn && options.early ? " warning" : "")
                    }
                  >
                    <div>
                      <b>
                        {!turn
                          ? options.early
                            ? "¡Precoz! +2"
                            : "Fuera de turno"
                          : can(r, drag.card)
                            ? "Soltá para jugar"
                            : "Carta no válida"}
                      </b>
                      <span>Volvé a tu mano para cancelar</span>
                    </div>
                  </div>
                )}
                <Seats room={r} />
                <TurnLine
                  room={r}
                  clock={
                    !r.race && !r.players[r.turn].bot ? <Timer r={r} /> : null
                  }
                />
                <div className="center">
                  <button
                    className="stack"
                    title="Robar (R o D)"
                    aria-label={canDraw ? "Mazo · " + choice?.label : "Mazo"}
                    aria-disabled={!canDraw || busy}
                    onClick={() => {
                      if (!canDraw) {
                        notify(
                          !turn
                            ? "Esperá tu turno."
                            : r.drawn
                              ? "Jugá una carta válida o pasá."
                              : "Tenés una carta jugable.",
                        );
                        return;
                      }
                      takeAction();
                    }}
                  >
                    <div className="back">
                      <Logo />
                    </div>
                    <b className={canDraw && !prominent ? "deckAction" : ""}>
                      Mazo
                    </b>
                  </button>
                  <div
                    className="direction"
                    title={
                      r.dir === 1 ? "Sentido horario" : "Sentido antihorario"
                    }
                    style={{ color: swatches[r.color] }}
                  >
                    {r.pending > 0 && (
                      <b className="total" key={r.pending}>
                        +{r.pending}
                      </b>
                    )}
                    {r.dir === 1 ? (
                      <RotateCw size={31} />
                    ) : (
                      <RotateCcw size={31} />
                    )}
                    <span>{colors[r.color]}</span>
                  </div>
                  <button
                    className="pile"
                    {...hint(r.top)}
                    onClick={() => {
                      setTip(null);
                      setCard(r.top);
                      open("inspect");
                    }}
                  >
                    <div key={r.top.id}>
                      <Face hard={hard} card={r.top} />
                    </div>
                    <b>Descarte</b>
                  </button>
                </div>
                <div className="lastPlay" role="status">
                  {r.penalty?.message === r.event
                    ? r.event
                    : (r.lastMove ?? r.event)}
                </div>
              </div>
              <div className="command">
                <Emotes send={send} />
                {r.players[r.me].out ? (
                  <b>Modo espectador · Estás fuera de la ronda</b>
                ) : r.race ? (
                  <b>
                    {r.race.seat === r.me
                      ? "¡Cantá UNO!"
                      : "¡Podés señalar a " + r.players[r.race.seat].name + "!"}
                  </b>
                ) : prominent ? (
                  <>
                    {actionHelp}
                    {actionButton}
                  </>
                ) : turn ? (
                  <>
                    <b>Jugá una carta iluminada{choice ? " o" : ""}</b>
                    {actionButton}
                  </>
                ) : (
                  <span>
                    {r.following === r.me
                      ? "Prepará tu jugada, seguís vos."
                      : "Esperá tu turno."}
                    {options.early ? " Fuera de turno robás 2." : ""}
                  </span>
                )}
              </div>
              {!r.players[r.me].out && (
                <>
                  <div className="handbar">
                    <b>
                      Tu mano <span className="cardCount">{r.hand.length}</span>
                    </b>
                    <button
                      className="resignBtn"
                      onClick={() => open("resign")}
                    >
                      Rendirse
                    </button>
                    <button
                      className="sortCards"
                      aria-pressed={sorted}
                      onClick={sortCards}
                      title="Ordenar la mano (O)"
                    >
                      {sorted ? (
                        <ListRestart size={17} />
                      ) : (
                        <Layers3 size={17} />
                      )}{" "}
                      {sorted ? "Original" : "Ordenar"}
                    </button>
                    <button onClick={() => edit("guide")}>
                      <CircleHelp size={17} />
                      Cartas
                    </button>
                  </div>
                  <div
                    className={"hand " + (r.hand.length > 9 ? "many" : "")}
                    style={
                      {
                        "--columns": Math.ceil(r.hand.length / 2),
                        "--gaps": Math.max(1, r.hand.length - 1),
                      } as CSSProperties
                    }
                  >
                    {hand.map((c, i) => (
                      <button
                        key={c.id}
                        data-card={c.id}
                        style={
                          {
                            "--angle":
                              Math.min(
                                5,
                                Math.max(
                                  -5,
                                  (i - (r.hand.length - 1) / 2) * 1.7,
                                ),
                              ) + "deg",
                            "--lift":
                              Math.min(
                                10,
                                Math.abs((i - (r.hand.length - 1) / 2) * 3),
                              ) + "px",
                          } as CSSProperties
                        }
                        className={
                          "inhand " +
                          (!r.race && turn && can(r, c) ? "allowed" : "muted") +
                          (drag?.card.id === c.id ? " held" : "") +
                          (r.drawn === c.id ? " newDraw" : "")
                        }
                        {...gesture(c)}
                        aria-label={
                          title(c, hard, options) +
                          ". " +
                          info(c.v, hard, options)[1] +
                          (!turn && options.early
                            ? " Fuera de turno robás dos."
                            : "")
                        }
                      >
                        <Face card={c} hard={hard} />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </section>
          )}
        </main>
      )}
      {drag && (
        <div
          className="floatingCard"
          style={{ left: drag.x, top: drag.y, width: drag.width }}
        >
          <Face card={drag.card} hard={hard} />
        </div>
      )}
      {tip && !modal && !drag && !r?.race && (
        <div
          className="tip"
          role="tooltip"
          style={{ left: tip.x, top: Math.max(180, tip.y - 8) }}
        >
          <b>{title(tip.c, hard, options)}</b>
          {contextualTip(tip.c)}
          {r && !turn && options.early && tip.c.id !== r.top?.id && (
            <span className="tipPenalty">
              <Zap size={13} /> Fuera de turno robás 2
            </span>
          )}
        </div>
      )}
      {modal && (
        <div
          className={"overlay" + (modal === "chat" ? " sidePanel" : "")}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) open("");
          }}
        >
          {r?.race && !r.players[r.me].out && (
            <button
              type="button"
              className="callUno modalUno"
              disabled={busy}
              onClick={callUno}
            >
              {r.race.seat === r.me
                ? "¡UNO!"
                : "¡UNO! +2 · " + r.players[r.race.seat].name}
            </button>
          )}
          <div
            role="dialog"
            aria-modal="true"
            className={"dialog panel " + (modal === "guide" ? "manual" : modal)}
          >
            <button
              className="icon close"
              aria-label="Cerrar"
              onClick={() => open("")}
            >
              <X size={20} />
            </button>
            {["join", "create", "profile"].includes(modal) && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const n = save();
                  if (modal === "profile") open("");
                  else
                    void send({
                      type: modal,
                      name: n,
                      avatar: pic,
                      hard,
                      theme,
                      rules: modal === "create" ? draft : undefined,
                    });
                }}
              >
                {modal === "create" && (
                  <small className="kicker">NUEVA SALA</small>
                )}
                <h2>
                  {modal === "profile"
                    ? "Tu perfil"
                    : modal === "create"
                      ? modes[+hard]
                      : "Unirme a una sala"}
                </h2>
                {modal === "create" ? (
                  <div className="editorGrid">
                    <div className="roomLook">
                      {profile}
                      {customize ? (
                        <PortraitEditor pic={pic} set={setPic} />
                      ) : (
                        <div className={"tableModel t" + theme}>
                          <div>
                            <Face card={{ v: "0", c: 0, id: 1 }} hard={hard} />
                            <Face card={{ v: "7", c: 1, id: 2 }} hard={hard} />
                          </div>
                        </div>
                      )}
                      <Tables value={theme} set={setTheme} />
                      <Duration value={draft} set={setDraft} />
                      <p>
                        Hasta 6 jugadores. Podés completar la mesa con bots.
                      </p>
                    </div>
                    <RuleEditor value={draft} set={setDraft} hard={hard} />
                  </div>
                ) : (
                  profile
                )}
                {(modal === "profile" || (modal === "join" && customize)) && (
                  <PortraitEditor pic={pic} set={setPic} />
                )}
                {modal === "join" && (
                  <label>
                    Código de sala
                    <input
                      className="codeInput"
                      autoFocus
                      minLength={5}
                      required
                      maxLength={5}
                      placeholder="ABCDE"
                      value={code}
                      onChange={(e) =>
                        setCode(
                          e.target.value
                            .toUpperCase()
                            .replace(/[^A-Z0-9]/g, ""),
                        )
                      }
                    />
                  </label>
                )}
                <button className="primary full" disabled={busy}>
                  {modal === "profile"
                    ? "Guardar"
                    : modal === "create"
                      ? "Crear sala"
                      : "Unirme"}
                </button>
              </form>
            )}
            {modal === "felt" && r && host && (
              <>
                <h2>Mesa de la sala</h2>
                <Tables value={theme} set={setTheme} />
                <button
                  className="primary full"
                  onClick={() => send({ type: "theme", theme })}
                >
                  Aplicar a la sala
                </button>
              </>
            )}
            {modal === "config" && (
              <>
                <h2>{active ? "Editar esta partida" : "Configurar sala"}</h2>
                {active ? (
                  <p>
                    Los cambios conservan las manos y el tiempo transcurrido.
                  </p>
                ) : (
                  <Modes hard={ruleMode} set={setRuleMode} />
                )}
                <Duration value={draft} set={setDraft} />
                <RuleEditor
                  value={draft}
                  set={setDraft}
                  hard={ruleMode}
                  live={active}
                />
                <button
                  className="primary full"
                  onClick={() =>
                    send({
                      type: active ? "settings" : "mode",
                      hard: ruleMode,
                      rules: draft,
                    })
                  }
                >
                  Guardar
                </button>
              </>
            )}
            {modal === "chat" && r && (
              <Chat room={r} send={send} voice={voice} />
            )}
            {modal === "resign" && (
              <>
                <h2>¿Rendirte?</h2>
                <p>
                  Vas a quedar fuera de la ronda. Podés seguir mirando y jugar
                  la revancha.
                </p>
                <button
                  className="primary full"
                  onClick={() => send({ type: "resign" })}
                >
                  Sí, rendirme
                </button>
                <button className="full" onClick={() => open("")}>
                  Seguir jugando
                </button>
              </>
            )}
            {modal === "exit" && (
              <>
                <h2>¿Salir de la sala?</h2>
                <p>
                  {active
                    ? "Un bot se hará cargo de tus cartas si quedan otros jugadores."
                    : "Vas a volver al menú principal."}
                </p>
                <button
                  className="primary full"
                  onClick={() => send({ type: "leave" })}
                >
                  Salir de la sala
                </button>
                <button className="full" onClick={() => open("")}>
                  Cancelar
                </button>
              </>
            )}
            {(modal === "rules" || modal === "guide") && (
              <>
                <h2>{modal === "rules" ? "Cómo jugar" : "Guía de cartas"}</h2>
                {modal === "rules" && (
                  <>
                    <Modes hard={ruleMode} set={setRuleMode} />
                    <Summary rules={currentRules} hard={ruleMode} />
                    <p>
                      Jugá por color, número o símbolo, o usá un comodín. Ganás
                      al quedarte sin cartas. Si hay límite de tiempo, al llegar
                      a cero gana quien tenga menos cartas entre los que siguen
                      en juego. Los empates comparten la victoria.
                    </p>
                    <p>
                      <b>¡UNO!</b> Al quedar con una carta, tenés cuatro
                      segundos para apretar el botón o pulsar U o 1. Si un rival
                      se adelanta, robás dos. Si nadie lo hace, el juego sigue
                      sin penalización.
                    </p>
                    <p>
                      Hacé clic o arrastrá una carta a la mesa. Para leer su
                      efecto pasá el mouse o mantenela pulsada en el celular. Si
                      la soltás fuera de la mesa tras arrastrarla, se cancela.
                    </p>
                    {currentRules.early && (
                      <p>
                        <b>Precoz.</b> Si tirás fuera de turno, la carta vuelve
                        a tu mano, robás dos y el turno sigue igual.
                      </p>
                    )}
                    <p>
                      {ruleMode
                        ? "Podés robar una sola carta por turno. Con 30 cartas quedás fuera. El último en juego gana."
                        : "Podés robar una sola carta por turno."}{" "}
                      Si te sirve, podés jugarla o pasar. Si no, te la quedás y
                      el turno pasa automáticamente.
                    </p>
                    <p>
                      {currentRules.stack
                        ? ruleMode
                          ? "Para acumular igualá o superá la última penalización."
                          : "Para acumular sirve cualquier carta de robo."
                        : "No se pueden acumular robos."}{" "}
                      Si aceptás el acumulado, perdés el turno.
                    </p>
                    <p>
                      Si se agotan tus {currentRules.seconds} segundos, el juego
                      resuelve el turno automáticamente.
                    </p>
                  </>
                )}
                {modal === "guide" ? (
                  <Guide hard={ruleMode} rules={currentRules} />
                ) : (
                  <>
                    <button
                      className="primary full"
                      onClick={() => open("guide")}
                    >
                      Ver guía de cartas
                    </button>
                    <Shortcuts />
                  </>
                )}
              </>
            )}
            {modal === "inspect" && card && r && (
              <>
                <h2>{title(card, hard, options)}</h2>
                <Face card={card} hard={hard} />
                <p>{contextualTip(card)}</p>
                {prominent && (
                  <div className="inspectAction">{actionButton}</div>
                )}
              </>
            )}
            {modal === "swap" && r && card && (
              <>
                <h2>Intercambiar mano</h2>
                <p>
                  Elegí de quién recibir todas las cartas. Le vas a dar las{" "}
                  {r.hand.length - 1} que te quedan.
                </p>
                {r.players.map(
                  (p, i) =>
                    i !== r.me &&
                    !p.out && (
                      <button
                        className="swapSeat"
                        key={i}
                        disabled={busy}
                        onClick={() =>
                          send({ type: "play", card: card.id, seat: i })
                        }
                      >
                        <Avatar id={p.avatar} />
                        <b>{p.name}</b>
                        <span>
                          {p.n} {p.n === 1 ? "carta" : "cartas"}
                        </span>
                        <ArrowLeftRight size={20} />
                      </button>
                    ),
                )}
              </>
            )}
            {modal === "choose" && (
              <>
                <h2>Elegí un color</h2>
                {r?.roulette && (
                  <p>Vas a robar hasta que salga el color que elijas.</p>
                )}
                <div className="colors">
                  {colors.map((c, i) => (
                    <button
                      key={c}
                      style={{ background: swatches[i] }}
                      onClick={() =>
                        send({
                          type: card ? "play" : "draw",
                          card: card?.id,
                          color: i,
                        })
                      }
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
