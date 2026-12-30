// Offline Japanese dictionary (JMdict, by EDRDG, CC BY-SA 4.0) with deinflection and word splitting.
// Lines in the bundled file: kanji;forms \t kana;forms \t pos codes \t senses (" | ") \t common flag.

export interface Entry { k: string[]; r: string[]; pos: string[]; g: string; c: boolean; uk: boolean }
export interface Hit { len: number; surface: string; base: string; key: string; e: Entry; why: string[] }
export interface Tok { s: string; i: number; word: boolean; hit?: Hit; key: string }

let map: Map<string, Entry[]> | null = null;
let loading: Promise<void> | null = null;
export let dictInfo = { entries: 0, full: false };

export function parseDict(text: string) {
  const m = new Map<string, Entry[]>();
  let n = 0;
  for (const line of text.split("\n")) {
    if (!line) continue;
    const [k, r, pos, g, c] = line.split("\t");
    const e: Entry = { k: k ? k.split(";") : [], r: r.split(";"), pos: pos ? pos.split(" ") : [], g, c: c?.[0] === "1", uk: c?.includes("u") ?? false };
    for (const f of new Set([...e.k, ...e.r])) { const a = m.get(f); if (a) a.push(e); else m.set(f, [e]); }
    n++;
  }
  // Common entries first, so ambiguous kana pick the everyday word.
  for (const a of m.values()) if (a.length > 1) a.sort((x, y) => Number(y.c) - Number(x.c));
  addExtras(m);
  map = m; dictInfo = { entries: n, full: dictInfo.full };
}
export const dictReady = () => !!map;

/** Loads the full dictionary if it was downloaded, else the bundled common-words one. */
export function loadDict(base = import.meta.env.BASE_URL): Promise<void> {
  if (map) return Promise.resolve();
  if (loading) return loading;
  loading = (async () => {
    const { get } = await import("idb-keyval");
    const full = await get<string>("dict-full").catch(() => undefined);
    if (full) { parseDict(full); dictInfo.full = true; return; }
    const r = await fetch(base + "dict/jmdict-common.tsv");
    parseDict(await r.text());
  })();
  return loading;
}
/** Download the full dictionary (about 7 MB), keep it on the device, and switch to it. */
export async function downloadFullDict(base = import.meta.env.BASE_URL, onProgress?: (p: number) => void) {
  const r = await fetch(base + "dict/jmdict-full.tsv.gz");
  if (!r.ok || !r.body) throw new Error("Download failed (" + r.status + ")");
  const total = +(r.headers.get("content-length") || 0);
  let got = 0;
  const counted = r.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({ transform(ch, c) { got += ch.length; if (total) onProgress?.(got / total); c.enqueue(ch); } }));
  // Some hosts already undo the gzip; check the magic bytes before decompressing.
  const buf = new Uint8Array(await new Response(counted).arrayBuffer());
  const gz = buf[0] === 0x1f && buf[1] === 0x8b;
  const text = gz ? await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).text() : new TextDecoder().decode(buf);
  const { set } = await import("idb-keyval");
  await set("dict-full", text);
  parseDict(text); dictInfo.full = true;
}
export async function removeFullDict() { const { del } = await import("idb-keyval"); await del("dict-full"); map = null; loading = null; dictInfo.full = false; }

// ---------------- deinflection ----------------
// Word types: what kind of word a string is at each step of undoing a conjugation.
const V1 = 1, V5 = 2, VS = 4, VK = 8, ADJ = 16, TE = 32, STEM = 64, PAST = 128, ARU = 256, ALL = 511;
const BASE = V1 | V5 | VS | VK | ADJ | ARU;
type Rule = [from: string, to: string, inMask: number, out: number, why: string];

