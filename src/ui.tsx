import { useEffect, useRef, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { say, onSay, type SayState, listen, canListen, type Listening } from "./lib/voice";
import { sfx } from "./lib/sound";
import { S, commit, uid } from "./lib/store";
import { ankiAlive, ankiHas } from "./lib/anki";

let sayState: SayState = "idle"; let sayText = "";
const sayers = new Set<() => void>();
onSay(s => { sayState = s; if (s === "idle") sayText = ""; sayers.forEach(f => f()); });

/** Play button for a Japanese line. Speech starts inside the tap, which iOS requires. */
export function Listen({ text, slow, label }: { text: string; slow?: boolean; label?: string }) {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick(n => n + 1); sayers.add(f); return () => { sayers.delete(f); }; }, []);
  const mine = sayText === text + (slow ? "~" : "");
  const st = mine ? sayState : "idle";
  return (
    <button class={"listen " + st} aria-label={label || (slow ? "Play slowly" : "Play")} onClick={e => { e.stopPropagation(); sayText = text + (slow ? "~" : ""); say(text, { slow }); }}>
      {st === "loading" ? <span class="spin" /> : st === "speaking" ? <Wave /> : slow ? "🐢" : "🔊"}
      {label && <span>{label}</span>}
    </button>
  );
}
const Wave = () => <span class="wave"><i /><i /><i /><i /></span>;

/** Hold-free mic: tap to start, it stops by itself when you pause. */
export function Mic({ onResult, disabled }: { onResult: (t: string) => void; disabled?: boolean }) {
  const [on, setOn] = useState(false);
  const [txt, setTxt] = useState("");
  const [err, setErr] = useState("");
  const ref = useRef<Listening | null>(null);
  const last = useRef("");
  if (!canListen()) return <p class="muted small">Speech input isn't available in this browser. Type your answer instead.</p>;
  const start = () => {
    setErr(""); setTxt(""); last.current = ""; sfx.mic();
    ref.current = listen({
      onText: t => { last.current = t; setTxt(t); },
      onEnd: e => { setOn(false); ref.current = null; if (e) setErr(e); else if (last.current) onResult(last.current); }
    });
    setOn(!!ref.current);
  };
  return (
    <div class="mic-wrap">
      <button class={"mic" + (on ? " on" : "")} disabled={disabled} onClick={() => (on ? ref.current?.stop() : start())} aria-label={on ? "Stop" : "Speak"}>
        <svg viewBox="0 0 24 24" width="28" height="28"><path fill="currentColor" d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V22h2v-3.08A7 7 0 0 0 19 12h-2Z" /></svg>
      </button>
      <div class="heard">{on ? (txt || "Listening…") : err ? <span class="bad">{err}</span> : txt ? "「" + txt + "」" : "Tap and speak"}</div>
    </div>
  );
}

export function Sheet({ onClose, children, title }: { onClose: () => void; children: ComponentChildren; title?: string }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  return (
    <div class="sheet-bg" onClick={onClose}>
      <div class="sheet" role="dialog" onClick={e => e.stopPropagation()}>
        <div class="sheet-head">{title && <h3>{title}</h3>}<button class="x" onClick={onClose} aria-label="Close">✕</button></div>
        {children}
      </div>
    </div>
  );
}

export function Ring({ v, max, size = 64, label }: { v: number; max: number; size?: number; label?: ComponentChildren }) {
  const r = size / 2 - 5, c = 2 * Math.PI * r, p = Math.min(1, v / Math.max(1, max));
  return (
    <div class="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}><circle cx={size / 2} cy={size / 2} r={r} class="track" /><circle cx={size / 2} cy={size / 2} r={r} class="bar" style={{ strokeDasharray: c, strokeDashoffset: c * (1 - p) }} /></svg>
      <div class="ring-in">{label}</div>
    </div>
  );
}

type ToastAct = { label: string; fn: () => void };
let toastSet: ((s: string, a?: ToastAct) => void) | null = null;
/** Short message above the tab bar; with an action (e.g. Undo) or more to read it stays a little longer. */
export const toast = (s: string, a?: ToastAct) => toastSet?.(s, a);
export function Toaster() {
  const [msg, set] = useState<{ s: string; a?: ToastAct } | null>(null);
  useEffect(() => { let t: number; toastSet = (s, a) => { set({ s, a }); clearTimeout(t); t = window.setTimeout(() => set(null), Math.max(a ? 6000 : 2600, s.length * 55)); }; }, []);
  return msg ? (
    <div class="toast" role="status">
      {msg.s}
      {msg.a && <button class="toast-act" onClick={() => { const a = msg.a!; set(null); a.fn(); }}>{msg.a.label}</button>}
    </div>
  ) : null;
}

/** Save a new word for Anki, only if it isn't already in the list or the Anki collection. */
export function MineForm({ src, onDone }: { src?: string; onDone: () => void }) {
  const [w, setW] = useState(""), [r, setR] = useState(""), [m, setM] = useState(""), [busy, setBusy] = useState(false);
  const add = async () => {
    const word = w.trim(); if (!word) return;
    if (Object.values(S.mine).some(x => !x.del && x.w === word)) { toast("Already in your mining list."); return; }
    setBusy(true);
    try { if (await ankiAlive() && (await ankiHas([word])).has(word)) { toast("You already have " + word + " in Anki."); setBusy(false); return; } } catch { /* Anki not reachable: check again when sending */ }
    const id = uid();
    commit(s => { s.mine = { ...s.mine, [id]: { id, w: word, r: r.trim(), m: m.trim(), src, at: Date.now(), upd: Date.now() } }; });
    sfx.right(1); toast("Saved for Anki: " + word); onDone();
  };
  return (
    <div class="mine-form">
      <p class="muted small">New word from this sentence? Save it for your Anki deck. Words you already have are skipped.</p>
      <input placeholder="Word (e.g. 雰囲気)" value={w} onInput={e => setW((e.target as HTMLInputElement).value)} lang="ja" />
      <div class="row"><input placeholder="Reading" value={r} onInput={e => setR((e.target as HTMLInputElement).value)} lang="ja" /><input placeholder="Meaning" value={m} onInput={e => setM((e.target as HTMLInputElement).value)} /></div>
      <button class="btn" disabled={!w.trim() || busy} onClick={add}>Save word</button>
    </div>
  );
}

export const Stars = ({ n, of = 3 }: { n: number; of?: number }) => <span class="stars">{Array.from({ length: of }, (_, i) => <i class={i < n ? "on" : ""}>★</i>)}</span>;
