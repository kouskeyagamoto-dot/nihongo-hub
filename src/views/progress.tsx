import { useState } from "preact/hooks";
import { S, useStore, dayKey, commit, streak } from "../lib/store";
import { POINTS, LEVELS, type Level } from "../data/grammar";
import { retr } from "../lib/srs";
import { wkCached } from "../lib/wanikani";
import { ankiAlive, ankiAdd, ankiFile, ankiHas } from "../lib/anki";
import { toast } from "../ui";
import { counts } from "../lib/words";
import { giveFile } from "../lib/native";
import { sfx } from "../lib/sound";

export function Progress() {
  useStore();
  const weeks = 18;
  const days: { k: string; xp: number }[] = [];
  const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - (weeks - 1) * 7 - start.getDay());
  for (let i = 0; i < weeks * 7; i++) { const t = new Date(start); t.setDate(start.getDate() + i); const k = dayKey(t.getTime() + 4 * 3600e3); days.push({ k, xp: S.log[k]?.xp || 0 }); }
  const lvl = (x: number) => (x === 0 ? 0 : x < 20 ? 1 : x < 45 ? 2 : x < 80 ? 3 : 4);

  const last30 = Object.entries(S.log).filter(([k]) => k >= dayKey(Date.now() - 30 * 864e5));
  const rev = last30.reduce((a, [, d]) => a + d.rev, 0), ok = last30.reduce((a, [, d]) => a + d.ok, 0);
  const cards = Object.values(S.cards).filter(c => !c.del);
  const seen = cards.filter(c => c.srs.reps > 0); // a card you haven't answered yet has nothing to recall
  const recall = seen.length ? Math.round(100 * seen.reduce((a, c) => a + retr(c), 0) / seen.length) : 0;
  const talks = S.talks.slice(0, 6);
  const wk = wkCached();
  const xpTotal = Object.values(S.log).reduce((a, d) => a + d.xp, 0);
  const sum = (f: "read" | "rsec" | "lsec" | "chars" | "lq" | "known", from = "") => Object.entries(S.log).reduce((a, [k, d]) => a + (k >= from ? d[f] || 0 : 0), 0);
  const wc = counts();
  const wkAgo = dayKey(Date.now() - 6 * 864e5);
  const rmin = sum("rsec") / 60, lmin = sum("lsec") / 60;
  const speed = rmin >= 1 ? Math.round(sum("read") / rmin) : 0;
  const hrs = (m: number) => (m >= 60 ? (m / 60).toFixed(1) + " h" : Math.round(m) + " min");

  return (
    <div class="page">
      <h1>Progress</h1>
      <div class="stat-grid">
        <div class="stat"><b>{streak()}</b><span>day streak</span></div>
        <div class="stat"><b>{Object.keys(S.learned).length}</b><span>points learned</span></div>
        <div class="stat"><b>{rev ? Math.round(100 * ok / rev) : "–"}{rev ? "%" : ""}</b><span>accuracy, 30 days</span></div>
        <div class="stat"><b>{seen.length ? recall + "%" : "–"}</b><span>predicted recall</span></div>
        <div class="stat"><b>{wk ? wk.level : "–"}</b><span>WaniKani level</span></div>
        <div class="stat"><b>{xpTotal}</b><span>total XP</span></div>
      </div>

      <h3>Reading & listening</h3>
      <div class="stat-grid">
        <div class="stat"><b>{wc.known.toLocaleString()}</b><span>known words</span></div>
        <div class="stat"><b class="lq">{wc.lingqs.toLocaleString()}</b><span>LingQs learning</span></div>
        <div class="stat"><b>{sum("read").toLocaleString()}</b><span>words read</span></div>
        <div class="stat"><b>{hrs(rmin)}</b><span>reading time</span></div>
        <div class="stat"><b>{hrs(lmin)}</b><span>listening time</span></div>
        <div class="stat"><b>{speed || "–"}</b><span>words / min reading</span></div>
      </div>
      <p class="muted small">This week: {sum("read", wkAgo).toLocaleString()} words read, {sum("lq", wkAgo)} new LingQs, {sum("known", wkAgo)} words moved to known, {hrs((sum("rsec", wkAgo) + sum("lsec", wkAgo)) / 60)} immersion.</p>

      <h3>Activity</h3>
      <div class="heat" style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)` }}>
        {Array.from({ length: weeks }, (_, w) => <div class="heat-col">{days.slice(w * 7, w * 7 + 7).map(d => <i class={"h" + lvl(d.xp)} title={d.k + ": " + d.xp + " XP"} />)}</div>)}
      </div>

      <h3>Grammar by level</h3>
      <div class="bars">
        {(["n5", "n4", "kd", "n3", "kg", "n2", "n1", "po"] as Level[]).map(l => {
          const all = POINTS.filter(p => p.s === l); const n = all.filter(p => S.learned[p.id]).length;
          return <div class="barrow"><span>{LEVELS[l]}</span><div class="bar"><i style={{ width: (100 * n / all.length) + "%" }} /></div><small>{n}/{all.length}</small></div>;
        })}
      </div>

      <h3>Speaking</h3>
      {talks.length ? <div class="list">{talks.map(t => <div class="li"><span>{t.kind === "shadow" ? "🪞" : t.kind === "ai" ? "🤖" : "🎭"} {t.title}</span><small>{t.score < 0 ? "no score" : t.kind === "scene" ? "★".repeat(t.score) : t.score + "%"} · {new Date(t.at).toLocaleDateString()}</small></div>)}</div> : <p class="muted small">No speaking sessions yet.</p>}

      <MineList />
    </div>
  );
}

function MineList() {
  const items = Object.values(S.mine).filter(m => !m.del).sort((a, b) => b.at - a.at);
  const waiting = items.filter(m => !m.sent);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      if (!(await ankiAlive())) { toast("Anki isn't reachable. Use the file instead, or open desktop Anki with AnkiConnect."); setBusy(false); return; }
      const has = await ankiHas(waiting.map(m => m.w));
      const fresh = waiting.filter(m => !has.has(m.w));
      const added = fresh.length ? await ankiAdd(fresh) : 0, skipped = waiting.length - added;
      commit(s => { const mm = { ...s.mine }; for (const m of waiting) mm[m.id] = { ...m, sent: true, upd: Date.now() }; s.mine = mm; });
      sfx.done(); toast(`Added ${added} to Anki${skipped ? `, skipped ${skipped} you already had` : ""}.`);
    } catch (e) { toast((e as Error).message); }
    setBusy(false);
  };
  const file = async () => {
    try { if (await giveFile("mined-words.txt", "text/plain", ankiFile(waiting)) === "cancelled") { toast("Cancelled. The words are still waiting here."); return; } }
    catch (e) { toast((e as Error).message); return; }
    commit(s => { const mm = { ...s.mine }; for (const m of waiting) mm[m.id] = { ...m, sent: true, upd: Date.now() }; s.mine = mm; });
    toast("Import the file in Anki: File → Import.");
  };
  const del = (id: string) => commit(s => { s.mine = { ...s.mine, [id]: { ...s.mine[id], del: true, upd: Date.now() } }; });
  return (
    <>
      <h3>Mined words</h3>
      <p class="muted small">New words you saved from reviews and conversations. They go to your Anki deck "{S.settings.ankiDeck}"; anything already in Anki is skipped.</p>
      {items.length ? <div class="list">{items.slice(0, 40).map(m => (
        <div class={"li" + (m.sent ? " sent" : "")}><span lang="ja"><b>{m.w}</b> {m.r && <small>{m.r}</small>} {m.m && <small class="muted">{m.m}</small>}</span>{m.sent ? <small>sent</small> : <button class="x" onClick={() => del(m.id)} aria-label="Remove">✕</button>}</div>
      ))}</div> : <p class="muted small">Nothing yet. Tap ⛏️ after a review answer to save a word.</p>}
      {waiting.length > 0 && <div class="row"><button class="btn" disabled={busy} onClick={send}>Send {waiting.length} to Anki</button><button class="btn ghost" onClick={file}>Download for import</button></div>}
    </>
  );
}