const R: Rule[] = [];
const add = (from: string, to: string, inMask: number, out: number, why: string) => R.push([from, to, inMask, out, why]);
const g5: [string, string, string, string, string][] = [
  // dict, a-stem, i-stem, e-stem, o-stem
  ["う", "わ", "い", "え", "お"], ["く", "か", "き", "け", "こ"], ["ぐ", "が", "ぎ", "げ", "ご"], ["す", "さ", "し", "せ", "そ"],
  ["つ", "た", "ち", "て", "と"], ["ぬ", "な", "に", "ね", "の"], ["ぶ", "ば", "び", "べ", "ぼ"], ["む", "ま", "み", "め", "も"], ["る", "ら", "り", "れ", "ろ"],
];
const teG5: [string, string][] = [["いて", "く"], ["いで", "ぐ"], ["して", "す"], ["って", "う"], ["って", "つ"], ["って", "る"], ["んで", "ぬ"], ["んで", "ぶ"], ["んで", "む"]];

// te-form and past
add("いって", "いく", TE, V5, "te"); add("いった", "いく", PAST, V5, "past"); add("行って", "行く", TE, V5, "te"); add("行った", "行く", PAST, V5, "past");
add("て", "る", TE, V1, "te"); add("た", "る", PAST, V1, "past");
for (const [te, d] of teG5) { add(te, d, TE, V5, "te"); add(te.replace("て", "た").replace("で", "だ"), d, PAST, V5, "past"); }
add("して", "する", TE, VS, "te"); add("した", "する", PAST, VS, "past");
add("きて", "くる", TE, VK, "te"); add("きた", "くる", PAST, VK, "past"); add("来て", "来る", TE, VK, "te"); add("来た", "来る", PAST, VK, "past");
add("くて", "い", TE, ADJ, "te"); add("かった", "い", PAST, ADJ, "past");
// a past form can be followed by ら / り (conditional たら, listing たり)
add("たら", "た", ALL, PAST, "conditional"); add("だら", "だ", ALL, PAST, "conditional"); add("たり", "た", ALL, PAST, "-tari"); add("だり", "だ", ALL, PAST, "-tari");
// polite forms attach to the stem
for (const [m, why] of [["ます", "polite"], ["ました", "polite past"], ["ません", "polite negative"], ["ませんでした", "polite past negative"], ["ましょう", "let's"], ["まして", "polite te"], ["ませんか", "invitation"]] as const) add(m, "", ALL, STEM, why);
add("たい", "", ADJ, STEM, "want to"); add("ながら", "", ALL, STEM, "while"); add("なさい", "", ALL, STEM, "command");
add("すぎる", "", V1, STEM, "too much"); add("やすい", "", ADJ, STEM, "easy to"); add("にくい", "", ADJ, STEM, "hard to"); add("方", "", ALL, STEM, "way of");
// stem back to dictionary form
add("", "る", STEM, V1, "stem"); for (const [d, , i] of g5) add(i, d, STEM, V5, "stem");
add("い", "る", STEM, ARU, "stem"); // ございます, くださいます, いらっしゃいます
add("し", "する", STEM, VS, "stem"); add("き", "くる", STEM, VK, "stem"); add("来", "来る", STEM, VK, "stem");
// te-form helpers: the helper conjugates, the main verb stays in te-form
for (const [aux, mask] of [["いる", V1], ["る", V1], ["しまう", V5], ["おく", V5], ["ある", V5], ["みる", V1], ["くる", VK], ["いく", V5], ["くれる", V1], ["あげる", V1], ["もらう", V5], ["ください", ALL], ["くださる", V5], ["いただく", V5], ["ほしい", ADJ]] as const) {
  add("て" + aux, "て", mask, TE, "te + " + aux); add("で" + aux, "で", mask, TE, "te + " + aux);
}
add("ちゃう", "て", V5, TE, "end up"); add("じゃう", "で", V5, TE, "end up"); add("とく", "て", V5, TE, "in advance"); add("どく", "で", V5, TE, "in advance");
// negative (ない conjugates like an adjective)
add("ない", "る", ADJ, V1, "negative"); for (const [d, a] of g5) add(a + "ない", d, ADJ, V5, "negative");
add("しない", "する", ADJ, VS, "negative"); add("こない", "くる", ADJ, VK, "negative"); add("くない", "い", ADJ, ADJ, "negative");
add("ず", "る", ALL, V1, "without"); for (const [d, a] of g5) add(a + "ず", d, ALL, V5, "without"); add("せず", "する", ALL, VS, "without");
add("ずに", "る", ALL, V1, "without"); for (const [d, a] of g5) add(a + "ずに", d, ALL, V5, "without"); add("せずに", "する", ALL, VS, "without");
add("なきゃ", "ない", ALL, ADJ, "must"); add("なくちゃ", "ない", ALL, ADJ, "must"); add("なくて", "ない", TE, ADJ, "te");
// conditional ば
add("れば", "る", ALL, V1, "if"); for (const [d, , , e] of g5) add(e + "ば", d, ALL, V5, "if");
add("すれば", "する", ALL, VS, "if"); add("くれば", "くる", ALL, VK, "if"); add("ければ", "い", ALL, ADJ, "if");
// potential, passive, causative (all conjugate like ichidan verbs)
add("られる", "る", V1, V1, "passive/potential"); add("れる", "る", V1, V1, "potential");
for (const [d, a, , e] of g5) { add(e + "る", d, V1, V5, "potential"); add(a + "れる", d, V1, V5, "passive"); add(a + "せる", d, V1, V5, "causative"); add(a + "される", d, V1, V5, "made to"); }
add("させる", "る", V1, V1, "causative"); add("させられる", "る", V1, V1, "made to");
add("される", "する", V1, VS, "passive"); add("させる", "する", V1, VS, "causative"); add("できる", "する", V1, VS, "can do");
add("こられる", "くる", V1, VK, "passive/potential"); add("こさせる", "くる", V1, VK, "causative");
// volitional, imperative, adverbial
add("よう", "る", ALL, V1, "volitional"); for (const [d, , , , o] of g5) add(o + "う", d, ALL, V5, "volitional");
add("しよう", "する", ALL, VS, "volitional"); add("こよう", "くる", ALL, VK, "volitional");
add("ろ", "る", ALL, V1, "imperative"); add("く", "い", ALL, ADJ, "adverb"); add("さ", "い", ALL, ADJ, "-ness"); add("そう", "い", ALL, ADJ, "looks"); add("そう", "", ALL, STEM, "looks like");

