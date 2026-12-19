import { useEffect, useState } from "react";
import type { Board } from "@/lib/game";
import { Avatar } from "./portrait";
import { Bot, Mic, MicOff, ArrowRight, ChevronsRight } from "lucide-react";

// Coordinates stay fixed across clients, in clockwise order, including eliminated seats.
const seats: Record<number, number[][]> = {
  2: [
    [50, 0],
    [50, 100],
  ],
  3: [
    [50, 0],
    [100, 56],
    [0, 56],
  ],
  4: [
    [50, 0],
    [100, 50],
    [50, 100],
    [0, 50],
  ],
  5: [
    [50, 0],
    [99, 44],
    [73, 96],
    [27, 96],
    [1, 44],
  ],
  6: [
    [29, 3],
    [71, 3],
    [100, 50],
    [71, 97],
    [29, 97],
    [0, 50],
  ],
};
function Bubble({ emoji, age }: { emoji: string; age: number }) {
  const [show, visible] = useState(age < 3100);
  useEffect(() => {
    const id = setTimeout(() => visible(false), Math.max(0, 3100 - age));
    return () => clearTimeout(id);
  }, [age]);
  return show ? <span className="bubble">{emoji}</span> : null;
}
export function Seats({ room: r }: { room: Board }) {
  return (
    <>
      {r.players.map((p, i) => {
        const m = r.messages.findLast((m) => m.emoji && m.name === p.name);
        const [x, y] = seats[r.players.length][i];
        return (
          <div
            key={i}
            style={{ left: x + "%", top: y + "%" }}
            data-seat={i}
            className={
              "chair" +
              (i === r.turn
                ? " current"
                : i === r.following
                  ? " upcoming"
                  : "") +
              (p.out ? " spectator" : "") +
              (x < 10 || x > 90 ? " wing" : "")
            }
          >
            {m && <Bubble key={m.time} age={r.now - m.time} emoji={m.text} />}
            <Avatar id={p.avatar} />
            <div>
              <strong>
                {p.bot && <Bot size={13} />}
                {p.voice &&
                  (p.voice.muted ? <MicOff size={13} /> : <Mic size={13} />)}
                <span>{p.name}</span>
                {r.me === i && <em>Vos</em>}
              </strong>
              <small>
                {p.out ? "Fuera" : p.n === 1 ? "1 carta" : p.n + " cartas"}
              </small>
            </div>
          </div>
        );
      })}
      <div className={"winds" + (r.dir === -1 ? " ccw" : "")} aria-hidden>
        {[0, 1, 2, 3].map((n) => (
          <ChevronsRight key={n} strokeWidth={3.6} />
        ))}
      </div>
    </>
  );
}
export function TurnLine({
  room: r,
  clock,
}: {
  room: Board;
  clock: React.ReactNode;
}) {
  const next = r.players[r.following];
  return (
    <div className="turnline" aria-live="polite">
      <div className="now">
        <span>
          {r.me === r.turn ? "Tu turno" : "Turno de " + r.players[r.turn].name}
        </span>
        {clock}
      </div>
      {next && (
        <div className="then">
          <ArrowRight size={16} />
          <span>
            {r.following === r.me ? "Seguís vos" : "Sigue " + next.name}
          </span>
        </div>
      )}
    </div>
  );
}
