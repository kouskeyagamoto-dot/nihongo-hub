// Turns captions and pasted text into lesson lines.
/** `mt` marks a translation made by the offline translator: rough, and labelled that way wherever it's shown. */
export interface Line { t?: number; e?: number; jp: string; en?: string; mt?: boolean }

const ts = (s: string): number => {
  // 01:02:03,456 · 02:03.456 · 2:03 · 1:02:03
  const m = s.trim().replace(",", ".").match(/^(?:(\d+):)?(\d{1,2}):(\d{2})(?:\.(\d+))?$/);
  if (!m) return NaN;
  return (+(m[1] || 0)) * 3600 + +m[2] * 60 + +m[3] + (m[4] ? +("0." + m[4]) : 0);
};
const clean = (s: string) => s
  .replace(/<[^>]+>/g, "")            // VTT/HTML tags
  .replace(/\{\\[^}]*\}/g, "")         // ASS overrides
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/\s+/g, " ").trim();

/** SRT or WebVTT cues. */
function cues(text: string): Line[] {
  const out: Line[] = [];
  for (const block of text.replace(/\r/g, "").split(/\n\s*\n/)) {
    const ls = block.split("\n");
    const k = ls.findIndex(l => l.includes("-->"));
    if (k < 0) continue;
    const [a, b] = ls[k].split("-->");
    const t = ts(a), e = ts(b.trim().split(/\s/)[0]);
    const jp = clean(ls.slice(k + 1).join(" "));
    if (!jp || isNaN(t)) continue;
    // Auto-generated captions repeat the previous line while scrolling; keep only what's new.
    const prev = out[out.length - 1];
    if (prev && jp === prev.jp) { prev.e = e; continue; }
    if (prev && jp.startsWith(prev.jp) && t - (prev.t || 0) < 8) { const rest = jp.slice(prev.jp.length).trim(); if (rest) out.push({ t, e, jp: rest }); prev.e = t; continue; }
    out.push({ t, e, jp });
  }
  return out;
}

