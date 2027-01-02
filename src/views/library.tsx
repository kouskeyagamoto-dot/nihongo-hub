import { useEffect, useMemo, useState } from "preact/hooks";
import { S, SEC, useStore, commit } from "../lib/store";
import { useLib, addLesson, storageUse, update, type LessonMeta, type Kind } from "../lib/library";
import { parseTranscript, readText, youtubeId, sentences } from "../lib/subs";
import { counts, importWaniKani, statusOf, setStatus, KNOWN, IGNORED, isLingq } from "../lib/words";
import { loadDict, lookupAt, readingOf, senses } from "../lib/dict";
import { hasAI } from "../lib/ai";
import { runQueue, runMT, mtProgress } from "../lib/auto";
import { useMT } from "../lib/mt";
import { TranslateSheet } from "./mt";
import { sfx } from "../lib/sound";
import { isNative, clipboardText } from "../lib/native";
import { startDownload, useJobs } from "../lib/downloads";
import { Sheet, toast } from "../ui";
import { weekWords } from "../data/slang";

const FILTERS = [["all", "All"], ["yt", "Videos"], ["media", "Files"], ["text", "Text"]] as const;
const icon = (m: LessonMeta) => (m.kind === "story" ? "📗" : m.kind === "text" ? "📄" : m.media?.type === "audio" ? "🎧" : "🎬");
export const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const installed = () => isNative || matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true;

// Chrome/Android/desktop offer a real install prompt; keep it for the setup card.
let installEvt: any = null;
addEventListener("beforeinstallprompt", (e: Event) => { e.preventDefault(); installEvt = e; });

export interface Prefill { u?: string; t?: string; title?: string }

export function Library({ open, prefill }: { open: (id: string) => void; prefill?: Prefill }) {
  useStore();
  const lib = useLib();
  const [f, setF] = useState<string>("all");
  const [imp, setImp] = useState<Prefill | null>(prefill || null);
  const [words, setWords] = useState<"" | "lq" | "known">("");
  const [use, setUse] = useState(""), [tr, setTr] = useState(false);
  useEffect(() => { storageUse().then(setUse); }, [lib.length]);
  useEffect(() => { if (prefill) setImp(prefill); }, [prefill]);
  const c = counts();
  const jobs = useJobs();
  const shown = lib.filter(l => f === "all" || l.kind === f || (f === "text" && l.kind === "story"))
    .sort((a, b) => (b.opened || b.created) - (a.opened || a.created));
  const last = lib.filter(l => l.opened && !l.done).sort((a, b) => b.opened! - a.opened!)[0];

  return (
    <div class="page">
      <div class="today-head">
        <h1>Read & watch</h1>
        <button class="btn sm" onClick={() => { sfx.tap(); setImp({}); }}>＋ Import</button>
      </div>
      <Setup lib={lib} onImport={() => setImp({})} open={open} />
      <div class="stat-row three">
        <button class="stat linkstat" onClick={() => setWords("known")}><b>{c.known.toLocaleString()}</b><span>known words ›</span></button>
        <button class="stat linkstat" onClick={() => setWords("lq")}><b class="lq">{c.lingqs.toLocaleString()}</b><span>LingQs ›</span></button>
        <div class="stat"><b>{lib.length}</b><span>lessons</span></div>
      </div>
      {last && <button class="card hero linkcard" onClick={() => open(last.id)}>
        <Thumb m={last} />
        <div class="task-b"><small>Continue</small><b lang="ja">{last.title}</b><Bar m={last} /></div>
      </button>}
      <button class="card soft linkcard netcard" onClick={() => (location.hash = "net")}><span>🌐</span><span class="task-b"><b>Net Japanese this week</b><small lang="ja">{weekWords().map(s => s.w).join("・")}</small></span></button>
      <button class="card soft linkcard netcard" onClick={() => { sfx.tap(); setTr(true); }}><span>あA</span><span class="task-b"><b>Translate Japanese</b><small>Rough English, on this device, no internet needed</small></span></button>
      <div class="seg">{FILTERS.map(([k, l]) => <button class={f === k ? "on" : ""} onClick={() => setF(k)}>{l}</button>)}</div>
      <div class="lib">
        {shown.map(m => (
          <button class="lcard" onClick={() => { sfx.tap(); open(m.id); }}>
            <Thumb m={m} />
            <div class="lc-b">
              <b lang="ja">{m.title}</b>
              <div class="chips">
                {m.level && <span class="chip">{m.level}</span>}
                <span class="chip">{m.n} lines</span>
                {m.newPct != null && <span class="chip blue">{m.newPct}% new</span>}
                {m.done && <span class="chip ok">✓ done</span>}
                {m.pendingAI && <span class="chip">translates when online</span>}
                {m.pendingMT && <span class="chip blue">translating{mtProgress.get(m.id) ? ` ${mtProgress.get(m.id)!.done}/${mtProgress.get(m.id)!.total}` : "…"}</span>}
                {jobs.get(m.id) ? <span class="chip blue">⬇ {jobs.get(m.id)!.pct != null ? Math.round(jobs.get(m.id)!.pct!) + "%" : "starting…"}</span>
                  : m.dl === "failed" ? <span class="chip warn">download failed</span>
                  : m.media && m.kind !== "text" ? <span class="chip ok">plays offline</span>
                  : m.kind === "yt" && <span class="chip">video needs internet</span>}
              </div>
              <Bar m={m} />
            </div>
          </button>
        ))}
        {!shown.length && <p class="muted center">Nothing here yet. Tap ＋ Import.</p>}
      </div>
      {use && <p class="muted small center">{use} on this device</p>}
      {imp && <ImportSheet key={JSON.stringify(imp)} pre={imp} onClose={() => { setImp(null); if (location.hash.includes("import")) history.replaceState(null, "", "#read"); }} open={id => { setImp(null); open(id); }} />}
      {tr && <TranslateSheet onClose={() => setTr(false)} />}
      {words && <WordsSheet start={words} onClose={() => setWords("")} />}
    </div>
  );
}

