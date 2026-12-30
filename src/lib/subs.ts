// Turns captions and pasted text into lesson lines.
export interface Line { t?: number; e?: number; jp: string; en?: string }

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

/** YouTube's "Show transcript" copy: a timestamp line, then the text (or both on one line). */
function ytTranscript(text: string): Line[] | null {
  const ls = text.replace(/\r/g, "").split("\n").map(l => l.trim()).filter(Boolean);
  const out: Line[] = [];
  let hits = 0;
  for (let i = 0; i < ls.length; i++) {
    const one = ls[i].match(/^(\d{1,2}(?::\d{2}){1,2})\s+(.+)$/);
    if (one && !isNaN(ts(one[1]))) { out.push({ t: ts(one[1]), jp: clean(one[2]) }); hits++; continue; }
    if (!isNaN(ts(ls[i]))) { hits++; const t = ts(ls[i]); if (ls[i + 1] && isNaN(ts(ls[i + 1]))) { out.push({ t, jp: clean(ls[i + 1]) }); i++; } continue; }
    // "2 minutes, 5 seconds" accessibility labels sit next to the timestamps in some copies
    if (/^\d+\s+(seconds?|minutes?|hours?)/i.test(ls[i]) || /^\d+\s*(秒|分)/.test(ls[i])) continue;
    if (out.length) out[out.length - 1].jp += " " + clean(ls[i]);
  }
  if (hits < 2 || hits < ls.length / 4) return null;
  for (let i = 0; i < out.length; i++) out[i].e = out[i + 1]?.t;
  return out.filter(l => l.jp);
}

/** Plain text: one line per sentence. */
export function sentences(text: string): Line[] {
  const out: Line[] = [];
  const END = "。！？!?", CLOSE = "」』）)】";
  for (const para of text.replace(/\r/g, "").split(/\n+/)) {
    const p = para.trim(); if (!p) continue;
    let cur = "";
    for (let i = 0; i < p.length; i++) {
      cur += p[i];
      if (!END.includes(p[i])) continue;
      while (i + 1 < p.length && (END.includes(p[i + 1]) || CLOSE.includes(p[i + 1]))) cur += p[++i];
      // 「…？」と言った stays one sentence.
      if (p[i + 1] === "と" || p[i + 1] === "っ") continue;
      out.push({ jp: cur.trim() }); cur = "";
    }
    if (cur.trim()) out.push({ jp: cur.trim() });
  }
  return out;
}

/** Any of: SRT, VTT, YouTube transcript copy, or plain text. */
export function parseTranscript(text: string): Line[] {
  const t = text.trim();
  if (!t) return [];
  if (/-->/.test(t)) { const c = cues(t); if (c.length) return c; }
  const y = ytTranscript(t);
  if (y && y.length) return y;
  return sentences(t);
}

export const fmtTime = (s = 0) => { const m = Math.floor(s / 60), x = Math.floor(s % 60); return m + ":" + String(x).padStart(2, "0"); };

export function youtubeId(url: string): string | null {
  const u = url.trim();
  const m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})/) || u.match(/^([\w-]{11})$/);
  return m ? m[1] : null;
}
