// Offline Japanese dictionary (JMdict, by EDRDG, CC BY-SA 4.0) with deinflection and word splitting.
// Lines in the bundled file: kanji;forms \t kana;forms \t pos codes \t senses (" | ") \t common flag.

import { rubyFor, numKana, numBefore, counterAfter, parseNum, isCounter, NUM, type Ruby } from "./reading";
import { READ, NAMES } from "../data/readings";

export interface Entry { k: string[]; r: string[]; pos: string[]; g: string; c: boolean; uk: boolean }
/** `r` is the reading of the dictionary form in this sentence (人 is ひと, じん or にん). */
export interface Hit { len: number; surface: string; base: string; r: string; key: string; e: Entry; why: string[] }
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
    if (!r.ok) throw new Error("it isn't saved on this device yet. Open the app once while online.");
    parseDict(await r.text());
  })();
  loading.catch(() => { loading = null; }); // so the next try can work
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
const V1 = 1, V5 = 2, VS = 4, VK = 8, ADJ = 16, TE = 32, STEM = 64, PAST = 128, ARU = 256, END = 512, ALL = 1023;   // END: forms that nothing else can be added to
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
add("すぎる", "", V1, STEM, "too much"); add("すぎる", "い", V1, ADJ, "too much"); add("やすい", "", ADJ, STEM, "easy to"); add("にくい", "", ADJ, STEM, "hard to"); add("方", "", ALL, STEM, "way of");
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
for (const [d, a] of g5) { add(a + "ぬ", d, END, V5, "negative (literary)"); add(a + "ざる", d, END, V5, "negative (literary)"); add(a + "ん", d, END, V5, "negative (casual)"); }
add("ぬ", "る", END, V1, "negative (literary)"); add("ざる", "る", END, V1, "negative (literary)"); add("せぬ", "する", END, VS, "negative (literary)"); add("せざる", "する", END, VS, "negative (literary)");
// conditional ば
add("れば", "る", ALL, V1, "if"); for (const [d, , , e] of g5) add(e + "ば", d, ALL, V5, "if");
add("すれば", "する", ALL, VS, "if"); add("くれば", "くる", ALL, VK, "if"); add("ければ", "い", ALL, ADJ, "if");
// potential, passive, causative (all conjugate like ichidan verbs)
add("られる", "る", V1, V1, "passive/potential"); add("れる", "る", V1, V1, "potential");
for (const [d, a, , e] of g5) { add(e + "る", d, V1, V5, "potential"); add(a + "れる", d, V1, V5, "passive"); add(a + "せる", d, V1, V5, "causative"); add(a + "される", d, V1, V5, "made to"); }
add("させる", "る", V1, V1, "causative"); add("させられる", "る", V1, V1, "made to");
add("される", "する", V1, VS, "passive"); add("させる", "する", V1, VS, "causative"); add("できる", "する", V1, VS, "can do");
add("こられる", "くる", V1, VK, "passive/potential"); add("こさせる", "くる", V1, VK, "causative");
// 来る keeps its kanji while the sound changes, so the kana rules above don't reach it
for (const [f, m, t, why] of [["ない", ADJ, VK, "negative"], ["れば", ALL, VK, "if"], ["られる", V1, VK, "passive/potential"], ["れる", V1, VK, "potential"], ["させる", V1, VK, "causative"], ["させられる", V1, VK, "made to"], ["よう", ALL, VK, "volitional"], ["い", ALL, VK, "imperative"], ["ず", ALL, VK, "without"], ["ずに", ALL, VK, "without"]] as const) add("来" + f, "来る", m, t, why);
add("こい", "くる", ALL, VK, "imperative"); add("しろ", "する", ALL, VS, "imperative"); add("せよ", "する", ALL, VS, "imperative"); add("来なさい", "来る", ALL, VK, "command");
// volitional, imperative, adverbial
add("よう", "る", ALL, V1, "volitional"); for (const [d, , , , o] of g5) add(o + "う", d, ALL, V5, "volitional");
add("しよう", "する", ALL, VS, "volitional"); add("こよう", "くる", ALL, VK, "volitional");
add("ろ", "る", ALL, V1, "imperative"); add("く", "い", ALL, ADJ, "adverb"); add("さ", "い", ALL, ADJ, "-ness"); add("げ", "い", END, ADJ, "looking"); add("かろう", "い", END, ADJ, "probably"); add("そう", "い", ALL, ADJ, "looks"); add("そう", "", ALL, STEM, "looks like");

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

