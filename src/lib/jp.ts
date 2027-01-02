import { toHiragana, isRomaji } from "wanakana";

/** Normalise an answer for comparison: width, spaces, punctuation, katakana and romaji to hiragana. */
export function norm(s: string): string {
  let t = (s || "").normalize("NFKC").trim().toLowerCase();
  t = t.replace(/[\s。、．，,.!?！？「」『』…~〜ー]/g, m => (m === "ー" ? m : ""));
  if (isRomaji(t)) t = toHiragana(t);
  return t.replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

/** Levenshtein distance. */
export function lev(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

/** 0..1 similarity of two sentences after normalising. */
export function simil(a: string, b: string): number {
  const x = norm(a), y = norm(b);
  if (!x && !y) return 1;
  return 1 - lev(x, y) / Math.max(x.length, y.length);
}

// The same pattern said two ways. Typing either one is right; the card still shows the version in the sentence.
const SAME = new Map<string, string>();
for (const g of `
かもしれない かも
ている てる
でいる でる
ていた てた
てしまった ちゃった
でしまった じゃった
てしまう ちゃう
ておく とく
なければならない なきゃ なくちゃ ないと なければ なければいけない なきゃいけない なくてはいけない なくてはならない なくちゃいけない
という っていう
というより っていうより
だけでなく だけじゃなく だけじゃなくて
くらい ぐらい
もん もの
わけがない わけない
はずがない はずない
わけではない わけじゃない
どころではない どころじゃない
というものではない というものじゃない
以上 以上は
いじょう いじょうは
上に 上
末に 末
すえに すえ
際に 際は 際
さいに さいは さい
としたら とすれば とすると
からすると からすれば
にあたって にあたり
に際して に際し
にさいして にさいし
に先立って に先立ち
にさきだって にさきだち
にわたって にわたり
に基づいて に基づき
にもとづいて にもとづき
に沿って に沿い
を除いて を除き
をのぞいて をのぞき
をはじめ をはじめとして
をもとに をもとにして
なくして なくしては
なしに なしで
ともなると ともなれば
というところだ といったところだ
といったらない ったらない
をものともせず をものともせずに
んがため んがために
ともなく ともなしに
ではあるまいし じゃあるまいし
をもって をもちまして
`.trim().split("\n")) { const w = g.split(" "); for (const x of w) SAME.set(x, w[0]); }
const E = "えけせてねへめれげぜでべぺ得";
const PLAIN: [RegExp, string][] = [
  [/なりません$/, "ならない"], [/やみません$/, "やまない"], [/ありません$/, "ない"], [/(い|し|ぎ|でき)ません$/, "$1ない"], [new RegExp(`([${E}])ません$`), "$1ない"],
  [/(思|おも|もら|しま)いました$/, "$1った"], [/いただきました$/, "いただいた"], [/ておきました$/, "ておいた"], [/ていきました$/, "ていった"], [/(あ|な)りました$/, "$1った"], [/(い|し|み|き|ぎ)ました$/, "$1た"], [new RegExp(`([${E}])ました$`), "$1た"],
  [/(思|おも|もら|しま)います$/, "$1う"], [/いただきます$/, "いただく"], [/ておきます$/, "ておく"], [/ていきます$/, "ていく"], [/てきます$/, "てくる"], [/(あ|な)ります$/, "$1る"], [/します$/, "する"], [/(い|み|ぎ)ます$/, "$1る"], [new RegExp(`([${E}])ます$`), "$1る"],
  [/でしょう$/, "だろう"], [/でした$/, "だった"], [/(い|かった)です$/, "$1"], [/です$/, "だ"],
];
/** One key for a form however polite or casual it is: かもしれません, かもしれない and かも all match. Keigo verbs stay strict, since there the form is the point. */
export function plainKey(s: string): string {
  let t = s;
  if (!/(差し上げ|さしあげ|申し上げ|もうしあげ|ござい|おり|いたし)ま/.test(t)) for (const [re, to] of PLAIN) if (re.test(t)) { t = t.replace(re, to); break; }
  return SAME.get(t) || t;
}

export type Verdict = "right" | "typo" | "wrong";
/** Check a typed answer against accepted forms; allow one slip on longer answers. */
export function check(input: string, accept: string[]): Verdict {
  const v = norm(input);
  if (!v) return "wrong";
  const forms = accept.map(norm);
  if (forms.includes(v)) return "right";
  if (forms.some(f => plainKey(f) === plainKey(v))) return "right";
  // Romaji types particles as spoken (wa, o, e), so は, を and へ match their sounds.
  const loose = (x: string) => x.replace(/は/g, "わ").replace(/を/g, "お").replace(/へ/g, "え");
  if (forms.some(f => loose(f) === loose(v))) return /[a-z]/i.test(input) ? "right" : "typo";
  if (forms.some(f => f.length >= 4 && lev(f, v) === 1)) return "typo";
  return "wrong";
}

export { toHiragana };
