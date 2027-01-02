import { get, set } from "idb-keyval";
import { useEffect, useState } from "preact/hooks";

export interface SrsCard {
  due: number; stability: number; difficulty: number; elapsed_days: number; scheduled_days: number;
  learning_steps: number; reps: number; lapses: number; state: number; last_review?: number;
}
export interface Card {
  id: string;            // "g:n4-12" for grammar, "p:<hash>" for phrases
  kind: "g" | "p";
  ref?: string;          // grammar point id
  front?: string; back?: string; kana?: string; // phrases
  srs: SrsCard;
  turn: number;          // rotates which example is asked
  upd: number;
  del?: boolean;
}
export interface Day {
  rev: number; ok: number; learn: number; speak: number; xp: number; anki?: boolean; wk?: boolean;
  read?: number; rsec?: number; lsec?: number; chars?: number; known?: number; lq?: number; // reader: words read, seconds reading/listening, characters read, words marked known, new LingQs
}
/** Reader word status: 1-4 learning (a "LingQ"), 5 known, -1 ignored. Words with no entry are new. */
export interface WordSt { s: number; upd: number; at?: number; m?: string; r?: string }
export interface Talk { id: string; at: number; kind: "scene" | "ai" | "shadow"; title: string; score: number; lines?: { who: "me" | "them"; jp: string; fix?: string }[] }
export interface Mine { id: string; w: string; r?: string; m?: string; src?: string; at: number; sent?: boolean; del?: boolean; upd: number }
export interface Settings {
  newPerDay: number; goalXp: number;
  sound: boolean; vol: number; haptics: boolean;
  voice: string; rate: number; neural: boolean;
  furigana: boolean; ankiDeck: string; ankiUrl: string;
  sbUrl: string; sbKey: string;
  readFuri: "new" | "all" | "off"; readEn: boolean; readSize: number; readFollow: boolean; readPause: boolean;
  wkAuto: boolean; autoAI: boolean; autoMT: boolean; // autoMT: translate new imports with the offline translator, once it's downloaded
  dlQuality: "480" | "720" | "audio";   // Android app downloads
}
export interface State {
  v: 1;
  settings: Settings;
  learned: Record<string, number>;
  cards: Record<string, Card>;
  log: Record<string, Day>;
  talks: Talk[];
  mine: Record<string, Mine>;
  notes: Record<string, { x?: string; ex?: string[]; upd: number }>;
  stars: Record<string, number>;
  words: Record<string, WordSt>;
  upd: number;
  setUpd?: number;       // when a setting was last changed here, so sync and backups keep the newest choices
}
/** Kept on this device only; never synced. */
export interface Secrets { anthropic: string; gtts: string; wanikani: string }

export const DEFAULT_SETTINGS: Settings = {
  newPerDay: 3, goalXp: 60, sound: true, vol: 0.7, haptics: true,
  voice: "", rate: 0.95, neural: false, furigana: true,
  ankiDeck: "日本語 Hub::Mined", ankiUrl: "http://127.0.0.1:8765",
  sbUrl: "", sbKey: "",
  readFuri: "new", readEn: false, readSize: 1.15, readFollow: true, readPause: true,
  wkAuto: true, autoAI: false, autoMT: true, dlQuality: "480"
};
const blank = (): State => ({ v: 1, settings: { ...DEFAULT_SETTINGS }, learned: {}, cards: {}, log: {}, talks: [], mine: {}, notes: {}, stars: {}, words: {}, upd: 0 });

export let S: State = blank();
export let SEC: Secrets = { anthropic: "", gtts: "", wanikani: "" };
const subs = new Set<() => void>();
let saveT: number | undefined;
let onSaved: (() => void) | undefined;

export async function boot() {
  const [st, sec] = await Promise.all([get<State>("state"), get<Secrets>("secrets")]);
  if (st) S = { ...blank(), ...st, settings: { ...DEFAULT_SETTINGS, ...st.settings } };
  if (sec) SEC = { ...SEC, ...sec };
}
/** Apply a change, then persist and re-render. */
export function commit(fn?: (s: State) => void, opts: { silent?: boolean } = {}) {
  const before = S.settings;
  fn?.(S);
  S.upd = Date.now();
  if (S.settings !== before) S.setUpd = S.upd;
  S = { ...S };
  if (!opts.silent) subs.forEach(f => f());
  later(true);
}
let tell = false;
function later(sync: boolean) { tell ||= sync; clearTimeout(saveT); saveT = window.setTimeout(write, 300); }
function write() {
  clearTimeout(saveT); saveT = undefined;
  set("state", S).catch(() => dispatchEvent(new Event("save-failed")));
  if (tell) { tell = false; onSaved?.(); }
}
// A phone can close the app the moment it goes to the background, so don't wait then.
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && saveT) write(); });
/** Swap in a merged state. `synced` means it just came from the sync server, so it isn't sent straight back. */
export function replaceState(next: State, synced = false) {
  S = { ...next };
  subs.forEach(f => f());
  later(!synced);
}
export function setSecrets(p: Partial<Secrets>) { SEC = { ...SEC, ...p }; set("secrets", SEC); subs.forEach(f => f()); }
export function onSave(f: () => void) { onSaved = f; }
export function useStore() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick(n => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return S;
}

// ---- dates and daily log ----
export const dayKey = (t = Date.now()) => { const d = new Date(t - 4 * 3600e3); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
export const today = (): Day => S.log[dayKey()] || { rev: 0, ok: 0, learn: 0, speak: 0, xp: 0 };
type NumKey = "rev" | "ok" | "learn" | "speak" | "xp" | "read" | "rsec" | "lsec" | "chars" | "known" | "lq";
export function bump(p: Partial<Record<NumKey, number>> & { anki?: boolean; wk?: boolean }) {
  commit(s => {
    const k = dayKey(); const d = { ...(s.log[k] || { rev: 0, ok: 0, learn: 0, speak: 0, xp: 0 }) };
    for (const [key, v] of Object.entries(p)) {
      if (typeof v === "number") (d as any)[key] = ((d as any)[key] || 0) + v; else (d as any)[key] = v;
    }
    s.log = { ...s.log, [k]: d };
  });
}
/** Consecutive days with any study, counting today only once something is done. */
export function streak(): number {
  let n = 0; const day = 864e5; let t = Date.now();
  const active = (k: string) => { const d = S.log[k]; return !!d && (d.xp > 0 || !!d.anki || !!d.wk || (d.rsec || 0) + (d.lsec || 0) > 60); };
  if (!active(dayKey(t))) t -= day;
  while (active(dayKey(t))) { n++; t -= day; }
  return n;
}
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
