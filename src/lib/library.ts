import { get, set, del } from "idb-keyval";
import { useEffect, useState } from "preact/hooks";
import type { Line } from "./subs";
import { uid, bump } from "./store";
import { STORIES } from "../data/stories";

// Lessons live on this device: the list under "lib", each lesson's lines under "lesson:<id>", saved media under "media:<id>".
export type Kind = "yt" | "media" | "text" | "story";
export interface Analysis { summary?: string; level?: string; grammar?: { id: string; line: number }[]; vocab?: { w: string; r: string; m: string }[]; at: number }
export interface LessonMeta {
  id: string; kind: Kind; title: string; created: number; opened?: number;
  yt?: string;                                   // YouTube video id
  media?: { type: "video" | "audio"; name: string; size: number };
  n: number;                                     // number of lines
  timed?: boolean;                               // lines have timestamps
  pos?: number;                                  // last line you were on
  readTo?: number;                               // furthest line counted as read
  done?: boolean;
  newPct?: number; words?: number;               // share of new words, total words (filled on first open)
  level?: string; analysis?: Analysis; hasEn?: boolean;
  pendingAI?: boolean;                           // translate and analyze with Claude once online
}

let lib: LessonMeta[] | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());

export async function loadLib(): Promise<LessonMeta[]> {
  if (lib) return lib;
  const saved = (await get<LessonMeta[]>("lib")) || [];
  // Built-in stories appear once, and keep their progress once opened.
  const have = new Set(saved.map(l => l.id));
  for (const s of STORIES) if (!have.has(s.id)) saved.push({ id: s.id, kind: "story", title: s.title, created: 0, n: s.lines.length, level: s.level, hasEn: true });
  lib = saved;
  return lib;
}
const save = () => { if (lib) set("lib", lib); emit(); };

export function useLib(): LessonMeta[] {
  const [, tick] = useState(0);
  const [ready, setReady] = useState(!!lib);
  useEffect(() => { const f = () => tick(n => n + 1); subs.add(f); if (!lib) loadLib().then(() => setReady(true)); return () => { subs.delete(f); }; }, []);
  return ready && lib ? lib : [];
}
export const metaOf = (id: string) => lib?.find(l => l.id === id);

export async function addLesson(m: Omit<LessonMeta, "id" | "created" | "n">, lines: Line[], media?: Blob): Promise<string> {
  await loadLib();
  const id = uid();
  if (media) await set("media:" + id, media);
  await set("lesson:" + id, lines);
  lib!.unshift({ ...m, id, created: Date.now(), n: lines.length, timed: lines.some(l => l.t != null), hasEn: lines.some(l => !!l.en) });
  save();
  return id;
}
export async function linesOf(id: string): Promise<Line[]> {
  const st = STORIES.find(s => s.id === id);
  if (st) return st.lines;
  return (await get<Line[]>("lesson:" + id)) || [];
}
export async function saveLines(id: string, lines: Line[]) {
  if (STORIES.some(s => s.id === id)) return;
  await set("lesson:" + id, lines);
  update(id, { hasEn: lines.some(l => !!l.en), n: lines.length, timed: lines.some(l => l.t != null) });
}
export const mediaOf = (id: string) => get<Blob>("media:" + id);
export function update(id: string, p: Partial<LessonMeta>) {
  if (!lib) return;
  const i = lib.findIndex(l => l.id === id);
  if (i < 0) return;
  lib[i] = { ...lib[i], ...p };
  save();
}
export async function removeLesson(id: string) {
  await loadLib();
  lib = lib!.filter(l => l.id !== id);
  await Promise.all([del("lesson:" + id), del("media:" + id)]);
  save();
}
export async function storageUse(): Promise<string> {
  const e = await navigator.storage?.estimate?.();
  if (!e?.usage) return "";
  return (e.usage / 1048576).toFixed(e.usage > 1e8 ? 0 : 1) + " MB used";
}

/** Counts reading and listening time while a lesson is open. Ticks every 5 s, only while the page is visible and you've touched it recently (or media is playing). */
export function startTimer(isPlaying: () => boolean) {
  let last = Date.now(), touched = Date.now(), rs = 0, ls = 0;
  const poke = () => { touched = Date.now(); };
  addEventListener("pointerdown", poke); addEventListener("scroll", poke, true); addEventListener("keydown", poke);
  const flush = () => { if (rs >= 5 || ls >= 5) { bump({ rsec: Math.round(rs), lsec: Math.round(ls), xp: Math.round((rs + ls) / 60) }); rs = ls = 0; } };
  const t = setInterval(() => {
    const now = Date.now(), dt = (now - last) / 1000; last = now;
    if (document.visibilityState !== "visible" || dt > 30) return;
    if (isPlaying()) ls += dt; else if (now - touched < 60000) rs += dt;
    if (rs + ls >= 60) flush();
  }, 5000);
  return () => { clearInterval(t); flush(); removeEventListener("pointerdown", poke); removeEventListener("scroll", poke, true); removeEventListener("keydown", poke); };
}

/** Lessons for a backup: every lesson's details and lines (saved video/audio files are too big and stay on the device). */
export async function lessonsForBackup() {
  const l = await loadLib();
  const out: { meta: LessonMeta; lines?: Line[] }[] = [];
  for (const m of l) out.push(m.kind === "story" ? { meta: m } : { meta: m, lines: await linesOf(m.id) });
  return out;
}
/** Bring back lessons from a backup. Lessons already here keep their own progress; missing ones are added. */
export async function restoreLessons(items: { meta: LessonMeta; lines?: Line[] }[]): Promise<number> {
  await loadLib();
  let n = 0;
  for (const { meta, lines } of items) {
    const i = lib!.findIndex(x => x.id === meta.id);
    if (i >= 0) { if (meta.kind === "story" && !lib![i].opened) lib![i] = { ...lib![i], ...meta }; continue; }
    if (meta.kind === "story" || !lines) continue;
    // A saved file isn't in the backup; the lesson comes back as text with its transcript.
    const m = meta.kind === "media" ? { ...meta, kind: "text" as const, media: undefined, title: meta.title + " (file not in backup)" } : meta;
    await set("lesson:" + meta.id, lines);
    lib!.push(m); n++;
  }
  save();
  return n;
}
