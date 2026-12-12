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

export type Verdict = "right" | "typo" | "wrong";
/** Check a typed answer against accepted forms; allow one slip on longer answers. */
export function check(input: string, accept: string[]): Verdict {
  const v = norm(input);
  if (!v) return "wrong";
  const forms = accept.map(norm);
  if (forms.includes(v)) return "right";
  // Romaji types particles as spoken (wa, o, e), so は, を and へ match their sounds.
  const loose = (x: string) => x.replace(/は/g, "わ").replace(/を/g, "お").replace(/へ/g, "え");
  if (forms.some(f => loose(f) === loose(v))) return /[a-z]/i.test(input) ? "right" : "typo";
  if (forms.some(f => f.length >= 4 && lev(f, v) === 1)) return "typo";
  return "wrong";
}

export { toHiragana };
