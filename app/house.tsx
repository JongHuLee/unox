import {
  ArrowLeftRight,
  CircleSlash,
  RotateCcw,
  ArrowRight,
  Repeat2,
  Hourglass,
  Layers3,
  RotateCw,
  Timer,
  Zap,
  PlusSquare,
  Settings2,
} from "lucide-react";
import { useState } from "react";
import {
  type Rules,
  type Effect,
  defaults,
  effectLabels,
  effectOf,
  numbers,
  matchLengths,
  info,
} from "@/lib/game";
import { Face } from "./art";
const icons = {
  normal: ArrowRight,
  swap: ArrowLeftRight,
  rotate: RotateCw,
  skip: CircleSlash,
  again: Repeat2,
  rev: RotateCcw,
};
export function Duration({
  value,
  set,
}: {
  value: Rules;
  set: (rules: Rules) => void;
}) {
  return (
    <div className="duration">
      <label>
        <Hourglass size={17} />
        Duración de la partida
        <select
          aria-label="Duración de la partida"
          value={value.minutes}
          onChange={(e) => set({ ...value, minutes: Number(e.target.value) })}
        >
          {matchLengths.map((m) => (
            <option key={m} value={m}>
              {m ? m + " minutos" : "Sin límite"}
            </option>
          ))}
        </select>
      </label>
      <small>
        {value.minutes
          ? "Al terminar, gana quien tenga menos cartas. Si empatan, comparten la victoria."
          : "Se juega hasta que haya un ganador."}
      </small>
    </div>
  );
}
export function RuleEditor({
  live = false,
  value,
  set,
  hard,
}: {
  value: Rules;
  set: (rules: Rules) => void;
  hard: boolean;
  live?: boolean;
}) {
  const [picked, pick] = useState("0");
  const num = !hard && picked === "10" ? "0" : picked;
  const chosen = effectOf(num, value);
  const update = (effect: Effect) =>
    set(
      num === "0"
        ? { ...value, zero: effect }
        : num === "7"
          ? { ...value, seven: effect }
          : { ...value, extra: { ...value.extra, [num]: effect } },
    );
  return (
    <section className="house">
      <div className="houseTitle">
        <h3>
          <Settings2 size={19} />
          Reglas de la sala
        </h3>
        <button type="button" onClick={() => set({ ...defaults })}>
          Restablecer
        </button>
      </div>
      <div className="editNumbers">
        <b>Elegí un número para asignarle una habilidad</b>
        <div className="numberRack">
          {numbers(hard).map((n, i) => {
            const effect = effectOf(n, value);
            return (
              <button
                key={n}
                type="button"
                aria-pressed={num === n}
                aria-label={"Carta " + n + " · " + effectLabels[effect]}
                title={n + " · " + effectLabels[effect]}
                onClick={() => pick(n)}
              >
                <Face
                  card={{ id: i, v: n, c: [0, 1, 2, 3][i % 4] }}
                  hard={hard}
                />
                {effect !== "normal" && <i />}
              </button>
            );
          })}
        </div>
        <div
          className="abilities"
          role="group"
          aria-label={"Habilidad del " + num}
        >
          {(Object.keys(effectLabels) as Effect[]).map((e) => {
            const Icon = icons[e];
            return (
              <button
                type="button"
                key={e}
                onClick={() => update(e)}
                aria-pressed={chosen === e}
              >
                <Icon size={15} />
                {effectLabels[e]}
              </button>
            );
          })}
        </div>
        <div className="abilityHelp">
          <b>Carta {num}</b> ·{" "}
          {chosen === "normal"
            ? "Se juega por número o color."
            : info(num, hard, value)[1].split(". Si es")[0].replace(/\.$/, "") +
              "."}
        </div>
        <div className="activeNumbers">
          {numbers(hard)
            .filter((n) => effectOf(n, value) !== "normal")
            .map((n) => (
              <button key={n} type="button" onClick={() => pick(n)}>
                <b>{n}</b>
                {effectLabels[effectOf(n, value)]}
              </button>
            ))}
        </div>
      </div>
      {(["early", "stack"] as const).map((k) => (
        <button
          type="button"
          key={k}
          role="switch"
          aria-checked={value[k]}
          className="ruleSwitch"
          onClick={() => set({ ...value, [k]: !value[k] })}
        >
          {k === "early" ? <Zap /> : <PlusSquare />}
          <span>
            {k === "early" ? "Castigo por precoz" : "Acumular robos"}
            <small>
              {k === "early"
                ? "Si tirás fuera de turno, robás 2."
                : hard
                  ? "Se suma con otra de igual o mayor valor."
                  : "Se suma con cualquier carta de robo."}
            </small>
          </span>
          <i />
        </button>
      ))}
      <div className="ruleOptions">
        {(["initial", "seconds"] as const)
          .filter((k) => !live || k === "seconds")
          .map((k) => (
            <div key={k}>
              <b>
                {k === "initial" ? <Layers3 /> : <Timer />}
                {k === "initial" ? "Reparto" : "Turno"}
              </b>
              <div
                className="segments"
                role="group"
                aria-label={
                  k === "initial" ? "Cartas iniciales" : "Tiempo por turno"
                }
              >
                {(k === "initial" ? [5, 7, 10] : [30, 60, 90]).map((n) => (
                  <button
                    type="button"
                    key={n}
                    onClick={() => set({ ...value, [k]: n })}
                    aria-pressed={value[k] === n}
                  >
                    {n}
                    {k === "seconds" ? " s" : ""}
                  </button>
                ))}
              </div>
            </div>
          ))}
      </div>
    </section>
  );
}
export function Summary({
  rules,
  hard = false,
}: {
  rules: Rules;
  hard?: boolean;
}) {
  return (
    <div className="ruleSummary">
      {numbers(hard)
        .filter((n) => effectOf(n, rules) !== "normal")
        .map((n) => (
          <span key={n}>
            <b>{n}</b> {effectLabels[effectOf(n, rules)]}
          </span>
        ))}
      <span>
        <Hourglass />
        {rules.minutes ? rules.minutes + " min" : "Sin límite"}
      </span>
      <span>
        <Zap />
        {rules.early ? "Precoz +2" : "Sin precoz"}
      </span>
      <span>
        <PlusSquare />
        {rules.stack ? "Acumulable" : "Sin acumular"}
      </span>
      <span>
        <Layers3 />
        {rules.initial} cartas
      </span>
      <span>
        <Timer />
        {rules.seconds} s
      </span>
    </div>
  );
}
