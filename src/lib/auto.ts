import { S, SEC } from "./store";
import { loadLib, linesOf, saveLines, update, metaOf, type LessonMeta } from "./library";
import { analyzeLines, hasAI } from "./ai";
import { importWaniKani } from "./words";
import { POINTS, plain } from "../data/grammar";
import { toast } from "../ui";

// Things that happen on their own when the app opens or comes back online, so nothing has to be remembered.

/** Translate every line, summarize, and spot grammar with Claude; saves the result into the lesson. */
export async function analyzeLesson(id: string, onProgress?: (done: number, total: number) => void) {
  const m = metaOf(id); if (!m) throw new Error("Lesson not found.");
  const lines = await linesOf(id);
  const r = await analyzeLines(m.title, lines.map(l => l.jp), POINTS.map(g => ({ id: g.id, p: plain(g.p), m: g.m })), onProgress);
  const ls = lines.map((l, i) => ({ ...l, en: r.en[i] || l.en }));
  await saveLines(id, ls);
  update(id, { analysis: { summary: r.summary, level: r.level, grammar: r.grammar, vocab: r.vocab, at: Date.now() }, level: r.level || m.level, hasEn: true, pendingAI: false });
  return ls;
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
  const go = () => { runQueue(); autoWaniKani(); };
  setTimeout(go, 2500);
  addEventListener("online", go);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") go(); });
}