/** A short checklist that tailors the app on first use, then gets out of the way. */
function Setup({ lib, onImport, open }: { lib: LessonMeta[]; onImport: () => void; open: (id: string) => void }) {
  const [hidden, setHidden] = useState(!!localStorage.getItem("setup-hidden"));
  const [busy, setBusy] = useState("");
  const c = counts();
  const steps: { done: boolean; title: string; why: string; act: any; how?: string }[] = [
    { done: installed(), title: "Add it to your Home Screen", why: "It opens like an app, works offline, and iOS keeps its data safer.",
      act: installEvt ? <button class="btn sm" onClick={async () => { installEvt.prompt(); installEvt = null; }}>Install</button> : null,
      how: IOS ? "In Safari: tap Share (the square with an arrow), then “Add to Home Screen”." : "Use your browser menu: “Install app” or “Add to Home screen”." },
    { done: c.known >= 50 || !!localStorage.getItem("wk-known-at"), title: "Tell the reader what you already know", why: "Words you've passed on WaniKani won't show up as new.",
      act: SEC.wanikani
        ? <button class="btn sm" disabled={!!busy} onClick={async () => { setBusy("…"); try { const n = await importWaniKani(m => setBusy(m)); toast(`${n} words marked known.`); sfx.done(); } catch (e: any) { toast(e.message); } setBusy(""); }}>{busy || "Import from WaniKani"}</button>
        : <a class="btn sm ghost" href="#settings">Add WaniKani token</a>,
      how: "Anki decks and word lists work too, in Settings → Reader." },
    { done: lib.some(l => l.kind === "story" && (l.readTo || l.done)), title: "Read a short story", why: "Try tapping words and finishing a lesson.",
      act: <button class="btn sm ghost" onClick={() => open("story-konbini")}>Open one</button> },
    { done: lib.some(l => l.kind !== "story"), title: "Import something you like", why: "A YouTube video, a show's subtitles, a song, an article.",
      act: <button class="btn sm ghost" onClick={onImport}>Import</button>,
      how: "Copy a YouTube link (Share → Copy link), then tap Import → Paste." },
  ];
  const left = steps.filter(s => !s.done).length;
  const [openI, setOpenI] = useState(-1);
  if (hidden || !left) return null;
  const cur = openI >= 0 ? openI : steps.findIndex(s => !s.done);
  return (
    <div class="card setup">
      <div class="row"><b>Get set up · {steps.length - left}/{steps.length}</b><button class="link" onClick={() => { localStorage.setItem("setup-hidden", "1"); setHidden(true); }}>Hide</button></div>
      {steps.map((s, i) => (
        <div class={"sstep" + (s.done ? " done" : "") + (i === cur ? " now" : "")}>
          <button class="sstep-h" onClick={() => setOpenI(i === cur ? -2 : i)}><span class="ok-dot">{s.done ? "✓" : i + 1}</span><span>{s.title}</span></button>
          {i === cur && !s.done && <div class="sstep-b"><p class="muted small">{s.why}{s.how ? " " + s.how : ""}</p>{s.act}</div>}
        </div>
      ))}
    </div>
  );
}

