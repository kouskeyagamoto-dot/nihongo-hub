import { get, set } from "idb-keyval";
import { S, SEC } from "./store";
import { isNative, call, on, info } from "./native";

// ---------- device voices ----------
let voices: SpeechSynthesisVoice[] = [];
const loadVoices = () => { voices = (window.speechSynthesis?.getVoices() || []).filter(v => v.lang.replace("_", "-").toLowerCase().startsWith("ja")); };
if ("speechSynthesis" in window) { loadVoices(); speechSynthesis.addEventListener?.("voiceschanged", loadVoices); }

const score = (v: SpeechSynthesisVoice) => {
  let s = 0; const n = v.name;
  if (/premium|enhanced|natural|neural|online/i.test(n)) s += 10;
  if (/kyoko|o-ren|otoya|hattori|nanami|keita|google/i.test(n)) s += 4;
  if (v.localService) s += 1;
  return s;
};
export function jaVoices() { loadVoices(); return [...voices].sort((a, b) => score(b) - score(a)); }
export function pickVoice(): SpeechSynthesisVoice | undefined {
  const all = jaVoices();
  return all.find(v => v.name === S.settings.voice) || all[0];
}
/** True when the device only has a basic voice, so we can suggest downloading a better one. */
export const basicOnly = () => { if (isNative) return !info?.tts?.offline; const v = pickVoice(); return !v || score(v) < 10; };
/** The voice that will speak, for display (Android's engine voice in the app). */
export const voiceName = () => (isNative ? info?.tts?.voice || (info?.tts?.ok ? "Android voice" : "") : pickVoice()?.name || "");

// ---------- neural voice (Google Cloud Text-to-Speech, user's own key) ----------
let vctx: AudioContext | null = null;
let current: AudioBufferSourceNode | null = null;
export function unlockVoice() {
  if (!vctx) { const C = window.AudioContext || (window as any).webkitAudioContext; if (C) vctx = new C(); }
  if (vctx?.state === "suspended") vctx.resume();
  // Some iOS builds only release speech after a first utterance inside a tap.
  if ("speechSynthesis" in window && !speechSynthesis.speaking) { const u = new SpeechSynthesisUtterance(""); speechSynthesis.speak(u); }
}
const hash = (s: string) => { let h = 5381; for (const ch of s) h = ((h << 5) + h + ch.charCodeAt(0)) | 0; return (h >>> 0).toString(36); };

async function neural(text: string, slow: boolean): Promise<ArrayBuffer> {
  const key = "tts:" + hash(text + (slow ? ":s" : ""));
  const hit = await get<ArrayBuffer>(key);
  if (hit) return hit;
  if (!navigator.onLine) throw new Error("offline"); // not heard before: the device voice takes over
  const r = await fetch("https://texttospeech.googleapis.com/v1/text:synthesize?key=" + encodeURIComponent(SEC.gtts), {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ input: { text }, voice: { languageCode: "ja-JP", name: "ja-JP-Neural2-B" }, audioConfig: { audioEncoding: "MP3", speakingRate: slow ? 0.75 : 1 } })
  });
  if (!r.ok) throw new Error("Neural voice failed (" + r.status + ")");
  const j = await r.json();
  const bin = Uint8Array.from(atob(j.audioContent), c => c.charCodeAt(0)).buffer;
  set(key, bin);
  return bin;
}

