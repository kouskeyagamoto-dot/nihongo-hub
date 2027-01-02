import { S, commit, bump, SEC, uid, type WordSt } from "./store";
import { ankiAlive, ankiHas } from "./anki";
import { loadDict, lookupAt, keyOf } from "./dict";

// Reader word status, LingQ style: new (no entry), 1-4 learning, 5 known, -1 ignored.
export const KNOWN = 5, IGNORED = -1;

/** Grammar words a learner at N4 already knows; treated as known until you change them. */
const BASIC = new Set(("さん ちゃん くん 様 は が を に で と も の へ や か ね よ な わ ぞ さ だ です ます た て から まで より けど けれど でも し って ない いる ある する なる くる 来る いく " +
  "この その あの どの これ それ あれ どれ ここ そこ あそこ どこ 私 僕 俺 あなた 彼 彼女 何 なに 誰 いつ どう どうして なぜ はい いいえ ええ うん そう こう もう まだ とても 少し ちょっと " +
  "でした でしょう だった だろう じゃない ではない いい 良い 人 今 日 時 一 二 三 年 月 本 日本 日本語 んだ んです の ので のに だけ しか ばかり など くらい ぐらい こと もの ところ よう ため 方").split(" "));

export function statusOf(key: string): number {
  const w = S.words[key];
  if (w) return w.s;
  return BASIC.has(key) ? KNOWN : 0;
}
export const isLingq = (s: number) => s >= 1 && s <= 4;

/** Set one word's status, counting new LingQs and newly known words for today's stats. */
export function setStatus(key: string, s: number, extra: { m?: string; r?: string } = {}) {
  const before = statusOf(key);
  const now = Date.now();
  commit(st => { st.words = { ...st.words, [key]: { ...st.words[key], ...extra, s, upd: now, at: st.words[key]?.at || now } }; });
  if (before === 0 && isLingq(s)) bump({ lq: 1, xp: 2 });
  if (before !== KNOWN && s === KNOWN) bump({ known: 1 });
}
/** Mark many words known at once (finishing a lesson, or importing from WaniKani/Anki). */
let lastBulk: { prev: [string, WordSt | undefined][]; known: number } | null = null;
export function markKnown(keys: string[], opts: { onlyNew?: boolean; status?: number; quiet?: boolean } = {}): number {
  const now = Date.now(); const s = opts.status ?? KNOWN;
  const prev: [string, WordSt | undefined][] = [];
  commit(st => {
    const w = { ...st.words };
    for (const k of new Set(keys)) {
      if (!k) continue;
      const cur = w[k]?.s ?? (BASIC.has(k) ? KNOWN : 0);
      if (opts.onlyNew ? cur !== 0 : cur === s || cur === KNOWN || cur === IGNORED) continue;
      prev.push([k, w[k]]);
      w[k] = { ...w[k], s, upd: now, at: w[k]?.at || now };
    }
    st.words = w;
  });
  const n = prev.length, counts = s === KNOWN && !opts.quiet; // words brought in from elsewhere aren't today's progress
  if (n && counts) bump({ known: n, xp: Math.round(n / 5) });
  lastBulk = n ? { prev, known: counts ? n : 0 } : null;
  return n;
}
/** Undo the last bulk change (finishing a lesson, an import). Words go back to exactly what they were. */
export function undoBulk(): number {
  const b = lastBulk; if (!b) return 0;
  const now = Date.now();
  // Restored entries get a fresh timestamp so sync keeps the undo; words that had no entry go back to "new".
  commit(st => { const w = { ...st.words }; for (const [k, v] of b.prev) w[k] = v ? { ...v, upd: now } : { s: BASIC.has(k) ? KNOWN : 0, upd: now }; st.words = w; });
  if (b.known) bump({ known: -b.known, xp: -Math.round(b.known / 5) });
  lastBulk = null;
  return b.prev.length;
}
export function counts() {
  let known = 0, lingqs = 0;
  for (const w of Object.values(S.words)) { if (w.s === KNOWN) known++; else if (isLingq(w.s)) lingqs++; }
  return { known, lingqs };
}

