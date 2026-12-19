"use client";
import { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  PhoneOff,
  Headphones,
  Volume2,
  LoaderCircle,
} from "lucide-react";
import type { Action, Board } from "@/lib/game";

import { makeRelay } from "./relay";
type Peer = {
  pc: RTCPeerConnection;
  audio: HTMLAudioElement;
  answered: boolean;
  failed: boolean;
};
type Session = {
  relay: Awaited<ReturnType<typeof makeRelay>>;
  id: string;
  code: string;
  stream: MediaStream;
  peers: Map<string, Peer>;
  muted: boolean;
  post: (a: Action) => Promise<boolean>;
};
function dispose(p: Peer) {
  p.pc.onconnectionstatechange = null;
  p.pc.ontrack = null;
  p.pc.close();
  p.audio.pause();
  p.audio.srcObject = null;
  p.audio.remove();
}
function close(s: Session) {
  s.relay.stop();
  s.stream.getTracks().forEach((t) => t.stop());
  s.peers.forEach(dispose);
  s.peers.clear();
  void s.post({ type: "hangup" });
}
async function gather(
  pc: RTCPeerConnection,
  description: RTCSessionDescriptionInit,
) {
  await pc.setLocalDescription(description);
  if (pc.iceGatheringState !== "complete")
    await new Promise<void>((resolve) => {
      const done = () => {
        clearTimeout(timer);
        pc.removeEventListener("icegatheringstatechange", check);
        resolve();
      };
      const check = () => {
        if (pc.iceGatheringState === "complete") done();
      };
      const timer = setTimeout(done, 4500);
      pc.addEventListener("icegatheringstatechange", check);
    });
  return pc.localDescription?.sdp;
}
export function useVoice(room: Board | null, token: string) {
  const [relayed, setRelay] = useState(false),
    [relayError, setError] = useState(false);
  const firstSeen = useRef(new Map<string, number>());
  const session = useRef<Session | null>(null),
    attempt = useRef(0);
  const [status, setStatus] = useState<"idle" | "waiting" | "live">("idle"),
    [muted, setMuted] = useState(false),
    [error, warn] = useState(""),
    [connected, count] = useState(0),
    [blocked, block] = useState(false);
  function leave() {
    attempt.current++;
    const s = session.current;
    session.current = null;
    if (s) close(s);
    firstSeen.current.clear();
    setRelay(false);
    setError(false);
    setStatus("idle");
    setMuted(false);
    count(0);
    warn("");
    block(false);
  }
  useEffect(() => {
    const end = () => leave();
    window.addEventListener("pagehide", end);
    return () => {
      window.removeEventListener("pagehide", end);
      leave();
    };
  }, [room?.code]);
  async function join() {
    if (!room || session.current || status !== "idle") return;
    warn("");
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
      warn("Este navegador no admite voz. Abrí la web por HTTPS.");
      return;
    }
    const ticket = ++attempt.current;
    setStatus("waiting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (ticket !== attempt.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const id = crypto.randomUUID(),
        code = room.code;
      const relay = await makeRelay(stream, id, token, code, (up, failed) => {
        if (session.current?.id === id) {
          setRelay(up);
          setError(failed);
        }
      }).catch((e) => {
        stream.getTracks().forEach((t) => t.stop());
        throw e;
      });
      if (ticket !== attempt.current) {
        stream.getTracks().forEach((t) => t.stop());
        relay.stop();
        return;
      }
      async function post(a: Action) {
        try {
          const response = await fetch("/api/mesa", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...a,
              pub: relay.pub,
              voiceId: id,
              code,
              token,
            }),
            keepalive: a.type === "hangup",
            signal: AbortSignal.timeout(9000),
          });
          return response.ok;
        } catch {
          return false;
        }
      }
      const s: Session = {
        relay,
        id,
        code,
        stream,
        peers: new Map(),
        muted: false,
        post,
      };
      session.current = s;
      stream.getAudioTracks()[0].onended = () => {
        if (session.current === s) {
          leave();
          warn("Se desconectó el micrófono.");
        }
      };
      const ok = await post({ type: "mic", muted: false });
      if (session.current !== s) {
        void post({ type: "hangup" });
        return;
      }
      if (!ok) {
        leave();
        warn("No se pudo entrar al canal. Volvé a intentar.");
        return;
      }
      setStatus("live");
    } catch (e) {
      if (ticket !== attempt.current) return;
      leave();
      warn(
        e instanceof DOMException && e.name === "NotAllowedError"
          ? "Habilitá el micrófono desde los permisos del navegador."
          : "No se pudo acceder al micrófono. Revisá tu dispositivo.",
      );
    }
  }
  function toggle() {
    const s = session.current;
    if (!s) return;
    s.muted = !s.muted;
    s.stream.getAudioTracks().forEach((t) => (t.enabled = !s.muted));
    setMuted(s.muted);
    void s.post({ type: "mic", muted: s.muted });
  }
  useEffect(() => {
    if (status !== "live") return;
    const timer = setInterval(() => {
      const s = session.current;
      if (s) void s.post({ type: "mic", muted: s.muted });
    }, 12000);
    return () => clearInterval(timer);
  }, [status]);
  useEffect(() => {
    const s = session.current;
    if (!room || !s || status !== "live" || s.code !== room.code) return;
    if (room.players[room.me]?.voice?.id !== s.id) return;
    const others = room.players.flatMap((p) =>
      p.voice && p.voice.id !== s.id ? [p.voice.id] : [],
    );
    const update = () => {
      if (session.current !== s) return;
      const peers = Array.from(s.peers.values());
      count(peers.filter((p) => p.pc.connectionState === "connected").length);
      const fallback = new Map<string, string>();
      for (const player of room.players) {
        const v = player.voice;
        if (!v || v.id === s.id || !v.pub) continue;
        const p = s.peers.get(v.id);
        if (!firstSeen.current.has(v.id))
          firstSeen.current.set(v.id, Date.now());
        if (
          p?.pc.connectionState !== "connected" &&
          (p?.failed || Date.now() - firstSeen.current.get(v.id)! > 3500)
        )
          fallback.set(v.id, v.pub);
      }
      s.relay.sync(fallback);
    };
    for (const [id, p] of s.peers)
      if (!others.includes(id)) {
        dispose(p);
        s.peers.delete(id);
      }
    update();
    const retry = setInterval(update, 1200);
    for (const id of others) {
      const signal = room.signals.find((m) => m.from === id && m.to === s.id);
      let peer = s.peers.get(id);
      const offerer = s.id < id;
      if (peer) {
        if (
          offerer &&
          signal?.type === "answer" &&
          !peer.answered &&
          peer.pc.signalingState === "have-local-offer"
        ) {
          peer.answered = true;
          void peer.pc
            .setRemoteDescription({ sdp: signal.sdp, type: "answer" })
            .catch(() => {
              peer!.failed = true;
              update();
            });
        }
        continue;
      }
      if (!window.RTCPeerConnection || (!offerer && signal?.type !== "offer"))
        continue;
      let pc: RTCPeerConnection;
      try {
        pc = new RTCPeerConnection({
          iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
        });
      } catch {
        continue;
      }
      const audio = new Audio();
      audio.autoplay = true;
      audio.setAttribute("playsinline", "");
      peer = { pc, audio, answered: false, failed: false };
      s.peers.set(id, peer);
      pc.onconnectionstatechange = update;
      pc.ontrack = (e) => {
        if (e.track.kind !== "audio" || session.current !== s) return;
        audio.srcObject = new MediaStream([e.track]);
        void audio.play().catch(() => block(true));
      };
      for (const t of s.stream.getAudioTracks()) pc.addTrack(t, s.stream);
      const connect = async () => {
        if (!offerer)
          await pc.setRemoteDescription({ type: "offer", sdp: signal!.sdp });
        const sdp = await gather(
          pc,
          offerer ? await pc.createOffer() : await pc.createAnswer(),
        );
        if (session.current !== s || !s.peers.has(id)) return;
        if (
          !sdp ||
          !(await s.post({
            type: "signal",
            kind: offerer ? "offer" : "answer",
            to: id,
            sdp,
          }))
        )
          throw Error();
      };
      void connect().catch(() => {
        peer!.failed = true;
        update();
      });
    }
    return () => clearInterval(retry);
  }, [room, status]);
  function resume() {
    block(false);
    session.current?.relay.resume();
    session.current?.peers.forEach((p) => {
      if (p.audio.srcObject) void p.audio.play().catch(() => block(true));
    });
  }
  return {
    status,
    join,
    leave,
    toggle,
    muted,
    error: relayError
      ? "No se pudo conectar el audio. Volvé a entrar al canal."
      : error,
    connected,
    relayed,
    blocked,
    resume,
  };
}
export type Voice = ReturnType<typeof useVoice>;
export function VoiceControls({
  voice: v,
  room,
}: {
  voice: Voice;
  room: Board;
}) {
  const members = room.players.filter((p) => p.voice && !p.bot);
  return (
    <div className="voiceBox">
      {v.status === "idle" ? (
        <button className="voiceJoin" onClick={v.join}>
          <Mic size={18} />
          Entrar al chat de voz{members.length > 0 && <b>{members.length}</b>}
        </button>
      ) : v.status === "waiting" ? (
        <button className="voiceJoin" onClick={v.leave}>
          <LoaderCircle size={18} />
          Cancelar conexión
        </button>
      ) : (
        <div className="voiceLive">
          <div>
            <strong>
              <Headphones size={16} />
              Voz {v.muted ? "silenciada" : "activa"}
            </strong>
            <small>
              {v.relayed
                ? "Voz por servidor"
                : v.connected
                  ? v.connected + " en línea con vos"
                  : members.length > 1
                    ? "Conectando…"
                    : "Esperando a otros"}
            </small>
          </div>
          <button
            className="icon"
            title={v.muted ? "Activar micrófono" : "Silenciar micrófono"}
            aria-label={v.muted ? "Activar micrófono" : "Silenciar micrófono"}
            onClick={v.toggle}
          >
            {v.muted ? <MicOff size={17} /> : <Mic size={17} />}
          </button>
          <button
            className="icon hang"
            title="Salir de voz"
            aria-label="Salir de voz"
            onClick={v.leave}
          >
            <PhoneOff size={17} />
          </button>
        </div>
      )}
      {v.blocked && (
        <button onClick={v.resume}>
          <Volume2 size={18} />
          Escuchar la sala
        </button>
      )}
      {v.error && <p role="status">{v.error}</p>}
    </div>
  );
}