const fits = (t: number, e: Entry): boolean => {
  if (t === ALL) return true;
  const p = e.pos;
  if (t & V1 && p.some(x => x === "v1" || x === "v1-s")) return true;
  if (t & V5 && p.some(x => x.startsWith("v5"))) return true;
  if (t & VS && p.some(x => x.startsWith("vs") || x === "vz")) return true;
  if (t & VK && p.includes("vk")) return true;
  if (t & ADJ && p.some(x => x === "adj-i" || x === "adj-ix")) return true;
  if (t & ARU && p.includes("v5aru")) return true;
  return false;
};

interface Cand { w: string; t: number; why: string[] }
export function deinflect(word: string): Cand[] {
  const out: Cand[] = [{ w: word, t: ALL, why: [] }];
  const seen = new Set([word + ":" + ALL]);
  for (let i = 0; i < out.length && i < 300; i++) {
    const c = out[i];
    for (const [from, to, inMask, outT, why] of R) {
      if (!(c.t & inMask) || !c.w.endsWith(from)) continue;
      const w = c.w.slice(0, c.w.length - from.length) + to;
      if (!w || w.length > 24) continue;
      const k = w + ":" + outT;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ w, t: outT, why: c.why.concat(why) });
    }
  }
  return out;
}

const isKana = (ch: string) => /[\u3040-\u30ff\u30fc]/.test(ch);
const isJa = (ch: string) => /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\u30fc々〆ヵヶ]/.test(ch);