/** Dictionary key for a word in its plain form, e.g. from WaniKani or an Anki field. */
async function keyFor(word: string): Promise<string> {
  await loadDict();
  const w = word.trim();
  const hit = lookupAt(w, 0);
  return hit && hit.len === w.length ? keyOf(hit.e) : w;
}
const stripField = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\[[^\]]*\]/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, "").trim();

/** Words you've passed on WaniKani (Guru and up) count as known. */
export async function importWaniKani(onProgress?: (msg: string) => void, since?: string): Promise<number> {
  if (!SEC.wanikani) throw new Error("Add your WaniKani token in Settings first.");
  const h = { Authorization: "Bearer " + SEC.wanikani, "Wanikani-Revision": "20170710" };
  const get = async (url: string) => { const r = await fetch(url, { headers: h }); if (!r.ok) throw new Error("WaniKani error " + r.status); return r.json(); };
  const ids: number[] = [];
  const started = Date.now();
  let url: string | null = "https://api.wanikani.com/v2/assignments?subject_types=vocabulary,kana_vocabulary&srs_stages=5,6,7,8,9" + (since ? "&updated_after=" + since : "");
  while (url) { const j: any = await get(url); for (const a of j.data) ids.push(a.data.subject_id); url = j.pages.next_url; onProgress?.(`Found ${ids.length} words…`); }
  const words: string[] = [];
  for (let i = 0; i < ids.length; i += 500) {
    let u: string | null = "https://api.wanikani.com/v2/subjects?ids=" + ids.slice(i, i + 500).join(",");
    while (u) { const j: any = await get(u); for (const s of j.data) if (s.data.characters) words.push(s.data.characters); u = j.pages.next_url; }
    onProgress?.(`Reading words ${Math.min(i + 500, ids.length)}/${ids.length}…`);
  }
  const keys = await Promise.all(words.map(keyFor));
  const n = markKnown(keys, { quiet: true });
  localStorage.setItem("wk-known-at", String(started)); // later syncs only ask for what changed since
  return n;
}

/** Words from an Anki deck: mature cards (21+ days) become known, younger seen cards become learning (2). */
export async function importAnki(deck: string, field: string, url: string): Promise<{ known: number; learning: number }> {
  const call = async (action: string, params: object) => { const r = await fetch(url, { method: "POST", body: JSON.stringify({ action, version: 6, params }) }); const j = await r.json(); if (j.error) throw new Error(j.error); return j.result; };
  const q = `"deck:${deck.replace(/"/g, "")}"`;
  const read = async (query: string) => {
    const ids: number[] = await call("findNotes", { query });
    const out: string[] = [];
    for (let i = 0; i < ids.length; i += 400) {
      const info: any[] = await call("notesInfo", { notes: ids.slice(i, i + 400) });
      for (const n of info) { const f = n.fields[field] ?? Object.values<any>(n.fields).find(x => x.order === 0); if (f?.value) out.push(stripField(f.value)); }
    }
    return Promise.all(out.filter(Boolean).map(keyFor));
  };
  const mature = await read(q + " prop:ivl>=21");
  const young = await read(q + " -is:new prop:ivl<21");
  return { known: markKnown(mature, { quiet: true }), learning: markKnown(young, { onlyNew: true, status: 2 }) };
}

/** One word per line (or separated by spaces/commas). */
export async function importList(text: string): Promise<number> {
  const words = text.split(/[\n,、\s\t]+/).map(stripField).filter(Boolean);
  return markKnown(await Promise.all(words.map(keyFor)), { quiet: true });
}

/** Save a word for Anki with its sentence. Skips words already in the mining list or in Anki. Returns a message for the user. */
export async function mineWord(key: string, w: string, r: string, m: string, sentence: string): Promise<string> {
  if (Object.values(S.mine).some(x => !x.del && x.w === w)) return "Already in your mining list.";
  try { if (await ankiAlive() && (await ankiHas([w])).has(w)) { setStatus(key, KNOWN); return "Already in Anki, so marked known."; } } catch { /* Anki not reachable: checked again when sending */ }
  const id = uid(), now = Date.now();
  commit(st => { st.mine = { ...st.mine, [id]: { id, w, r, m, src: sentence, at: now, upd: now } }; });
  return "Saved for Anki: " + w;
}
