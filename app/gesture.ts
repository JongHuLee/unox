import { useRef, useState, useLayoutEffect, type PointerEvent } from "react";
import { type Card, type Board } from "@/lib/game";
import { flick } from "./sfx";
type Drag = { card: Card; x: number; y: number; width: number; over: boolean };
type Press = {
  pointer: number;
  x: number;
  y: number;
  width: number;
  seq: number;
  dragging: boolean;
  timer?: ReturnType<typeof setTimeout>;
};
function overTable(x: number, y: number) {
  return !!document.elementFromPoint(x, y)?.closest(".table");
}
export function useCards(
  b: Board | null,
  modal: string,
  sound: boolean,
  play: (c: Card) => void,
  sorted: boolean,
  ignore: () => boolean,
) {
  const [tip, setTip] = useState<{ x: number; y: number; c: Card } | null>(
    null,
  );
  const [drag, setDrag] = useState<Drag | null>(null);
  const press = useRef<Press | null>(null),
    skip = useRef(false),
    last = useRef<number | null>(null);
  const drop = useRef<{ id: number; box: DOMRect } | null>(null);
  function show(el: HTMLElement, c: Card) {
    const box = el.getBoundingClientRect(),
      hand = el.closest(".hand");
    const x = Math.max(
      138,
      Math.min(innerWidth - 138, box.left + box.width / 2),
    );
    const y = hand ? hand.getBoundingClientRect().top : box.top;
    setTip((old) =>
      old?.c.id === c.id && Math.abs(old.x - x) < 1 && Math.abs(old.y - y) < 1
        ? old
        : { x, y, c },
    );
  }
  function cancel() {
    if (press.current) skip.current = true;
    clearTimeout(press.current?.timer);
    press.current = null;
    setDrag(null);
    setTip(null);
  }
  // Sorting, scrolling and dealing can change the card under a stationary pointer.
  useLayoutEffect(() => {
    cancel();
    if (modal || b?.phase !== "game") return;
    function refresh() {
      if (press.current) return;
      const el =
        (matchMedia("(any-hover:hover)").matches
          ? document.querySelector<HTMLElement>(".inhand:hover,.pile:hover")
          : null) ??
        document.querySelector<HTMLElement>(
          ".inhand:focus-visible,.pile:focus-visible",
        );
      if (el && b) {
        const c = el.classList.contains("pile")
          ? b.top
          : b.hand.find((a) => a.id === Number(el.dataset.card));
        if (c) return show(el, c);
      }
      setTip(null);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") cancel();
    }
    const frame = requestAnimationFrame(refresh),
      settled = setTimeout(refresh, 340);
    window.addEventListener("scroll", refresh, true);
    window.addEventListener("resize", refresh);
    window.addEventListener("blur", cancel);
    window.addEventListener("keydown", escape);
    return () => {
      clearTimeout(press.current?.timer);
      cancelAnimationFrame(frame);
      clearTimeout(settled);
      window.removeEventListener("scroll", refresh, true);
      window.removeEventListener("resize", refresh);
      window.removeEventListener("blur", cancel);
      window.removeEventListener("keydown", escape);
    };
  }, [b?.seq, b?.phase, b?.code, b?.penalty?.id, modal, sorted]);
  function hint(c: Card) {
    function hover(e: PointerEvent<HTMLElement>) {
      if (e.pointerType !== "mouse" || press.current || modal) return;
      if (
        last.current !== c.id &&
        sound &&
        e.currentTarget.classList.contains("inhand")
      )
        flick();
      last.current = c.id;
      show(e.currentTarget, c);
    }
    return {
      onPointerEnter: hover,
      onPointerMove: hover,
      onPointerLeave: () => {
        last.current = null;
        setTip((old) => (old?.c.id === c.id ? null : old));
      },
      onFocus: (e: React.FocusEvent<HTMLElement>) => {
        if (e.currentTarget.matches(":focus-visible")) show(e.currentTarget, c);
      },
      onBlur: () => setTip((old) => (old?.c.id === c.id ? null : old)),
    };
  }
  function gesture(c: Card) {
    const h = hint(c);
    return {
      ...h,
      onPointerDown(e: PointerEvent<HTMLButtonElement>) {
        if (ignore()) {
          skip.current = true;
          e.preventDefault();
          return;
        }
        if (!b || !e.isPrimary || e.button !== 0) return;
        const el = e.currentTarget;
        skip.current = false;
        drop.current = null;
        el.setPointerCapture(e.pointerId);
        const p: Press = {
          pointer: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          seq: b.seq,
          width: el.offsetWidth,
          dragging: false,
        };
        press.current = p;
        setTip(null);
        if (e.pointerType !== "mouse")
          p.timer = setTimeout(() => {
            skip.current = true;
            show(el, c);
          }, 440);
      },
      onPointerMove(e: PointerEvent<HTMLButtonElement>) {
        const p = press.current;
        if (!p) return h.onPointerMove(e);
        if (e.pointerId !== p.pointer) return;
        const x = e.clientX,
          y = e.clientY;
        if (!p.dragging && Math.hypot(x - p.x, y - p.y) < 8) return;
        clearTimeout(p.timer);
        p.dragging = true;
        skip.current = true;
        setTip(null);
        setDrag({ x, y, card: c, width: p.width, over: overTable(x, y) });
      },
      onPointerUp(e: PointerEvent<HTMLButtonElement>) {
        const p = press.current;
        if (!p || e.pointerId !== p.pointer) return;
        clearTimeout(p.timer);
        press.current = null;
        setTip(null);
        if (p.dragging) {
          setDrag(null);
          if (overTable(e.clientX, e.clientY) && p.seq === b?.seq) {
            drop.current = {
              id: c.id,
              box: new DOMRect(
                e.clientX - p.width / 2,
                e.clientY - p.width * 0.73,
                p.width,
                p.width * 1.46,
              ),
            };
            play(c);
          }
        }
      },
      onPointerCancel: cancel,
      onLostPointerCapture: () => {
        if (press.current) cancel();
      },
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
      onClick: (e: React.MouseEvent) => {
        if (!ignore() && (!skip.current || e.detail === 0)) play(c);
        skip.current = false;
      },
    };
  }
  return { drag, tip, setTip, hint, gesture, drop };
}
