import { useEffect, useRef, useState } from "preact/hooks";
import { SCENES, SCENE_BY_ID, type Scene } from "../data/scenes";
import { S, commit, bump, uid, useStore } from "../lib/store";
import { say, canListen } from "../lib/voice";
import { simil, norm } from "../lib/jp";
import { sfx } from "../lib/sound";
import { hasAI, roleplay, type RpTurn } from "../lib/ai";
import { Listen, Mic, Stars, toast, Sheet, MineForm } from "../ui";
import { LESSONS } from "../data/content";

type Tab = "scenes" | "shadow";

export function Speak() {
  useStore();
  const [tab, setTab] = useState<Tab>("scenes");
  const [scene, setScene] = useState<{ id: string; free: boolean } | null>(null);
  if (scene) return scene.free ? <FreeChat scene={SCENE_BY_ID[scene.id]} onExit={() => setScene(null)} /> : <ScenePlay scene={SCENE_BY_ID[scene.id]} onExit={() => setScene(null)} />;
  return (
    <div class="page">
      <h1>Speak</h1>
      <div class="seg">
        <button class={tab === "scenes" ? "on" : ""} onClick={() => setTab("scenes")}>🎭 Role-play</button>
        <button class={tab === "shadow" ? "on" : ""} onClick={() => setTab("shadow")}>🪞 Shadowing</button>
      </div>
      {tab === "scenes" ? <>
        <p class="muted small">Scripted scenes work offline: you get a cue in English, answer out loud, and see a natural way to say it. {hasAI() ? "Free mode lets Claude play the other person and correct you." : "Add an Anthropic key in Settings to unlock free conversation."}</p>
        <div class="scenes">
          {SCENES.map(s => (
            <div class="scene">
              <div class="scene-ic">{s.icon}</div>
              <div class="scene-t"><b>{s.title}</b><small>{s.where} · {s.level}</small><Stars n={S.stars[s.id] || 0} /></div>
              <div class="scene-b">
                <button class="btn sm" onClick={() => { sfx.tap(); setScene({ id: s.id, free: false }); }}>Play</button>
                {hasAI() && <button class="btn sm ghost" onClick={() => setScene({ id: s.id, free: true })}>Free</button>}
              </div>
            </div>
          ))}
        </div>
      </> : <Shadowing />}
    </div>
  );
}

interface Line { who: "me" | "them"; jp: string; kana?: string; en?: string; fix?: string; why?: string; ok?: boolean }

function Bubble({ l }: { l: Line }) {
  const [open, setOpen] = useState(false);
  return (
    <div class={"bub " + l.who + (l.ok === false ? " miss" : l.ok ? " hit" : "")} onClick={() => setOpen(!open)}>
      <div lang="ja">{l.jp}</div>
      {l.who === "them" && <div class="bub-act"><Listen text={l.jp} />{open && l.kana && <span class="small" lang="ja">{l.kana}</span>}</div>}
      {(open || l.who === "me") && l.en && <div class="small muted">{l.en}</div>}
      {l.fix && <div class="fix"><span class="small">More natural:</span> <span lang="ja">{l.fix}</span>{l.why && <div class="small muted">{l.why}</div>}<Listen text={l.fix} /></div>}
    </div>
  );
}