/** ASS/SSA subtitles: the "Dialogue:" lines, with the columns in the order the file says. */
function assCues(text: string): Line[] {
  let cols = ["layer", "start", "end", "style", "name", "marginl", "marginr", "marginv", "effect", "text"], events = false;
  const out: Line[] = [];
  for (const l of text.replace(/\r/g, "").split("\n")) {
    if (/^\s*\[/.test(l)) { events = /^\s*\[events\]/i.test(l); continue; }
    const f = events && l.match(/^Format:\s*(.+)$/i);
    if (f) { cols = f[1].split(",").map(c => c.trim().toLowerCase()); continue; }
    const d = l.match(/^Dialogue:\s*(.+)$/i);
    if (!d) continue;
    const p = d[1].split(","), at = (c: string) => p[cols.indexOf(c)] || "";
    const t = ts(at("start")), e = ts(at("end")), raw = p.slice(cols.indexOf("text")).join(",");
    if (isNaN(t) || /\{[^}]*\\p[1-9]/.test(raw)) continue; // \p draws shapes, not words
    const jp = clean(raw.replace(/\\[Nnh]/g, " "));
    if (jp) out.push({ t, e, jp });
  }
  // Files often list signs and songs after the talking, and repeat a line once per effect layer.
  out.sort((a, b) => a.t! - b.t!);
  return out.filter((l, i) => !out.slice(Math.max(0, i - 4), i).some(x => x.jp === l.jp && x.t === l.t));
}

// "5 seconds" or "1 分 5 秒" beside a timestamp is its spoken label. It only counts as one when it says the same time.
const UNIT: [RegExp, number][] = [[/(\d+)\s*(?:hours?|時間)/i, 3600], [/(\d+)\s*(?:minutes?|分)/i, 60], [/(\d+)\s*(?:seconds?|秒)/i, 1]];
const isLabel = (s: string, t: number) => /^(?:\d+\s*(?:hours?|minutes?|seconds?|時間|分|秒)[,、\s]*)+$/i.test(s) && UNIT.reduce((a, [re, n]) => a + +(s.match(re)?.[1] || 0) * n, 0) === t;

/** YouTube's "Show transcript" copy: a timestamp line, then the text (or both on one line). */
function ytTranscript(text: string): Line[] | null {
  const ls = text.replace(/\r/g, "").split("\n").map(l => l.trim()).filter(Boolean);
  const out: Line[] = [];
  let hits = 0;
  for (let i = 0; i < ls.length; i++) {
    const one = ls[i].match(/^(\d{1,2}(?::\d{2}){1,2})\s+(.+)$/);
    if (one && !isNaN(ts(one[1]))) { out.push({ t: ts(one[1]), jp: clean(one[2]) }); hits++; continue; }
    if (!isNaN(ts(ls[i]))) {
      hits++; const t = ts(ls[i]);
      if (ls[i + 1] && isLabel(ls[i + 1], t)) i++;
      if (ls[i + 1] && isNaN(ts(ls[i + 1]))) { out.push({ t, jp: clean(ls[i + 1]) }); i++; }
      continue;
    }
    if (out.length) out[out.length - 1].jp += " " + clean(ls[i]);
  }
  if (hits < 2 || hits < ls.length / 4) return null;
  for (let i = 0; i < out.length; i++) out[i].e = out[i + 1]?.t;
  return out.filter(l => l.jp);
}

const END = /[。！？!?]/, CLOSE = "」』）)】";
/** One sentence per piece. A quote stays whole (「行く？」と聞いた。), unless that makes a piece too long to study. */
export function pieces(s: string): string[] {
  const out: string[] = []; let cur = "", depth = 0;
  const cs = [...s.replace(/\s+/g, " ").trim()];
  const cut = () => { if (cur.trim()) out.push(cur.trim()); cur = ""; };
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i], next = cs[i + 1] || "";
    cur += c;
    if ("「『（(【".includes(c)) depth++;
    const close = CLOSE.includes(c);
    if (close && depth) depth--;
    if (!(END.test(c) || (close && END.test(cs[i - 1] || "")))) continue;
    if (END.test(next) || CLOSE.includes(next)) continue;
    if (depth) { if (cur.length > 90) cut(); continue; }
    if (close && /[ぁ-ゖ、]/.test(next)) continue;
    // 行こう！と思った is one sentence; 行こう。とても is two.
    if (/^(と|って)(思|言|い[うっわい]|聞|叫|考|感|書|答|尋|頼|笑|話|伝|つぶや|呟)/.test(cs.slice(i + 1, i + 6).join(""))) continue;
    cut();
  }
  cut();
  return out;
}

/** Plain text: one line per sentence. */
export const sentences = (text: string): Line[] => text.split(/[\r\n]+/).flatMap(pieces).map(jp => ({ jp }));

/** Any of: SRT, VTT, ASS, YouTube transcript copy, or plain text. */
export function parseTranscript(text: string): Line[] {
  const t = text.replace(/^\uFEFF/, "").trim();
  if (!t) return [];
  if (/^Dialogue:/im.test(t)) { const c = assCues(t); if (c.length) return c; }
  if (/-->/.test(t)) { const c = cues(t); if (c.length) return c; }
  const y = ytTranscript(t);
  if (y && y.length) return y;
  return sentences(t);
}

/** Read a text file in whatever encoding it was saved in. Older Japanese subtitle files are often Shift_JIS, or UTF-16 from Windows. */
export async function readText(f: Blob): Promise<string> {
  const b = new Uint8Array(await f.arrayBuffer());
  const as = (enc: string, fatal = false) => new TextDecoder(enc, { fatal }).decode(b);
  if (b[0] === 0xff && b[1] === 0xfe) return as("utf-16le");
  if (b[0] === 0xfe && b[1] === 0xff) return as("utf-16be");
  for (const enc of ["utf-8", "shift_jis", "euc-jp"]) try { return as(enc, true); } catch { /* not this one */ }
  return as("utf-8");
}

export const fmtTime = (s = 0) => { const m = Math.floor(s / 60), x = Math.floor(s % 60); return m + ":" + String(x).padStart(2, "0"); };

export function youtubeId(url: string): string | null {
  const u = url.trim();
  const m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})/) || u.match(/^([\w-]{11})$/);
  return m ? m[1] : null;
}