function Thumb({ m }: { m: LessonMeta }) {
  return m.kind === "yt" && m.yt
    ? <img class="thumb" src={`https://i.ytimg.com/vi/${m.yt}/mqdefault.jpg`} alt="" loading="lazy" onError={e => ((e.target as HTMLImageElement).style.visibility = "hidden")} />
    : <div class="thumb ic">{icon(m)}</div>;
}
const Bar = ({ m }: { m: LessonMeta }) => {
  const p = m.done ? 1 : m.n ? Math.min(1, (m.readTo || 0) / m.n) : 0;
  return p > 0 ? <div class="mini"><i style={{ width: p * 100 + "%" }} /></div> : null;
};

/** What a pasted or shared piece of text is: a YouTube link, subtitles/transcript, or plain Japanese text. */
function classify(text: string): { kind: "yt" | "subs" | "text" | "other"; vid?: string } {
  const t = text.trim();
  const vid = youtubeId(t.split(/\s+/).find(w => youtubeId(w)) || "");
  if (vid && t.length < 300 && !/[\u3040-\u30ff]{12,}/.test(t)) return { kind: "yt", vid };
  if (/-->|^Dialogue:/m.test(t) || (t.match(/^\d{1,2}:\d{2}/gm) || []).length >= 2) return { kind: "subs" };
  if (/[\u3040-\u30ff\u3400-\u9fff]/.test(t)) return { kind: "text" };
  return { kind: "other" };
}

