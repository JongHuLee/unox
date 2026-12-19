import { useRef, useState, useEffect } from "react";
import { tone } from "./sfx";
import { Hourglass, Keyboard } from "lucide-react";
import { raceMs, type Board } from "@/lib/game";
import { Avatar } from "./portrait";
function useTime(until: number, now: number, step: number) {
  const [left, set] = useState(() => Math.max(0, until - now));
  useEffect(() => {
    const deadline = performance.now() + until - now;
    const update = () => set(Math.max(0, deadline - performance.now()));
    update();
    const t = setInterval(update, step);
    return () => clearInterval(t);
  }, [until, now, step]);
  return left;
}
export function MatchClock({ room, sound }: { room: Board; sound: boolean }) {
  const s = Math.ceil(useTime(room.endsAt!, room.now, 200) / 1000);
  const tick = useRef(11);
  const seconds = room.phase === "over" ? 0 : s;
  useEffect(() => {
    if (seconds > 10) tick.current = 11;
    else if (seconds < tick.current) {
      tick.current = seconds;
      if (sound) tone(seconds === 0 ? 970 : 610 + (10 - seconds) * 28);
    }
  }, [seconds, sound]);
  const label = [Math.floor(s / 60), s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  return (
    <span
      className={"matchClock" + (s <= 30 ? " urgent" : "")}
      role="timer"
      aria-label={"Tiempo de partida " + label}
      title="Tiempo restante de la partida"
    >
      <Hourglass size={15} />
      <span>Partida</span>
      {room.phase === "over" ? "00:00" : label}
      {seconds <= 10 && (
        <strong className="lastSeconds" key={seconds}>
          {seconds}
        </strong>
      )}
    </span>
  );
}
export function UnoRace({
  room,
  call,
  busy,
}: {
  room: Board;
  call: () => void;
  busy: boolean;
}) {
  const race = room.race!,
    p = room.players[race.seat],
    own = race.seat === room.me;
  const left = useTime(race.until, room.now, 40);
  return (
    <div className="raceLayer">
      <div className="raceBox">
        <div className="raceHeading">
          <Avatar id={p.avatar} />
          <div role="status">
            <small>ÚLTIMA CARTA</small>
            <strong>
              {own ? "¡Te queda una!" : p.name + " tiene una carta"}
            </strong>
          </div>
        </div>
        <div className="raceTrack">
          <i style={{ width: Math.min(100, (100 * left) / raceMs) + "%" }} />
        </div>
        <p>
          {room.players[room.me].out
            ? "Esperando el canto de UNO…"
            : own
              ? "Cantá antes de que te sumen dos."
              : "Si te adelantás, " + p.name + " roba dos."}
        </p>
        {!room.players[room.me].out && (
          <button
            type="button"
            className="callUno"
            aria-keyshortcuts="U 1"
            onClick={call}
            disabled={busy || left <= 0}
          >
            {own ? "¡UNO!" : "¡UNO! +2"}
            <kbd>U</kbd>
          </button>
        )}
      </div>
    </div>
  );
}
export function Shortcuts() {
  return (
    <div className="shortcuts">
      <h3>
        <Keyboard size={20} />
        Atajos de teclado
      </h3>
      {[
        ["U / 1", "Cantar ¡UNO! o señalar a un rival"],
        ["R / D", "Robar o aceptar el acumulado"],
        ["P", "Pasar después de robar"],
        ["O", "Ordenar la mano"],
        ["1 – 4", "Elegir color al jugar un comodín"],
        ["?", "Consultar la guía"],
        ["Esc", "Cerrar o cancelar"],
      ].map(([k, s]) => (
        <div key={k}>
          <kbd>{k}</kbd>
          {s}
        </div>
      ))}
    </div>
  );
}
