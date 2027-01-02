import { useMemo, useState } from "preact/hooks";
import { SLANG, TONES, PLACES, PER_WEEK, weekWords, monday, type Slang } from "../data/slang";
import { useNet, type Headline } from "../lib/net";
import { addLesson, useLib } from "../lib/library";
import { mineWord } from "../lib/words";
import { bump, useStore } from "../lib/store";
import { Listen, Sheet, toast } from "../ui";
import { sfx } from "../lib/sound";

const day = (d: Date | string) => new Date(typeof d === "string" ? d + "T12:00:00" : d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const mix = <T,>(a: T[]) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

/** Device voices read 映える the standard way, so it's spelled out. */
const aloud = (s: string) => s.replace(/映え/g, "ばえ");

/** Net Japanese: six slang words a week, this week's headlines from Japanese sites, and where to read more. */
export function Net({ go }: { go: (t: string) => void }) {
  useStore();
  const [back, setBack] = useState(0);
  const mon = monday(back), words = weekWords(mon);
  const [open, setOpen] = useState<Slang | null>(null);
  const [quiz, setQuiz] = useState<Slang[] | null>(null);
  const [all, setAll] = useState(false);
  const [q, setQ] = useState("");
  const net = useNet(), lib = useLib();
  const wk = net?.weeks[0];
  const found = q.trim() ? SLANG.filter(s => (s.w + s.r + s.m).toLowerCase().includes(q.trim().toLowerCase())) : SLANG;

  const toReader = async (w: string, items: Headline[]) => {
    const title = `ネットの見出し（${w}）`;
    const have = lib.find(l => l.title === title);
    const id = have ? have.id : await addLesson({ kind: "text", title }, items.map(i => ({ jp: i.t })));
    go("read/" + id);
  };

  return (
    <div class="page">
      <h1>Net Japanese</h1>
      <p class="muted">Slang and internet culture, new every Monday.</p>

      <div class="net-h"><h3>{back ? "Words from " : "This week's words, from "}{day(mon)}</h3>
        <span><button class="link" onClick={() => { sfx.tap(); setBack(back + 1); }} disabled={back >= SLANG.length / PER_WEEK - 1} aria-label="Earlier week">‹</button>
          <button class="link" onClick={() => { sfx.tap(); setBack(back - 1); }} disabled={!back} aria-label="Later week">›</button></span></div>
      <div class="net-words">{words.map(s => <Word s={s} onOpen={setOpen} />)}</div>
      <div class="net-act">
        <button class="btn" onClick={() => { sfx.flip(); setQuiz(words); }}>Practise these {words.length}</button>
        <button class="btn ghost" onClick={() => { sfx.tap(); setAll(true); }}>All {SLANG.length} words</button>
      </div>

      <div class="net-h"><h3>In the Japanese news</h3>{wk && <small class="muted">week of {day(wk.w)}</small>}</div>
      {net === undefined && <p class="muted small">Loading…</p>}
      {net === null && <p class="muted small">Connect to the internet once to get this week's headlines. After that they stay on this device.</p>}
      {wk && <>
        <div class="net-news">{wk.items.map(i => <News i={i} />)}</div>
        <button class="btn ghost" onClick={() => toReader(wk.w, wk.items)}>📖 Read the headlines word by word</button>
        <p class="muted small">Links open the original site. To study an article, copy its text, then go to Read → Import → Paste.</p>
        {net!.weeks.length > 1 && <details class="net-old"><summary>Earlier weeks</summary>{net!.weeks.slice(1).map(w => <><p class="muted small">Week of {day(w.w)}</p><div class="net-news">{w.items.map(i => <News i={i} />)}</div></>)}</details>}
      </>}

      <div class="net-h"><h3>Good places to read</h3></div>
      <div class="net-news">{PLACES.map(p => (
        <a class="news" href={p.url} target="_blank" rel="noopener noreferrer"><b lang="ja">{p.name}</b><small>{p.x}</small><span class="chips"><span class="chip">from {p.lv}</span></span></a>
      ))}</div>

      {open && <Sheet onClose={() => setOpen(null)}><WordBody s={open} /></Sheet>}
      {quiz && <Sheet title="Practise" onClose={() => setQuiz(null)}><Quiz words={quiz} onDone={() => setQuiz(null)} /></Sheet>}
      {all && !open && <Sheet title="All words" onClose={() => setAll(false)}>
        <input class="answer" placeholder="Search in Japanese or English" value={q} onInput={e => setQ((e.target as HTMLInputElement).value)} />
        <div class="net-words">{found.map(s => <Word s={s} onOpen={setOpen} />)}</div>{!found.length && <p class="muted center">Nothing matches.</p>}
      </Sheet>}
    </div>
  );
}

const Tone = ({ s }: { s: Slang }) => <span class={"chip" + (s.tone === "any" ? " ok" : s.tone === "care" ? " warn" : " blue")}>{TONES[s.tone]}</span>;
const Word = ({ s, onOpen }: { s: Slang; onOpen: (s: Slang) => void }) => (
  <button class="nword" onClick={() => { sfx.tap(); onOpen(s); }}><b lang="ja">{s.w}</b><small>{s.m}</small><Tone s={s} /></button>
);
const News = ({ i }: { i: Headline }) => (
  <a class="news" href={i.u} target="_blank" rel="noopener noreferrer"><b lang="ja">{i.t}</b><small lang="ja">{i.s} · {day(i.d)}</small></a>
);

function WordBody({ s }: { s: Slang }) {
  const e = s.ex[0], word = s.w.replace(/^〇〇/, "");
  return (
    <div class="lesson">
      <Tone s={s} />
      <h2 class="jp big">{s.w}</h2>
      <p class="muted" lang="ja">{s.r}</p>
      <p class="mean">{s.m}</p>
      <p>{s.x}</p>
      {s.ex.map(x => (
        <div class="ex"><div class="ex-jp" lang="ja">{x.pre}<b>{x.w}</b>{x.post}</div><div class="ex-kana" lang="ja">{x.kana}</div><div class="ex-en">{x.en}</div>
          <div class="ex-act"><Listen text={aloud(x.jp)} /><Listen text={aloud(x.jp)} slow /></div></div>
      ))}
      <p class="small">{s.link ? <a href={s.link.url} target="_blank" rel="noopener noreferrer">Read more: {s.link.name} ↗</a>
        : s.link === undefined && <a href={"https://www.weblio.jp/content/" + encodeURIComponent(word)} target="_blank" rel="noopener noreferrer">Look it up on Weblio ↗</a>}</p>
      <button class="btn ghost" onClick={async () => { toast(await mineWord(word, word, s.r.replace(/^〜/, ""), s.m, e.jp)); sfx.right(1); }}>⛏️ Save for Anki</button>
    </div>
  );
}

/** One question per word: what it means in a sentence, or which word fits the English. */
function Quiz({ words, onDone }: { words: Slang[]; onDone: () => void }) {
  const qs = useMemo(() => mix(words).map((s, i) => {
    const byMeaning = i % 2 === 0, e = s.ex[Math.floor(Math.random() * s.ex.length)];
    const show = (x: Slang) => (byMeaning ? x.m : x.w);
    return { s, e, byMeaning, opts: mix([s, ...mix(SLANG.filter(x => x !== s && show(x) !== show(s))).slice(0, 3)]).map(x => ({ x, t: show(x) })) };
  }), [words]);
  const [k, setK] = useState(0), [pick, setPick] = useState<Slang | null>(null), [ok, setOk] = useState(0);
  if (k >= qs.length) return (
    <div class="quiz"><h2>{ok} of {qs.length}</h2><p class="muted">{ok === qs.length ? "全問正解！" : "Look over the ones you missed, then try again."}</p><button class="btn" onClick={onDone}>Done</button></div>
  );
  const { s, e, byMeaning, opts } = qs[k];
  const choose = (x: Slang) => { if (pick) return; setPick(x); if (x === s) { setOk(ok + 1); sfx.right(k + 1); bump({ xp: 2 }); } else sfx.wrong(); };
  return (
    <div class="quiz">
      <div class="muted small">{k + 1} of {qs.length}</div>
      {byMeaning ? <><div class="cloze" lang="ja">{e.pre}<b>{e.w}</b>{e.post}</div><p class="muted">What does the highlighted part mean?</p></>
        : <><p class="q-en">{e.en}</p><p class="muted">Which word would you use?</p></>}
      <div class="opts">{opts.map(o => <button class={"opt" + (pick ? (o.x === s ? " right" : o.x === pick ? " wrong" : "") : "")} onClick={() => choose(o.x)} lang={byMeaning ? "en" : "ja"}>{o.t}</button>)}</div>
      {pick && <><div class="ex"><div class="ex-jp" lang="ja">{e.pre}<b>{e.w}</b>{e.post}</div><div class="ex-kana" lang="ja">{e.kana}</div><div class="ex-en">{e.en}</div><div class="ex-act"><Listen text={aloud(e.jp)} /></div></div>
        <button class="btn" onClick={() => { setPick(null); setK(k + 1); sfx.flip(); }}>{k + 1 < qs.length ? "Next" : "Finish"}</button></>}
    </div>
  );
}