function ImportSheet({ pre, onClose, open }: { pre: Prefill; onClose: () => void; open: (id: string) => void }) {
  const [tab, setTab] = useState<"yt" | "media" | "text">("yt");
  const [url, setUrl] = useState(""), [title, setTitle] = useState(pre.title || ""), [txt, setTxt] = useState(""), [file, setFile] = useState<File | null>(null), [busy, setBusy] = useState(false);
  const [ai, setAi] = useState(S.settings.autoAI);
  const mt = useMT(), [rough, setRough] = useState(S.settings.autoMT);
  const [dl, setDl] = useState(isNative); // Android app: download the video and its Japanese subtitles
  const vid = youtubeId(url);

  /** Put pasted/shared text where it belongs and switch to the right tab. */
  const route = (text: string, from: "paste" | "share") => {
    const c = classify(text);
    if (c.kind === "yt") { setTab("yt"); setUrl("https://youtu.be/" + c.vid); toast(from === "paste" ? "YouTube link pasted. Add the transcript if you have it." : "Link received."); }
    else if (c.kind === "subs") { if (tab === "text") setTab("yt"); setTxt(text); toast("Transcript pasted."); }
    else if (c.kind === "text") { if (tab !== "text" && !vid && !file) setTab("text"); setTxt(text); toast("Text pasted."); }
    else toast("That doesn't look like a YouTube link or Japanese text.");
  };
  useEffect(() => { const s = [pre.u, pre.t].filter(Boolean).join("\n"); if (s) route(s, "share"); }, []);
  const paste = async () => {
    try { const t = isNative ? await clipboardText() : await navigator.clipboard.readText(); if (!t.trim()) { toast("The clipboard is empty."); return; } sfx.tap(); route(t, "paste"); }
    catch { toast("Couldn't read the clipboard. Long-press a box and choose Paste instead."); }
  };
  useEffect(() => {
    if (!vid || title) return;
    // Title from YouTube's public oEmbed endpoint; falls back to a placeholder that the player fills in later.
    fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + vid)}`).then(r => (r.ok ? r.json() : null)).then(j => j?.title && setTitle(j.title)).catch(() => {});
  }, [vid]);
  const loadSubs = async (f?: File) => { if (f) setTxt(await readText(f)); };
  /** Pick a video/audio file and, optionally, its subtitles in one go; subtitles with the same name are matched up. */
  const pickFiles = async (list: FileList | null) => {
    const fs = [...(list || [])];
    const isSub = (f: File) => /\.(srt|vtt|ass|txt)$/i.test(f.name);
    const media = fs.find(f => !isSub(f));
    const stem = (n: string) => n.replace(/\.[^.]+$/, "").replace(/\.(ja|jpn|jp|ja-orig)$/i, "").toLowerCase();
    const sub = fs.filter(isSub).sort((a, b) => +(media ? stem(b.name) === stem(media.name) : 0) - +(media ? stem(a.name) === stem(media.name) : 0))[0];
    if (media) setFile(media);
    if (sub) { setTxt(await readText(sub)); toast("Subtitles loaded from " + sub.name); }
  };
  const lines = parseTranscript(txt);
  const timed = lines.some(l => l.t != null);

  const save = async () => {
    setBusy(true);
    try {
      let id = "";
      const kind: Kind = tab;
      if (tab === "yt") {
        if (!vid) throw new Error("That doesn't look like a YouTube link.");
        id = await addLesson({ kind, title: title.trim() || "YouTube video", yt: vid }, lines);
        if (isNative && dl) startDownload(id, "https://www.youtube.com/watch?v=" + vid);
      } else if (tab === "media") {
        if (!file) throw new Error("Choose a video or audio file.");
        const type = file.type.startsWith("audio") || /\.(mp3|m4a|aac|wav|ogg|opus|flac)$/i.test(file.name) ? "audio" : "video";
        id = await addLesson({ kind, title: title.trim() || file.name.replace(/\.[^.]+$/, ""), media: { type, name: file.name, size: file.size } }, lines, file);
      } else {
        const ls = /-->|^Dialogue:/m.test(txt) ? lines : sentences(txt);
        if (!ls.length) throw new Error("Paste some Japanese text first.");
        id = await addLesson({ kind, title: title.trim() || ls[0].jp.slice(0, 24) }, ls);
      }
      const hasLines = tab === "text" || lines.length > 0;
      if (hasAI() && ai && hasLines) { update(id, { pendingAI: true }); runQueue(); }
      const claude = hasAI() && ai && hasLines, offline = !claude && mt.ready && rough && hasLines;
      if (offline) { update(id, { pendingMT: true }); runMT(); }
      if (mt.ready && !(hasAI() && ai) && rough !== S.settings.autoMT) commit(s => { s.settings = { ...s.settings, autoMT: rough }; });
      if (hasAI() && ai !== S.settings.autoAI) commit(s => { s.settings = { ...s.settings, autoAI: ai }; }); // remember the choice
      sfx.right(2);
      if (isNative && dl && tab === "yt") toast(lines.length ? "Added. Downloading the video…" : "Added. Downloading the video and its Japanese subtitles…");
      else toast(claude ? (navigator.onLine ? "Added. Translating in the background…" : "Added. It'll translate once you're online.") : offline ? "Added. Translating on this device…" : "Added to your library."); open(id);
    } catch (e: any) {
      toast(/quota/i.test(e?.name + e?.message) ? "Not enough storage on this device for that file." : e.message || String(e));
    }
    setBusy(false);
  };

  return (
    <Sheet title="Import" onClose={onClose}>
      <button class="btn ghost pastebtn" onClick={paste}>📋 Paste link or text</button>
      <div class="seg">
        <button class={tab === "yt" ? "on" : ""} onClick={() => setTab("yt")}>YouTube</button>
        <button class={tab === "media" ? "on" : ""} onClick={() => setTab("media")}>Video / audio file</button>
        <button class={tab === "text" ? "on" : ""} onClick={() => setTab("text")}>Text</button>
      </div>
      {tab === "yt" && <>
        <input placeholder="YouTube link" value={url} onInput={e => { const v = (e.target as HTMLInputElement).value; setUrl(v); setTitle(""); }} inputMode="url" />
        {vid && <img class="thumb big" src={`https://i.ytimg.com/vi/${vid}/mqdefault.jpg`} alt="" />}
        {isNative ? <>
          <label class="switchrow"><input type="checkbox" checked={dl} onChange={e => setDl((e.target as HTMLInputElement).checked)} /> Download the video and its Japanese subtitles, so it plays offline</label>
          {dl && <div class="seg small-seg">{([["480", "Video (480p)"], ["720", "Sharper (720p)"], ["audio", "Audio only"]] as const).map(([k, l]) =>
            <button class={S.settings.dlQuality === k ? "on" : ""} onClick={() => commit(s => { s.settings = { ...s.settings, dlQuality: k }; })}>{l}</button>)}</div>}
          {dl && <p class="muted small">It keeps downloading if you go back to YouTube. Leave the transcript empty unless you have a better one.</p>}
        </> : <p class="muted small">YouTube videos stream, so they need internet. The transcript, words and stats still work offline. To keep the video itself offline, import the file instead.</p>}
      </>}
      {tab === "media" && <>
        <label class="btn ghost filebtn">{file ? "🎬 " + file.name : "Choose video or audio (and subtitles)"}<input type="file" multiple accept="video/*,audio/*,.srt,.vtt,.ass,.txt" onChange={e => pickFiles((e.target as HTMLInputElement).files)} /></label>
        <p class="muted small">{file ? `${(file.size / 1048576).toFixed(1)} MB. It's saved on this device so it plays offline; it isn't synced or uploaded.` : "Tip: select the video and its .srt/.vtt file together, and the subtitles are added for you."}</p>
      </>}
      <input placeholder="Title (optional)" value={title} onInput={e => setTitle((e.target as HTMLInputElement).value)} lang="ja" />
      <label class="muted small">{tab === "text" ? "Japanese text: an article, a chapter, lyrics…" : "Transcript or subtitles (Japanese)"}</label>
      <textarea class="paste" rows={7} lang="ja" value={txt} onInput={e => {
        const v = (e.target as HTMLTextAreaElement).value;
        // A YouTube link pasted into the big box goes to the link field instead.
        if (!txt && classify(v).kind === "yt") route(v, "paste"); else setTxt(v);
      }} placeholder={tab === "text" ? "ここに日本語の文章を貼り付けてください。" : "0:00\nはい、どうも\n0:03\n今日は…"} />
      <div class="row wrap">
        <label class="btn sm ghost filebtn">Load .srt / .vtt / .ass / .txt<input type="file" accept=".srt,.vtt,.txt,.ass,text/plain" onChange={e => loadSubs((e.target as HTMLInputElement).files?.[0])} /></label>
        {txt.trim() && <span class="muted small">{lines.length} lines{timed ? ", with timestamps" : ""}</span>}
      </div>
      {hasAI() && <label class="switchrow"><input type="checkbox" checked={ai} onChange={e => setAi((e.target as HTMLInputElement).checked)} /> Translate every line with Claude {navigator.onLine ? "in the background" : "when I'm back online"}</label>}
      {mt.ready && !(hasAI() && ai) && <label class="switchrow"><input type="checkbox" checked={rough} onChange={e => setRough((e.target as HTMLInputElement).checked)} /> Translate every line on this device (rough, no internet needed)</label>}
      {tab !== "text" && <details><summary>Where do I get a transcript?</summary>
        <ul class="small">
          <li>On a computer, on the YouTube page: open the description under the video (<b>…more</b>) → <b>Show transcript</b>. Switch the language to Japanese, select all the lines, copy, and paste them here. Timestamps make the lines follow the video.</li>
          <li>Subtitle files (.srt, .vtt or .ass) from anime, dramas or your own downloads work too.</li>
          <li>No transcript? Add the video anyway. The lesson has a box where you can paste one later.</li>
        </ul>
      </details>}
      <button class="btn big" disabled={busy || (tab === "yt" ? !vid : tab === "media" ? !file : !txt.trim())} onClick={save}>{busy ? "Saving…" : "Add to library"}</button>
    </Sheet>
  );
}

