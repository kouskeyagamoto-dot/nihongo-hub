import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { S, commit, bump, type Card } from "../lib/store";
import { dueCards, lessonFor, otherPointFor, nextDue } from "../lib/study";
import { grade, preview, span, type GradeName, isGhost } from "../lib/srs";
import { check, simil, norm, toHiragana } from "../lib/jp";
import { canListen } from "../lib/voice";
import { sfx } from "../lib/sound";
import { BY_ID, plain } from "../data/grammar";
import { Listen, Mic, Sheet, MineForm, Ring } from "../ui";
import { LessonBody } from "./lesson";
import type { Example } from "../data/content";

type Mode = "type" | "speak" | "mix";
type Res = "" | "right" | "typo" | "wrong";

export function Review({ go }: { go: (t: string) => void }) {
  const [mode, setMode] = useState<Mode>(() => (localStorage.getItem("rv-mode") as Mode) || "type");
  const [queue, setQueue] = useState<string[] | null>(null);
  const [i, setI] = useState(0);
  const [stats, setStats] = useState({ n: 0, ok: 0, best: 0, combo: 0, xp: 0, missed: new Set<string>() });
  const due = dueCards();

  const start = () => { sfx.flip(); setQueue(due.slice(0, 60).map(c => c.id)); setI(0); setStats({ n: 0, ok: 0, best: 0, combo: 0, xp: 0, missed: new Set() }); };
  const pick = (m: Mode) => { setMode(m); localStorage.setItem("rv-mode", m); };

  if (!queue) {
    const nd = nextDue();
    return (
      <div class="page">
        <h1>Review</h1>
        <div class="card hero">
          <Ring v={due.length} max={Math.max(due.length, 1)} size={84} label={<b>{due.length}</b>} />
          <div>
            <h3>{due.length ? `${due.length} due now` : "All caught up"}</h3>
            <p class="muted small">{due.length ? "Grammar and phrase cards. Missed ones come back in this session and again in 10 minutes." : nd ? "Next card in " + span(nd - Date.now()) + "." : "Learn a point to start reviewing."}</p>
          </div>
        </div>
        <div class="seg" role="radiogroup" aria-label="Answer mode">
          {(["type", "speak", "mix"] as Mode[]).map(m => <button role="radio" aria-checked={mode === m} class={mode === m ? "on" : ""} onClick={() => pick(m)}>{m === "type" ? "⌨️ Type" : m === "speak" ? "🎙️ Speak" : "🔀 Mix"}</button>)}
        </div>
        {mode !== "type" && !canListen() && <p class="muted small">This browser has no speech input, so speaking cards fall back to saying it aloud and checking yourself.</p>}
        {due.length ? <button class="btn big" onClick={start}>Start reviews</button> : <button class="btn big ghost" onClick={() => go("learn")}>Learn something new</button>}
      </div>
    );
  }

  if (i >= queue.length) return <Summary stats={stats} onAgain={() => setQueue(null)} go={go} />;
  const card = S.cards[queue[i]];
  if (!card) { setI(i + 1); return null; }
  const asSpeak = mode === "speak" || (mode === "mix" && (i % 3 === 2));

  const done = (g: GradeName, firstRes: Res) => {
    const right = g !== "again";
    commit(s => { s.cards = { ...s.cards, [card.id]: { ...card, srs: grade(card, g), turn: card.turn + 1, upd: Date.now() } }; });
    const combo = right ? stats.combo + 1 : 0;
    const xp = right ? 2 : 1;
    bump({ rev: 1, ok: right ? 1 : 0, xp });
    const missed = new Set(stats.missed);
    const q = [...queue];
    // A missed card comes back a few cards later, at most twice per session; after that FSRS's 10-minute step takes over.
    if (!right && q.filter(x => x === card.id).length < 3) { q.splice(Math.min(q.length, i + 4), 0, card.id); setQueue(q); }
    if (!right) missed.add(card.id);
    setStats({ n: stats.n + 1, ok: stats.ok + (right && firstRes !== "wrong" ? 1 : 0), combo, best: Math.max(stats.best, combo), xp: stats.xp + xp, missed });
    setI(i + 1);
  };

  return (
    <div class="page review">
      <div class="progress-top">
        <button class="x" onClick={() => setQueue(null)} aria-label="End session">✕</button>
        <div class="bar"><i style={{ width: (100 * i / queue.length) + "%" }} /></div>
        <span class={"combo" + (stats.combo >= 3 ? " hot" : "")}>{stats.combo >= 2 ? "🔥" + stats.combo : `${i}/${queue.length}`}</span>
      </div>
      <Question key={card.id + ":" + i} card={card} speak={asSpeak} combo={stats.combo} ghost={stats.missed.has(card.id) || isGhost(card)} onDone={done} />
    </div>
  );
}