function find(s: string, ok?: (e: Entry, why: string[]) => boolean): { e: Entry; base: string; why: string[] } | null {
  if (!map) return null;
  const kanaOnly = !/[\u3400-\u9fff々]/.test(s);
  let best: { e: Entry; base: string; why: string[] } | null = null, bestScore = 1e9;
  for (const c of deinflect(s)) {
    if (c.t !== ALL && !(c.t & BASE)) continue;
    if (c.why.length > bestScore) break;            // candidates come out shortest-chain first
    let es = map.get(c.w)?.filter(x => fits(c.t, x)) || [];
    // suru-nouns: 勉強した -> 勉強する -> 勉強 (vs)
    if (!es.length && c.t & VS && c.w.endsWith("する") && c.w.length > 2) es = map.get(c.w.slice(0, -2))?.filter(x => x.pos.some(p => p.startsWith("vs"))) || [];
    for (const e of es) {
      if (ok && !ok(e, c.why)) continue;
      // Written in kana, a word normally written in kanji is the less likely reading: は is the particle, not 羽; あった is ある, not 会う.
      const score = c.why.length + (kanaOnly && e.k.length && !e.uk ? 0.5 : 0) + (e.c ? 0 : 0.3);
      if (score < bestScore) { best = { e, base: c.w, why: c.why }; bestScore = score; }
    }
  }
  return best;
}
/** One key per dictionary word; words usually written in kana are keyed by their kana. */
export const keyOf = (e: Entry) => (e.uk || !e.k.length ? e.r[0] : e.k[0]);

/** Longest dictionary word starting at i. Prefers matches that end where the browser's word splitter ends a word. */
export function lookupAt(text: string, i: number, bounds?: Set<number>): Hit | null {
  if (!map || !isJa(text[i])) return null;
  let fallback: Hit | null = null;
  const max = Math.min(text.length - i, 16);
  const crosses = (len: number) => { if (!bounds) return false; for (let j = i + 1; j < i + len; j++) if (bounds.has(j)) return true; return false; };
  for (let len = max; len >= 1; len--) {
    const s = text.slice(i, i + len);
    if (!isJa(s[s.length - 1])) continue;
    const weak = (e: Entry, why: string[]) => !/[\u3400-\u9fff]/.test(s) && why.length > 0 && e.k.length > 0 && !e.uk;
    const f = find(s, (e, why) => {
      if (len === 1) return true;
      // Set phrases such as 今日は or 雨が降る would swallow ordinary words; only take them when they are one segment.
      if (crosses(len) && e.pos.some(p => p === "exp" || p === "int") && hasParticle(text, i, len, bounds!)) return false;
      // A particle on its own (も|して) shouldn't start a kana word that is normally written in kanji (燃す).
      if (PRT.has(text[i]) && (weak(e, why) || (why.length && bounds?.has(i + 1)))) return false;
      return true;
    });
    if (!f) continue;
    const hit: Hit = { len, surface: s, base: f.base, key: keyOf(f.e), e: f.e, why: f.why };
    // A conjugated match is strong evidence, so it may end mid-segment; plain matches should end on a word boundary.
    if (!bounds || bounds.has(i + len) || (f.why.length && len > 1)) return hit;
    if (!fallback) fallback = hit;
  }
  return fallback;
}

const PRT = new Set("はがをにでもとへや");
/** A particle standing alone inside or at the end of the span, as in 雨|が|降る or 今日|は. */
const hasParticle = (text: string, i: number, len: number, b: Set<number>) => { for (let j = i + 1; j < i + len; j++) if (b.has(j) && b.has(j + 1) && PRT.has(text[j])) return true; return false; };

// Spoken grammar pieces that JMdict lists only inside longer phrases.
const EXTRA: [string, string, string][] = [
  ["んだ", "aux", "it's that…; you see (explanation, casual)"], ["んです", "aux", "it's that…; you see (explanation, polite)"],
  ["んですか", "aux", "is it that…? (asking for an explanation)"], ["のに", "prt", "even though; despite"], ["じゃん", "aux", "isn't it?; you know (casual)"],
  ["ございます", "aux", "to be; to have (very polite)"], ["でした", "aux", "was; were (polite past of です)"], ["でしょう", "aux", "probably; …right? (polite)"], ["だった", "aux", "was; were (past of だ)"], ["だろう", "aux", "probably; I wonder (casual)"],
  ["じゃない", "aux", "is not; isn't it? (casual)"], ["ではない", "aux", "is not"], ["じゃなかった", "aux", "was not (casual)"], ["ではありません", "aux", "is not (polite)"], ["じゃありません", "aux", "is not (polite)"],
  ["でなく", "exp", "not …, but; rather than"], ["ではなく", "exp", "not …, but; rather than"], ["っけ", "prt", "was it…? (checking something you forgot)"], ["って", "prt", "casual quote (they say…); as for (topic)"], ["ちゃう", "aux-v", "end up doing (casual てしまう)"],
];
function addExtras(m: Map<string, Entry[]>) {
  for (const [w, pos, g] of EXTRA) m.set(w, [{ k: [], r: [w], pos: [pos], g, c: true, uk: false }, ...(m.get(w) || [])]);
}

