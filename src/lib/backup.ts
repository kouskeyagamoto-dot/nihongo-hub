import { S, replaceState, type State, type Card, uid } from "./store";
import { merge } from "./sync";
import { newSrs } from "./srs";
import { BY_ID } from "../data/grammar";
import { lessonsForBackup, restoreLessons } from "./library";

export const lastBackup = () => +(localStorage.getItem("last-backup") || 0);

/** Everything in one file: progress, settings, words and lessons (not saved video/audio files, not your keys).
 *  On a phone it opens the share sheet, so you can save it to Files or iCloud Drive. */
export async function exportBackup(): Promise<string> {
  const lessons = await lessonsForBackup();
  const name = "nihongo-hub-backup-" + new Date().toISOString().slice(0, 10) + ".json";
  const body = JSON.stringify({ app: "nihongo-hub", v: 2, at: Date.now(), state: S, lessons });
  const file = new File([body], name, { type: "application/json" });
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (nav.canShare?.({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
    try { await navigator.share({ files: [file], title: "日本語 Hub backup" }); localStorage.setItem("last-backup", String(Date.now())); return "Backup saved."; }
    catch (e: any) { if (e?.name === "AbortError") return "Backup cancelled."; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  localStorage.setItem("last-backup", String(Date.now()));
  return "Backup downloaded.";
}

/** Accepts this app's backup or the old Claude study hub's export, and merges it in. */
export async function importBackup(text: string): Promise<string> {
  const j = JSON.parse(text);
  if (j.app === "nihongo-hub" && j.state) {
    replaceState(merge(S, j.state as State));
    const n = Array.isArray(j.lessons) ? await restoreLessons(j.lessons) : 0;
    return n ? `Backup merged, with ${n} lesson${n > 1 ? "s" : ""}.` : "Backup merged.";
  }
  if (j.app === "study-hub") { const st = fromOldHub(j); replaceState(merge(S, st)); return `Imported ${Object.keys(st.learned).length} learned points and ${Object.keys(st.cards).length} cards from the old hub.`; }
  throw new Error("That file isn't a backup from either app.");
}

/** Shape written by the old hub's "Export backup" button. */
function fromOldHub(j: any): State {
  const now = Date.now(), day = 864e5;
  const st: State = { ...S, learned: {}, cards: {}, log: {}, talks: [], mine: {}, notes: {}, stars: {}, upd: now };
  const t = (d: any) => (typeof d === "string" ? Date.parse(d + "T09:00:00") : +d) || now;
  for (const [id, d] of Object.entries<any>(j.cov || {})) if (BY_ID[id]) st.learned[id] = t(d);
  const IVL = [0, 1, 3, 7, 14, 30, 60, 120];
  for (const it of j.items || []) {
    let c: Card | null = null;
    if (it.k === "g") {
      const ref = String(it.id).replace(/^g-/, "");
      if (!BY_ID[ref]) continue;
      st.learned[ref] = st.learned[ref] || t(it.at);
      c = { id: "g:" + ref, kind: "g", ref, srs: newSrs(), turn: 0, upd: now };
    } else if (it.k === "s" && it.f) {
      c = { id: "p:" + it.id, kind: "p", front: it.b || it.f, back: it.f, kana: it.kana, srs: newSrs(), turn: 0, upd: now };
    }
    if (!c) continue; // vocabulary and kanji cards belong to Anki and WaniKani
    const due = t(it.due), box = Math.min(+it.box || 0, IVL.length - 1);
    c.srs.due = due;
    if (box > 0) Object.assign(c.srs, { state: 2, stability: IVL[box], difficulty: 5 + Math.min(3, +it.fails || 0), reps: box, lapses: +it.fails || 0, scheduled_days: IVL[box], last_review: due - IVL[box] * day });
    st.cards[c.id] = c;
  }
  for (const x of j.talks || []) st.talks.push({ id: String(x.id || uid()), at: x.ts || t(x.d), kind: x.kind === "rp" ? "scene" : "ai", title: x.kind === "rp" ? "Role-play (old hub)" : "Speaking (old hub)", score: x.sc >= 0 ? Math.round(x.sc) : 0 });
  st.talks.sort((a, b) => b.at - a.at);
  for (const m of j.mine || []) { if (!m.w) continue; const id = String(m.id || uid()); st.mine[id] = { id, w: m.w, r: m.kana, m: m.en, at: t(m.d), sent: m.st && m.st !== "new", upd: now }; }
  for (const [k, d] of Object.entries<any>(j.days || {})) st.log[k] = { rev: 0, ok: 0, learn: 0, speak: 0, xp: 10, anki: !!d?.anki, wk: !!d?.wk };
  return st;
}