function ScenePlay({ scene, onExit }: { scene: Scene; onExit: () => void }) {
  const [k, setK] = useState(-1);
  const [lines, setLines] = useState<Line[]>([]);
  const [misses, setMisses] = useState(0);
  const [helped, setHelped] = useState(false);
  const [tries, setTries] = useState(0);
  const [val, setVal] = useState("");
  const [ended, setEnded] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => end.current?.scrollIntoView({ behavior: "smooth", block: "end" }), [lines, k]);

  const step = scene.steps[k];
  const begin = () => { const s = scene.steps[0]; say(s.them); setLines([{ who: "them", jp: s.them, kana: s.kana, en: s.en }]); setK(0); };

  const answer = (said: string) => {
    if (!said.trim() || !step) return;
    const best = Math.max(...step.say.map(x => simil(said, x)));
    const hasKey = step.keys.some(key => norm(said).includes(norm(key)));
    const ok = best >= 0.6 || (hasKey && best >= 0.3);
    if (!ok && tries === 0) {
      sfx.wrong(); setTries(1);
      setLines(l => [...l, { who: "me", jp: said, ok: false, en: "Not quite: try once more, or tap Help." }]);
      return;
    }
    if (ok) sfx.right(k + 1); else sfx.near();
    const missed = !ok || tries > 0 || helped;
    if (missed) setMisses(m => m + 1);
    const mine: Line = { who: "me", jp: said, ok, fix: best >= 0.9 ? undefined : step.say[0] };
    const nk = k + 1; const nxt = scene.steps[nk];
    setTries(0); setHelped(false); setVal("");
    if (nxt) { say(nxt.them); setLines(l => [...l, mine, { who: "them", jp: nxt.them, kana: nxt.kana, en: nxt.en }]); setK(nk); }
    else { const all = [...lines, mine]; setLines(all); finish(misses + (missed ? 1 : 0), all); }
  };
  const finish = (m: number, all: Line[]) => {
    const stars = m === 0 ? 3 : m <= 1 ? 2 : 1;
    setEnded(true); sfx.done();
    [0, 1, 2].slice(0, stars).forEach(i => setTimeout(() => sfx.star(i), 700 + i * 260));
    commit(s => {
      s.stars = { ...s.stars, [scene.id]: Math.max(s.stars[scene.id] || 0, stars) };
      s.talks = [{ id: uid(), at: Date.now(), kind: "scene" as const, title: scene.title, score: stars, lines: all.map(l => ({ who: l.who, jp: l.jp, fix: l.fix })) }, ...s.talks].slice(0, 300);
    });
    bump({ speak: 1, xp: 5 * stars });
  };

  return (
    <div class="page chat-page">
      <div class="chat-head"><button class="x" onClick={onExit} aria-label="Back">←</button><div><b>{scene.icon} {scene.title}</b><small>{scene.where}</small></div></div>
      <div class="chat">
        {k < 0 && <div class="card soft center"><p>{scene.where}. Answer out loud, or type if you're somewhere quiet.</p><button class="btn" onClick={begin}>Start scene</button></div>}
        {lines.map(l => <Bubble l={l} />)}
        {ended && <div class="card center done-card"><Stars n={S.stars[scene.id] || 0} /><p>{misses === 0 ? "Perfect run!" : misses === 1 ? "Nice, one slip." : "Good practice. Try again for 3 stars."}</p><div class="row center"><button class="btn" onClick={() => { setK(-1); setLines([]); setMisses(0); setEnded(false); }}>Again</button><button class="btn ghost" onClick={onExit}>Done</button></div></div>}
        <div ref={end} />
      </div>
      {step && !ended && (
        <div class="composer">
          <div class="cue">💬 {step.cue}</div>
          {helped && <div class="help" lang="ja">{step.say[0]} <Listen text={step.say[0]} /></div>}
          <Mic onResult={answer} />
          <form class="row" onSubmit={e => { e.preventDefault(); answer(val); }}>
            <input lang="ja" placeholder="…or type it" value={val} onInput={e => setVal((e.target as HTMLInputElement).value)} />
            <button class="btn sm" disabled={!val.trim()}>Send</button>
            {!helped && <button type="button" class="btn sm ghost" onClick={() => { setHelped(true); say(step.say[0]); }}>Help</button>}
          </form>
        </div>
      )}
    </div>
  );
}

function FreeChat({ scene, onExit }: { scene: Scene; onExit: () => void }) {
  const [lines, setLines] = useState<Line[]>([]);
  const [busy, setBusy] = useState(false);
  const [val, setVal] = useState("");
  const [done, setDone] = useState(false);
  const [mine, setMine] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => end.current?.scrollIntoView({ behavior: "smooth", block: "end" }), [lines, busy]);
  const level = ["n1", "n2", "n3"].find(l => Object.keys(S.learned).some(id => id.startsWith(l + "-")))?.toUpperCase() || "N4";

  const send = async (said: string) => {
    if (busy) return;
    const hist = said ? [...lines, { who: "me" as const, jp: said }] : lines;
    setLines(hist); setVal(""); setBusy(true);
    try {
      const r: RpTurn = await roleplay(scene.role, level, hist.map(l => ({ who: l.who, jp: l.jp })));
      const fixed = hist.map((l, i) => (i === hist.length - 1 && l.who === "me" ? { ...l, ok: r.ok, fix: r.ok ? undefined : r.fix, why: r.why } : l));
      if (said) { if (r.ok) sfx.right(1); else sfx.nudge(); }
      setLines([...fixed, { who: "them", jp: r.reply, kana: r.kana, en: r.en }]);
      toastSay(r.reply);
      if (r.done) { setDone(true); save([...fixed, { who: "them", jp: r.reply }]); }
    } catch (e) { toast((e as Error).message); setLines(lines); setVal(said); } // nothing you said is lost
    setBusy(false);
  };
  // The reply arrives after the tap, so iOS may block auto-play; the bubble's play button always works.
  const toastSay = (t: string) => { try { say(t); } catch { /* user can tap play */ } };
  const save = (ls: Line[]) => {
    const mineLines = ls.filter(l => l.who === "me"); const good = mineLines.filter(l => l.ok).length;
    const score = mineLines.length ? Math.round(100 * good / mineLines.length) : 0;
    commit(s => { s.talks = [{ id: uid(), at: Date.now(), kind: "ai" as const, title: scene.title + " (free)", score, lines: ls.map(l => ({ who: l.who, jp: l.jp, fix: l.fix })) }, ...s.talks].slice(0, 300); });
    bump({ speak: 1, xp: 10 + good * 2 }); sfx.done();
  };

  return (
    <div class="page chat-page">
      <div class="chat-head"><button class="x" onClick={() => { if (lines.length > 2 && !done) save(lines); onExit(); }} aria-label="Back">←</button><div><b>{scene.icon} {scene.title}</b><small>Free conversation with Claude</small></div></div>
      <div class="chat">
        {!lines.length && !busy && <div class="card soft center"><p>Claude plays the other person. Speak naturally; anything that sounds off gets a gentle fix.</p><button class="btn" onClick={() => send("")}>Start</button></div>}
        {lines.map(l => <Bubble l={l} />)}
        {busy && <div class="bub them typing"><i /><i /><i /></div>}
        {done && <div class="card center done-card"><p>Scene finished. Saved to your speaking log.</p><div class="row center"><button class="btn ghost" onClick={() => setMine(true)}>⛏️ Save a word</button><button class="btn" onClick={onExit}>Done</button></div></div>}
        <div ref={end} />
      </div>
      {lines.length > 0 && !done && (
        <div class="composer">
          <Mic onResult={t => send(t)} disabled={busy} />
          <form class="row" onSubmit={e => { e.preventDefault(); if (val.trim()) send(val.trim()); }}>
            <input lang="ja" placeholder="…or type it" value={val} onInput={e => setVal((e.target as HTMLInputElement).value)} />
            <button class="btn sm" disabled={busy || !val.trim()}>Send</button>
          </form>
        </div>
      )}
      {mine && <Sheet title="Mine a word" onClose={() => setMine(false)}><MineForm src={scene.title} onDone={() => setMine(false)} /></Sheet>}
    </div>
  );
}