// ---------------- which reading ----------------
// READ holds the usual reading of a word where the dictionary lists several: f on its own, s right after another word (日本人),
// n after a number, p right before another word. Counted from real sentences; see src/data/readings.ts.
let table: Map<string, Partial<Record<"f" | "s" | "n" | "p", string>>> | null = null;
function readTable() {
  if (!table) {
    table = new Map();
    for (const l of READ.trim().split("\n")) { const [w, ...rs] = l.split(" "); table.set(w, Object.fromEntries(rs.map(x => [x[0], x.slice(1)]))); }
  }
  return table;
}
const KANJI = /[\u3400-\u9fff々]/;
/** Where a word stands: after a number, stuck to the word before or after it, or on its own. */
export function place(text: string, i: number, len: number): "f" | "s" | "n" | "p" {
  const a = text[i - 1] || "", b = text[i + len] || "";
  // 全部|水に流した: these words end before the next one starts, so it isn't a compound.
  if (/(全部|毎日|毎朝|毎晩|今日|昨日|明日|今朝|今夜|時々|結局|大体|普段|最近|今|一番|全然|突然|多分|本当|皆|時|後|前|間|日|年|月)$/.test(text.slice(Math.max(0, i - 3), i)) && /^[をがはもにへ]/.test(b)) return "f";
  return /[0-9０-９〇一二三四五六七八九十百千万億何数]/.test(a) ? "n" : /[\u3400-\u9fff々ァ-ヶーA-Za-zＡ-Ｚａ-ｚ]/.test(a) ? "s" : KANJI.test(b) ? "p" : "f";
}
/** Words whose reading depends on the words around them. */
function usual(w: string, text: string, i: number, len: number, why: string[]): string | undefined {
  const a = text[i - 1] || "", b = text[i + len] || "", pre = text.slice(Math.max(0, i - 8), i), post = text.slice(i + len, i + len + 6);
  if (w === "何") return /^[でだとのてっ]/.test(b) || isCounter(b) ? "なん" : "なに";
  if (w === "開く") return a === "を" || why.some(x => /passive|potential|causative/.test(x)) ? "ひらく" : /[がはも]$/.test(a) || why.some(x => x.startsWith("te +")) ? "あく" : "ひらく";
  if (w === "空く") return /(腹|なか)[がはも]?$/.test(text.slice(0, i)) ? "すく" : "あく";
  if (w === "臭い") return /[がをもはの]/.test(b) ? "におい" : "くさい";
  if (w === "方") return person(pre, post);
  if (w === "降る") return "ふる";
  if (w === "縁") return /(眼鏡|メガネ|ベッド|プール|崖|池|カップ|皿|茶碗|グラス|帽子|窓|器|鍋)の$/.test(pre) ? "ふち" : "えん";
  if (w === "頭" && /^を垂れ/.test(post)) return "こうべ";
  if (w === "描く") return /(絵|図|線|漫画|マンガ|イラスト|似顔絵|地図|眉|円)を$/.test(pre) ? "かく" : "えがく";
  if (w === "辛い") return /^(もの|物|カレー|料理|味|ラーメン|スープ|ソース|食べ|の[がはも](好き|苦手|大丈夫|平気))/.test(post) || /(料理|味|カレー|ソース|キムチ|唐辛子|わさび|スープ|ラーメン|麺|鍋|激|甘)[がはも]?$/.test(pre) ? "からい" : "つらい";
  if (w === "角") return /(次|この|その|あの|最初|目|道|街|机|テーブル)の?$/.test(pre) || /^を?(右|左|曲)/.test(post) ? "かど" : "かく";
  if (w === "中" && /(今年|今日|明日|世界|日本|一日|1日|１日|一年|1年|１年|一晩|家|体|国|村|島|部屋|学校|会社|クラス|夏|冬|昨日)$/.test(pre)) return "じゅう";
  if (w === "気味" && (KANJI.test(a) || /[りえけせてねめれいきしちみ]$/.test(a))) return "ぎみ";
  if (w === "得る" && /[りいきしちびみ]/.test(a)) return why.some(x => x.startsWith("neg") || x === "polite") ? "える" : "うる";
  if (w === "今" && /^(シーズン|大会|年度|世紀|学期|作|回|般|季)/.test(post)) return "こん";
  if (w === "前" && /^([0-9０-９]|議長|首相|大統領|社長|会長|大臣|市長|知事|監督|大会|回|年度|作|シーズン|会期|世紀)/.test(post)) return "ぜん";
  if (w === "年" && /^[0-9０-９一二三四五六七八九十数]/.test(post)) return "ねん";
  if (w === "品" && a === "全") return "ぴん";
  if (w === "家" && KANJI.test(a) && /[日今時後前朝晩夜夕]$/.test(a) && /^[にでへをはが]/.test(post)) return "いえ";
  if (w === "家" && (/[ァ-ヶー爵王皇宮]$/.test(a) || /(将軍|徳川|島津|毛利|上杉|豊臣|織田|伊達)$/.test(pre) || NAMES.s.split(" ").some(x => pre.endsWith(x.split(":")[0])))) return "け";
  if (w === "頃") return /([0-9０-９一二三四五六七八九十何][年月日時分]|[春夏秋冬朝昼夕晩末旬])$/.test(pre) ? "ごろ" : "ころ";
  // 土・日・祝, 月〜金 and (水) are days of the week.
  if (WEEK[w] && (/^[・〜～（(）)、／/\-－]$/.test(a) || /^[・〜～（(）)／/\-－]$/.test(b)) && !isJa2(a) && !isJa2(b)) return WEEK[w];
  const t = readTable().get(w), at = place(text, i, len);
  return t?.[at] ?? (at === "p" ? t?.f : undefined);
}
const WEEK: Record<string, string> = { 月: "げつ", 火: "か", 水: "すい", 木: "もく", 金: "きん", 土: "ど", 日: "にち" };
const isJa2 = (c: string) => /[\u3040-\u30fa\u3400-\u9fff々]/.test(c);
/** 方 is かた for a person and ほう for a side, a direction or a comparison. */
function person(pre: string, post: string): string {
  if (/[様生]$/.test(pre)) return "がた";
  if (/^が(い[いく]|よ|良|楽|早|速|安|高|好|多分|いっ|上|得|便|正|確|面白|簡単|ずっと|もっと|[一-龠]+い)/.test(post) && !/^が(多い|いい?る|いらっ)/.test(post)) return "ほう";
  if (/(こちら|そちら|あちら|どちら|[私僕俺北南東西前後上下右左奥先体]|仕事|値段|駅|海|山)の$/.test(pre)) return "ほう";
  if (/(大き|小さ|安|高|良|い|よ|多|少な|早|速|遅|新し|古|強|長|短|近|遠|軽|重|広|狭|濃|薄|暑|寒)い$/.test(pre) && !/(な|た|しな|て)い$/.test(pre)) return "ほう";
  if (/[のるたい]$/.test(pre) && /^が/.test(post) && !/^が(多|いる|いま|いらっ|おり|おら|少な|来|増)/.test(post)) return "ほう";
  return /^[へ]/.test(post) && /の$/.test(pre) ? "ほう" : "かた";
}
/** Longer matches that are another word here: 15|時に, not 時に ("incidentally"); 2015|年頃, not 年頃 ("of age"). */
function clash(e: Entry, base: string, s: string, text: string, i: number): boolean {
  const a = text[i - 1] || "", r = e.r[0];
  if (base === "分の" && place(text, i, s.length) === "n") return !/[0-9０-９一二三四五六七八九十]/.test(text[i + s.length] || "");
  if (s.length > 1 && /[年月日時分]/.test(s[0]) && place(text, i, s.length) === "n") return !({ 年: /^ねん/, 月: /^が/, 日: /^(に|か)/, 時: /^じ/, 分: /^[ふぶぷ]/ } as Record<string, RegExp>)[s[0]].test(r);
  if (base === "時に" || base === "時の") return !!a && !/[、。「『！？\s]/.test(a);
  if (/^時[には]/.test(s)) return /[\u3400-\u9fff々りみきちしけげめれびえせ]/.test(a);
  if (base === "後に") return !!a && !/[、。「『その]/.test(a);
  if (base === "彼の") return r === "かの";
  if (base === "何にも") return text.startsWith("まし", i + s.length);
  if (/^[あかさたなはまやらわ]行$/.test(s)) return /[わいうえおっくけかきこ]/.test(text[i + s.length] || "");
  if (base === "入り") return /[にお]/.test(a);
  if (["分つ", "分く", "降って"].includes(base)) return true;
  if (base === "私ごと") return /[きく]/.test(text[i + s.length] || "");
  if (s === "愛で" || /^愛で(な|は|も)/.test(s)) return true;
  if (s.startsWith("何時")) return r.startsWith("いつ");
  if (base === "降り") return a === "お";
  return false;
}
const voiced = (r: string) => (/^[かきくけこさしすせそたちつてと]/.test(r) ? String.fromCharCode(r.charCodeAt(0) + 1) + r.slice(1) : /^[はひふへほ]/.test(r) ? String.fromCharCode(r.charCodeAt(0) + 1) + r.slice(1) : r);
export const entriesOf = (w: string) => map?.get(w) || [];

