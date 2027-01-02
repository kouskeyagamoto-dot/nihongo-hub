import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { memo } from "preact/compat";
import { S, commit, bump, useStore } from "../lib/store";
import { loadDict, tokenize, type Tok } from "../lib/dict";
import { linesOf, saveLines, replaceLines, mediaOf, metaOf, update, loadLib, startTimer, removeLesson, useLib, attachMedia, type LessonMeta } from "../lib/library";
import { isNative } from "../lib/native";
import { useJobs, startDownload, cancelDownload } from "../lib/downloads";
import { analyzeLesson, LONG, requestsFor, runMT, stopMT, mtProgress } from "../lib/auto";
import { useMT } from "../lib/mt";
import { ROUGH } from "./mt";
import { LineSheet } from "./line";
import { parseTranscript, readText, fmtTime, type Line } from "../lib/subs";
import { markKnown, statusOf, isLingq, undoBulk } from "../lib/words";
import { wordStats, spotGrammar } from "../lib/analyze";
import { tutor, hasAI } from "../lib/ai";
import { BY_ID, plain } from "../data/grammar";
import { say, stopSay, onSay, sayState } from "../lib/voice";
import { sfx } from "../lib/sound";
import { Sheet, toast, Listen } from "../ui";
import { LessonBody } from "./lesson";
import { Tokens, WordCard } from "./words";
import { YouTube, LocalMedia, type Media } from "./media";

type Furi = "new" | "all" | "off";
const jaChars = (s: string) => (s.match(/[\u3040-\u30ff\u3400-\u9fff]/g) || []).length;

const LineRow = memo(function LineRow({ i, line, toks, on, showEn, furi, words: _w, onTap, onPlay, onMore }: {
  i: number; line: Line; toks?: Tok[]; on: boolean; showEn: boolean; furi: Furi; words: unknown; onTap: (t: Tok, i: number) => void; onPlay: (i: number) => void; onMore: (i: number) => void;
}) {
  const [en, setEn] = useState(false);
  return (
    <div class={"ln" + (on ? " on" : "")} data-i={i}>
      <button class="ts" onClick={e => { e.stopPropagation(); onPlay(i); }} aria-label="Play line">{line.t != null ? fmtTime(line.t) : "▶"}</button>
      <div class="ln-b">
        <p class="ln-jp" lang="ja">{toks ? <Tokens toks={toks} furi={furi} onTap={t => onTap(t, i)} /> : line.jp}</p>
        {line.en && (showEn || en) && <p class="ln-en">{line.mt && <i class="rough" title={ROUGH}>rough</i>}{line.en}</p>}
      </div>
      <div class="ln-side">
        {line.en && !showEn && <button class="ln-tr" onClick={e => { e.stopPropagation(); setEn(!en); }} aria-label="Translation">訳</button>}
        <button class="ln-tr" onClick={e => { e.stopPropagation(); onMore(i); }} aria-label="Break down this line">⋯</button>
      </div>
    </div>
  );
});

