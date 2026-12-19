// Backup transport when direct ICE paths are unavailable. Each listener
// has its own ephemeral key and the server only sees encrypted frames.
const encode = (v: Uint8Array) => btoa(String.fromCharCode(...v));
const decode = (v: string) => Uint8Array.from(atob(v), (c) => c.charCodeAt(0));
type Inbox = {
  after: number;
  entries: { source: string; audio: string; serial: number }[];
};
export async function makeRelay(
  stream: MediaStream,
  id: string,
  token: string,
  code: string,
  changed: (ready: boolean, failed: boolean) => void,
) {
  const alg = { name: "ECDH", namedCurve: "P-256" };
  const pair = await crypto.subtle.generateKey(alg, false, ["deriveKey"]);
  const pub = encode(
    new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey)),
  );
  const ctx = new AudioContext();
  const src = ctx.createMediaStreamSource(stream);
  const secrets = new Map<string, Promise<CryptoKey>>();
  const schedule = new Map<string, number>();
  let node: AudioWorkletNode | undefined,
    closed = false,
    after = 0,
    running = false,
    errors = 0,
    ready = false,
    calls = 0;
  const ctl = new AbortController();
  const sent = new Map<string, number>();
  async function secret(raw: string) {
    const k = await crypto.subtle.importKey("raw", decode(raw), alg, false, []);
    return crypto.subtle.deriveKey(
      { name: "ECDH", public: k },
      pair.privateKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    );
  }
  async function process(frame: Uint8Array<ArrayBuffer> | null) {
    if (closed || !secrets.size || calls > 3) return;
    calls++;
    try {
      const data: Record<string, string> = {};
      if (frame && stream.getAudioTracks()[0].enabled) {
        await Promise.all(
          Array.from(secrets.entries()).map(async ([dest, k]) => {
            const iv = crypto.getRandomValues(new Uint8Array(12));
            const result = new Uint8Array(
              await crypto.subtle.encrypt(
                { name: "AES-GCM", iv },
                await k,
                frame,
              ),
            );
            const packet = new Uint8Array(iv.length + result.length);
            packet.set(iv);
            packet.set(result, 12);
            data[dest] = encode(packet);
          }),
        );
      }
      if (closed) return;
      const response = await fetch("/api/voz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, code, token, data, after }),
        signal: AbortSignal.any([ctl.signal, AbortSignal.timeout(3700)]),
      });
      if (!response.ok) throw Error();
      const box = (await response.json()) as Inbox;
      if (closed) return;
      errors = 0;
      if (!ready) {
        ready = true;
        changed(true, false);
      }
      after = Math.max(after, box.after);
      for (const item of box.entries) {
        const { source, serial } = item;
        const k = secrets.get(source);
        if (!k || serial <= (sent.get(source) || 0)) continue;
        sent.set(source, serial);
        const packet = decode(item.audio);
        const raw = new Uint8Array(
          await crypto.subtle.decrypt(
            { name: "AES-GCM", iv: packet.slice(0, 12) },
            await k,
            packet.slice(12),
          ),
        );
        if (closed || !secrets.has(source) || raw.length !== 2400) continue;
        const buf = ctx.createBuffer(1, raw.length, 12000);
        const samples = buf.getChannelData(0);
        for (let j = 0; j < raw.length; j++) {
          const x = (raw[j] - 128) / 127;
          samples[j] =
            (Math.sign(x) * Math.expm1(Math.log(256) * Math.abs(x))) / 255;
        }
        const sound = ctx.createBufferSource();
        sound.buffer = buf;
        sound.connect(ctx.destination);
        const start = schedule.get(source) ?? 0;
        const when =
          start < ctx.currentTime || start > ctx.currentTime + 0.85
            ? ctx.currentTime + 0.115
            : start;
        sound.start(when);
        schedule.set(source, when + buf.duration);
      }
    } catch {
      if (!closed && ++errors >= 5) {
        ready = false;
        changed(false, true);
      }
    } finally {
      calls--;
    }
  }
  async function run() {
    if (running) return;
    running = true;
    try {
      await ctx.resume();
      await ctx.audioWorklet.addModule("/voice-pcm.js");
      if (closed) return;
      node = new AudioWorkletNode(ctx, "table-audio");
      node.port.onmessage = (e) => void process(e.data);
      src.connect(node);
      node.connect(ctx.destination);
    } catch {
      if (!closed) changed(false, true);
    }
  }
  function stop() {
    closed = true;
    ctl.abort();
    src.disconnect();
    node?.disconnect();
    node?.port.close();
    void ctx.close();
    secrets.clear();
  }
  function sync(list: Map<string, string>) {
    for (const key of secrets.keys())
      if (!list.has(key)) {
        secrets.delete(key);
        schedule.delete(key);
        sent.delete(key);
      }
    for (const [dest, raw] of list)
      if (!secrets.has(dest)) {
        const k = secret(raw);
        k.catch(() => changed(false, true));
        secrets.set(dest, k);
      }
    if (list.size) void run();
    else if (ready) {
      ready = false;
      changed(false, false);
    }
  }
  return { stop, sync, pub, resume: () => void ctx.resume() };
}