interface Found { e: Entry; base: string; r: string; why: string[] }
function find(s: string, text: string, at: number, ok?: (e: Entry, why: string[]) => boolean): Found | null {
  if (!map) return null;
  const kanaOnly = !KANJI.test(s);
  let best: Found | null = null, bestScore = 1e9;
  for (const c of deinflect(s)) {
    if (c.t !== ALL && !(c.t & BASE)) continue;
    if (c.why.length > bestScore + (kanaOnly ? 0 : 1)) break;            // candidates come out shortest-chain first
    let es = map.get(c.w)?.filter(x => fits(c.t, x)) || [];
    // suru-nouns: 勉強した -> 勉強する -> 勉強 (vs)
    if (!es.length && c.t & VS && c.w.endsWith("する") && c.w.length > 2) es = map.get(c.w.slice(0, -2))?.filter((x, n, all) => x.pos.some(p => p.startsWith("vs")) && (x.c || !all.some(y => y.c))) || [];
    for (const e of es) {
      if (ok && !ok(e, c.why)) continue;
      if (!kanaOnly && clash(e, c.w, s, text, at)) continue;
      // Written in kana, a word normally written in kanji is the less likely reading: は is the particle, not 羽; あった is ある, not 会う.
      let score = c.why.length + (kanaOnly && e.k.length && !e.uk ? 0.5 : 0) + (e.c ? 0 : 0.3), r = e.r[0];
      if (!kanaOnly) {
        // 本 is the main way to write ほん but a rare way to write もと (元).
        score += Math.min(3, Math.max(0, e.k.indexOf(c.w))) * 0.06;
        const u = usual(c.w, text, at, s.length, c.why) ?? (c.w.endsWith("する") ? usual(c.w.slice(0, -2), text, at, s.length, c.why) : undefined);
        if (u) { const v = e.r.find(x => x === u) || (e.r.some(x => voiced(x) === u) ? u : ""); if (v) { score -= 0.45; r = v; } }
        // 会議を行った is おこなった; 東京へ行った is いった.
        if (c.w === "行う" && (text[at - 1] === "を" || (/[\u3400-\u9fff]も$/.test(text.slice(0, at)) && /^行って(い|お)/.test(s)))) score -= 0.5;
        // 雨が降りそう is from 降る; お降りの際 is from 降りる.
        if (c.w === "降りる" && /[雨雪霜雹]/.test(text.slice(Math.max(0, at - 5), at))) score += 0.5;
        if (c.w === "降りる" && text[at - 1] === "お") score -= 0.6;
        // 入れない without を is "can't get in" (はいれない), not "doesn't put in".
        if (c.w === "入る" && /^入れ(ま|な)/.test(s) && !/を[^、。]{0,4}$/.test(text.slice(0, at)) && c.why.some(x => x === "negative" || x.startsWith("polite neg"))) score -= 1.6;
      } else if (e.r.includes(c.w)) r = c.w;
      if (score < bestScore) { best = { e, base: c.w, r, why: c.why }; bestScore = score; }
    }
  }
  return best;
}
/** One key per dictionary word; words usually written in kana are keyed by their kana. */
export const keyOf = (e: Entry) => (e.uk || !e.k.length ? e.r[0] : e.k.find(x => !/[０-９]/.test(x)) || e.k[0]);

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
    const f = find(s, text, i, (e, why) => {
      if (len === 1) return true;
      // Set phrases such as 今日は or 雨が降る would swallow ordinary words; only take them when they are one segment.
      if (crosses(len) && e.pos.some(p => p === "exp" || p === "int") && hasParticle(text, i, len, bounds!)) return false;
      // は|どう is not 波動, and りん|さん is not りん酸: kana across two words doesn't spell a word normally written in kanji.
      if (!why.length && e.k.length && !e.uk && !KANJI.test(s) && crosses(len) && (!e.c || (PRT.has(text[i]) && bounds!.has(i + 1)))) return false;
      // A particle on its own (も|して) shouldn't start a kana word that is normally written in kanji (燃す).
      if (PRT.has(text[i]) && (weak(e, why) || (why.length && bounds?.has(i + 1)))) return false;
      return true;
    });
    if (!f) continue;
    const hit: Hit = { len, surface: s, base: f.base, r: f.r, key: keyOf(f.e), e: f.e, why: f.why };
    // A conjugated match is strong evidence, so it may end mid-segment; plain matches should end on a word boundary.
    if (!bounds || bounds.has(i + len) || (f.why.length && len > 1)) {
      // 飲|み is 飲み, whatever the browser's splitter says: a kanji goes with its own ending.
      if (len === 1 && fallback && KANJI.test(s) && place(text, i, 1) !== "n" && /^.[^はがをにでともへのやなか]/.test(fallback.surface) && !KANJI.test(fallback.surface[1])) return fallback;
      return hit;
    }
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
const SUFFIX: [string, string, string][] = [
  ["国", "こく", "country; state (in compounds)"], ["月", "げつ", "Monday (short for 月曜日)"], ["火", "か", "Tuesday (short for 火曜日)"], ["水", "すい", "Wednesday (short for 水曜日)"], ["木", "もく", "Thursday (short for 木曜日)"],
  ["金", "きん", "Friday (short for 金曜日)"], ["土", "ど", "Saturday (short for 土曜日)"], ["日", "にち", "Sunday (short for 日曜日)"], ["方", "がた", "people (polite plural)"], ["品", "ぴん", "article; item"], ["頭", "こうべ", "head (literary)"], ["縁", "えん", "fate that brings people together; connection"],
];
function addExtras(m: Map<string, Entry[]>) {
  for (const [kind, g] of [["s", "(surname)"], ["g", "(given name)"], ["p", "(place name)"]])
    for (const x of (NAMES[kind as "s"] || "").split(" ")) {
      const [k, r] = x.split(":"); if (!r || m.get(k)?.some(e => e.r.includes(r))) continue;
      m.set(k, [...(m.get(k) || []), { k: [k], r: [r], pos: ["n"], g, c: true, uk: false }]);
    }
  for (const [w, r, g] of SUFFIX) if (!m.get(w)?.some(e => e.r.includes(r))) m.set(w, [...(m.get(w) || []), { k: [w], r: [r], pos: ["suf"], g, c: true, uk: false }]);
  for (const [w, pos, g] of EXTRA) m.set(w, [{ k: [], r: [w], pos: [pos], g, c: true, uk: false }, ...(m.get(w) || [])]);
}

