import { S, replaceState, type State, type Card, uid } from "./store";
import { merge } from "./sync";
import { newSrs } from "./srs";
import { BY_ID } from "../data/grammar";

export function exportBackup() {
  const blob = new Blob([JSON.stringify({ app: "nihongo-hub", v: 1, at: Date.now(), state: S }, null, 1)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "nihongo-hub-backup-" + new Date().toISOString().slice(0, 10) + ".json"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/** Accepts this app's backup or the old Claude study hub's export, and merges it in. */
export function importBackup(text: string): string {
  const j = JSON.parse(text);
  if (j.app === "nihongo-hub" && j.state) { replaceState(merge(S, j.state as State)); return "Backup merged."; }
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