export type SayState = "idle" | "loading" | "speaking";
const listeners = new Set<(s: SayState, failed?: boolean) => void>();
export let sayState: SayState = "idle";
/** Subscribe to speech state; returns an unsubscribe function. `failed` marks an "idle" where the line was never read to the end. */
export const onSay = (f: (s: SayState, failed?: boolean) => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
const emit = (s: SayState, failed = false) => { sayState = s; if (s !== "loading") clearTimeout(slowStart); listeners.forEach(f => f(s, failed)); };

// Every line spoken gets a turn. A line that was cut off by the next one still reports that it ended, a moment later;
// without the turn number that looked like the new line ending, so "Read aloud" kept skipping ahead.
let turn = 0, started = false, slowStart: number | undefined;
function hush() {
  turn++; started = false; clearTimeout(slowStart);
  try { current?.stop(); } catch { /* already stopped */ }
  current = null;
  if (!isNative && "speechSynthesis" in window) speechSynthesis.cancel();
}
export function stopSay() {
  hush();
  if (isNative) call("stopSpeak").catch(() => {});
  emit("idle");
}
/** Nothing to hear after a few seconds means there's no voice; don't leave the button spinning. */
const waitForStart = (mine: number) => { slowStart = window.setTimeout(() => { if (mine === turn && !started) emit("idle", true); }, 5000); };
// The Android WebView has no speechSynthesis, so the app speaks through Android's text-to-speech (offline voices work).
// Its events carry no turn, so an "idle" that arrives before the new line has started belongs to the old one.
if (isNative) on("tts", (d: { state: SayState }) => {
  if (d.state === "speaking") { started = true; emit("speaking"); }
  else if (started) { started = false; emit("idle"); }
});

/** Speak Japanese. Call straight from a tap handler: iOS refuses speech started later. */
export function say(text: string, opts: { slow?: boolean } = {}) {
  hush();
  const mine = turn;
  if (S.settings.neural && SEC.gtts) {
    unlockVoice();
    emit("loading");
    neural(text, !!opts.slow).then(buf => vctx!.decodeAudioData(buf.slice(0))).then(ab => {
      if (mine !== turn) return; // something else was played, or it was stopped, while this loaded
      const src = vctx!.createBufferSource(); src.buffer = ab; src.connect(vctx!.destination);
      src.onended = () => { if (current === src) { current = null; emit("idle"); } };
      current = src; src.start(); emit("speaking");
    }).catch(() => { if (mine === turn) device(text, opts); });
    return;
  }
  device(text, opts);
}
function device(text: string, opts: { slow?: boolean }) {
  const mine = turn;
  emit("loading"); waitForStart(mine);
  if (isNative) { call("speak", { text, rate: (opts.slow ? 0.7 : 1) * S.settings.rate }).catch(() => { if (mine === turn) emit("idle", true); }); return; }
  if (!("speechSynthesis" in window)) { emit("idle", true); return; }
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice(); if (v) u.voice = v;
  u.lang = "ja-JP"; u.rate = (opts.slow ? 0.7 : 1) * S.settings.rate;
  u.onstart = () => { if (mine === turn) { started = true; emit("speaking"); } };
  u.onend = () => { if (mine === turn) emit("idle"); };
  u.onerror = () => { if (mine === turn) emit("idle", true); };
  speechSynthesis.speak(u);
  // Safari sometimes stalls the queue; a resume nudges it.
  setTimeout(() => { if (speechSynthesis.paused) speechSynthesis.resume(); }, 120);
}

// ---------- speech recognition ----------
const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
export const canListen = () => !!SR || isNative;
export interface Listening { stop(): void }
export function listen(h: { onText(t: string, final: boolean): void; onEnd(err?: string): void }): Listening | null {
  if (isNative) return listenNative(h);
  if (!SR) return null;
  stopSay();
  const r = new SR();
  r.lang = "ja-JP"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  let text = "", ended = false;
  const end = (err?: string) => { if (!ended) { ended = true; h.onEnd(err); } };
  r.onresult = (e: any) => {
    let fin = "", tmp = "";
    for (let i = 0; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t; else tmp += t; }
    text = fin + tmp;
    h.onText(text, !tmp);
  };
  r.onerror = (e: any) => end(e.error === "no-speech" ? "I didn't catch anything. Try again a little closer." : e.error === "not-allowed" ? "Microphone access is blocked. Allow it in your browser settings."
    : e.error === "service-not-allowed" ? "Speech input is off here. On iPhone, turn on Dictation (Settings → General → Keyboard); if it still doesn't work, open the site in Safari, or type with the keyboard's 🎤 key."
    : e.error === "network" ? "Speech input needs internet in this browser. You can type instead." : e.error === "aborted" ? "" : "Speech input stopped (" + e.error + ").");
  r.onend = () => end();
  try { r.start(); } catch { return null; }
  return { stop: () => { try { r.stop(); } catch { /* ended */ } } };
}

/** Android's speech recognizer, asked to stay on the phone when the Japanese offline pack is installed. */
function listenNative(h: { onText(t: string, final: boolean): void; onEnd(err?: string): void }): Listening {
  stopSay();
  let ended = false;
  const offs = [
    on("sr", (d: { text: string; final: boolean }) => h.onText(d.text, d.final)),
    on("srEnd", (d: { err?: string }) => { if (ended) return; ended = true; offs.forEach(f => f()); h.onEnd(d?.err); }),
  ];
  call("listen").catch(e => { if (!ended) { ended = true; offs.forEach(f => f()); h.onEnd(e.message); } });
  return { stop: () => { call("stopListen").catch(() => {}); } };
}