function Question({ card, speak, combo, ghost, onDone }: { card: Card; speak: boolean; combo: number; ghost: boolean; onDone: (g: GradeName, r: Res) => void }) {
  const L = card.kind === "g" && card.ref ? lessonFor(card.ref) : null;
  const ex: Example | null = L && L.ex.length ? L.ex[card.turn % L.ex.length] : null;
  const p = card.ref ? BY_ID[card.ref] : null;
  const [val, setVal] = useState("");
  const [res, setRes] = useState<Res>("");
  const [first, setFirst] = useState<Res>("");
  const [nudge, setNudge] = useState("");
  const [heard, setHeard] = useState("");
  const [typed, setTyped] = useState(!speak || !canListen());
  const [sheet, setSheet] = useState<"" | "lesson" | "mine">("");
  const [showKana, setShowKana] = useState(false);
  const inp = useRef<HTMLInputElement>(null);
  const pv = useMemo(() => preview(card), [card]);

  const target = ex ? ex.jp : card.back || (p ? plain(p.p) : "");
  const targetKana = ex ? ex.kana : card.kana || "";

  const verdict = (r: Res) => {
    setRes(r); if (!first) setFirst(r);
    if (r === "wrong") sfx.wrong(); else if (r === "typo") sfx.near(); else sfx.right(combo + 1);
  };
  const submitTyped = () => {
    if (res) return;
    if (ex) {
      const r = check(val, ex.accept);
      if (r === "wrong" && card.ref) {
        const other = otherPointFor(val, card.ref);
        if (other) { setNudge(`${plain(BY_ID[other].p)} (${BY_ID[other].m}) fits a different pattern. This card is ${p?.m}. Try again.`); sfx.nudge(); setVal(""); inp.current?.focus(); return; }
      }
      verdict(r);
    } else {
      const s = Math.max(simil(val, target), targetKana ? simil(val, targetKana) : 0);
      verdict(s >= 0.92 ? "right" : s >= 0.75 ? "typo" : "wrong");
    }
  };
  const onSpoken = (t: string) => {
    setHeard(t);
    const s = Math.max(simil(t, target), targetKana ? simil(t, targetKana) : 0);
    const has = ex ? ex.accept.some(a => norm(t).includes(norm(a))) : false;
    verdict(s >= 0.8 || (has && s >= 0.55) ? "right" : s >= 0.6 || has ? "typo" : "wrong");
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!res || sheet) return;
      if (e.key === "Enter") { e.preventDefault(); onDone(res === "wrong" ? "again" : "good", first); }
      if (res !== "wrong" && e.key === "1") onDone("hard", first);
      if (res !== "wrong" && e.key === "3") onDone("easy", first);
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [res, sheet, first]);

  const romaji = /[a-z]/i.test(val) ? toHiragana(val) : "";

  return (
    <div class={"qcard" + (res ? " " + res : "")}>
      <div class="q-top">
        {p && <span class="chip">{plain(p.p)}</span>}
        {ghost && <span class="chip ghost" title="You missed this recently, so it comes back sooner">👻 again</span>}
        {speak && !typed && <span class="chip">🎙️ say it</span>}
      </div>
      {ex?.scene && <div class="ex-scene">{ex.scene}</div>}
      <p class="q-en">{ex ? ex.en : card.front || p?.m}</p>
      {ex && !speak && <p class="q-hint muted">{p?.m}</p>}

      {ex && (!speak || typed || res) ? (
        <div class="cloze" lang="ja">{ex.pre}<span class={"blank " + res}>{res ? ex.ans : val || "＿＿"}</span>{ex.post}</div>
      ) : speak && ex && !res ? (
        <p class="muted">Say the whole sentence in Japanese using <b lang="ja">{plain(p!.p)}</b>.</p>
      ) : null}

      {!res && (typed ? (
        <form onSubmit={e => { e.preventDefault(); submitTyped(); }}>
          {nudge && <div class="nudge">{nudge}</div>}
          <input ref={inp} class="answer" autoFocus lang="ja" autoComplete="off" autoCapitalize="off" spellcheck={false} placeholder={ex ? "Type the missing part" : "Type it in Japanese"} value={val} onInput={e => setVal((e.target as HTMLInputElement).value)} />
          {romaji && <div class="muted small">→ {romaji}</div>}
          <div class="row">
            <button class="btn" type="submit" disabled={!val.trim()}>Check</button>
            <button class="btn ghost" type="button" onClick={() => verdict("wrong")}>Show answer</button>
          </div>
          {speak && canListen() && <button type="button" class="link" onClick={() => setTyped(false)}>Speak instead</button>}
        </form>
      ) : (
        <div>
          <Mic onResult={onSpoken} />
          <div class="row center"><button class="link" onClick={() => setTyped(true)}>Type instead</button><button class="link" onClick={() => verdict("wrong")}>Show answer</button></div>
        </div>
      ))}

      {res && (
        <div class="after">
          <div class={"verdict " + res}>{res === "right" ? pick(["正解！", "いいね！", "完璧！", "その通り！"]) : res === "typo" ? (heard ? "Close! Check the details below." : "Counted as right, but check the spelling.") : "Not this time. It'll come back soon."}</div>
          {heard && <div class="heard-cmp"><span class="muted small">You said</span><div lang="ja">{heard}</div></div>}
          <div class="full" lang="ja" onClick={() => setShowKana(!showKana)}>{ex ? <>{ex.pre}<b>{ex.ans}</b>{ex.post}</> : target}</div>
          {(showKana || res === "wrong") && targetKana && <div class="ex-kana" lang="ja">{targetKana}</div>}
          <div class="ex-act">
            <Listen text={target} label="Listen" />
            <Listen text={target} slow />
            {card.ref && <button class="chipbtn" onClick={() => setSheet("lesson")}>📖 Lesson</button>}
            <button class="chipbtn" onClick={() => setSheet("mine")}>⛏️ New word?</button>
          </div>
          {res === "wrong" ? (
            <div class="grades">
              <button class="btn again" onClick={() => onDone("again", first)}>Continue <small>{pv.again}</small></button>
              <button class="link" onClick={() => onDone("good", "right")}>I was right (typo / other valid answer)</button>
            </div>
          ) : (
            <div class="grades three">
              <button class="g hard" onClick={() => onDone("hard", first)}>Hard<small>{pv.hard}</small></button>
              <button class="g good" autoFocus onClick={() => onDone("good", first)}>Good<small>{pv.good}</small></button>
              <button class="g easy" onClick={() => onDone("easy", first)}>Easy<small>{pv.easy}</small></button>
            </div>
          )}
        </div>
      )}
      {sheet === "lesson" && card.ref && <Sheet onClose={() => setSheet("")}><LessonBody id={card.ref} /></Sheet>}
      {sheet === "mine" && <Sheet title="Mine a word" onClose={() => setSheet("")}><MineForm src={target} onDone={() => setSheet("")} /></Sheet>}
    </div>
  );
}
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