const mean = (a: number[]) => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
/** Listen, then repeat. Uses example sentences from points you've learned. */
function Shadowing() {
  const pool = () => {
    const ids = Object.keys(S.learned).filter(id => LESSONS[id]);
    const src = ids.length >= 3 ? ids : Object.keys(LESSONS).slice(0, 12);
    const all = src.flatMap(id => LESSONS[id].ex);
    return all.sort(() => Math.random() - 0.5).slice(0, 8);
  };
  const [set, setSet] = useState(pool);
  const [k, setK] = useState(0);
  const [scores, setScores] = useState<(number | null)[]>([]); // null: said aloud without the microphone
  const [heard, setHeard] = useState("");
  const e = set[k];
  if (!e) {
    const sc = scores.filter(x => x != null);
    return <div class="card center"><h3>Shadowing done</h3>{sc.length ? <><p class="big-num">{mean(sc)}%</p><p class="muted">Average match across {sc.length} sentence{sc.length > 1 ? "s" : ""}.</p></> : <p class="muted">{scores.length} sentences said aloud.</p>}<button class="btn" onClick={() => { setSet(pool()); setK(0); setScores([]); setHeard(""); }}>New set</button></div>;
  }
  const got = (t: string) => {
    setHeard(t);
    const s = Math.round(100 * Math.max(simil(t, e.jp), simil(t, e.kana)));
    setScores(sc => [...sc, s]);
    if (s >= 80) sfx.right(scores.length + 1); else if (s >= 55) sfx.near(); else sfx.wrong();
  };
  /** On to the next sentence. The session is counted once, when you leave the last one, so retries don't add up. */
  const next = (all: (number | null)[]) => {
    setScores(all); setHeard(""); setK(k + 1);
    if (k < set.length - 1) { sfx.flip(); return; }
    const sc = all.filter(x => x != null);
    sfx.done(); bump({ speak: 1, xp: 8 });
    commit(s => { s.talks = [{ id: uid(), at: Date.now(), kind: "shadow" as const, title: sc.length ? "Shadowing" : "Shadowing (no mic)", score: sc.length ? mean(sc) : -1 }, ...s.talks].slice(0, 300); });
  };
  const last = scores.length > k ? scores[k] : null;
  return (
    <div class="card shadow">
      <div class="muted small">{k + 1} / {set.length}</div>
      <div class="full" lang="ja">{e.jp}</div>
      <div class="ex-kana" lang="ja">{e.kana}</div>
      <div class="muted small">{e.en}</div>
      <div class="ex-act center"><Listen text={e.jp} label="Listen" /><Listen text={e.jp} slow label="Slow" /></div>
      {last === null ? <>
        {canListen() ? <Mic onResult={got} /> : <p class="muted small center">No speech input here, so listen, repeat out loud, and move on when it feels right.</p>}
        <div class="row center"><button class={"btn sm" + (canListen() ? " ghost" : "")} onClick={() => next([...scores, null])}>I said it, next</button></div>
      </> : (
        <div class="center">
          <div class={"score " + (last >= 80 ? "right" : last >= 55 ? "typo" : "wrong")}>{last}%</div>
          <div class="small muted" lang="ja">「{heard}」</div>
          <div class="row center"><button class="btn ghost sm" onClick={() => { setScores(sc => sc.slice(0, -1)); setHeard(""); }}>Retry</button><button class="btn sm" onClick={() => next(scores)}>Next</button></div>
        </div>
      )}
    </div>
  );
}
