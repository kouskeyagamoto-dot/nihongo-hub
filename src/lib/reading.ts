// How words are read: which kana goes over which kanji, and how numbers sound with their counters.

export type Ruby = [text: string, reading: string][];
const KAN = /[\u3400-\u9fff々]/;
export const hira = (s: string) => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

/** Line a dictionary form up with its reading: 売り切れる + うりきれる → 売(う) り 切(き) れる. Null if they don't fit. */
export function align(k: string, r: string): Ruby | null {
  const runs = k.match(/[\u3400-\u9fff々]+|[^\u3400-\u9fff々]+/g) || [];
  const m = hira(r).match(new RegExp("^" + runs.map(x => (KAN.test(x) ? "(.+?)" : hira(x).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("") + "$"));
  if (!m) return null;
  let n = 1;
  return runs.map(x => [x, KAN.test(x) ? m[n++] : ""]);
}

/** Furigana for a word as it's written in the text (s), from its dictionary form and reading. */
export function rubyFor(s: string, k: string, r: string): Ruby {
  const a = align(k, r) || (s === k ? [[k, r]] as Ruby : null), out: Ruby = [];
  let p = 0;
  for (const [x, y] of a || []) {
    if (!s.startsWith(x, p)) break;
    out.push([x, y]); p += x.length;
  }
  if (!p) return [[s, ""]];
  // What's left is the ending. The only kanji there is 方, as in 食べ方.
  const rest = s.slice(p), i = rest.indexOf("方");
  if (i >= 0) out.push([rest.slice(0, i), ""], ["方", "かた"], [rest.slice(i + 1), ""]); else out.push([rest, ""]);
  return out.filter(x => x[0]);
}

// ---------------- numbers ----------------
const DIG = "〇一二三四五六七八九", ONES = ["", "いち", "に", "さん", "よん", "ご", "ろく", "なな", "はち", "きゅう"];
export const NUM = /^[〇一二三四五六七八九十百千万億]+/;
/** 二百三十 → 230, 二〇二六 → 2026 */
export function parseNum(s: string): number {
  if ([...s].every(c => DIG.includes(c))) return +[...s].map(c => DIG.indexOf(c)).join("");
  let total = 0, part = 0, d = 0;
  for (const c of s) {
    if (DIG.includes(c)) { d = d * 10 + DIG.indexOf(c); continue; }
    if (c === "万" || c === "億") { total += (part + d || 1) * (c === "万" ? 1e4 : 1e8); part = d = 0; continue; }
    part += (d || 1) * (c === "十" ? 10 : c === "百" ? 100 : 1000); d = 0;
  }
  return total + part + d;
}
export function numKana(n: number): string {
  if (!n) return "ゼロ";
  let out = "";
  const four = (x: number, man: boolean) => {
    const [a, b, c, d] = [Math.floor(x / 1000), Math.floor(x / 100) % 10, Math.floor(x / 10) % 10, x % 10];
    if (a) out += a === 1 ? (man ? "いっせん" : "せん") : a === 3 ? "さんぜん" : a === 8 ? "はっせん" : ONES[a] + "せん";
    if (b) out += b === 1 ? "ひゃく" : b === 3 ? "さんびゃく" : b === 6 ? "ろっぴゃく" : b === 8 ? "はっぴゃく" : ONES[b] + "ひゃく";
    if (c) out += (c === 1 ? "" : ONES[c]) + "じゅう";
    out += ONES[d];
  };
  const oku = Math.floor(n / 1e8), man = Math.floor(n / 1e4) % 1e4;
  if (oku) { four(oku, true); out += "おく"; }
  if (man) { four(man, true); out += "まん"; }
  four(n % 1e4, false);
  return out;
}

// Counters by what they do to the sound around them.
const KA = "回個箇階件軒巻曲句級機基ヶカか", SA = "歳才冊週章席足隻周世", TA = "点着頭通丁棟", HA = "分本匹杯泊票発";
const PLAIN = "年月日時人円台度番号枚秒名代位倍割話品夜部組";
export const isCounter = (c: string) => !!c && (KA + SA + TA + HA + PLAIN).includes(c);
/** The last word of a number, which is what changes the counter: 1–10, 100, 1000 or 10000. */
const lastUnit = (n: number) => n % 10 || (n % 100 ? 10 : n % 1000 ? 100 : n % 1e4 ? 1000 : 1e4);

/** How a number is read in front of a counter: 四+時 → よ, 十+分 → じゅっ, 六+回 → ろっ. */
export function numBefore(n: number, c: string): string {
  const r = numKana(n), u = lastUnit(n);
  const end = (from: string, to: string) => r.slice(0, r.length - from.length) + to;
  if (u === 4 && "時年人円".includes(c)) return end("よん", "よ");
  if (c === "月" && u === 4) return end("よん", "し");
  if ((c === "月" || c === "時") && u === 7) return end("なな", "しち");
  if ((c === "月" || c === "時") && u === 9) return end("きゅう", "く");
  const k = KA.includes(c), h = HA.includes(c);
  if (!k && !h && !(SA + TA).includes(c)) return r;
  if (u === 1) return end("いち", "いっ");
  if (u === 6 && (k || h)) return end("ろく", "ろっ");
  if (u === 8) return end("はち", "はっ");
  if (u === 10) return end("じゅう", "じゅっ");
  if (u === 100 && (k || h)) return r.slice(0, -1) + "っ";
  return r;
}
const shift = (s: string, by: 1 | 2) => String.fromCharCode(s.charCodeAt(0) + by) + s.slice(1);
/** How a counter is read after a number (null for 何): 三+本 → ぼん, 十+分 → ぷん, 三+階 → がい. */
export function counterAfter(n: number | null, c: string, r: string): string {
  const u = n == null ? 0 : lastUnit(n), q = n == null;
  if (c === "分" && r.startsWith("ふん")) return q || [1, 3, 4, 6, 8, 10, 100].includes(u) ? shift(r, 2) : r;
  if (c === "泊") return q || [1, 3, 4, 6, 8, 10].includes(u) ? shift(r, 2) : r;
  if (c === "発" && r === "はつ") return q || [1, 3, 6, 8, 10].includes(u) ? "ぱつ" : r;
  if (HA.includes(c) && /^[はひふほ]/.test(r)) return q || [3, 1000, 1e4].includes(u) ? shift(r, 1) : [1, 6, 8, 10, 100].includes(u) ? shift(r, 2) : r;
  if ((c === "階" || c === "軒") && (q || u === 3)) return shift(r, 1);
  if (c === "足" && u === 3 && r === "そく") return "ぞく";
  return r;
}
