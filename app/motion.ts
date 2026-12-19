import { type Board, power, effectOf } from "@/lib/game";
import { soundMove } from "./sfx";
const rect = (sel: string) =>
  document.querySelector<HTMLElement>(sel)?.getBoundingClientRect();
const center = (r: DOMRect) => ({
  x: r.x + r.width / 2,
  y: r.y + r.height / 2,
});
const pos = (i: number, b: Board) =>
  i === b.me ? ".hand" : '[data-seat="' + i + '"]';
export function snapshot(b: Board) {
  return {
    b,
    hand: new Map(
      Array.from(document.querySelectorAll<HTMLElement>("[data-card]")).map(
        (el) => [+el.dataset.card!, el.getBoundingClientRect()] as const,
      ),
    ),
    pile: document.querySelector<HTMLElement>(".pile>div")?.cloneNode(true) as
      | HTMLElement
      | undefined,
    actor: rect(pos(b.turn, b)),
  };
}
type Snap = ReturnType<typeof snapshot>;
const hue = ["#ff5161", "#38c7ff", "#51ff93", "#ffda41"];
const duration = 365;
function flyBack(from: DOMRect, to: DOMRect, delay: number, small: boolean) {
  const el = document
    .querySelector<HTMLElement>(".stack .back")
    ?.cloneNode(true) as HTMLElement;
  if (!el) return;
  const a = center(from),
    b = center(to),
    dx = b.x - a.x,
    dy = b.y - a.y;
  Object.assign(el.style, {
    position: "fixed",
    left: from.left + "px",
    top: from.top + "px",
    width: from.width + "px",
    height: from.height + "px",
    zIndex: "7",
    pointerEvents: "none",
    outline: "none",
    boxShadow: "0 7px 20px #06001866",
    opacity: "0",
  });
  el.setAttribute("aria-hidden", "true");
  document.body.appendChild(el);
  const animation = el.animate(
    [
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      {
        transform:
          "translate(" +
          dx * 0.5 +
          "px," +
          (dy * 0.5 - 38) +
          "px) rotate(-15deg) scale(.95)",
        opacity: 1,
        offset: 0.47,
      },
      {
        transform:
          "translate(" +
          dx +
          "px," +
          dy +
          "px) rotate(8deg) scale(" +
          (small ? 0.28 : 0.86) +
          ")",
        opacity: 0.2,
      },
    ],
    { duration: 340, delay, easing: "ease-in-out" },
  );
  animation.onfinish = animation.oncancel = () => el.remove();
}
function visualEffect(b: Board) {
  const effect = effectOf(b.top.v, b.rules);
  return effect !== "normal" ? effect : b.top.v;
}
function accent(b: Board) {
  const table = document.querySelector<HTMLElement>(".table"),
    pile = rect(".pile>div");
  if (!table || !pile) return;
  const v = visualEffect(b),
    amt = power(v),
    boom = amt && b.pending > 20;
  const box = table.getBoundingClientRect(),
    cp = center(pile);
  const x = cp.x - box.left,
    y = cp.y - box.top;
  const color = boom ? "#ff6338" : hue[b.color];
  function effect(
    cls: string,
    frames: Keyframe[],
    length: number,
    delay = 0,
    text = "",
  ) {
    const d = document.createElement("i");
    d.className = "effect " + cls;
    d.setAttribute("aria-hidden", "true");
    d.textContent = text;
    Object.assign(d.style, { left: x + "px", top: y + "px", color });
    table!.appendChild(d);
    const an = d.animate(frames, {
      duration: length,
      delay: delay + duration - 95,
      fill: "both",
      easing: "cubic-bezier(.18,.74,.3,1)",
    });
    an.onfinish = an.oncancel = () => d.remove();
  }
  const waves = boom
    ? 4
    : amt
      ? Math.min(3, Math.ceil(amt / 4))
      : v === "again"
        ? 3
        : 1;
  for (let i = 0; i < waves; i++)
    effect(
      "wave",
      [
        { opacity: 0.95, transform: "scale(.3)" },
        {
          opacity: 0,
          transform: "scale(" + (boom ? 4.9 : amt ? 2.8 : 2) + ")",
        },
      ],
      540,
      i * 85,
    );
  if (boom) {
    table.closest(".board")?.animate(
      [0, -8, 7, -6, 5, -4, 4, -3, 2, -1, 0].map((x, i) => ({
        transform:
          "translate(" +
          x +
          "px," +
          x * ((i % 3) - 0.8) +
          "px) rotate(" +
          x * 0.055 +
          "deg)",
      })),
      { duration: 500, delay: duration - 65, easing: "ease-out" },
    );
    effect(
      "flash",
      [{ opacity: 0 }, { opacity: 0.48, offset: 0.08 }, { opacity: 0 }],
      560,
    );
  }
  const spin =
    v === "rev" || v.startsWith("r+") || v === "spin" || v === "again";
  if (spin) {
    table
      .querySelector(".direction svg")
      ?.animate(
        [
          { transform: "rotate(0deg) scale(1)" },
          { transform: "rotate(" + b.dir * 280 + "deg) scale(1.65)" },
          { transform: "rotate(" + b.dir * 360 + "deg) scale(1)" },
        ],
        { duration: 670, delay: 165 },
      );
  }
  const multicolor = b.top.c === -1;
  if (spin)
    table
      .querySelectorAll(".winds svg")
      .forEach((arrow, i) =>
        arrow.animate(
          [
            { scale: 1 },
            { scale: 1.7, filter: "brightness(2.3)" },
            { scale: 1 },
          ],
          { duration: 530, delay: 80 * (b.dir === 1 ? i : 3 - i) },
        ),
      );
  if (multicolor)
    table.animate(
      [
        { outline: "0 solid transparent" },
        { outline: "8px solid " + color, offset: 0.55 },
        { outline: "20px solid transparent" },
      ],
      { duration: 740, easing: "ease-out" },
    );
  if (v === "rotate" || v === "swap")
    table
      .querySelectorAll(".chair:not(.spectator)")
      .forEach((seat, i) =>
        seat.animate(
          [
            { scale: 1 },
            { scale: 1.13, filter: "brightness(1.65)" },
            { scale: 1 },
          ],
          { duration: 520, delay: i * 55 },
        ),
      );

  const size = boom ? 36 : multicolor ? 26 : amt ? 12 + amt : 10;
  for (let i = 0; i < size; i++) {
    const a = (i * Math.PI * 2) / size,
      rad = ((i % 3) + 3) * (boom ? 44 : 22);
    const dx = Math.cos(a) * rad,
      dy = Math.sin(a) * rad;
    const frames: Keyframe[] = [
      { transform: "scale(.15)", opacity: 0 },
      { opacity: 1, offset: 0.22 },
      {
        transform:
          "translate(" +
          dx +
          "px," +
          dy +
          "px) rotate(" +
          (a * 57 + 90) +
          "deg) scale(.25)",
        opacity: 0,
      },
    ];
    if (multicolor)
      for (const frame of frames) frame.backgroundColor = hue[i % 4];
    effect("spark", frames, 530 + (i % 4) * 70, (i % 3) * 30);
  }
  const mark = amt
    ? "+" + b.pending
    : (
        {
          rev: b.dir === 1 ? "↻" : "↺",
          skip: "⊘",
          again: "⟳",
          clean: "≋",
          spin: "✺",
          wild: "✦",
          swap: "⇄",
          rotate: b.dir === 1 ? "↻" : "↺",
        } as Record<string, string>
      )[v];
  if (mark)
    effect(
      "impact" + (boom ? " large" : ""),
      [
        {
          transform: "translate(-50%,-20%) scale(.23) rotate(-15deg)",
          opacity: 0,
        },
        {
          transform: "translate(-50%,-86%) scale(1.22) rotate(-6deg)",
          opacity: 1,
          offset: 0.26,
        },
        {
          transform: "translate(-50%,-110%) scale(1)",
          opacity: 1,
          offset: 0.7,
        },
        { transform: "translate(-50%,-156%) scale(.8)", opacity: 0 },
      ],
      820,
      0,
      mark,
    );
  if (v === "skip" || v === "again") {
    const skipped = (b.turn - b.dir + b.players.length) % b.players.length;
    for (const [i, p] of b.players.entries())
      if ((v === "again" ? i !== b.turn : i === skipped) && !p.out)
        document
          .querySelector(pos(i, b))
          ?.animate(
            [
              { filter: "none" },
              { filter: "grayscale(1) brightness(.45)" },
              { filter: "none" },
            ],
            { duration: 680, delay: 220 },
          );
  }
  if (v === "clean")
    for (let i = 1; i <= 4; i++)
      effect(
        "sweep",
        [
          {
            transform:
              "translate(" +
              (-135 + i * 37) +
              "px,130px) rotate(" +
              i * 15 +
              "deg)",
            opacity: 0,
          },
          { opacity: 1, offset: 0.2 },
          { transform: "translate(0,0) scale(.35)", opacity: 0 },
        ],
        440,
        i * 56,
      );
}
export function move(b: Board, snap: Snap | null, sound: boolean) {
  const old = snap?.b,
    first = old?.phase !== "game" || old.round !== b.round;
  if (!first && b.seq === old.seq && b.penalty?.id === old.penalty?.id) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stack = rect(".stack .back"),
    pile = document.querySelector<HTMLElement>(".pile>div");
  if (!stack || !pile) return;
  if (first) {
    if (sound) soundMove("deal", 0, b.rules.initial);
    if (reduced) return;
    document.querySelectorAll<HTMLElement>(".inhand").forEach((el, i) => {
      const dst = el.getBoundingClientRect();
      flyBack(stack, dst, i * 68, false);
      el.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 105,
        delay: 245 + i * 68,
        fill: "backwards",
      });
    });
    for (const [i] of b.players.entries()) {
      const target = rect(pos(i, b));
      if (i !== b.me && target)
        for (let j = 0; j < 3; j++)
          flyBack(stack, target, 80 * j + i * 38, true);
    }
    return;
  }
  const played = b.top.id !== old.top.id;
  const transfer = played && b.transfer?.seq === b.seq ? b.transfer : null;
  const added = b.players.map((p, i) =>
    transfer ? 0 : Math.max(0, p.n - (old.players[i]?.n ?? p.n)),
  );
  const draws = added.reduce((x, y) => x + y, 0);
  if (sound && (played || draws || !old.race))
    soundMove(
      played ? visualEffect(b) : draws ? "draw" : "pass",
      b.pending,
      draws,
    );
  if (reduced) return;
  if (transfer) {
    for (const [from, to] of transfer.routes) {
      const seat = rect(pos(from, b)),
        dst = rect(pos(to, b));
      if (!seat || !dst) continue;
      const { x, y } = center(seat);
      for (let j = 0; j < 3; j++)
        flyBack(new DOMRect(x - 23, y - 34, 46, 68), dst, 285 + j * 65, false);
      if (to === b.me)
        document.querySelectorAll<HTMLElement>(".inhand").forEach((el, i) =>
          el.animate(
            [
              { opacity: 0, translate: "0 -30px" },
              { opacity: 1, translate: "0 0" },
            ],
            { duration: 220, delay: 530 + i * 16, fill: "backwards" },
          ),
        );
    }
  }
  if (b.penalty && b.penalty.id !== old.penalty?.id) {
    document
      .querySelector<HTMLElement>(pos(b.penalty.seat, b))
      ?.animate(
        [
          { translate: "0 0" },
          { translate: "-6px 0", filter: "drop-shadow(0 0 8px #ff4455)" },
          { translate: "6px 0" },
          { translate: "0 0" },
        ],
        { duration: 180, iterations: 2 },
      );
  }
  if (played) {
    const v = visualEffect(b),
      from = snap?.hand.get(b.top.id) ?? snap?.actor ?? stack,
      to = pile.getBoundingClientRect();
    const a = center(from),
      end = center(to),
      x = a.x - end.x,
      y = a.y - end.y;
    const rot =
      v === "rev" || v.startsWith("r+")
        ? 360 * b.dir
        : v === "spin"
          ? 720
          : v === "wild"
            ? 180
            : v === "skip"
              ? 42
              : v === "again"
                ? 360
                : Math.sign(x) * 14;
    const start =
      old.turn === old.me ? Math.min(1.1, from.width / to.width) : 0.38;
    if (snap?.pile) {
      const ghost = snap.pile;
      ghost.setAttribute("aria-hidden", "true");
      Object.assign(ghost.style, {
        position: "absolute",
        top: "0",
        zIndex: "-1",
        pointerEvents: "none",
      });
      pile.parentElement?.appendChild(ghost);
      const anim = ghost.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 130,
        delay: duration - 50,
        fill: "both",
      });
      anim.onfinish = anim.oncancel = () => ghost.remove();
    }
    pile.animate(
      [
        {
          transform:
            "translate(" +
            x +
            "px," +
            y +
            "px) rotate(" +
            rot +
            "deg) scale(" +
            start +
            ")",
          opacity: 0.8,
        },
        {
          transform:
            "translate(" +
            x * 0.39 +
            "px," +
            (y * 0.45 - 50) +
            "px) rotate(" +
            rot * 0.48 +
            "deg) scale(" +
            (power(v) ? 1.37 : 1.13) +
            ")",
          opacity: 1,
          offset: 0.44,
        },
        { transform: "rotate(4deg) scale(.92)", offset: 0.84 },
        { transform: "rotate(6deg) scale(1)" },
      ],
      { duration, easing: "cubic-bezier(.23,.5,.45,1)" },
    );
    accent(b);
  }
  for (const [i, n] of added.entries()) {
    if (!n) continue;
    const target = rect(pos(i, b));
    if (!target) continue;
    const fresh =
      i === b.me
        ? Array.from(
            document.querySelectorAll<HTMLElement>("[data-card]"),
          ).filter((el) => !snap?.hand.has(+el.dataset.card!))
        : [];
    for (let j = 0; j < Math.min(n, 12); j++) {
      const el = fresh[Math.max(0, fresh.length - 12) + j],
        delay = (played ? 300 : 0) + j * 56;
      flyBack(stack, el?.getBoundingClientRect() ?? target, delay, i !== b.me);
      el?.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 140,
        delay: delay + 240,
        fill: "backwards",
      });
    }
  }
  document.querySelectorAll<HTMLElement>("[data-card]").forEach((el) => {
    const before = snap?.hand.get(+el.dataset.card!);
    if (!before) return;
    const x = before.left - el.getBoundingClientRect().left;
    if (Math.abs(x) > 2 && Math.abs(x) < 400)
      el.animate([{ translate: x + "px 0" }, { translate: "0px 0" }], {
        duration: 280,
        easing: "ease-out",
      });
  });
}
