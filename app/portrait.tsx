import { Shuffle, Check } from "lucide-react";
import { avatarCount } from "@/lib/game";
const names = [
  "Gato",
  "Conejo",
  "Oso",
  "Zorro",
  "Androide",
  "Axolote",
  "Búho",
  "Fantasma",
  "Panda",
  "Alien",
  "Tiburón",
  "Rana",
];
const hues = ["#9264fa", "#24bedb", "#ff8544", "#52c487", "#e44983", "#5668fc"];
const light = [
  "#dac6ff",
  "#a0f8ff",
  "#ffce77",
  "#97fbd0",
  "#ffa4ca",
  "#adcaff",
];
const border = ["#ffffff75", "#ffde5d", "#6cffe3", "#ff9ceb"];
const ink = "#1e1538";
const bodies = [
  "M9 29 8 11 21 17Q28 15 35 17L47 11 46 29Q52 46 28 48T9 29Z",
  "M15 23C2 -3 20 0 24 19H32C35 -2 54 -1 41 23C52 41 40 48 28 48S4 41 15 23Z",
  "M13 24C0 14 18 2 22 17Q28 16 34 17C39 2 56 14 43 24Q54 47 28 48T13 24Z",
  "M7 12 24 19H32L49 12 44 29 50 35 28 49 6 35 12 29Z",
  "M16 15H40Q47 15 47 22V39Q47 45 39 45H17Q9 45 9 38V22Q9 15 16 15Z",
  "M9 31Q10 17 28 17T47 31Q50 45 28 46T9 31Z",
  "M9 11 27 18 47 11 45 26Q50 48 28 48T11 26Z",
  "M10 46V26A18 18 0 0 1 46 26V46L36 40 28 48 20 40Z",
  "M10 30Q11 13 28 13T46 30Q48 48 28 48T10 30Z",
  "M9 23Q10 11 28 11T47 23Q46 37 28 48Q10 37 9 23Z",
  "M9 31Q10 20 21 18L20 5Q32 8 35 18Q46 21 47 31L52 39 43 38Q28 54 13 38L4 39Z",
  "M10 27C5 9 26 8 27 21H29C30 8 51 9 46 27Q55 46 28 46T10 27Z",
];
function parts(id: number) {
  return [
    id % 6,
    Math.floor(id / 6) % 12,
    Math.floor(id / 72) % 4,
    Math.floor(id / 288) % 4,
  ];
}
export function Avatar({ id = 0 }: { id?: number }) {
  const [c, f, frame, extra] = parts(
    Number.isInteger(id) && id >= 0 && id < avatarCount ? id : 0,
  );
  const fur = light[c];
  return (
    <svg className="avatar" viewBox="0 0 56 56" aria-hidden>
      <circle
        cx="28"
        cy="28"
        r="26.5"
        fill={hues[c]}
        stroke={border[frame]}
        strokeWidth={frame ? 3 : 1.5}
      />
      <path d="M5 27Q11 0 38 6Q16 5 5 27" fill="#fff6" />
      <g
        transform={"rotate(" + [-6, 4, -4, 5, -3, 3][c] + " 28 28)"}
        stroke={ink}
        strokeWidth="2.7"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {f === 4 && (
          <>
            <path d="M28 15V7M6 26V34M50 26V34" />
            <circle cx="28" cy="7" r="3" fill="#ffdc43" />
          </>
        )}
        {f === 8 && (
          <g fill={ink}>
            <circle cx="15" cy="17" r="8" />
            <circle cx="41" cy="17" r="8" />
          </g>
        )}
        {f === 5 && (
          <path
            d="M13 29 5 21M13 31H4M13 33 5 39M43 29 51 21M43 31H52M43 33 51 39"
            stroke="#ffadc9"
            strokeWidth="4"
          />
        )}
        <path d={bodies[f]} fill={f === 7 || f === 8 ? "#fff5ea" : fur} />
        {f === 0 && (
          <path fill={ink} stroke="none" d="M12 23v-7l6 4zm31 0v-7l-6 4z" />
        )}
        {f === 3 && (
          <path d="M12 32 28 39 44 32 28 47Z" stroke="none" fill="#fff4d9" />
        )}
        {f === 0 || f === 4 ? (
          <>
            <rect x="13" y="25" width="30" height="14" rx="7" fill={ink} />
            <path
              d={
                "M20 30v4 " +
                (c % 2 ? "M34 32h4" : "M36 30v4") +
                " M25 34q3 4 6 0"
              }
              fill="none"
              stroke="white"
            />
          </>
        ) : (
          <>
            {[19, 37].map((x) => (
              <g
                key={x}
                transform={"translate(" + x + " " + (f === 11 ? 23 : 28) + ")"}
              >
                {(f === 6 || f === 8) && (
                  <circle
                    r="7.7"
                    fill={f === 8 ? ink : "#fff8de"}
                    strokeWidth="1.8"
                  />
                )}
                <ellipse
                  rx={f === 9 ? 5 : 3}
                  ry={f === 9 ? 7 : 4}
                  fill={ink}
                  stroke="none"
                  transform={"rotate(" + (x < 28 ? -18 : 18) + ")"}
                />
                <circle
                  cx="-1"
                  cy="-1.6"
                  r={f === 8 ? 2 : 1.3}
                  fill="white"
                  stroke="none"
                />
              </g>
            ))}
            <path
              d={
                f === 6 || f === 3
                  ? "M25 34H31L28 37Z"
                  : f === 11
                    ? "M17 33Q28 42 39 33"
                    : "M24 35Q28 40 32 35"
              }
              fill={f === 6 ? "#fec646" : "none"}
              strokeWidth="2"
            />
            <path d="M15 35h3m20 0h3" stroke="#ff7691" opacity=".72" />
          </>
        )}
        {extra === 1 && (
          <path
            d="M19 17 15 6 24 11 28 3 33 11 41 6 37 17Z"
            fill="#ffdc43"
            strokeWidth="2"
          />
        )}
        {extra === 2 && (
          <>
            <path
              d="M9 25H47M11 25H26Q26 39 14 34ZM30 25H45L42 34Q30 39 30 25"
              fill={ink}
              strokeWidth="2"
            />
            <path d="M15 30l3-3m16 3 3-3" stroke="#b6eeff" strokeWidth="2" />
          </>
        )}
        {extra === 3 && (
          <>
            <path d="M6 28C5 2 51 2 50 28" fill="none" />
            <rect x="3" y="25" rx="3" width="8" height="13" fill="#b7f6ff" />
            <rect x="45" y="25" rx="3" width="8" height="13" fill="#b7f6ff" />
          </>
        )}
      </g>
    </svg>
  );
}
export function PortraitEditor({
  pic,
  set,
}: {
  pic: number;
  set: (id: number) => void;
}) {
  const [c, f, b, a] = parts(pic);
  const id = (color = c, face = f, frame = b, item = a) =>
    color + 6 * face + 72 * frame + 288 * item;
  return (
    <section className="studio">
      <h3>
        Personaje
        <button
          type="button"
          onClick={() => set(Math.floor(Math.random() * avatarCount))}
        >
          <Shuffle size={15} />
          Al azar
        </button>
      </h3>
      <div className="faces">
        {names.map((name, i) => (
          <button
            type="button"
            aria-label={name}
            key={name}
            title={name}
            aria-pressed={i === f}
            onClick={() => set(id(c, i))}
          >
            <Avatar id={id(c, i, b, 0)} />
          </button>
        ))}
      </div>
      <h3>Color</h3>
      <div className="dyes">
        {hues.map((h, i) => (
          <button
            key={h}
            type="button"
            style={{ background: h }}
            aria-label={
              ["Violeta", "Celeste", "Naranja", "Verde", "Rosa", "Azul"][i]
            }
            aria-pressed={i === c}
            onClick={() => set(id(i))}
          >
            {i === c && <Check size={19} />}
          </button>
        ))}
      </div>
      <h3>Marco</h3>
      <div className="segments">
        {["Simple", "Oro", "Menta", "Rosa"].map((t, i) => (
          <button
            type="button"
            key={t}
            aria-pressed={i === b}
            style={{ color: border[i] && i ? border[i] : "white" }}
            onClick={() => set(id(c, f, i))}
          >
            {t}
          </button>
        ))}
      </div>
      <h3>Accesorio</h3>
      <div className="segments">
        {["Ninguno", "Corona", "Gafas", "Cascos"].map((t, i) => (
          <button
            type="button"
            key={t}
            aria-pressed={i === a}
            onClick={() => set(id(c, f, b, i))}
          >
            {t}
          </button>
        ))}
      </div>
    </section>
  );
}