export function Reader({ id, back }: { id: string; back: () => void }) {
  useStore();
  const [meta, setMeta] = useState<LessonMeta | undefined>(metaOf(id));
  const [lines, setLines] = useState<Line[] | null>(null);
  const [toks, setToks] = useState<Tok[][] | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [media, setMedia] = useState<Media | null>(null);
  const [mErr, setMErr] = useState("");
  const [active, setActive] = useState(-1);
  const [pop, setPop] = useState<{ t: Tok; i: number } | null>(null);
  const [panel, setPanel] = useState<"" | "info" | "tutor" | "finish" | "view">("");
  const [loop, setLoop] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [auto, setAuto] = useState(false); // reading text lessons aloud, line after line
  const [more, setMore] = useState(-1);     // line open in the breakdown sheet
  const [tip, setTip] = useState(!localStorage.getItem("tip-reader"));
  const libNow = useLib();
  const st = S.settings;
  const furi = st.readFuri as Furi;

  const activeRef = useRef(-1), seen = useRef(-1), touched = useRef(0), loopRef = useRef(false), autoRef = useRef(false), linesRef = useRef<Line[]>([]);
  loopRef.current = loop; autoRef.current = auto; activeRef.current = active;

  // Load lesson, media and dictionary.
  useEffect(() => {
    let dead = false;
    (async () => {
      await loadLib(); const m = metaOf(id); if (dead) return;
      if (!m) { toast("That lesson is gone."); back(); return; }
      setMeta(m); update(id, { opened: Date.now() });
      const ls = await linesOf(id); if (dead) return;
      linesRef.current = ls; setLines(ls); seen.current = (m.readTo || 0) - 1;
      setActive(m.pos ?? -1);
      if (m.media) { const b = await mediaOf(id); if (!dead) { if (b) setBlob(b); else if (m.kind === "media") setMErr("The saved file is missing on this device."); } }
      if (m.pos) setTimeout(() => document.querySelector(`[data-i="${m.pos}"]`)?.scrollIntoView({ block: "center" }), 50);
    })();
    return () => { dead = true; };
  }, [id]);
  const jpKey = useMemo(() => lines?.map(l => l.jp).join("\n"), [lines]); // a new translation alone doesn't need the words split again
  useEffect(() => {
    if (!lines) return;
    let dead = false;
    (async () => {
      await loadDict();
      const out: Tok[][] = [];
      for (let i = 0; i < lines.length; i++) { out.push(tokenize(lines[i].jp)); if (i % 40 === 39) { await new Promise(r => setTimeout(r)); if (dead) return; } }
      if (dead) return;
      setToks(out);
      const ws = wordStats(out);
      update(id, { newPct: ws.newPct, words: ws.words });
    })().catch(e => toast("Dictionary didn't load: " + e.message));
    return () => { dead = true; };
  }, [jpKey]);

  // A download that finished while you're here: switch to the offline copy, and pick up its subtitles.
  const jobs = useJobs(), job = jobs.get(id);
  const libMeta = libNow.find(l => l.id === id);
  useEffect(() => {
    if (!libMeta) return;
    if (libMeta.media && !blob) mediaOf(id).then(b => { if (b) { setMeta(metaOf(id)); setBlob(b); } });
    if (lines && !lines.length && libMeta.n) linesOf(id).then(ls => { linesRef.current = ls; setLines(ls); setMeta(metaOf(id)); });
    if (libMeta.dl !== meta?.dl || libMeta.title !== meta?.title) setMeta(metaOf(id));
  }, [libMeta?.media?.name, libMeta?.n, libMeta?.dl, libMeta?.title]);
  const attach = async (f?: File) => { if (!f) return; await attachMedia(id, f, f.name); setMeta(metaOf(id)); setBlob(f); sfx.done(); toast("Saved with the lesson. It now plays offline."); };

  // A translation that finished in the background (queued while offline) shows up without reopening the lesson.
  const trAt = libMeta?.trAt, trSeen = useRef(metaOf(id)?.trAt);
  useEffect(() => { if (trAt && lines && trAt !== trSeen.current) { trSeen.current = trAt; linesOf(id).then(ls => { linesRef.current = ls; setLines(ls); setMeta(metaOf(id)); }); } }, [trAt, !lines]);

  // Reading/listening time, and words read when you leave.
  useEffect(() => startTimer(() => !!media?.playing() || sayState === "speaking"), [media]);
  const commitRead = (to = seen.current) => {
    const m = metaOf(id), ls = linesRef.current;
    if (!m || !ls.length) return;
    const from = m.readTo || 0, end = Math.min(ls.length, to + 1);
    if (end > from) {
      let w = 0, c = 0;
      for (let i = from; i < end; i++) { c += jaChars(ls[i].jp); w += tokCount(ls[i].jp); }
      bump({ read: w, chars: c });
      update(id, { readTo: end });
    }
  };
  const tokCache = useRef(new Map<string, number>());
  const tokCount = (s: string) => { let n = tokCache.current.get(s); if (n == null) { n = tokenize(s).filter(t => t.word).length; tokCache.current.set(s, n); } return n; };
  useEffect(() => () => { commitRead(); update(id, { pos: Math.max(0, activeRef.current) }); stopSay(); }, []);

  // Lines you've scrolled past count as read.
  useEffect(() => {
    if (!lines) return;
    const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { const i = +(e.target as HTMLElement).dataset.i!; if (i > seen.current) seen.current = i; } }, { threshold: 0.9 });
    document.querySelectorAll(".ln").forEach(el => io.observe(el));
    const poke = () => { touched.current = Date.now(); };
    addEventListener("touchmove", poke, { passive: true }); addEventListener("wheel", poke, { passive: true });
    return () => { io.disconnect(); removeEventListener("touchmove", poke); removeEventListener("wheel", poke); };
  }, [lines, toks]);

  const timed = !!lines?.some(l => l.t != null);
  const startOf = (i: number) => linesRef.current[i]?.t;
  const endOf = (i: number) => { const ls = linesRef.current; return ls[i]?.e ?? ls.slice(i + 1).find(l => l.t != null)?.t; };
  const lineAt = (t: number) => { const ls = linesRef.current; let lo = 0, hi = ls.length - 1, ans = -1; while (lo <= hi) { const mid = (lo + hi) >> 1; if ((ls[mid].t ?? 0) <= t + 0.15) { ans = mid; lo = mid + 1; } else hi = mid - 1; } return ans; };
  const follow = (i: number) => { if (st.readFollow && Date.now() - touched.current > 3500) document.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" }); };

  // Keep the highlighted line in step with the video.
  useEffect(() => {
    if (!media || !timed) return;
    const iv = setInterval(() => {
      const t = media.time();
      const a = activeRef.current;
      if (loopRef.current && a >= 0 && media.playing()) { const e = endOf(a), s = startOf(a); if (e != null && s != null && t >= e - 0.05) { media.seek(s); return; } }
      const i = lineAt(t);
      if (i !== a && i >= 0) { setActive(i); if (i > seen.current) seen.current = i; follow(i); }
    }, 200);
    return () => clearInterval(iv);
  }, [media, timed]);

  // Reading text lessons aloud, one line after another.
  const gap = useRef<number | undefined>(undefined);
  useEffect(() => {
    const off = onSay((s, failed) => {
      if (s !== "idle" || !autoRef.current) return;
      if (failed) { setAuto(false); toast("No Japanese voice started. See Settings → Voice."); return; }
      const n = activeRef.current + 1;
      if (n < linesRef.current.length) { clearTimeout(gap.current); gap.current = window.setTimeout(() => { if (autoRef.current) speakLine(n); }, 350); } else setAuto(false);
    });
    return () => { off(); clearTimeout(gap.current); };
  }, []);
  const speakLine = (i: number) => { clearTimeout(gap.current); setActive(i); if (i > seen.current) seen.current = i; follow(i); say(linesRef.current[i].jp); };

  const play = (i: number) => {
    sfx.tap();
    if (media && startOf(i) != null) { setActive(i); media.seek(startOf(i)!); media.play(); return; }
    setAuto(false); speakLine(i);
  };
  const onTap = (t: Tok, i: number) => {
    if (st.readPause && media?.playing()) media.pause();
    if (autoRef.current) { setAuto(false); stopSay(); }
    sfx.tap(); setPop({ t, i });
  };
  /** The next word still blue after the one that's open, across lines. */
  const nextNew = (t: Tok, i: number): { t: Tok; i: number } | null => {
    if (!toks) return null;
    let j = toks[i]?.indexOf(t) ?? -1;
    for (let li = i; li < toks.length; li++, j = -1) {
      const row = toks[li];
      for (let k = j + 1; k < row.length; k++) { const x = row[k]; if (x.word && x.key !== t.key && statusOf(x.key) === 0) return { t: x, i: li }; }
    }
    return null;
  };
  const goNext = () => {
    if (!pop) return;
    const n = nextNew(pop.t, pop.i);
    if (!n) { toast("No more blue words in this lesson."); setPop(null); return; }
    sfx.tap(); setPop(n);
    document.querySelector(`[data-i="${n.i}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  const onMedia = (m: Media) => {
    setMedia(m); m.rate(speed);
    const mt = metaOf(id);
    if (mt?.kind === "yt" && m.title && /^YouTube video/.test(mt.title)) setTimeout(() => { const t = m.title!(); if (t) { update(id, { title: t }); setMeta(metaOf(id)); } }, 1500);
  };
  const cycleSpeed = () => { const r = [0.5, 0.75, 1, 1.25]; const n = r[(r.indexOf(speed) + 1) % r.length]; setSpeed(n); media?.rate(n); sfx.tap(); };
  const step = (d: number) => { const n = Math.max(0, Math.min((lines?.length || 1) - 1, (active < 0 ? 0 : active) + d)); play(n); };

  if (!meta || !lines) return <div class="page"><p class="muted">Loading…</p></div>;
  const ws = toks ? wordStats(toks) : null;

  return (
    <div class="reader page" onClick={() => setPop(null)}>
      <div class="rd-top">
        <button class="x" onClick={back} aria-label="Back">‹</button>
        <b class="rd-title" lang="ja">{meta.title}</b>
        <button class="x" onClick={e => { e.stopPropagation(); setPanel("view"); }} aria-label="View options">Aa</button>
        <button class="x" onClick={e => { e.stopPropagation(); setPanel("info"); }} aria-label="Lesson overview">ⓘ</button>
        <button class="x" onClick={e => { e.stopPropagation(); setPanel("tutor"); }} aria-label="AI tutor">💬</button>
      </div>

      {(meta.kind === "yt" || meta.kind === "media") && (
        <div class="rd-media">
          {blob && meta.media ? <LocalMedia key={meta.media.name} blob={blob} type={meta.media.type} start={startOf(Math.max(0, meta.pos || 0))} onReady={onMedia} />
            : meta.kind === "yt" && meta.yt && <YouTube id={meta.yt} start={startOf(Math.max(0, meta.pos || 0))} onReady={onMedia} onError={setMErr} />}
          {mErr && !blob && <p class="bad small">{!navigator.onLine && meta.kind === "yt" ? "You're offline, so the video can't play. The transcript, dictionary and Read aloud still work." : mErr}</p>}
          {meta.kind === "yt" && meta.yt && !blob && (
            <div class="offbar" onClick={e => e.stopPropagation()}>
              {isNative ? (job ? <>
                <span>⬇ {job.pct != null ? Math.round(job.pct) + "%" : "Starting…"}</span>
                <div class="mini"><i style={{ width: (job.pct || 0) + "%" }} /></div>
                <button class="link" onClick={() => cancelDownload(id)}>Cancel</button>
              </> : <>
                {meta.dl === "failed" && <span class="bad">{meta.dlErr || "The download failed."}</span>}
                <button class="chipbtn" onClick={() => { sfx.tap(); startDownload(id, "https://www.youtube.com/watch?v=" + meta.yt); }}>{meta.dl === "failed" ? "↻ Retry download" : "⬇ Save offline"}</button>
              </>) : (
                <label class="chipbtn filebtn">📎 Have the video file? Attach it to play offline<input type="file" accept="video/*,audio/*" onChange={e => attach((e.target as HTMLInputElement).files?.[0])} /></label>
              )}
            </div>
          )}
        </div>
      )}

      <div class="rd-ctrl" onClick={e => e.stopPropagation()}>
        {timed && media ? <>
          <button class="chipbtn" onClick={() => step(-1)} aria-label="Previous line">⏮</button>
          <button class="chipbtn" onClick={() => (media.playing() ? media.pause() : media.play())}>⏯</button>
          <button class="chipbtn" onClick={() => step(1)} aria-label="Next line">⏭</button>
          <button class={"chipbtn" + (loop ? " on" : "")} onClick={() => { setLoop(!loop); sfx.tap(); }}>🔁 Line</button>
          <button class="chipbtn" onClick={cycleSpeed}>{speed}×</button>
        </> : <>
          <button class={"chipbtn" + (auto ? " on" : "")} onClick={() => { if (auto) { setAuto(false); stopSay(); } else { setAuto(true); speakLine(Math.max(0, active)); } }}>{auto ? "⏸ Stop" : "▶ Read aloud"}</button>
          {!timed && meta.kind !== "text" && meta.kind !== "story" && !mErr && <span class="muted small">No timestamps, so lines won't follow the video.</span>}
        </>}
        {ws && <span class="rd-new" title="New words in this lesson">{ws.newPct}% new</span>}
      </div>

      {tip && lines.length > 0 && (
        <div class="tipcard" onClick={e => e.stopPropagation()}>
          <b>How this works</b>
          <ul>
            <li>Tap a <span class="w s0">blue word</span> to look it up. Pick 1–4 while you're learning it, ✓ when you know it.</li>
            <li>Tap {timed ? "a timestamp" : "▶"} to hear a line. ⋯ breaks a line down word by word, with grammar and shadowing.</li>
            <li>When you finish, blue words you skipped can become known in one tap (and you can undo it).</li>
          </ul>
          <button class="btn sm" onClick={() => { localStorage.setItem("tip-reader", "1"); setTip(false); }}>Got it</button>
        </div>
      )}

      {!lines.length && <AddTranscript id={id} onDone={ls => { linesRef.current = ls; setLines(ls); }} />}

      <div class="rd-lines" style={{ fontSize: st.readSize + "rem" }}>
        {lines.map((l, i) => <LineRow i={i} line={l} toks={toks?.[i]} on={i === active} showEn={st.readEn} furi={furi} words={S.words} onTap={onTap} onPlay={play} onMore={i => { sfx.tap(); setMore(i); }} />)}
      </div>

      {lines.length > 0 && (
        <div class="rd-end" onClick={e => e.stopPropagation()}>
          {meta.done && <p class="muted small center">You finished this lesson. Read it again any time.</p>}
          <button class="btn big" onClick={() => { commitRead(lines.length - 1); setPanel("finish"); }}>Finish lesson</button>
        </div>
      )}

      {more >= 0 && toks?.[more] && <LineSheet line={lines[more]} toks={toks[more]} all={lines} index={more} onClose={() => setMore(-1)} onTap={t => setPop({ t, i: more })}
        onEn={async (en, mt) => { const ls = lines.map((l, k) => (k === more ? { ...l, en, mt: mt || undefined } : l)); linesRef.current = ls; setLines(ls); await saveLines(id, ls); }} />}
      {pop && <WordCard tok={pop.t} sentence={lines[pop.i]?.jp || ""} onClose={() => setPop(null)} onNext={nextNew(pop.t, pop.i) ? goNext : undefined} />}
      {panel === "view" && <ViewSheet onClose={() => setPanel("")} />}
      {panel === "finish" && toks && <FinishSheet id={id} toks={toks} onClose={() => setPanel("")} back={back} />}
      {panel === "info" && <InfoSheet meta={meta} lines={lines} toks={toks} onClose={() => setPanel("")} jump={i => { setPanel(""); setActive(i); setTimeout(() => document.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 80); }}
        onLines={ls => { linesRef.current = ls; setLines(ls); }} onTap={t => setPop({ t, i: Math.max(0, lines.findIndex(l => l.jp.includes(t.s))) })} back={back} refresh={() => setMeta({ ...metaOf(id)! })} />}
      {panel === "tutor" && <TutorSheet meta={meta} lines={lines} onClose={() => setPanel("")} />}
    </div>
  );
}

function ViewSheet({ onClose }: { onClose: () => void }) {
  useStore();
  const st = S.settings;
  const set = <K extends keyof typeof st>(k: K, v: (typeof st)[K]) => commit(s => { s.settings = { ...s.settings, [k]: v }; });
  return (
    <Sheet title="Reading view" onClose={onClose}>
      <div class="settings">
        <label>Furigana
          <div class="seg">{(["new", "all", "off"] as const).map(f => <button class={st.readFuri === f ? "on" : ""} onClick={() => set("readFuri", f)}>{f === "new" ? "Words I don't know" : f === "all" ? "All" : "Off"}</button>)}</div>
        </label>
        <label>Text size
          <input type="range" min="0.9" max="1.8" step="0.05" value={st.readSize} onInput={e => set("readSize", +(e.target as HTMLInputElement).value)} />
        </label>
        <label class="switch"><input type="checkbox" checked={st.readEn} onChange={e => set("readEn", (e.target as HTMLInputElement).checked)} /> Show translations under every line</label>
        <label class="switch"><input type="checkbox" checked={st.readFollow} onChange={e => set("readFollow", (e.target as HTMLInputElement).checked)} /> Scroll along with the video</label>
        <label class="switch"><input type="checkbox" checked={st.readPause} onChange={e => set("readPause", (e.target as HTMLInputElement).checked)} /> Pause the video when I tap a word</label>
      </div>
      <p class="muted small">Colours: <span class="w s0">blue</span> new, <span class="w s1">yellow</span> learning (fades as you raise it 1→4), plain = known.</p>
    </Sheet>
  );
}

function FinishSheet({ id, toks, onClose, back }: { id: string; toks: Tok[][]; onClose: () => void; back: () => void }) {
  const ws = wordStats(toks);
  const keys = ws.freq.map(f => f[0]);
  const lq = useMemo(() => { const s = new Set<string>(); toks.forEach(l => l.forEach(t => { if (t.word && isLingq(statusOf(t.key))) s.add(t.key); })); return s.size; }, []);
  const finish = (mark: boolean) => {
    const n = mark ? markKnown(keys) : 0;
    const first = !metaOf(id)?.done;
    update(id, { done: true });
    if (first) bump({ xp: 10 });
    sfx.done();
    if (mark && n) toast(`Lesson done. ${n} words moved to known.`, { label: "Undo", fn: () => toast(`Put ${undoBulk()} words back.`) });
    else toast("Lesson done.");
    onClose(); back();
  };
  return (
    <Sheet title="Finish lesson" onClose={onClose}>
      <div class="stat-row three">
        <div><b>{ws.words}</b><span>words read</span></div>
        <div><b>{lq}</b><span>LingQs here</span></div>
        <div><b class="blue">{ws.newU}</b><span>still blue</span></div>
      </div>
      {ws.newU > 0 ? <>
        <p>You didn't look up <b>{ws.newU}</b> blue words. If you understood them, mark them known so your count stays accurate.</p>
        <div class="chips">{ws.freq.slice(0, 24).map(([k, , t]) => <span class="chip" lang="ja">{t.hit?.base || k}</span>)}{ws.freq.length > 24 && <span class="chip">+{ws.freq.length - 24}</span>}</div>
        <div class="col">
          <button class="btn" onClick={() => finish(true)}>Mark {ws.newU} as known and finish</button>
          <button class="btn ghost" onClick={() => finish(false)}>Finish, keep them blue</button>
        </div>
      </> : <div class="col"><button class="btn" onClick={() => finish(false)}>Finish</button></div>}
    </Sheet>
  );
}

function AddTranscript({ id, onDone }: { id: string; onDone: (ls: Line[]) => void }) {
  const [txt, setTxt] = useState("");
  const save = async () => { const ls = parseTranscript(txt); if (!ls.length) { toast("Nothing to add."); return; } onDone(await replaceLines(id, ls)); sfx.right(1); toast(`Added ${ls.length} lines.`); };
  const file = async (f?: File) => { if (f) setTxt(await readText(f)); };
  return (
    <div class="card" onClick={e => e.stopPropagation()}>
      <b>Add the transcript</b>
      <p class="muted small">Paste the video's Japanese transcript (on YouTube on a computer: open the description under the video → Show transcript, then select and copy), or load a .srt, .vtt or .ass subtitle file.</p>
      <textarea class="paste" rows={6} lang="ja" value={txt} onInput={e => setTxt((e.target as HTMLTextAreaElement).value)} placeholder="0:00 こんにちは…" />
      <div class="row"><label class="btn sm ghost filebtn">Load file<input type="file" accept=".srt,.vtt,.txt,.ass" onChange={e => file((e.target as HTMLInputElement).files?.[0])} /></label><button class="btn sm" disabled={!txt.trim()} onClick={save}>Add</button></div>
    </div>
  );
}

function InfoSheet({ meta, lines, toks, onClose, jump, onLines, onTap, back, refresh }: {
  meta: LessonMeta; lines: Line[]; toks: Tok[][] | null; onClose: () => void; jump: (i: number) => void; onLines: (ls: Line[]) => void; onTap: (t: Tok) => void; back: () => void; refresh: () => void;
}) {
  useStore();
  const [busy, setBusy] = useState(""), [gp, setGp] = useState(""), [edit, setEdit] = useState(false), [title, setTitle] = useState(meta.title);
  const mt = useMT(), prog = mtProgress.get(meta.id), blank = lines.filter(l => !l.en).length;
  const ws = toks ? wordStats(toks) : null;
  const spotted = useMemo(() => spotGrammar(lines.map(l => l.jp)), [lines]);
  const ai = meta.analysis;
  const grammar = useMemo(() => {
    const m = new Map<string, { id: string; line: number; ai?: boolean }>();
    for (const g of ai?.grammar || []) if (BY_ID[g.id] && !m.has(g.id)) m.set(g.id, { ...g, ai: true });
    for (const g of spotted) if (!m.has(g.id)) m.set(g.id, g);
    return [...m.values()].sort((a, b) => a.line - b.line);
  }, [spotted, ai]);
  const run = async (sure = false) => {
    if (!sure && meta.n > LONG) { toast(`${meta.n} lines is about ${requestsFor(meta.n)} Claude requests on your key.`, { label: "Translate anyway", fn: () => run(true) }); return; }
    if (!navigator.onLine) { update(meta.id, { pendingAI: true }); refresh(); toast("You're offline. It'll translate by itself once you're back online."); return; }
    setBusy("Starting…");
    try {
      const ls = await analyzeLesson(meta.id, (d, n) => setBusy(`Translated ${d} of ${n} lines…`));
      onLines(ls); refresh(); sfx.done(); toast("Analysis ready.");
    } catch (e: any) { toast(e.message || String(e)); }
    setBusy("");
  };
  const del = async () => { if (!confirm("Delete this lesson and its saved media from this device?")) return; await removeLesson(meta.id); onClose(); back(); };
  return (
    <Sheet title="Lesson overview" onClose={onClose}>
      {edit ? <div class="row"><input value={title} onInput={e => setTitle((e.target as HTMLInputElement).value)} lang="ja" /><button class="btn sm" onClick={() => { update(meta.id, { title: title.trim() || meta.title }); refresh(); setEdit(false); }}>Save</button></div>
        : <h3 lang="ja" onClick={() => meta.kind !== "story" && setEdit(true)}>{meta.title} {meta.kind !== "story" && <span class="muted small">✎</span>}</h3>}
      <div class="chips">{(ai?.level || meta.level) && <span class="chip">{ai?.level || meta.level}</span>}<span class="chip">{lines.length} lines</span>{meta.media && <span class="chip">{(meta.media.size / 1048576).toFixed(1)} MB saved offline</span>}</div>
      {ai?.summary && <p>{ai.summary}</p>}
      {ws && <div class="stat-row">
        <div><b>{ws.words}</b><span>words</span></div><div><b>{ws.unique}</b><span>unique</span></div>
        <div><b class="blue">{ws.newPct}%</b><span>new to you</span></div><div><b class="lq">{ws.lingqU}</b><span>LingQs</span></div>
      </div>}

      {hasAI() ? (
        <button class="btn ghost" disabled={!!busy || !!meta.pendingAI} onClick={() => run()}>{busy || (meta.pendingAI ? "Waiting for internet to translate…" : ai ? "Analyze again with Claude" : lines.some(l => l.mt) ? "Better translation and key grammar (Claude)" : meta.hasEn ? "Summary and key grammar (Claude)" : "Translate every line and analyze (Claude)")}</button>
      ) : <p class="tip">Add your Claude key in Settings to get a natural translation of every line, a summary and a difficulty level. The word stats and grammar below work offline.</p>}
      {blank > 0 && (mt.ready
        ? prog || meta.pendingMT ? <div class="offbar"><span class="small">Translating offline{prog ? ` ${prog.done}/${prog.total}` : "…"}</span><div class="mini"><i style={{ width: (prog ? prog.done / Math.max(1, prog.total) : 0) * 100 + "%" }} /></div><button class="link" onClick={() => { stopMT(meta.id); refresh(); }}>Stop</button></div>
          : <button class="btn ghost" onClick={() => { sfx.tap(); update(meta.id, { pendingMT: true }); refresh(); runMT(); }}>Translate {blank === lines.length ? "every line" : blank + " lines"} offline (rough)</button>
        : <p class="muted small">No internet or key? <a href="#settings">Download the offline translator</a> for a rough translation made on this device.</p>)}
      {lines.some(l => l.mt) && <p class="muted small">{ROUGH}</p>}

      {ws && ws.freq.length > 0 && <>
        <h3>Most frequent new words</h3>
        <div class="chips">{ws.freq.slice(0, 30).map(([k, n, t]) => <button class="chipbtn w s0" lang="ja" onClick={() => onTap(t)}>{t.hit?.base || k} <small>×{n}</small></button>)}</div>
      </>}
      {ai?.vocab?.length ? <>
        <h3>Key vocabulary</h3>
        <div class="list">{ai.vocab.map(v => <div class="li"><span lang="ja"><b>{v.w}</b> <small>{v.r}</small></span><small>{v.m}</small></div>)}</div>
      </> : null}
      <h3>Grammar in this lesson</h3>
      {grammar.length ? <div class="list">{grammar.slice(0, 30).map(g => (
        <div class="li">
          <button class="link" onClick={() => setGp(g.id)} lang="ja">{plain(BY_ID[g.id].p)}</button>
          <small>{BY_ID[g.id].m}</small>
          <button class="chipbtn" onClick={() => jump(g.line)}>line {g.line + 1}</button>
        </div>
      ))}</div> : <p class="muted small">No grammar points from your course spotted.</p>}
      {!ai && grammar.length > 0 && <p class="muted small">Found by matching patterns, so a few may be false hits.</p>}

      {meta.kind !== "story" && <details><summary>Replace transcript</summary><AddTranscript id={meta.id} onDone={ls => { onLines(ls); refresh(); onClose(); }} /></details>}
      {meta.kind !== "story" && <button class="link bad" onClick={del}>Delete lesson</button>}
      {gp && <Sheet title="Grammar" onClose={() => setGp("")}><LessonBody id={gp} /></Sheet>}
    </Sheet>
  );
}

const SUGGEST = [
  "Make three simple sentences with words I'm learning from this lesson",
  "Explain the main grammar in this lesson",
  "Quiz me on this lesson, one question at a time",
  "この話を簡単な日本語でまとめて",
];
function TutorSheet({ meta, lines, onClose }: { meta: LessonMeta; lines: Line[]; onClose: () => void }) {
  useStore();
  const [hist, setHist] = useState<{ who: "me" | "them"; text: string; en?: string; toks?: Tok[] }[]>([]);
  const [txt, setTxt] = useState(""), [busy, setBusy] = useState(false), [pop, setPop] = useState<Tok | null>(null), [showEn, setShowEn] = useState<number | null>(null);
  const learning = useMemo(() => {
    const s = new Set<string>();
    for (const l of lines) for (const t of tokenize(l.jp)) if (t.word && isLingq(statusOf(t.key))) s.add(t.key);
    return [...s];
  }, [lines]);
  const send = async (q: string) => {
    if (!q.trim() || busy) return;
    const h = [...hist, { who: "me" as const, text: q.trim() }];
    setHist(h); setTxt(""); setBusy(true); sfx.tap();
    try {
      const r = await tutor({ title: meta.title, text: lines.map(l => l.jp).join("\n") }, learning, h.map(x => ({ who: x.who, text: x.text })));
      await loadDict();
      setHist([...h, { who: "them", text: r.reply, en: r.en, toks: tokenize(r.reply) }]); sfx.flip();
    } catch (e: any) { toast(e.message || String(e)); setHist(hist); setTxt(q); }
    setBusy(false);
  };
  return (
    <Sheet title="AI tutor" onClose={onClose}>
      {!hasAI() ? <p class="tip">The tutor uses Claude. Add your Claude key in Settings to chat about this lesson.</p> : <>
        <div class="chat" onClick={() => setPop(null)}>
          {!hist.length && <p class="muted small">Ask about anything in this lesson. Words in the tutor's replies are tappable, just like in the reader.</p>}
          {hist.map((m, i) => (
            <div class={"bub " + m.who} onClick={() => m.who === "them" && m.en && setShowEn(showEn === i ? null : i)}>
              <div lang="ja">{m.toks ? <Tokens toks={m.toks} furi={S.settings.readFuri} onTap={setPop} /> : m.text}</div>
              {m.who === "them" && showEn === i && m.en && <div class="ln-en">{m.en}</div>}
              {m.who === "them" && /[\u3040-\u30ff]/.test(m.text) && <div class="bub-act"><Listen text={m.text} />{m.en && <span class="muted small">tap for English</span>}</div>}
            </div>
          ))}
          {busy && <div class="bub them"><span class="typing"><i /><i /><i /></span></div>}
        </div>
        {!hist.length && <div class="chips">{SUGGEST.map(s => <button class="chipbtn" onClick={() => send(s)}>{s}</button>)}</div>}
        <div class="row"><input value={txt} lang="ja" placeholder="Ask in Japanese or English…" onInput={e => setTxt((e.target as HTMLInputElement).value)} onKeyDown={e => e.key === "Enter" && !e.isComposing && send(txt)} /><button class="btn sm" disabled={busy || !txt.trim()} onClick={() => send(txt)}>Send</button></div>
        {pop && <WordCard tok={pop} sentence={hist.find(h => h.toks?.includes(pop))?.text || ""} onClose={() => setPop(null)} />}
      </>}
    </Sheet>
  );
}