let seg: Intl.Segmenter | null = null;
/** Split a line into words using the dictionary, falling back to the browser's splitter for unknown words. */
export function tokenize(text: string): Tok[] {
  if (!seg && typeof Intl !== "undefined" && (Intl as any).Segmenter) seg = new Intl.Segmenter("ja", { granularity: "word" });
  const bounds = new Set<number>([0, text.length]);
  const segs: { i: number; s: string }[] = [];
  if (seg) for (const x of seg.segment(text)) { bounds.add(x.index); bounds.add(x.index + x.segment.length); segs.push({ i: x.index, s: x.segment }); }
  const segAt = (i: number) => segs.find(x => x.i === i);
  const out: Tok[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (!isJa(ch)) {
      let j = i + 1; while (j < text.length && !isJa(text[j])) j++;
      out.push({ s: text.slice(i, j), i, word: false, key: "" });
      i = j; continue;
    }
    let hit = lookupAt(text, i, bounds);
    // も|して: if a particle-led word is cut short by a conjugated word starting right after the particle, split off the particle.
    if (hit && hit.len > 1 && !hit.why.length && PRT.has(ch)) {
      const alt = lookupAt(text, i + 1, bounds);
      const end = i + 1 + (alt?.len || 0);
      if (alt && end > i + hit.len && (alt.why.length || deinflect(alt.surface).some(c => c.w === "する" && c.why.length))) hit = lookupAt(text.slice(0, i + 1), i);
    }
    if (hit) { out.push({ s: hit.surface, i, word: true, hit, key: hit.key }); i += hit.len; continue; }
    // Unknown: take the browser's segment (or a run of the same script) as one word.
    const sg = segAt(i);
    let j = sg ? i + sg.s.length : i + 1;
    if (!sg) while (j < text.length && isJa(text[j]) && isKana(text[j]) === isKana(ch)) j++;
    const s = text.slice(i, Math.max(j, i + 1));
    out.push({ s, i, word: true, key: s });
    i += s.length;
  }
  return out;
}

/** Furigana for a token: [text, reading] pieces, reading empty where none is needed. */
export function furigana(t: Tok): [string, string][] {
  const s = t.s; const e = t.hit?.e;
  if (!e || !/[\u3400-\u9fff々]/.test(s)) return [[s, ""]];
  const k = e.k.find(x => s.startsWith(stripTail(x, e.r[0]).core)) || e.k[0];
  if (!k) return [[s, ""]];
  const { core, read } = stripTail(k, e.r[0]);
  if (core && read && s.startsWith(core) && core !== read) return [[core, read], [s.slice(core.length), ""]];
  return [[s, ""]];
}
/** "食べる"/"たべる" -> core "食", reading "た" (drops the shared kana ending). */
function stripTail(k: string, r: string) {
  let a = k.length, b = r.length;
  while (a > 0 && b > 0 && k[a - 1] === r[b - 1] && isKana(k[a - 1])) { a--; b--; }
  return { core: k.slice(0, a), read: r.slice(0, b) };
}
export const readingOf = (e: Entry) => e.r[0];
export const senses = (e: Entry) => e.g.split(" | ");
const POS: Record<string, string> = { n: "noun", v1: "ichidan verb", vt: "transitive", vi: "intransitive", "adj-i": "i-adjective", "adj-na": "na-adjective", adv: "adverb", prt: "particle", exp: "expression", conj: "conjunction", int: "interjection", pn: "pronoun", ctr: "counter", vk: "kuru verb", "vs-i": "suru verb", vs: "suru noun", "adj-no": "no-adjective", suf: "suffix", pref: "prefix", aux: "auxiliary", "aux-v": "auxiliary verb" };
export const posLabel = (e: Entry) => [...new Set(e.pos.map(p => (p.startsWith("v5") ? "godan verb" : POS[p] || "")).filter(Boolean))].slice(0, 3).join(" · ");