const Z = (s: string) => s.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
const KN = "〇一二三四五六七八九";
const kanjiNum = (n: number) => (n < 10 ? KN[n] : (n < 20 ? "" : KN[Math.floor(n / 10)]) + "十" + (n % 10 ? KN[n % 10] : ""));
/** 十分 is じゅっぷん (ten minutes) or じゅうぶん (enough). */
const tenMinutes = (text: string, i: number) => /(あと|約|およそ|歩いて|徒歩|で|まで|[0-9０-９一二三四五六七八九百])$/.test(text.slice(0, i)) && !/^[になだで]/.test(text.slice(i + 2)) || /^(くらい|ぐらい|ほど|おき|間|後|前|以|遅|待|ごと|とい|ばかり|も(待|かか|歩)|かか|休)/.test(text.slice(i + 2));

/** Numbers and the counter after them, which are read together: 三十分 is さんじゅっぷん, 2人 is ふたり. */
function number(text: string, i: number, bounds: Set<number>): Tok[] | null {
  const a = text[i], before = text[i - 1] || "";
  const word = (s: string, e: Entry, base: string, r: string): Tok => ({ s, i, word: true, key: keyOf(e), hit: { len: s.length, surface: s, base, r, key: keyOf(e), e, why: [] } });
  if (/[0-9０-９]/.test(a)) {
    if (/[0-9０-９.．,，/:：]/.test(before)) return null;
    // 1人, 2つ, 10日 and 20歳 have readings of their own, the same as the words 一人, 二つ, 十日 and 二十歳.
    const m = text.slice(i).match(/^([0-9０-９]{1,2})(人|日|つ|歳|才)/);
    if (!m) return null;
    const n = +Z(m[1]), c = m[2];
    if (!(c === "人" ? n === 1 || n === 2 : c === "つ" ? n >= 1 && n <= 9 : c === "日" ? (n >= 1 && n <= 10) || n === 14 || n === 20 || n === 24 : n === 20)) return null;
    const w = kanjiNum(n) + (c === "才" ? "歳" : c), r = c === "日" ? (n === 1 ? (before === "月" ? "ついたち" : "いちにち") : n === 14 ? "じゅうよっか" : n === 24 ? "にじゅうよっか" : "") : n === 20 && c !== "人" ? "はたち" : "";
    const e = entriesOf(w).find(x => !r || x.r.includes(r));
    return e ? [word(m[0], e, m[0], r || e.r[0])] : null;
  }
  const run = text.slice(i).match(NUM)?.[0];
  if (!run || /[何数]/.test(before)) return null;
  const c = text[i + run.length] || "", counter = isCounter(c) && !(/^[かカ]$/.test(c) && !/^[月国所年]/.test(text[i + run.length + 1] || ""));
  const hit = lookupAt(text, i, bounds), longer = !!hit && hit.len > run.length;
  const clock = counter && ("時年円".includes(c) || (c === "分" && (run === "十" ? tenMinutes(text, i) : !/^(の[一二三四五六七八九十]|割|咲|袖|粥|刈|五|丈)/.test(text.slice(i + run.length + 1))))) && (!longer || hit!.len === run.length + 1);
  if (longer && !clock) return null;
  if (longer) {
    // 一年 and 七時 are words of their own, if the dictionary's reading is the one wanted here.
    const w = hit!.surface, want = numBefore(parseNum(run), c), e = entriesOf(w).find(x => x.r.some(y => y.startsWith(want) && !/ぶん?$/.test(y)));
    if (e) return [word(w, e, w, e.r.find(y => y.startsWith(want) && !/ぶん?$/.test(y))!)];
  }
  if (!counter && run.length === 1) return null;
  if (/^[万億]/.test(run)) return null;
  const n = parseNum(run), r = counter ? numBefore(n, c) : numKana(n);
  const own = entriesOf(run).find(x => x.pos.includes("num"));
  return [word(run, own || { k: [run], r: [numKana(n)], pos: ["num"], g: n.toLocaleString("en"), c: true, uk: false }, run, r)];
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
    const num = number(text, i, bounds);
    if (num) { out.push(...num); i += num.reduce((n, t) => n + t.s.length, 0); continue; }
    if (!isJa(ch)) {
      let j = i + 1; while (j < text.length && !isJa(text[j]) && (!/[0-9０-９]/.test(text[j]) || /[0-9０-９]/.test(text[j - 1]))) j++;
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
    if (hit) {
      if (i && isCounter(ch) && place(text, i, 1) === "n") {
        const m = text.slice(0, i).match(/(?:[0-9０-９]+|[〇一二三四五六七八九十百千万億]+)$/)?.[0];
        const r = counterAfter(m ? (/[0-9０-９]/.test(m) ? +Z(m) : parseNum(m)) : null, ch, hit.r);
        if (r !== hit.r && (m || text[i - 1] === "何")) hit = { ...hit, r };
      }
      out.push({ s: hit.surface, i, word: true, hit, key: hit.key }); i += hit.len; continue;
    }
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
export function furigana(t: Tok): Ruby {
  const h = t.hit;
  if (!h || !KANJI.test(t.s)) return [[t.s, ""]];
  let k = h.base, r = h.r;
  if (!KANJI.test(k)) return [[t.s, ""]];
  if (!h.e.k.includes(k) && k.endsWith("する")) k = k.slice(0, -2);
  // 来る is the one verb whose kanji changes its sound: くる, きます, こない.
  if (h.e.pos.includes("vk") && k.endsWith("来る")) {
    const next = t.s.slice(k.length - 1);
    r = r.slice(0, -2) + (/^(る|れば)/.test(next) ? "く" : /^(なさい|ながら)/.test(next) ? "き" : /^[なさらよいずれ]/.test(next) ? "こ" : "き") + "る";
  }
  return rubyFor(t.s, k, r);
}
export const readingOf = (e: Entry) => e.r[0];
/** The reading to show on a word card: the one used in this sentence, without the sound change a compound or a number gives it (ぷん → ふん). */
export const readingIn = (h: Hit) => (h.e.r.includes(h.r) ? h.r : h.e.r.find(x => voiced(x) === h.r) || h.e.r[0]);
export const senses = (e: Entry) => e.g.split(" | ");
const POS: Record<string, string> = { n: "noun", v1: "ichidan verb", vt: "transitive", vi: "intransitive", "adj-i": "i-adjective", "adj-na": "na-adjective", adv: "adverb", prt: "particle", exp: "expression", conj: "conjunction", int: "interjection", pn: "pronoun", ctr: "counter", vk: "kuru verb", "vs-i": "suru verb", vs: "suru noun", "adj-no": "no-adjective", suf: "suffix", pref: "prefix", aux: "auxiliary", "aux-v": "auxiliary verb" };
export const posLabel = (e: Entry) => [...new Set(e.pos.map(p => (p.startsWith("v5") ? "godan verb" : POS[p] || "")).filter(Boolean))].slice(0, 3).join(" · ");
