import a from "./content-n5n4";
import b from "./content-n3";
import c from "./content-kg";
import d from "./content-n2";
import e1 from "./content-n1";
import { BY_ID } from "./grammar";

export interface Example {
  jp: string;        // full sentence
  pre: string;       // text before the blank
  ans: string;       // blank as written
  post: string;      // text after the blank
  accept: string[];  // answers we take (written form and its reading)
  kana: string;      // full reading
  en: string;
}
export interface Lesson { x: string; f: string; ex: Example[] }

export function parseExample(line: string): Example | null {
  const [s, kana, en] = line.split("|").length >= 3 ? splitE(line) : [line, "", ""];
  const m = s.match(/^(.*?)\{([^}|]+)(?:\|([^}]+))?\}(.*)$/);
  if (!m) return null;
  const [, pre, ans, rd, post] = m;
  const accept = [ans];
  if (rd && rd !== ans) accept.push(rd);
  return { jp: pre + ans + post, pre, ans, post, accept, kana: kana || "", en: en || "" };
}
// "sentence{a|b}rest|kana|en": the braces can hold a pipe, so split outside them.
function splitE(line: string): string[] {
  const out: string[] = []; let cur = ""; let depth = 0;
  for (const ch of line) {
    if (ch === "{") depth++;
    if (ch === "}") depth--;
    if (ch === "|" && depth === 0) { out.push(cur); cur = ""; continue; }
    cur += ch;
  }
  out.push(cur);
  return out;
}

export const LESSONS: Record<string, Lesson> = {};
for (const block of (a + b + c + d + e1).split(/\n\s*\n/)) {
  const lines = block.trim().split("\n").map(l => l.trim()).filter(Boolean);
  if (!lines.length || !BY_ID[lines[0]]) continue;
  const L: Lesson = { x: "", f: "", ex: [] };
  for (const l of lines.slice(1)) {
    if (l.startsWith("x: ")) L.x = l.slice(3);
    else if (l.startsWith("f: ")) L.f = l.slice(3);
    else if (l.startsWith("e: ")) { const e = parseExample(l.slice(3)); if (e) L.ex.push(e); }
  }
  LESSONS[lines[0]] = L;
}
