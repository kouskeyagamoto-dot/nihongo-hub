import { useState } from "preact/hooks";
import { S } from "../lib/store";
import { furigana, readingOf, senses, posLabel, type Tok } from "../lib/dict";
import { statusOf, setStatus, mineWord, KNOWN, IGNORED, isLingq } from "../lib/words";
import { Listen, toast } from "../ui";
import { sfx } from "../lib/sound";

/** A run of tokens; each word is coloured by its status and opens the word card when tapped. */
export function Tokens({ toks, onTap, furi }: { toks: Tok[]; onTap: (t: Tok) => void; furi: "new" | "all" | "off" }) {
  return <>{toks.map(t => {
    if (!t.word) return t.s;
    const st = statusOf(t.key);
    const show = furi === "all" || (furi === "new" && st !== KNOWN && st !== IGNORED);
    const parts = show ? furigana(t) : [[t.s, ""]];
    return (
      <span class={"w s" + (st === IGNORED ? "x" : st)} onClick={(e: Event) => { e.stopPropagation(); onTap(t); }}>
        {parts.map(([a, r]) => (r ? <ruby>{a}<rt>{r}</rt></ruby> : a))}
      </span>
    );
  })}</>;
}

const LABEL: Record<number, string> = { 1: "New", 2: "Recognized", 3: "Familiar", 4: "Learned" };

/** LingQ-style word card: meaning, reading, status 1-4 / known / ignore, save for Anki. */
export function WordCard({ tok, sentence, onClose, onNext }: { tok: Tok; sentence: string; onClose: () => void; onNext?: () => void }) {
  const [busy, setBusy] = useState(false);
  const h = tok.hit, e = h?.e;
  const base = h?.base || tok.s;
  const reading = e ? readingOf(e) : "";
  const gl = e ? senses(e) : [];
  const st = statusOf(tok.key);
  const meaning = gl[0]?.split("; ").slice(0, 2).join("; ") || "";
  const pick = (n: number) => {
    setStatus(tok.key, n, { m: meaning, r: reading });
    if (n === KNOWN) sfx.right(1); else if (n === IGNORED) sfx.tap(); else sfx.flip();
    if (n === KNOWN || n === IGNORED) onClose();
  };
  const save = async () => {
    setBusy(true);
    const msg = await mineWord(tok.key, base, reading, meaning, sentence);
    if (statusOf(tok.key) === 0) setStatus(tok.key, 1, { m: meaning, r: reading });
    setBusy(false); toast(msg); sfx.right(1);
  };
  const saved = Object.values(S.mine).some(x => !x.del && x.w === base);
  return (
    <div class="wcard" role="dialog" onClick={ev => ev.stopPropagation()}>
      <div class="wc-head">
        <div class="wc-word">
          <b lang="ja">{base}</b>
          {reading && reading !== base && <span lang="ja">{reading}</span>}
        </div>
        <Listen text={base} />
        <button class="x" onClick={onClose} aria-label="Close">✕</button>
      </div>
      {h && h.base !== tok.s && <div class="wc-form"><span lang="ja">{tok.s}</span> · {h.why.join(" → ")}</div>}
      {e ? <>
        {posLabel(e) && <div class="wc-pos">{posLabel(e)}</div>}
        <ol class="wc-senses">{gl.slice(0, 3).map(g => <li>{g}</li>)}</ol>
      </> : <p class="muted small">Not in the offline dictionary (often a name or a rare word).</p>}
      <div class="wc-st">
        {[1, 2, 3, 4].map(n => <button class={"st st" + n + (st === n ? " on" : "")} onClick={() => pick(n)} title={LABEL[n]}>{n}</button>)}
        <button class={"st known" + (st === KNOWN ? " on" : "")} onClick={() => pick(KNOWN)} title="Known">✓</button>
        <button class={"st ign" + (st === IGNORED ? " on" : "")} onClick={() => pick(IGNORED)} title="Ignore">🗑</button>
      </div>
      <div class="wc-hint muted small">{st === 0 ? "New word. Pick 1–4 to track it, ✓ if you know it, 🗑 to ignore it." : isLingq(st) ? LABEL[st] + ". Raise the number as it sticks." : st === KNOWN ? "Known." : "Ignored."}</div>
      <div class="row wrap">
        <button class="btn sm" disabled={busy || saved} onClick={save}>{saved ? "Saved for Anki ✓" : "Save for Anki"}</button>
        <a class="btn sm ghost" href={"https://jisho.org/search/" + encodeURIComponent(base)} target="_blank" rel="noopener">Jisho ↗</a>
        {onNext && <button class="btn sm ghost wc-next" onClick={onNext}>Next blue word ›</button>}
      </div>
    </div>
  );
}
