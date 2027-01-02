import { POINTS, plain } from "../data/grammar";
import { SPOT } from "../data/spot";
import type { Tok } from "./dict";
import { statusOf, isLingq, KNOWN, IGNORED } from "./words";

// Offline transcript analysis: how much of a lesson is new to you, and which grammar points it uses.

export interface WordStats { words: number; unique: number; newU: number; lingqU: number; knownU: number; newPct: number; freq: [string, number, Tok][] }
export function wordStats(toks: Tok[][]): WordStats {
  const seen = new Map<string, { n: number; t: Tok }>();
  let words = 0;
  for (const line of toks) for (const t of line) {
    if (!t.word) continue;
    words++;
    const x = seen.get(t.key);
    if (x) x.n++; else seen.set(t.key, { n: 1, t });
  }
  let newU = 0, lingqU = 0, knownU = 0;
  const freq: [string, number, Tok][] = [];
  for (const [k, { n, t }] of seen) {
    const s = statusOf(k);
    if (s === 0) { newU++; freq.push([k, n, t]); } else if (isLingq(s)) lingqU++; else if (s === KNOWN) knownU++;
  }
  freq.sort((a, b) => b[1] - a[1]);
  const counted = seen.size - [...seen.keys()].filter(k => statusOf(k) === IGNORED).length;
  return { words, unique: seen.size, newU, lingqU, knownU, newPct: counted ? Math.round((newU / counted) * 100) : 0, freq };
}

// Searchable forms of each grammar point: "〜てしまう・〜ちゃう" -> ["てしまう", "ちゃう"]. Very short forms match too much, so they're skipped.
// iPhones before iOS 16.4 can't read some of these patterns; there, those points are found by name.
const pattern = (s: string) => { try { return new RegExp(s); } catch { return undefined; } };
const WRITTEN = new Map(SPOT.trim().split("\n").map(l => { const i = l.indexOf(" "); return i < 0 ? [l, null] : [l.slice(0, i), pattern(l.slice(i + 1))]; }) as [string, RegExp | null | undefined][]);
const FORMS: { id: string; f: string[]; re?: RegExp | null }[] = POINTS.map(g => ({
  id: g.id,
  f: plain(g.p).replace(/\([^)]*\)|（[^）]*）/g, "").split(/[・/／、,]|\s+vs\s+|\s+/).map(x => x.replace(/[〜～~…]/g, "").trim()).filter(x => x.length >= 2 && /[\u3040-\u30ff]/.test(x) && !/[A-Za-z]/.test(x)),
  re: WRITTEN.get(g.id),
})).filter(g => g.re || (g.re === undefined && g.f.length));

/** Grammar points whose form appears in the text, with the first line each one appears on. */
export function spotGrammar(lines: string[]): { id: string; line: number; n: number }[] {
  const out: { id: string; line: number; n: number }[] = [];
  for (const g of FORMS) {
    let first = -1, n = 0;
    lines.forEach((l, i) => { if (g.re ? g.re.test(l) : g.f.some(f => l.includes(f))) { n++; if (first < 0) first = i; } });
    if (n) out.push({ id: g.id, line: first, n });
  }
  // Longer forms are more telling; show those first.
  return out.sort((a, b) => a.line - b.line);
}
