import { S, SEC } from "./store";
import { loadLib, linesOf, saveLines, update, metaOf, type LessonMeta } from "./library";
import { analyzeLines, hasAI } from "./ai";
import { importWaniKani } from "./words";
import { mtReady, translateOffline } from "./mt";
import { POINTS, plain } from "../data/grammar";
import { toast } from "../ui";

// Things that happen on their own when the app opens or comes back online, so nothing has to be remembered.

/** Translate every line, summarize, and spot grammar with Claude; saves the result into the lesson. */
export async function analyzeLesson(id: string, onProgress?: (done: number, total: number) => void) {
  const m = metaOf(id); if (!m) throw new Error("Lesson not found.");
  const lines = await linesOf(id);
  const r = await analyzeLines(m.title, lines.map(l => l.jp), POINTS.map(g => ({ id: g.id, p: plain(g.p), m: g.m })), onProgress);
  // Read them again: the transcript may have been replaced while Claude was working.
  const ls = (await linesOf(id)).map((l, i) => (r.en[i] && l.jp === lines[i]?.jp ? { ...l, en: r.en[i], mt: undefined } : l));
  await saveLines(id, ls);
  update(id, { analysis: { summary: r.summary, level: r.level, grammar: r.grammar, vocab: r.vocab, at: Date.now() }, level: r.level || m.level, hasEn: true, pendingAI: false, pendingMT: false, trAt: Date.now() });
  return ls;
}

/** Lessons being translated by the offline translator: lines done, and how many there are. One at a time. */
export const mtProgress = new Map<string, { done: number; total: number }>();
let mtNow = "";
// Set while the engine starts up. If the system closes the app there for lack of memory, it isn't started again by itself.
const TRY = "mt-try";
/** Translate the lines that have no English yet, on this device. Saves as it goes, so closing the app loses very little. */
async function mtLesson(id: string) {
  const todo = [...new Set((await linesOf(id)).filter(l => !l.en).map(l => l.jp))], got = new Map<string, string>();
  const save = async () => {
    // Read the lines again each time: one may have been translated by hand, or the transcript replaced, in the meantime.
    const now = await linesOf(id);
    if (metaOf(id)) await saveLines(id, now.map(l => (!l.en && got.get(l.jp) ? { ...l, en: got.get(l.jp), mt: true } : l)));
  };
  for (let i = 0; i < todo.length; i += 8) {
    if (!metaOf(id)?.pendingMT) break; // stopped, or the lesson was deleted
    const part = todo.slice(i, i + 8);
    if (!i) localStorage.setItem(TRY, id);
    const out = await translateOffline(part);
    if (!i) localStorage.removeItem(TRY);
    part.forEach((jp, k) => got.set(jp, out[k]));
    mtProgress.set(id, { done: Math.min(i + 8, todo.length), total: todo.length }); update(id, {}); // repaints the progress
    if (i && i % 80 === 0) await save();
  }
  await save();
}
export const stopMT = (id: string) => update(id, { pendingMT: false });
/** Works through the lessons marked for offline translation. */
export async function runMT() {
  if (mtNow || !mtReady()) return;
  try {
    for (let m; (m = (await loadLib()).find(l => l.pendingMT)); ) {
      mtNow = m.id; mtProgress.set(m.id, { done: 0, total: m.n });
      try { await mtLesson(m.id); if (metaOf(m.id)?.pendingMT) toast(`Translated “${m.title.slice(0, 28)}” offline`); }
      catch (e: any) { toast(`Couldn't translate “${m.title.slice(0, 20)}”: ${e?.message || e}`); }
      localStorage.removeItem(TRY); mtProgress.delete(m.id); update(m.id, { pendingMT: false, trAt: Date.now() });
    }
  } finally { mtNow = ""; }
}

/** Lessons longer than this aren't translated automatically (a whole film's subtitles can be 1,500+ lines); you start them yourself. */
export const LONG = 300;
export const requestsFor = (n: number) => Math.max(1, Math.ceil(n / 60));

let running = false;
/** Lessons marked "translate when online" get done as soon as there's a connection and a key. */
export async function runQueue() {
  if (running || !hasAI() || !navigator.onLine) return;
  running = true;
  try {
    const lib = await loadLib();
    // A few lessons per run at most, so a big import can't quietly run up your Claude bill.
    for (const m of lib.filter((l: LessonMeta) => l.pendingAI).slice(0, 5)) {
      if (!navigator.onLine) break;
      if (m.n > LONG) { update(m.id, { pendingAI: false }); toast(`“${m.title.slice(0, 24)}” has ${m.n} lines (about ${requestsFor(m.n)} Claude requests), so it wasn't translated automatically. Start it from ⓘ if you want it.`); continue; }
      try { await analyzeLesson(m.id); toast(`Translated “${m.title.slice(0, 28)}”`); }
      catch (e: any) {
        const msg = String(e?.message || e);
        // A weak connection isn't a reason to give up: keep it queued and try again next time the app opens or reconnects.
        if (!navigator.onLine || /connection|network|fetch|timed? ?out|overloaded|529|503/i.test(msg)) break;
        update(m.id, { pendingAI: false }); toast(`Couldn't translate “${m.title.slice(0, 20)}”: ${msg}`);
      }
    }
  } finally { running = false; }
}

/** After the first WaniKani import, new Guru+ words are picked up once a day. */
export async function autoWaniKani() {
  const at = +(localStorage.getItem("wk-known-at") || 0);
  if (!at || !SEC.wanikani || !S.settings.wkAuto || !navigator.onLine || Date.now() - at < 20 * 3600e3) return;
  try {
    const n = await importWaniKani(undefined, new Date(at).toISOString());
    if (n) toast(`${n} new WaniKani word${n > 1 ? "s" : ""} marked known in the reader.`);
  } catch { /* try again next time */ }
}

export function startAuto() {
  const stuck = localStorage.getItem(TRY);
  if (stuck) loadLib().then(() => { localStorage.removeItem(TRY); update(stuck, { pendingMT: false }); setTimeout(() => toast("The offline translator didn't get going last time, so it's stopped. Close some other apps before you try again."), 1200); }); // a moment later, once the screen is up
  const go = () => { runQueue(); runMT(); autoWaniKani(); };
  setTimeout(go, 2500);
  addEventListener("online", go);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") go(); });
}