/** Every word the reader tracks: search it, change a status, or send a word back to new. */
function WordsSheet({ start, onClose }: { start: "lq" | "known"; onClose: () => void }) {
  useStore();
  const [f, setF] = useState<"lq" | "known" | "ign">(start);
  const [q, setQ] = useState(""), [n, setN] = useState(80), [, tick] = useState(0);
  useEffect(() => { loadDict().then(() => tick(x => x + 1)).catch(() => {}); }, []);
  const rows = useMemo(() => Object.entries(S.words)
    .filter(([k, w]) => (f === "lq" ? isLingq(w.s) : f === "known" ? w.s === KNOWN : w.s === IGNORED) && (!q || k.includes(q) || (w.r || "").includes(q) || (w.m || "").toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => (f === "lq" ? a[1].s - b[1].s : 0) || b[1].upd - a[1].upd), [S.words, f, q]);
  const info = (k: string, m?: string, r?: string) => {
    if (m) return { r, m };
    const h = lookupAt(k, 0);
    return h && h.len === k.length ? { r: readingOf(h.e), m: senses(h.e)[0].split("; ").slice(0, 2).join("; ") } : { r: "", m: "" };
  };
  return (
    <Sheet title="Your words" onClose={onClose}>
      <div class="seg">
        <button class={f === "lq" ? "on" : ""} onClick={() => setF("lq")}>LingQs</button>
        <button class={f === "known" ? "on" : ""} onClick={() => setF("known")}>Known</button>
        <button class={f === "ign" ? "on" : ""} onClick={() => setF("ign")}>Ignored</button>
      </div>
      <input placeholder="Search Japanese, reading or meaning" value={q} onInput={e => setQ((e.target as HTMLInputElement).value)} />
      <p class="muted small">{rows.length.toLocaleString()} word{rows.length === 1 ? "" : "s"}{f === "lq" ? ", lowest level first" : ""}. Changes apply everywhere in the reader.</p>
      <div class="list">
        {rows.slice(0, n).map(([k, w]) => {
          const i = info(k, w.m, w.r), st = statusOf(k);
          return (
            <div class="li wrow">
              <div class="wrow-w"><b lang="ja">{k}</b>{i.r && i.r !== k && <small lang="ja">{i.r}</small>}<small class="muted">{i.m}</small></div>
              <div class="wrow-st">
                {[1, 2, 3, 4].map(x => <button class={"st mini st" + x + (st === x ? " on" : "")} onClick={() => setStatus(k, x)}>{x}</button>)}
                <button class={"st mini known" + (st === KNOWN ? " on" : "")} onClick={() => setStatus(k, KNOWN)}>✓</button>
                <button class="st mini" title="Back to new" onClick={() => { setStatus(k, 0); toast(`${k} is new again.`, { label: "Undo", fn: () => setStatus(k, w.s) }); }}>↺</button>
              </div>
            </div>
          );
        })}
      </div>
      {rows.length > n && <button class="btn ghost" onClick={() => setN(n + 200)}>Show more</button>}
      {!rows.length && <p class="muted center">{f === "lq" ? "No LingQs yet. Tap a blue word in a lesson and pick 1–4." : f === "known" ? "No known words yet." : "Nothing ignored."}</p>}
    </Sheet>
  );
}
