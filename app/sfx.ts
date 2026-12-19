import { power } from "@/lib/game";
let audio: AudioContext | undefined,
  bus: DynamicsCompressorNode,
  lastFlick = 0;
function engine() {
  if (!audio) {
    audio = new AudioContext();
    bus = audio.createDynamicsCompressor();
    bus.threshold.value = -22;
    bus.knee.value = 10;
    bus.ratio.value = 8;
    bus.attack.value = 0.002;
    bus.release.value = 0.14;
    const out = audio.createGain();
    out.gain.value = 0.62;
    bus.connect(out).connect(audio.destination);
  }
  if (audio.state === "suspended") void audio.resume().catch(() => {});
  return audio;
}
function pitch(
  a: AudioContext,
  from: number,
  to: number,
  duration: number,
  level: number,
  delay = 0,
  type: OscillatorType = "sine",
) {
  const o = a.createOscillator(),
    g = a.createGain(),
    t = a.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + duration);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(level, t + 0.009);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + duration + 0.01);
}
function paper(
  a: AudioContext,
  duration = 0.12,
  level = 0.12,
  start = 1800,
  end = 600,
  delay = 0,
) {
  const b = a.createBuffer(1, Math.ceil(a.sampleRate * duration), a.sampleRate),
    data = b.getChannelData(0);
  for (let i = 0; i < data.length; i++)
    data[i] = (Math.random() * 2 - 1) * (0.78 + 0.22 * Math.sin(i * 0.009));
  const o = a.createBufferSource(),
    f = a.createBiquadFilter(),
    g = a.createGain(),
    t = a.currentTime + delay;
  o.buffer = b;
  f.type = "bandpass";
  f.Q.value = 1.05;
  f.frequency.setValueAtTime(start, t);
  f.frequency.exponentialRampToValueAtTime(end, t + duration);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + duration * 0.19);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(f).connect(g).connect(bus);
  o.start(t);
  o.stop(t + duration);
}
export function flick() {
  if (performance.now() - lastFlick < 65) return;
  lastFlick = performance.now();
  try {
    const a = engine();
    paper(a, 0.13, 0.085, 1150 + Math.random() * 350, 4800);
    paper(a, 0.08, 0.045, 4200, 650, 0.029);
  } catch {}
}
export function tone(n = 470) {
  try {
    pitch(engine(), n, n * 1.24, 0.12, 0.06);
  } catch {}
}
export function soundMove(v: string, total: number, number = 1) {
  try {
    const a = engine();
    if (v === "draw" || v === "deal") {
      for (let i = 0; i < Math.min(10, number); i++)
        paper(a, 0.18, 0.17, 3600, 550, i * 0.065);
      return;
    }
    if (v === "pass") {
      pitch(a, 330, 210, 0.14, 0.055);
      return;
    }
    paper(a, 0.26, 0.19, 550, 3250);
    paper(a, 0.11, 0.26, 2400, 340, 0.254);
    pitch(a, 225, 78, 0.18, 0.11, 0.265);
    if (power(v)) {
      const root = Math.min(1100, 270 * Math.pow(2, total / 12));
      for (let i = 0; i < 3; i++)
        pitch(
          a,
          root * 0.74,
          root * (1 + i * 0.26),
          0.25,
          0.065,
          0.25 + i * 0.063,
          "triangle",
        );
      if (total > 20) {
        // Dos transitorios y una caída de graves. El compresor limita los picos.
        pitch(a, 168, 39, 0.73, 0.21, 0.29);
        pitch(a, 215, 66, 0.6, 0.108, 0.31, "triangle");
        pitch(a, 102, 40, 0.55, 0.12, 0.45);
        paper(a, 0.65, 0.33, 1800, 80, 0.295);
        paper(a, 0.45, 0.115, 3800, 310, 0.44);
      }
    } else if (v === "rev") {
      pitch(a, 850, 270, 0.28, 0.07, 0.18);
      pitch(a, 270, 850, 0.29, 0.07, 0.4);
    } else if (v === "skip") {
      pitch(a, 190, 122, 0.28, 0.09, 0.24, "triangle");
      pitch(a, 185, 105, 0.25, 0.07, 0.36, "triangle");
    } else if (v === "clean") {
      for (let i = 0; i < 5; i++) paper(a, 0.17, 0.14, 3000, 700, i * 0.053);
    } else if (["spin", "again", "wild", "win"].includes(v)) {
      const melody =
        v === "spin"
          ? [320, 480, 605, 740, 605, 480]
          : v === "again"
            ? [660, 442, 660]
            : v === "wild"
              ? [390, 490, 590, 780]
              : [392, 494, 587, 784, 988, 1175];
      melody.forEach((n, i) =>
        pitch(a, n, n * 1.02, 0.38, 0.075, 0.18 + i * 0.073),
      );
    }
  } catch {}
}
