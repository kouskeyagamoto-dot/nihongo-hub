import { useEffect, useState } from "preact/hooks";
import { useStore } from "../lib/store";
import { useLib, addLesson, storageUse, type LessonMeta, type Kind } from "../lib/library";
import { parseTranscript, youtubeId, sentences } from "../lib/subs";
import { counts } from "../lib/words";
import { sfx } from "../lib/sound";
import { Sheet, toast } from "../ui";

const FILTERS = [["all", "All"], ["yt", "Videos"], ["media", "Files"], ["text", "Text"]] as const;
const icon = (m: LessonMeta) => (m.kind === "story" ? "📗" : m.kind === "text" ? "📄" : m.media?.type === "audio" ? "🎧" : "🎬");

export function Library({ open }: { open: (id: string) => void }) {
  useStore();
  const lib = useLib();
  const [f, setF] = useState<string>("all");
  const [imp, setImp] = useState(false);
  const [use, setUse] = useState("");
  useEffect(() => { storageUse().then(setUse); }, [lib.length]);
  const c = counts();
  const shown = lib.filter(l => f === "all" || l.kind === f || (f === "text" && l.kind === "story"))
    .sort((a, b) => (b.opened || b.created) - (a.opened || a.created));
  const last = lib.filter(l => l.opened && !l.done).sort((a, b) => b.opened! - a.opened!)[0];

  return (
    <div class="page">
      <div class="today-head">
        <h1>Read & watch</h1>
        <button class="btn sm" onClick={() => { sfx.tap(); setImp(true); }}>＋ Import</button>
      </div>
      <div class="stat-row three">
        <div><b>{c.known.toLocaleString()}</b><span>known words</span></div>
        <div><b class="lq">{c.lingqs.toLocaleString()}</b><span>LingQs (learning)</span></div>
        <div><b>{lib.length}</b><span>lessons</span></div>
      </div>
      {last && <button class="card hero linkcard" onClick={() => open(last.id)}>
        <Thumb m={last} />
        <div class="task-b"><small>Continue</small><b lang="ja">{last.title}</b><Bar m={last} /></div>
      </button>}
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
                {m.kind === "yt" && <span class="chip">needs internet</span>}
              </div>
              <Bar m={m} />
            </div>
          </button>
        ))}
        {!shown.length && <p class="muted center">Nothing here yet. Tap ＋ Import.</p>}
      </div>
      {use && <p class="muted small center">{use} on this device</p>}
      {imp && <ImportSheet onClose={() => setImp(false)} open={id => { setImp(false); open(id); }} />}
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

function ImportSheet({ onClose, open }: { onClose: () => void; open: (id: string) => void }) {
  const [tab, setTab] = useState<"yt" | "media" | "text">("yt");
  const [url, setUrl] = useState(""), [title, setTitle] = useState(""), [txt, setTxt] = useState(""), [file, setFile] = useState<File | null>(null), [busy, setBusy] = useState(false);
  const vid = youtubeId(url);
  useEffect(() => {
    if (!vid || title) return;
    // Title from YouTube's public oEmbed endpoint; falls back to a placeholder that the player fills in later.
    fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + vid)}`).then(r => (r.ok ? r.json() : null)).then(j => j?.title && setTitle(j.title)).catch(() => {});
  }, [vid]);
  const loadSubs = async (f?: File) => { if (f) setTxt(await f.text()); };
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
      } else if (tab === "media") {
        if (!file) throw new Error("Choose a video or audio file.");
        const type = file.type.startsWith("audio") || /\.(mp3|m4a|aac|wav|ogg|opus|flac)$/i.test(file.name) ? "audio" : "video";
        id = await addLesson({ kind, title: title.trim() || file.name.replace(/\.[^.]+$/, ""), media: { type, name: file.name, size: file.size } }, lines, file);
      } else {
        const ls = /-->/.test(txt) ? lines : sentences(txt);
        if (!ls.length) throw new Error("Paste some Japanese text first.");
        id = await addLesson({ kind, title: title.trim() || ls[0].jp.slice(0, 24) }, ls);
      }
      sfx.right(2); toast("Added to your library."); open(id);
    } catch (e: any) {
      toast(/quota/i.test(e?.name + e?.message) ? "Not enough storage on this device for that file." : e.message || String(e));
    }
    setBusy(false);
  };

  return (
    <Sheet title="Import" onClose={onClose}>
      <div class="seg">
        <button class={tab === "yt" ? "on" : ""} onClick={() => setTab("yt")}>YouTube</button>
        <button class={tab === "media" ? "on" : ""} onClick={() => setTab("media")}>Video / audio file</button>
        <button class={tab === "text" ? "on" : ""} onClick={() => setTab("text")}>Text</button>
      </div>
      {tab === "yt" && <>
        <input placeholder="YouTube link" value={url} onInput={e => { setUrl((e.target as HTMLInputElement).value); setTitle(""); }} inputMode="url" />
        {vid && <img class="thumb big" src={`https://i.ytimg.com/vi/${vid}/mqdefault.jpg`} alt="" />}
        <p class="muted small">YouTube videos stream, so they need internet. To study offline, import the video file instead.</p>
      </>}
      {tab === "media" && <>
        <label class="btn ghost filebtn">{file ? "🎬 " + file.name : "Choose video or audio"}<input type="file" accept="video/*,audio/*" onChange={e => setFile((e.target as HTMLInputElement).files?.[0] || null)} /></label>
        {file && <p class="muted small">{(file.size / 1048576).toFixed(1)} MB. It's saved on this device so it plays offline; it isn't synced or uploaded.</p>}
      </>}
      <input placeholder="Title (optional)" value={title} onInput={e => setTitle((e.target as HTMLInputElement).value)} lang="ja" />
      <label class="muted small">{tab === "text" ? "Japanese text: an article, a chapter, lyrics…" : "Transcript or subtitles (Japanese)"}</label>
      <textarea class="paste" rows={7} lang="ja" value={txt} onInput={e => setTxt((e.target as HTMLTextAreaElement).value)}
        placeholder={tab === "text" ? "ここに日本語の文章を貼り付けてください。" : "0:00\nはい、どうも\n0:03\n今日は…"} />
      <div class="row wrap">
        <label class="btn sm ghost filebtn">Load .srt / .vtt / .txt<input type="file" accept=".srt,.vtt,.txt,.ass,text/plain" onChange={e => loadSubs((e.target as HTMLInputElement).files?.[0])} /></label>
        {txt.trim() && <span class="muted small">{lines.length} lines{timed ? ", with timestamps" : ""}</span>}
      </div>
      {tab !== "text" && <details><summary>Where do I get a transcript?</summary>
        <ul class="small">
          <li>On a computer, on the YouTube page: ⋯ under the video → <b>Show transcript</b>. Switch the language to Japanese, select all the lines, copy, and paste them here. Timestamps make the lines follow the video.</li>
          <li>Subtitle files (.srt or .vtt) from anime, dramas or your own downloads work too.</li>
          <li>No transcript? Add the video anyway and paste one later from ⓘ.</li>
        </ul>
      </details>}
      <button class="btn big" disabled={busy || (tab === "yt" ? !vid : tab === "media" ? !file : !txt.trim())} onClick={save}>{busy ? "Saving…" : "Add to library"}</button>
    </Sheet>
  );
}
