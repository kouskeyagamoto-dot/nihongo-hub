import { useMemo, useState } from "preact/hooks";
import { useStore, bump } from "../lib/store";
import { readingIn, senses, posLabel, type Tok } from "../lib/dict";
import { statusOf, KNOWN, IGNORED, isLingq } from "../lib/words";
import { spotGrammar } from "../lib/analyze";
import { translateLine, hasAI } from "../lib/ai";
import { translateOffline, useMT } from "../lib/mt";
import { ROUGH } from "./mt";
import { simil } from "../lib/jp";
import { BY_ID, plain } from "../data/grammar";
import type { Line } from "../lib/subs";
import { sfx } from "../lib/sound";
import { Sheet, Listen, Mic, toast } from "../ui";
import { Tokens } from "./words";
import { LessonBody } from "./lesson";

const dot = (s: number) => (s === 0 ? "new" : isLingq(s) ? "lq" : s === KNOWN ? "known" : s === IGNORED ? "ign" : "");

/** Everything about one line, offline first: words with meanings, grammar, then translation and shadowing. */
export function LineSheet({ line, toks, all, index, onTap, onEn, onClose }: {
  line: Line; toks: Tok[]; all: Line[]; index: number; onTap: (t: Tok) => void; onEn: (en: string, mt?: boolean) => void; onClose: () => void;
}) {
  useStore();
  const [busy, setBusy] = useState(false), [gp, setGp] = useState(""), [said, setSaid] = useState(""), [score, setScore] = useState<number | null>(null);
  const words = useMemo(() => { const seen = new Set<string>(); return toks.filter(t => t.word && !seen.has(t.key) && seen.add(t.key)); }, [toks]);
  const grammar = useMemo(() => spotGrammar([line.jp]), [line.jp]);
  const mt = useMT();
  const rough = async () => {
    setBusy(true);
    try { const [en] = await translateOffline([line.jp]); if (en) { onEn(en, true); sfx.flip(); } else toast("There's nothing to translate in this line."); }
    catch (e: any) { toast(e.message || String(e)); }
    setBusy(false);
  };
  const tr = async () => {
    if (!navigator.onLine) { toast("Translation needs internet. The word breakdown works offline."); return; }
    setBusy(true);
    try { onEn(await translateLine(line.jp, all.slice(Math.max(0, index - 2), index).map(l => l.jp), all.slice(index + 1, index + 3).map(l => l.jp))); sfx.flip(); }
    catch (e: any) { toast(e.message || String(e)); }
    setBusy(false);
  };
  const heard = (t: string) => {
    setSaid(t);
    const s = Math.round(100 * simil(t, line.jp));
    setScore(s); bump({ speak: 0, xp: s >= 80 ? 2 : 1 });
    if (s >= 85) sfx.right(2); else if (s >= 60) sfx.near(); else sfx.wrong();
  };
  return (
    <Sheet title="Line breakdown" onClose={onClose}>
      <p class="lb-jp" lang="ja"><Tokens toks={toks} furi="all" onTap={onTap} /></p>
      <div class="row wrap"><Listen text={line.jp} label="Play" /><Listen text={line.jp} slow label="Slow" /></div>
      {line.en && <p class="lb-en">{line.en}</p>}
      {line.en && line.mt && <p class="muted small">{ROUGH}</p>}
      {(!line.en || line.mt) && <div class="row wrap">
        {!line.en && mt.ready && <button class="btn sm ghost" disabled={busy} onClick={rough}>{busy ? "Translating…" : "Translate offline (rough)"}</button>}
        {hasAI() && <button class="btn sm ghost" disabled={busy} onClick={tr}>{busy ? "Translating…" : line.mt ? "Better translation (Claude)" : "Translate this line (Claude)"}</button>}
      </div>}
      {!line.en && !mt.ready && !hasAI() && <p class="muted small">No translation saved. The breakdown below works without one. You can also <a href="#settings">download the offline translator</a>.</p>}

      <h3>Words</h3>
      <div class="list">
        {words.map(t => {
          const e = t.hit?.e, st = statusOf(t.key);
          return (
            <button class="li lb-w" onClick={() => onTap(t)}>
              <span class={"sdot " + dot(st)} />
              <span class="lb-word" lang="ja"><b>{t.hit?.base || t.s}</b>{t.hit && readingIn(t.hit) !== t.hit.base && <small>{readingIn(t.hit)}</small>}</span>
              <span class="lb-mean">
                {e ? senses(e)[0].split("; ").slice(0, 2).join("; ") : "not in dictionary"}
                {t.hit && t.hit.base !== t.s && <small> · {t.s}: {t.hit.why.join(" → ")}</small>}
                {e && <small class="muted"> · {posLabel(e).split(" · ")[0]}</small>}
              </span>
            </button>
          );
        })}
      </div>

      {grammar.length > 0 && <>
        <h3>Grammar</h3>
        <div class="chips">{grammar.map(g => <button class="chipbtn" lang="ja" onClick={() => setGp(g.id)}>{plain(BY_ID[g.id].p)} <small>{BY_ID[g.id].m}</small></button>)}</div>
      </>}

      <h3>Shadow it</h3>
      <p class="muted small">Play the line, then say it the same way.</p>
      <Mic onResult={heard} />
      {score != null && <div class="center"><div class={"score " + (score >= 85 ? "right" : score >= 60 ? "typo" : "wrong")}>{score}%</div><p class="muted small" lang="ja">「{said}」</p></div>}
      {gp && <Sheet title="Grammar" onClose={() => setGp("")}><LessonBody id={gp} /></Sheet>}
    </Sheet>
  );
}
