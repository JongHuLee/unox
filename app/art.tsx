import { useId } from "react";
import type { Card } from "@/lib/game";
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 218 92" aria-label="UNOX" role="img">
      <g
        transform="translate(19 7) skewX(-11) rotate(-4 87 41)"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {["#06051a", "#161132", "#5132b6", "#0a0821", "#fff"].map((c, i) => (
          <g
            key={c}
            transform={"translate(0 " + [10, 6, 5, 0, 0][i] + ")"}
            fill={c}
            stroke={c}
            strokeWidth={[9, 10, 5, 8, 0][i]}
          >
            <path
              fillRule="evenodd"
              d="M0 12h17v34q0 8 7 8t7-8V12h17v35q0 21-24 21T0 47ZM52 12h16l16 28V12h16v55H84L68 40v27H52ZM129 11c-18 0-26 10-26 28s8 29 26 29 26-11 26-29-8-28-26-28Zm0 14q9 0 9 14t-9 15-9-15 9-14Z"
            />
            <path
              fill={i === 4 ? "#ffda25" : i === 2 ? "#ff7415" : c}
              d="M138 6h23l10 19L183 6h21l-23 31 18 34h-23l-10-20-14 20h-22l26-35Z"
            />
          </g>
        ))}
        <path
          d="M135 67l13-15-5 11h12l-3 4zm41 0-3-7 5 3h17l3 5Z"
          fill="#ff9e15"
        />
      </g>
    </svg>
  );
}
export { Avatar } from "./portrait";
function random(i: number) {
  const x = Math.sin(i * 482.57) * 13740;
  return x - Math.floor(x);
}
function Planet({ moon = false }) {
  const id = moon ? "moon" : "saturn";
  return (
    <svg className={id} viewBox="0 0 480 330">
      <defs>
        <linearGradient id={id + "a"} x1="0" y1="1" x2=".75" y2="0">
          <stop stopColor="#101238" />
          <stop offset=".35" stopColor="#28206b" />
          <stop offset=".75" stopColor={moon ? "#5d37a7" : "#6744cf"} />
          <stop offset="1" stopColor={moon ? "#cb71fc" : "#b28bff"} />
        </linearGradient>
        <clipPath id={id + "c"}>
          <circle cx="240" cy="165" r="119" />
        </clipPath>
        <radialGradient id={id + "b"} cx=".24" cy=".88" r=".86">
          <stop stopColor="#08092a" />
          <stop offset=".7" stopColor="#140e45" stopOpacity=".72" />
          <stop offset="1" stopColor="#23184a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform={moon ? "rotate(30 240 165)" : "rotate(-23 240 165)"}>
        {!moon && (
          <ellipse
            cx="240"
            cy="165"
            rx="218"
            ry="35"
            fill="none"
            stroke="#5342b0"
            strokeWidth="20"
          />
        )}
        <circle cx="240" cy="165" r="119" fill={"url(#" + id + "a)"} />
        <g clipPath={"url(#" + id + "c)"}>
          {moon ? (
            [
              [200, 84, 30, 19],
              [302, 132, 22, 26],
              [244, 175, 14, 15],
              [135, 158, 18, 25],
              [305, 206, 31, 25],
              [277, 81, 9, 7],
              [230, 240, 18, 12],
            ].map(([cx, cy, rx, ry], i) => (
              <g key={i}>
                <ellipse
                  cx={cx}
                  cy={cy - 3}
                  rx={rx}
                  ry={ry}
                  fill="#b688ed"
                  opacity=".55"
                />
                <ellipse
                  cx={cx}
                  cy={cy}
                  rx={rx}
                  ry={ry}
                  fill="#33206c"
                  opacity=".8"
                />
              </g>
            ))
          ) : (
            <g fill="none" stroke="#2c176f" opacity=".45">
              <path
                d="M102 54Q194 124 383 60M95 110Q192 176 376 110M95 212Q205 268 377 210"
                strokeWidth="17"
              />
              <path
                d="M102 82Q194 146 383 81M95 130Q192 197 376 130"
                strokeWidth="5"
              />
              <path d="M102 164Q210 233 384 169" strokeWidth="22" />
            </g>
          )}
          <circle cx="240" cy="165" r="120" fill={"url(#" + id + "b)"} />
        </g>
        {!moon && (
          <g fill="none">
            <path
              d="M22 165a218 35 0 0 0 436 0"
              stroke="#7961eb"
              strokeWidth="20"
            />
            <path
              d="M124 134Q-100 179 218 192T405 140"
              stroke="#a196ff"
              strokeWidth="3"
            />
            <path
              d="M6 165a234 47 0 0 0 468 0"
              stroke="#6048c6"
              strokeWidth="3"
            />
          </g>
        )}
      </g>
    </svg>
  );
}
export function Space() {
  return (
    <div className="space" aria-hidden>
      <svg
        className="sky"
        viewBox="0 0 1400 900"
        preserveAspectRatio="xMidYMid slice"
      >
        {Array.from({ length: 300 }, (_, i) => (
          <circle
            key={i}
            cx={random(i) * 1400}
            cy={random(i + 901) * 900}
            r={random(i + 401) ** 4 * 1.8 + 0.45}
            fill={i % 3 ? "#b8abff" : "white"}
            opacity={random(i + 55) * 0.75 + 0.12}
          />
        ))}
        {[
          [166, 151],
          [415, 110],
          [247, 600],
          [1176, 178],
          [1302, 529],
          [937, 774],
          [485, 743],
          [112, 742],
          [822, 107],
          [1131, 647],
          [1052, 268],
          [372, 457],
          [84, 335],
        ].map(([x, y], i) => (
          <path
            key={i}
            transform={
              "translate(" +
              x +
              " " +
              y +
              ") scale(" +
              ((i % 3) * 0.32 + 0.55) +
              ")"
            }
            fill={i % 2 ? "#aa98ff" : "#fff"}
            opacity=".83"
            d="M0-10Q1-1 8 0 1 1 0 10-1 1-8 0-1-1 0-10"
          />
        ))}
        {[
          [217, 218],
          [1194, 327],
          [320, 786],
          [1070, 802],
          [1345, 171],
          [58, 567],
          [860, 123],
        ].map(([x, y], i) => (
          <g
            key={i}
            transform={
              "translate(" +
              x +
              " " +
              y +
              ") rotate(-33) scale(" +
              ((i % 3) * 0.35 + 0.65) +
              ")"
            }
          >
            <path d="M0-2 126 0 0 2q-7-2 0-4" fill="#8461ff" opacity=".62" />
            <path d="M0-1 45 0 0 1q-4-1 0-2" fill="#d4c2ff" />
          </g>
        ))}
      </svg>
      <Planet />
      <Planet moon />
    </div>
  );
}
const pigment = ["#f53c3e", "#009fec", "#42ad50", "#ffab00"];
const dark = ["#cf202c", "#087cc3", "#279447", "#ffc308"];
const ink = "#110f16";
function Reverse({ color }: { color: string }) {
  return (
    <g stroke={ink} strokeWidth="2" strokeLinejoin="round" fill={color}>
      <path d="M22 86V72L40 54l-6-6h21v21l-6-6z" />
      <path d="M82 66V80L64 98l6 6H49V83l6 6z" />
    </g>
  );
}
function MiniStack({
  n,
  hard,
  reverse,
  roulette = false,
}: {
  n: number;
  hard: boolean;
  reverse: boolean;
  roulette?: boolean;
}) {
  const count = n === 8 ? 6 : n === 10 ? 9 : n;
  const wild = n > 4 || reverse || roulette || (!hard && n === 4);
  const spots: Record<number, number[][]> = {
    2: [
      [-9, 8],
      [9, -8],
    ],
    4: [
      [-21, 6],
      [20, -8],
      [-6, -12],
      [6, 12],
    ],
    6: [
      [-8, -22],
      [15, -16],
      [-22, 1],
      [22, 0],
      [7, 21],
      [-13, 18],
    ],
    9: [
      [0, -26],
      [-20, -16],
      [18, -13],
      [0, -4],
      [-24, 6],
      [22, 9],
      [-16, 24],
      [9, 24],
      [1, 17],
    ],
  };
  const layout = roulette
    ? [
        [0, -19],
        [17, 0],
        [-17, 0],
        [0, 19],
      ]
    : spots[count] || spots[4];
  return (
    <g
      transform={
        hard ? "translate(52 76) rotate(-7)" : "translate(52 76) skewX(-15)"
      }
    >
      {layout.map(([x, y], i) => {
        const w = roulette ? 31 : n >= 6 ? 19 : 22,
          h = roulette ? 24 : w * 1.5,
          fill = roulette
            ? pigment[[3, 1, 0, 2][i]]
            : wild
              ? pigment[[3, 1, 2, 0, 1, 3, 0, 2, 1][i]]
              : hard
                ? "white"
                : "currentColor";
        return (
          <g
            key={i}
            transform={
              "translate(" +
              x +
              " " +
              y +
              ") rotate(" +
              (roulette ? [10, 12, -8, -3][i] : 0) +
              ")"
            }
          >
            <rect
              x={-w / 2}
              y={-h / 2}
              width={w}
              height={h}
              rx="3"
              fill="white"
              stroke={ink}
              strokeWidth="2"
            />
            <rect
              x={-w / 2 + 1.8}
              y={-h / 2 + 1.8}
              width={w - 3.6}
              height={h - 3.6}
              rx="2"
              fill={fill}
            />
            {roulette && (
              <g fill={ink}>
                <circle cx="-5" cy="-4" r="1.7" />
                <circle cx="5" cy="-4" r="1.7" />
                <path
                  d="M-5 6q5-9 10 0"
                  fill="none"
                  stroke={ink}
                  strokeWidth="2"
                />
              </g>
            )}
          </g>
        );
      })}
      {reverse && (
        <g transform="scale(.85) translate(-52 -76)">
          <Reverse color="white" />
        </g>
      )}
      {n === 10 && (
        <g transform="rotate(35)" fill="white" stroke={ink} strokeWidth="2">
          <rect x="-9" y="-16" width="18" height="32" rx="3" />
          <path d="M0-12V12" strokeWidth="5" />
        </g>
      )}
    </g>
  );
}
function Emblem({ v, hard, c }: { v: string; hard: boolean; c: number }) {
  const color = hard ? "#fffdf3" : pigment[c] || "white";
  if (v.includes("+"))
    return (
      <g color={color}>
        <MiniStack
          n={Number(v.split("+")[1])}
          hard={hard}
          reverse={v.startsWith("r")}
        />
      </g>
    );
  if (v === "rev") return <Reverse color={color} />;
  if (v === "skip")
    return (
      <g transform="rotate(39 52 76)" fill="none">
        {[ink, color].map((s, i) => (
          <path
            key={i}
            stroke={s}
            strokeWidth={i ? 10 : 14}
            d="M52 51a25 25 0 1 1 0 50a25 25 0 1 1 0-50M52 51v50"
          />
        ))}
      </g>
    );
  if (v === "again")
    return (
      <g fill="none" strokeLinejoin="round" strokeLinecap="round">
        {[ink, color].map((s, i) => (
          <path
            key={i}
            d="M76 72a24 24 0 1 0-9 24M63 63l14 13 9-16"
            stroke={s}
            strokeWidth={i ? 7 : 11}
          />
        ))}
      </g>
    );
  if (v === "clean")
    return (
      <g stroke={ink} strokeWidth="1.8" fill="white">
        {[-40, -20, 0, 20, 40].map((a) => (
          <rect
            key={a}
            x="43"
            y="42"
            width="18"
            height="30"
            rx="2"
            transform={"rotate(" + a + " 52 83)"}
          />
        ))}
        <path d="M29 94h43l-4 16H25ZM29 90h43l-4 16H25ZM29 86h43l-4 16H25Z" />
      </g>
    );
  if (v === "spin")
    return <MiniStack n={4} hard={hard} reverse={false} roulette />;
  return (
    <text
      x="52"
      y="77"
      dy=".34em"
      textAnchor="middle"
      letterSpacing="-3"
      fontFamily="Outfit,sans-serif"
      fontSize={v === "10" ? 55 : 74}
      fontWeight="800"
      fill={color}
      stroke={ink}
      strokeWidth={hard ? 6 : 3.6}
      paintOrder="stroke"
      style={{ textDecoration: v === "6" || v === "9" ? "underline" : "none" }}
    >
      {v}
    </text>
  );
}
export function Face({
  card,
  hard,
}: {
  card: Card;
  hard: boolean;
  cover?: boolean;
}) {
  const id = "face" + useId().replace(/[^A-Za-z0-9]/g, "");
  const { v, c } = card,
    wild = c === -1,
    base = wild ? "#0c0b10" : (hard ? dark : pigment)[c];
  const label = v.replace("r+", "+");
  const symbol = ["rev", "clean", "again", "skip", "wild", "spin"].includes(v);
  return (
    <svg className="face" viewBox="0 0 104 152" aria-hidden>
      <defs>
        <radialGradient id={id + "shade"} cx=".56" cy=".46" r=".72">
          <stop stopColor="white" stopOpacity={hard ? 0.145 : 0.045} />
          <stop offset=".59" stopColor="white" stopOpacity="0" />
          <stop
            offset="1"
            stopColor="#070312"
            stopOpacity={hard ? 0.47 : 0.09}
          />
        </radialGradient>
        <pattern
          id={id + "grain"}
          width="23"
          height="31"
          patternUnits="userSpaceOnUse"
        >
          {Array.from({ length: 15 }, (_, i) => (
            <circle
              key={i}
              cx={random(i + 18) * 23}
              cy={random(i + 7) * 31}
              r={i % 4 === 0 ? 0.85 : 0.46}
              fill={i % 2 ? "white" : "black"}
              opacity={0.16}
            />
          ))}
        </pattern>
      </defs>
      <rect
        x="1"
        y="1"
        width="102"
        height="150"
        rx="13"
        fill={hard ? "#0e0c11" : "#fff"}
        stroke={hard ? "#08070b" : "#242129"}
        strokeWidth="1.2"
      />
      <rect x="5.4" y="5.4" width="93.2" height="141.2" rx="8.5" fill={base} />
      <rect
        x="5.4"
        y="5.4"
        width="93.2"
        height="141.2"
        rx="8.5"
        fill={"url(#" + id + "shade)"}
      />
      <g transform="translate(52 76) rotate(45)">
        {v === "wild" ? (
          <g transform="rotate(-45) skewX(-27)">
            <ellipse rx="34" ry="46" fill={pigment[0]} />
            <path d="M0 0H-34A34 46 0 0 1 0-46Z" fill={pigment[2]} />
            <path d="M0 0V-46A34 46 0 0 1 34 0Z" fill={pigment[3]} />
            <path d="M0 0H-34A34 46 0 0 0 0 46Z" fill={pigment[1]} />
          </g>
        ) : (
          <ellipse
            rx={hard ? 36 : 34}
            ry={hard ? 60 : 57}
            fill={hard && !wild ? "none" : "#fffef8"}
            stroke={hard && !wild ? "#170f19" : "none"}
            strokeWidth="4.6"
            strokeOpacity=".88"
            transform="rotate(-6)"
          />
        )}
      </g>
      {v !== "wild" && <Emblem v={v} c={c} hard={hard} />}
      {hard && (
        <rect
          x="5.4"
          y="5.4"
          width="93.2"
          height="141.2"
          rx="8.5"
          fill={"url(#" + id + "grain)"}
        />
      )}
      {[0, 180].map((a) => (
        <g key={a} transform={"rotate(" + a + " 52 76)"}>
          {v === "wild" ? (
            <g transform="translate(16 18) rotate(38)">
              {[2, 3, 0, 1].map((j, i) => (
                <path
                  key={i}
                  d="M0 0 0-9A9 9 0 0 1 9 0Z"
                  fill={pigment[j]}
                  transform={"rotate(" + 90 * i + ")"}
                />
              ))}
            </g>
          ) : symbol ? (
            <g transform="translate(17 18) scale(.29) translate(-52 -76)">
              <Emblem v={v} hard c={c} />
            </g>
          ) : (
            <>
              {v.startsWith("r") && (
                <g transform="translate(15 18) scale(.23) translate(-52 -76)">
                  <Reverse color="white" />
                </g>
              )}
              <text
                x={v.startsWith("r") ? 23 : 9}
                y="26"
                fontWeight="800"
                fontSize={label.length >= 3 || v.startsWith("r") ? 17 : 22}
                fill="white"
                stroke={hard ? "#0b0810" : "#0002"}
                strokeWidth={hard ? 1.9 : 0.4}
                paintOrder="stroke"
                fontFamily="Outfit,sans-serif"
                style={{
                  textDecoration: v === "6" || v === "9" ? "underline" : "none",
                }}
              >
                {label}
              </text>
            </>
          )}
        </g>
      ))}
    </svg>
  );
}
export function ModeArt({ hard }: { hard: boolean }) {
  const cards = hard
    ? [
        [0, "+4"],
        [1, "again"],
        [-1, "+10"],
      ]
    : [
        [2, "3"],
        [1, "rev"],
        [0, "7"],
      ];
  return (
    <div className="modeArt" aria-hidden>
      <svg
        viewBox="0 0 440 248"
        className="effects"
        preserveAspectRatio="xMidYMid slice"
      >
        <g transform="translate(220 151)">
          {Array.from({ length: 38 }, (_, i) => (
            <path
              key={i}
              d={
                "M0 0L-8 -" +
                (80 + random(i) * 206) +
                " 10 -" +
                (105 + random(i) * 182) +
                "Z"
              }
              fill={i % 3 ? "white" : "#150026"}
              opacity={random(i + 92) * 0.25}
              transform={"rotate(" + i * 9.48 + ")"}
            />
          ))}
        </g>
        {hard ? (
          <g
            fill="#ffbb29"
            stroke="#ffef89"
            strokeWidth="2"
            strokeLinejoin="round"
          >
            <path d="M-12 46 65 94 38 46 148 139 59 100 81 136Z" />
            <path d="M395-14 350 69 409 35 303 148 342 87 309 97Z" />
            <path d="M449 116 369 165 395 161 332 202 357 164 331 172Z" />
            <path d="M20 196 52 165 49 181 99 150 71 193 77 174Z" />
          </g>
        ) : (
          <g fill="#c9faff">
            {[
              [72, 82],
              [350, 63],
              [380, 144],
              [120, 40],
              [61, 169],
              [318, 190],
            ].map(([x, y], i) => (
              <path
                key={i}
                transform={
                  "translate(" +
                  x +
                  " " +
                  y +
                  ") scale(" +
                  (i % 2 ? 0.64 : 1) +
                  ")"
                }
                d="M0-16Q2-2 13 0 2 2 0 16-2 2-13 0-2-2 0-16"
              />
            ))}
          </g>
        )}
        {Array.from({ length: 35 }, (_, i) => (
          <rect
            key={i}
            transform={
              "translate(" +
              random(i + 72) * 440 +
              " " +
              random(i + 702) * 228 +
              ") rotate(" +
              random(i) * 350 +
              ")"
            }
            width={(i % 3) + 2}
            height={3 + random(i) * 10}
            fill={
              hard
                ? i % 2
                  ? "#ffcf54"
                  : "#ff7443"
                : i % 2
                  ? "#8eeeff"
                  : "#fff"
            }
            opacity={0.4 + random(i + 8) * 0.6}
          />
        ))}
      </svg>
      <div className="fan">
        {cards.map(([c, v], i) => (
          <div className={"sample s" + i} key={i}>
            <Face
              card={{ v: String(v), c: Number(c), id: i }}
              hard={hard}
              cover
            />
          </div>
        ))}
      </div>
    </div>
  );
}
