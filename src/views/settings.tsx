import { useEffect, useState } from "preact/hooks";
import { S, SEC, useStore, commit, setSecrets, type Settings as St } from "../lib/store";
import { jaVoices, say, basicOnly } from "../lib/voice";
import { sfx } from "../lib/sound";
import { status, onSync, signIn, signInWith, signOut, syncNow, initSync, syncReady, SETUP_SQL } from "../lib/sync";
import { exportBackup, importBackup, lastBackup } from "../lib/backup";
import { pickVoice, voiceName } from "../lib/voice";
import { isNative, call, info as nativeInfo } from "../lib/native";
import { clear as clearIdb } from "idb-keyval";
import { loadLib, storageUse, type LessonMeta } from "../lib/library";
import { installed, IOS } from "./library";
import { ankiAlive } from "../lib/anki";
import { toast } from "../ui";
import { dictInfo, loadDict, downloadFullDict, removeFullDict } from "../lib/dict";
import { useMT, MT_MB } from "../lib/mt";
import { MTControl, ROUGH } from "./mt";
import { importWaniKani, importAnki, importList, counts } from "../lib/words";

const set = <K extends keyof St>(k: K, v: St[K]) => commit(s => { s.settings = { ...s.settings, [k]: v }; });
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export function Settings() {
  useStore();
  const st = S.settings;
  const [voices, setVoices] = useState(jaVoices());
  const [, tick] = useState(0);
  const [email, setEmail] = useState(""), [mailed, setMailed] = useState(false), [code, setCode] = useState("");
  const [anki, setAnki] = useState<boolean | null>(null);
  useEffect(() => { const t = setTimeout(() => setVoices(jaVoices()), 500); const off = onSync(() => tick(n => n + 1)); return () => { clearTimeout(t); off(); }; }, []);

  return (
    <div class="page settings">
      <h1>Settings</h1>
      <OfflinePanel />

      <section>
        <h3>Voice</h3>
        {isNative ? <p class="muted small">Uses Android's text-to-speech{voiceName() ? ": " + voiceName() : ""}. It works offline once the Japanese voice is installed.</p> : <label>Japanese voice
          <select value={st.voice} onChange={e => set("voice", (e.target as HTMLSelectElement).value)}>
            <option value="">Best available</option>
            {voices.map(v => <option value={v.name}>{v.name}</option>)}
          </select>
        </label>}
        <label>Speed <input type="range" min="0.6" max="1.2" step="0.05" value={st.rate} onInput={e => set("rate", +(e.target as HTMLInputElement).value)} /> <small>{st.rate.toFixed(2)}×</small></label>
        <button class="btn sm" onClick={() => say("こんにちは。日本語の勉強、がんばりましょう！")}>🔊 Test voice</button>
        {isNative && <p class="tip">For the best offline voice and offline speaking practice: Android Settings → search “Text-to-speech” → Preferred engine: Google → ⚙ → Install voice data → Japanese. Then search “Offline speech recognition” (Google) and add Japanese.</p>}
        {!isNative && basicOnly() && <p class="tip">{isIOS ? "For a much more natural voice on iPhone: Settings → Accessibility → Read & Speak (Spoken Content before iOS 26) → Voices → Japanese, then download an Enhanced or Premium voice. Then pick it above." : "Your device only has a basic Japanese voice. Install a Japanese voice in your system's speech settings, or turn on the neural voice below."}</p>}
        <label class="switch"><input type="checkbox" checked={st.neural} onChange={e => set("neural", (e.target as HTMLInputElement).checked)} /> Neural voice (Google Cloud, needs a key; falls back to the device voice offline)</label>
        {st.neural && <Secret label="Google Cloud Text-to-Speech API key" k="gtts" />}
        <p class="muted small">Neural clips are cached on this device after the first play, so repeats work offline.</p>
      </section>

      <section>
        <h3>Sound and feel</h3>
        <label class="switch"><input type="checkbox" checked={st.sound} onChange={e => { set("sound", (e.target as HTMLInputElement).checked); }} /> Sound effects</label>
        <label>Volume <input type="range" min="0.1" max="1" step="0.05" value={st.vol} onInput={e => set("vol", +(e.target as HTMLInputElement).value)} onChange={() => sfx.right(3)} /></label>
        <div class="row wrap">
          <button class="chipbtn" onClick={() => sfx.right(1)}>Correct</button>
          <button class="chipbtn" onClick={() => sfx.right(5)}>Streak ×5</button>
          <button class="chipbtn" onClick={() => sfx.wrong()}>Wrong</button>
          <button class="chipbtn" onClick={() => sfx.learn()}>Learned</button>
          <button class="chipbtn" onClick={() => sfx.done()}>Session done</button>
        </div>
        <label class="switch"><input type="checkbox" checked={st.haptics} onChange={e => set("haptics", (e.target as HTMLInputElement).checked)} /> Vibration</label>
        <label class="switch"><input type="checkbox" checked={st.furigana} onChange={e => set("furigana", (e.target as HTMLInputElement).checked)} /> Show kana readings under examples</label>
      </section>

      <section>
        <h3>Daily pace</h3>
        <label>New grammar per day <input type="number" min="1" max="10" value={st.newPerDay} onChange={e => set("newPerDay", Math.max(1, Math.min(10, +(e.target as HTMLInputElement).value || 3)))} /></label>
        <label>Daily XP goal <input type="number" min="20" max="300" step="10" value={st.goalXp} onChange={e => set("goalXp", Math.max(20, +(e.target as HTMLInputElement).value || 60))} /></label>
      </section>

      <section>
        <h3>WaniKani</h3>
        <Secret label="Personal access token (read-only is enough)" k="wanikani" />
        <p class="muted small">Create one at wanikani.com → Settings → API Tokens. It stays on this device.</p>
      </section>

      <section>
        <h3>Anki</h3>
        <label>Deck for mined words <input value={st.ankiDeck} onChange={e => set("ankiDeck", (e.target as HTMLInputElement).value || "日本語 Hub::Mined")} /></label>
        <label>AnkiConnect address <input value={st.ankiUrl} onChange={e => set("ankiUrl", (e.target as HTMLInputElement).value)} /></label>
        <button class="btn sm" onClick={async () => setAnki(await ankiAlive())}>Test connection</button>
        {anki === true && <span class="ok"> Connected ✓</span>}
        {anki === false && <p class="tip">Not reachable. On a computer: install the AnkiConnect add-on (2055492159), open its config and add <code>{location.origin}</code> to <code>webCorsOriginList</code>, then restart Anki. On a phone, use "Download for import" in Progress instead.</p>}
      </section>

      <section>
        <h3>Claude (optional)</h3>
        <Secret label="Anthropic API key" k="anthropic" />
        <p class="muted small">Only used for translations, the lesson tutor and free conversation. Every grammar lesson, N5 to N1, is built in, and everything else runs offline. The key stays on this device: it isn't synced, backed up or sent anywhere except Anthropic.</p>
        <p class="tip">Safest setup: in the Claude Console, make a separate workspace for this app with a monthly spend limit, and use a key from it. If the key ever leaks, the damage is capped, and you can revoke it there.</p>
      </section>

      <section>
        <h3>Sync across devices</h3>
        <p class="muted small">Free with your own Supabase project. Keys and tokens are never uploaded.</p>
        <label>Project URL <input placeholder="https://xyz.supabase.co" value={st.sbUrl} onChange={e => set("sbUrl", (e.target as HTMLInputElement).value.trim())} /></label>
        <label>Anon (public) key <input value={st.sbKey} onChange={e => set("sbKey", (e.target as HTMLInputElement).value.trim())} /></label>
        {syncReady() && !status.signedIn && <div class="row"><input type="email" placeholder="Your email" value={email} onInput={e => setEmail((e.target as HTMLInputElement).value)} /><button class="btn sm" onClick={async () => { try { await signIn(email); setMailed(true); toast("Check your email for the sign-in link."); } catch (e) { toast((e as Error).message); } }}>Send link</button></div>}
        {syncReady() && !status.signedIn && mailed && <>
          <p class="small">{installed() ? "Don't open the link: that would sign in your browser, not this app. Press and hold it in the email, copy it, and paste it here. If the email shows a code, type that instead." : "Open the link in this browser. Or copy it, or the code if there is one, and paste it here."}</p>
          <div class="row"><input placeholder="Link or code from the email" autoComplete="one-time-code" value={code} onInput={e => setCode((e.target as HTMLInputElement).value)} /><button class="btn sm" disabled={!code.trim()} onClick={async () => { try { await signInWith(email, code); setCode(""); setMailed(false); toast("Signed in."); } catch (e) { toast((e as Error).message); } }}>Sign in</button></div>
        </>}
        {syncReady() && !status.signedIn && !installed() && <button class="link" onClick={() => initSync()}>I've already signed in, check again</button>}
        {status.signedIn && <div class="row"><span class="ok">Signed in{status.email ? " as " + status.email : ""}</span><button class="btn sm" disabled={status.busy} onClick={() => syncNow()}>{status.busy ? "Syncing…" : "Sync now"}</button><button class="btn sm ghost" onClick={() => signOut()}>Sign out</button></div>}
        {status.last && <p class="muted small">Last synced {new Date(status.last).toLocaleTimeString()}</p>}
        {status.err && <p class="bad small">{status.err}</p>}
        <details><summary>One-time Supabase setup</summary>
          <ol class="small"><li>Create a free project at supabase.com.</li><li>Open SQL Editor and run:</li></ol>
          <pre>{SETUP_SQL}</pre>
          <ol class="small" start={3}><li>Authentication → URL Configuration: add this page's address as a redirect URL.</li><li>Project Settings → API Keys: copy the project URL and the anon (or publishable) key into the boxes above. Never use the secret or service_role key.</li></ol>
        </details>
      </section>

      <section id="mt">
        <h3>Offline translation</h3>
        <p class="muted small">Japanese to English on this device, with no internet, key or account. It's a one-time download from this app's own site (use Wi-Fi), and your text never leaves the phone.</p>
        <MTControl removable />
        <p class="muted small">{ROUGH} For a translation you can learn from, use Claude. It needs about 500 MB of free memory while it works, so a very old phone may not manage it.</p>
        <p class="muted small">Engine: <a href="https://github.com/browsermt/bergamot-translator" target="_blank" rel="noopener">Bergamot</a>. Language model: <a href="https://github.com/mozilla/translations" target="_blank" rel="noopener">Mozilla's Firefox Translations</a>. Both under the <a href="https://www.mozilla.org/MPL/2.0/" target="_blank" rel="noopener">MPL 2.0</a>.</p>
      </section>
      <ReaderSection />
      {isNative && <DownloaderSection />}

      <section>
        <h3>Backup</h3>
        <div class="row wrap">
          <button class="btn sm" onClick={async () => { toast(await exportBackup()); tick(n => n + 1); }}>Back up now</button>
          <label class="btn sm ghost filebtn">Import backup<input type="file" accept="application/json,.json" onChange={async e => {
            const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return;
            try { toast(await importBackup(await f.text())); sfx.done(); } catch (err) { toast((err as Error).message); }
          }} /></label>
        </div>
        <p class="muted small">Import also takes the backup from the old Claude study hub. If the file won't download there, copy its text and paste it here:</p>
        <PasteImport />
      </section>
      <PrivacySection />
      <p class="muted small center">日本語 Hub · works offline once loaded · data stays on your device unless you turn on sync</p>
    </div>
  );
}

function Secret({ label, k }: { label: string; k: "anthropic" | "gtts" | "wanikani" }) {
  const [v, setV] = useState(SEC[k]);
  const [show, setShow] = useState(false);
  return (
    <label>{label}
      <div class="row">
        <input type={(show ? "text" : "password") as "text"} autoComplete="off" value={v} onInput={e => setV((e.target as HTMLInputElement).value)} onBlur={() => setSecrets({ [k]: v.trim() })} />
        <button class="btn sm ghost" type="button" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
        <button class="btn sm" type="button" onClick={() => { setSecrets({ [k]: v.trim() }); toast("Saved on this device."); }}>Save</button>
      </div>
    </label>
  );
}

function PasteImport() {
  const [t, setT] = useState("");
  return (
    <div>
      <textarea class="paste" rows={3} placeholder="Paste backup text" value={t} onInput={e => setT((e.target as HTMLTextAreaElement).value)} />
      <button class="btn sm" disabled={!t.trim()} onClick={async () => { try { toast(await importBackup(t)); sfx.done(); setT(""); } catch (err) { toast((err as Error).message); } }}>Import pasted text</button>
    </div>
  );
}

function ReaderSection() {
  useStore();
  const [, tick] = useState(0);
  const [busy, setBusy] = useState(""), [deck, setDeck] = useState(""), [field, setField] = useState(""), [list, setList] = useState("");
  useEffect(() => { loadDict().then(() => tick(n => n + 1)).catch(() => {}); }, []);
  const c = counts();
  const run = async (label: string, f: () => Promise<string>) => {
    setBusy(label);
    try { toast(await f()); sfx.done(); } catch (e) { toast((e as Error).message); }
    setBusy(""); tick(n => n + 1);
  };
  return (
    <section>
      <h3>Reader</h3>
      <p class="small">{c.known.toLocaleString()} known words · {c.lingqs.toLocaleString()} LingQs</p>
      <label>Dictionary</label>
      <p class="muted small">{dictInfo.entries ? `${dictInfo.full ? "Full" : "Common words"}: ${dictInfo.entries.toLocaleString()} entries, offline.` : "Loading…"}</p>
      <div class="row wrap">
        {!dictInfo.full
          ? <button class="btn sm ghost" disabled={!!busy} onClick={() => run("dict", async () => { await downloadFullDict(undefined, p => setBusy(`Downloading ${Math.round(p * 100)}%`)); return "Full dictionary ready (" + dictInfo.entries.toLocaleString() + " entries)."; })}>{busy.startsWith("Down") || busy === "dict" ? busy === "dict" ? "Preparing…" : busy : "Get the full dictionary (7 MB)"}</button>
          : <button class="btn sm ghost" onClick={() => run("dict", async () => { await removeFullDict(); await loadDict(); return "Back to the common-words dictionary."; })}>Use the smaller dictionary</button>}
      </div>
      <p class="muted small">The full one knows rarer words and names but uses more memory, so lessons open a little slower on older phones.</p>

      <label>Import words you already know</label>
      <p class="muted small">So the reader doesn't show them as new. Nothing is added to Anki or WaniKani.</p>
      <div class="row wrap">
        <button class="btn sm ghost" disabled={!!busy || !SEC.wanikani} onClick={() => run("wk", async () => `Marked ${await importWaniKani(m => setBusy(m))} WaniKani words (Guru and up) as known.`)}>{busy && !["anki", "list", "dict"].includes(busy) && !busy.startsWith("Down") ? busy : "From WaniKani"}</button>
        {!SEC.wanikani && <span class="muted small">Add your WaniKani token above first.</span>}
      </div>
      <details><summary>From an Anki deck (desktop, with AnkiConnect)</summary>
        <div class="row"><input placeholder="Deck name" value={deck} onInput={e => setDeck((e.target as HTMLInputElement).value)} /><input placeholder="Word field (e.g. Front)" value={field} onInput={e => setField((e.target as HTMLInputElement).value)} /></div>
        <button class="btn sm ghost" disabled={!!busy || !deck.trim()} onClick={() => run("anki", async () => { const r = await importAnki(deck.trim(), field.trim() || "Front", S.settings.ankiUrl); return `${r.known} mature cards marked known, ${r.learning} younger ones as learning.`; })}>{busy === "anki" ? "Reading Anki…" : "Import from Anki"}</button>
        <p class="muted small">Cards with an interval of 21 days or more count as known; seen but younger cards become LingQs at level 2.</p>
      </details>
      <details><summary>Paste a word list</summary>
        <textarea class="paste" rows={4} lang="ja" placeholder="One word per line" value={list} onInput={e => setList((e.target as HTMLTextAreaElement).value)} />
        <button class="btn sm ghost" disabled={!!busy || !list.trim()} onClick={() => run("list", async () => { const n = await importList(list); setList(""); return `Marked ${n} words as known.`; })}>Mark as known</button>
      </details>
      {SEC.wanikani && <label class="switch"><input type="checkbox" checked={S.settings.wkAuto} onChange={e => set("wkAuto", (e.target as HTMLInputElement).checked)} /> After the first import, add new WaniKani Guru words each day</label>}
      {SEC.anthropic && <label class="switch"><input type="checkbox" checked={S.settings.autoAI} onChange={e => set("autoAI", (e.target as HTMLInputElement).checked)} /> Translate new imports with Claude by default (uses your key; waits for internet)</label>}
      <p class="muted small">Dictionary data: <a href="https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project" target="_blank" rel="noopener">JMdict</a> by the Electronic Dictionary Research and Development Group, used under its <a href="https://www.edrdg.org/edrdg/licence.html" target="_blank" rel="noopener">licence</a> (CC BY-SA 4.0).</p>
    </section>
  );
}

const Row = ({ ok, title, sub, act }: { ok: boolean | undefined; title: string; sub: string; act?: any }) => (
  <div class="orow"><span class={"ok-dot" + (ok ? " ok" : ok === false ? " no" : "")}>{ok ? "✓" : ok === false ? "!" : "·"}</span><div><b>{title}</b><small>{sub}</small>{act}</div></div>
);
/** What works without internet on this device right now, and the one tap that fixes each gap. */
function OfflinePanel() {
  useStore();
  const mt = useMT();
  const [, tick] = useState(0);
  const [info, setInfo] = useState<{ persisted?: boolean; use: string; lessons: LessonMeta[]; sw: boolean }>({ use: "", lessons: [], sw: false });
  const refresh = async () => setInfo({
    persisted: await navigator.storage?.persisted?.(),
    use: await storageUse(),
    lessons: await loadLib(),
    sw: !!navigator.serviceWorker?.controller,
  });
  useEffect(() => { refresh(); loadDict().then(() => tick(n => n + 1)).catch(() => {}); }, []);
  const v = pickVoice();
  const files = info.lessons.filter(l => !!l.media);
  const lb = lastBackup();
  const days = lb ? Math.floor((Date.now() - lb) / 864e5) : -1;
  return (
    <section>
      <h3>Offline & storage</h3>
      {isNative ? <Row ok={true} title="Android app" sub="Everything the app needs is inside it, so it opens and runs without internet." /> : <>
      <Row ok={installed()} title="On your Home Screen" sub={installed() ? "Opens full screen like an app." : IOS ? "Safari → Share → Add to Home Screen. Home Screen apps keep their data more reliably on iPhone." : "Browser menu → Install app."} />
      <Row ok={info.sw} title="App saved for offline" sub={info.sw ? "Opens and runs without internet." : "Open the app once more while online to finish saving it."} />
      <Row ok={info.persisted} title="Data protected from clean-up" sub={info.persisted ? "The system won't clear it to free space." : "Not granted yet. It's asked for each time you open the app; being on the Home Screen helps."}
        act={!info.persisted && navigator.storage?.persist ? <button class="btn sm ghost" onClick={async () => { await navigator.storage.persist(); refresh(); }}>Ask now</button> : null} />
      </>}
      <Row ok={dictInfo.entries > 0} title={"Dictionary: " + (dictInfo.full ? "full" : "common words")} sub={dictInfo.entries ? `${dictInfo.entries.toLocaleString()} entries on this device.` : "Loading…"} />
      <Row ok={mt.ready || undefined} title={"Offline translation: " + (mt.ready ? "ready" : "not downloaded")} sub={mt.ready ? "Rough Japanese to English without internet." : `Optional, ${MT_MB} MB. Rough Japanese to English without internet.`} act={mt.ready ? null : <MTControl />} />
      {isNative ? <Row ok={!!nativeInfo?.tts?.ok && !basicOnly()} title={"Japanese voice: " + (voiceName() || "none")} sub={!nativeInfo?.tts?.ok ? "No Japanese text-to-speech voice found. See Voice below." : basicOnly() ? "May need internet. Install the Japanese voice data (see Voice below) to use it offline." : "Installed on the phone, works offline."} />
      : <Row ok={!!v && !basicOnly()} title={"Japanese voice: " + (v ? v.name : "none")} sub={!v ? "No Japanese voice found. Read aloud won't work." : basicOnly() ? (IOS ? "Works offline. For a nicer one: iPhone Settings → Accessibility → Read & Speak (Spoken Content before iOS 26) → Voices → Japanese, and download an Enhanced voice." : "Works offline. Your system may offer better Japanese voices to download.") : "High-quality voice, works offline."} />}
      <Row ok={true} title={`${info.lessons.length} lessons, ${files.length} saved video/audio file${files.length === 1 ? "" : "s"}`} sub={(info.use || "") + ". Transcripts, words and stats work offline; YouTube video and Claude need internet."} />
      <Row ok={days >= 0 && days < 14} title={"Backup: " + (days < 0 ? "never" : days === 0 ? "today" : days + " days ago")} sub={"Your progress lives on this device. A backup file " + (isNative ? "(in Downloads or Google Drive)" : "(in Files or iCloud Drive)") + " brings it back on a new phone."}
        act={<button class="btn sm ghost" onClick={async () => { toast(await exportBackup()); tick(n => n + 1); }}>Back up now</button>} />
    </section>
  );
}

/** Android app only: the built-in video downloader (yt-dlp), its updates and the default quality. */
function DownloaderSection() {
  const st = useStore().settings;
  const [v, setV] = useState(nativeInfo?.ytdlp || ""), [busy, setBusy] = useState(false);
  const upd = async () => {
    setBusy(true);
    try { const r = await call<{ status: string; version: string }>("updateDownloader"); setV(r.version); toast(r.status === "DONE" ? "Downloader updated to " + r.version + "." : "The downloader is up to date."); }
    catch (e: any) { toast(e.message); }
    setBusy(false);
  };
  return (
    <section>
      <h3>Video downloads</h3>
      <p class="muted small">Share a YouTube video to 日本語 Hub, or open a YouTube lesson and tap ⬇ Save offline. The video and its Japanese subtitles are saved inside this app only.</p>
      <div class="seg small-seg">{([["480", "480p"], ["720", "720p"], ["audio", "Audio only"]] as const).map(([k, l]) =>
        <button class={st.dlQuality === k ? "on" : ""} onClick={() => commit(s => { s.settings = { ...s.settings, dlQuality: k }; })}>{l}</button>)}</div>
      <p class="muted small">480p is plenty for study and uses roughly 3–8 MB per minute; audio only is about 1 MB per minute.</p>
      <div class="row wrap"><span class="muted small">Downloader (yt-dlp) {v || "…"}</span><button class="btn sm ghost" disabled={busy} onClick={upd}>{busy ? "Updating…" : "Update now"}</button></div>
      <p class="muted small">YouTube changes often. The app checks for a new downloader once a day on Wi-Fi; if downloads start failing, tap Update now.</p>
    </section>
  );
}

/** What's stored, where, and a way to wipe it. */
function PrivacySection() {
  const [sure, setSure] = useState(false);
  const erase = async () => {
    if (isNative) await call("eraseAll").catch(() => {});
    await clearIdb().catch(() => {});
    try { localStorage.clear(); sessionStorage.clear(); } catch { /* storage blocked */ }
    if ("caches" in window) for (const k of await caches.keys()) await caches.delete(k);
    for (const r of (await navigator.serviceWorker?.getRegistrations?.()) || []) await r.unregister();
    location.replace(location.pathname);
  };
  return (
    <section>
      <h3>Privacy</h3>
      <ul class="small privacy">
        <li>Your progress, words, lessons and saved videos are stored only on this device. There are no accounts, ads or analytics.</li>
        <li>Keys and tokens (Claude, Google voice, WaniKani) stay on this device and are only sent to the service they belong to.</li>
        <li>Data leaves the device only when you use a feature that needs it: Claude features send lesson text to Anthropic, the neural voice sends the sentence to Google, sync sends your progress to your own Supabase project, and YouTube lessons load from YouTube. Offline translation happens on the device.</li>
        <li>Backup files contain your progress and lessons but never your keys.</li>
      </ul>
      {!sure ? <button class="btn sm ghost" onClick={() => setSure(true)}>Erase everything on this device…</button> : (
        <div class="tip">
          <p>This deletes all progress, words, lessons, saved videos, keys and settings here. Synced data in your own Supabase project and backup files you saved are not touched.</p>
          <div class="row wrap"><button class="btn sm danger" onClick={erase}>Erase everything</button><button class="btn sm ghost" onClick={() => setSure(false)}>Keep my data</button></div>
        </div>
      )}
    </section>
  );
}
