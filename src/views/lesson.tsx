import { useState } from "preact/hooks";
import { BY_ID, LEVELS, plain } from "../data/grammar";
import { lessonFor, learnPoint, newLeft } from "../lib/study";
import { Listen, toast } from "../ui";
import { S, commit } from "../lib/store";
import { hasAI, explain } from "../lib/ai";
import { sfx } from "../lib/sound";
import { check } from "../lib/jp";
import type { Example } from "../data/content";
import { taeKimUrl } from "../data/taekim";

/** Explanation, form and examples for one point. */
export function LessonBody({ id }: { id: string }) {
  const p = BY_ID[id]; const L = lessonFor(id);
  const [busy, setBusy] = useState(false);
  const gen = async () => {
    setBusy(true);
    try { const n = await explain(plain(p.p), p.m); commit(s => { s.notes = { ...s.notes, [id]: { x: n.x, ex: n.ex, upd: Date.now() } }; }); }
    catch (e) { toast((e as Error).message); }
    setBusy(false);
  };
  return (
    <div class="lesson">
      <div class="tag">{LEVELS[p.s]}</div>
      <h2 class="jp big">{plain(p.p)}</h2>
      <p class="mean">{p.m}</p>
      {L ? <>
        <p>{L.x}</p>
        <div class="form"><span class="lbl">Form</span><span lang="ja">{L.f}</span></div>
        {L.u && <div class="form use"><span class="lbl">In real life</span>{L.u}</div>}
        {L.ex.map(e => <ExampleRow e={e} />)}
        {taeKimUrl(id) && <p class="small"><a href={taeKimUrl(id)!} target="_blank" rel="noopener noreferrer">Read more in Tae Kim's Guide (online) ↗</a></p>}
      </> : <div class="card soft">
        <p>This point doesn't have a built-in lesson yet.</p>
        {hasAI() ? <button class="btn" disabled={busy} onClick={gen}>{busy ? "Writing a lesson…" : "Write a lesson with Claude"}</button>
          : <p class="muted small">Add an Anthropic API key in Settings and Claude can write one, with examples you can listen to. You can still learn it as a recall card.</p>}
      </div>}
    </div>
  );
}

export function ExampleRow({ e, open }: { e: Example; open?: boolean }) {
  const [show, setShow] = useState(!!open || S.settings.furigana);
  return (
    <div class="ex" onClick={() => setShow(!show)}>
      {e.scene && <div class="ex-scene">{e.scene}</div>}
      <div class="ex-jp" lang="ja">{e.pre}<b>{e.ans}</b>{e.post}</div>
      {show && <div class="ex-kana" lang="ja">{e.kana}</div>}
      <div class="ex-en">{e.en}</div>
      <div class="ex-act"><Listen text={e.jp} /><Listen text={e.jp} slow /></div>
    </div>
  );
}

/** Lesson then a two-question check, then it joins reviews. */
export function LessonFlow({ id, onDone }: { id: string; onDone: () => void }) {
  const L = lessonFor(id);
  const [step, setStep] = useState(0); // 0 = read, 1..n = check
  const [val, setVal] = useState(""); const [res, setRes] = useState<"" | "right" | "typo" | "wrong">("");
  const qs = (L?.ex || []).slice(0, 2);
  const finish = () => {
    if (S.learned[id]) { onDone(); return; }
    if (newLeft() <= 0) toast("Past today's new-point limit, added anyway.");
    learnPoint(id); sfx.learn(); toast("Added to reviews: " + plain(BY_ID[id].p)); onDone();
  };
  if (step === 0) return (
    <div>
      <LessonBody id={id} />
      <div class="actions">
        {S.learned[id] ? <button class="btn" onClick={onDone}>Done</button>
          : qs.length ? <button class="btn" onClick={() => { sfx.flip(); setStep(1); }}>Quick check →</button>
          : <button class="btn" onClick={finish}>Add to reviews</button>}
      </div>
    </div>
  );
  const e = qs[step - 1];
  const submit = () => {
    if (res) { if (step < qs.length) { setStep(step + 1); setVal(""); setRes(""); sfx.flip(); } else finish(); return; }
    const v = check(val, e.accept); setRes(v);
    if (v === "wrong") sfx.wrong(); else sfx.right(step);
  };
  return (
    <div class="quiz">
      <div class="muted small">Check {step} of {qs.length}</div>
      <p class="q-en">{e.en}</p>
      <div class="cloze" lang="ja">{e.pre}<span class={"blank " + res}>{res ? e.ans : val || "＿＿"}</span>{e.post}</div>
      <form onSubmit={ev => { ev.preventDefault(); submit(); }}>
        {!res && <input class="answer" autoFocus lang="ja" placeholder="Type the missing part" value={val} onInput={ev => setVal((ev.target as HTMLInputElement).value)} />}
        {res && <div class={"verdict " + res}>{res === "right" ? "正解！" : res === "typo" ? "Close: watch the spelling." : "Not quite. Answer: " + e.ans}</div>}
        {res && <div class="ex-act"><Listen text={e.jp} /></div>}
        <button class="btn" type="submit">{res ? (step < qs.length ? "Next" : "Add to reviews") : "Check"}</button>
      </form>
    </div>
  );
}
