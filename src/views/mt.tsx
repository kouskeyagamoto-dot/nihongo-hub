import { useEffect, useState } from "preact/hooks";
import { useMT, downloadMT, cancelMT, removeMT, translateOffline, MT_MB, MT_DISK } from "../lib/mt";
import { pieces } from "../lib/subs";
import { loadDict, tokenize, type Tok } from "../lib/dict";
import { clipboardText, isNative } from "../lib/native";
import { sfx } from "../lib/sound";
import { Sheet, Listen, toast } from "../ui";
import { Tokens, WordCard } from "./words";

/** Shown under every translation the offline translator made. */
export const ROUGH = "Rough machine translation, made on this device. Plain sentences are usually right. Idioms, passives, and who did what to whom often aren't.";

/** Download, progress and removal of the offline translator. */
export function MTControl({ removable }: { removable?: boolean }) {
  const mt = useMT();
  const go = () => downloadMT().then(() => { sfx.done(); toast("The offline translator is ready."); }).catch(e => toast(e.message));
  if (mt.ready) return <div class="row wrap"><span class="ok small">Ready. Works without internet.</span>
    {removable && <button class="btn sm ghost" onClick={() => removeMT().then(() => toast("Removed. You can download it again any time."))}>Remove ({MT_DISK} MB)</button>}</div>;
  return <>
    {mt.pct != null ? <div class="offbar">
      <span class="small">{mt.pct < 1 ? Math.round(mt.pct * 100) + "%" : "Checking…"}</span><div class="mini"><i style={{ width: mt.pct * 100 + "%" }} /></div>
      <button class="link" onClick={cancelMT}>Cancel</button>
    </div> : <button class="btn sm ghost" onClick={go}>Download the offline translator ({MT_MB} MB)</button>}
    {mt.err && <p class="bad small">{mt.err}</p>}
  </>;
}

/** Type or paste Japanese and read it in English, with every word tappable. */
export function TranslateSheet({ onClose }: { onClose: () => void }) {
  const mt = useMT();
  const [txt, setTxt] = useState(""), [busy, setBusy] = useState(false), [pop, setPop] = useState<{ t: Tok; s: string } | null>(null);
  const [res, setRes] = useState<{ jp: string; en: string; toks: Tok[] }[]>([]);
  useEffect(() => { loadDict().catch(() => {}); }, []);
  const paste = async () => {
    try { const t = isNative ? await clipboardText() : await navigator.clipboard.readText(); if (t.trim()) setTxt(t); else toast("The clipboard is empty."); }
    catch { toast("Couldn't read the clipboard. Long-press the box and choose Paste instead."); }
  };
  const go = async () => {
    setBusy(true); setRes([]);
    try {
      await loadDict();
      const ls = txt.split(/\n+/).flatMap(pieces).slice(0, 300);
      for (let i = 0; i < ls.length; i += 8) {
        const part = ls.slice(i, i + 8), en = await translateOffline(part);
        setRes(r => [...r, ...part.map((jp, k) => ({ jp, en: en[k], toks: tokenize(jp) }))]);
      }
      sfx.flip();
    } catch (e: any) { toast(e.message || String(e)); }
    setBusy(false);
  };
  return (
    <Sheet title="Translate Japanese" onClose={onClose}>
      {!mt.ready ? <>
        <p class="small">Turns Japanese into rough English on this device, with no internet and no account. Your text is never sent anywhere. It's a one-time download.</p>
        <MTControl />
      </> : <>
        <textarea class="paste" rows={4} lang="ja" maxLength={6000} value={txt} placeholder="日本語の文章を入力してください。" onInput={e => setTxt((e.target as HTMLTextAreaElement).value)} />
        <div class="row wrap"><button class="btn sm" disabled={busy || !txt.trim()} onClick={go}>{busy ? "Translating…" : "Translate"}</button><button class="btn sm ghost" onClick={paste}>📋 Paste</button></div>
        {res.map(r => <div class="ex">
          <p class="lb-jp trl" lang="ja"><Tokens toks={r.toks} furi="new" onTap={t => { sfx.tap(); setPop({ t, s: r.jp }); }} /></p>
          <div class="row"><Listen text={r.jp} /><span>{r.en || "—"}</span></div>
        </div>)}
        {res.length > 0 && <p class="muted small">{ROUGH}</p>}
      </>}
      {pop && <WordCard tok={pop.t} sentence={pop.s} onClose={() => setPop(null)} />}
    </Sheet>
  );
}
