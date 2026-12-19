import { Check, ChevronsRight } from "lucide-react";
export const styles = [
  "Aurora",
  "Nebulosa",
  "Eclipse",
  "Océano",
  "Jade",
  "Atardecer",
  "Glaciar",
  "Cerezo",
  "Órbita",
];
export function Tables({
  value,
  set,
}: {
  value: number;
  set?: (n: number) => void;
}) {
  return (
    <div className="tablePicker">
      <h3>Diseño de la mesa</h3>
      <div>
        {styles.map((s, i) => (
          <button
            type="button"
            disabled={!set}
            key={s}
            className={"cloth t" + i}
            aria-pressed={value === i}
            onClick={() => set?.(i)}
          >
            <span>{value === i && <Check size={20} strokeWidth={3.5} />}</span>
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
export function Rail({ dir }: { dir: number }) {
  return (
    <div className={"rail " + (dir < 0 ? "reverse" : "")} aria-hidden>
      <div className="track" />
      <div className="ring" />
      {[0, 1].map((i) => (
        <div key={i} className={"route side" + i}>
          {[0, 1, 2].map((j) => (
            <ChevronsRight
              key={j}
              strokeWidth={3}
              size={32}
              style={{ animationDelay: j * 0.24 + "s" }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