function Summary({ stats, onAgain, go }: { stats: { n: number; ok: number; best: number; xp: number; missed: Set<string> }; onAgain: () => void; go: (t: string) => void }) {
  useEffect(() => { sfx.done(); }, []);
  const acc = stats.n ? Math.round(100 * stats.ok / stats.n) : 0;
  const nd = nextDue();
  return (
    <div class="page center-page">
      <div class="burst">🎉</div>
      <h1>Session done</h1>
      <div class="stat-row">
        <div><b>{stats.n}</b><span>answers</span></div>
        <div><b>{acc}%</b><span>first try</span></div>
        <div><b>🔥{stats.best}</b><span>best streak</span></div>
        <div><b>+{stats.xp}</b><span>XP</span></div>
      </div>
      {stats.missed.size > 0 && <p class="muted">👻 {stats.missed.size} missed {stats.missed.size === 1 ? "card comes" : "cards come"} back in about 10 minutes.</p>}
      {nd && <p class="muted small">Next card due in {span(Math.max(0, nd - Date.now()))}.</p>}
      <div class="col">
        <button class="btn" onClick={() => go("speak")}>Practise speaking</button>
        <button class="btn ghost" onClick={onAgain}>Back to Review</button>
      </div>
    </div>
  );
}
// Re-export for the tab badge.
export const dueCount = () => dueCards().length;
export { S };
