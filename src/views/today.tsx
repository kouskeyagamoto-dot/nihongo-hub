import { useEffect, useState } from "preact/hooks";
import { S, useStore, today, streak, bump, SEC } from "../lib/store";
import { dueCards, newLeft, nextPoints, lessonFor } from "../lib/study";
import { wkStatus, wkCached, type WK } from "../lib/wanikani";
import { ankiAlive, ankiToday, type AnkiDay } from "../lib/anki";
import { Ring, Sheet } from "../ui";
import { LessonFlow } from "./lesson";
import { plain } from "../data/grammar";
import { sfx } from "../lib/sound";
import { useLib } from "../lib/library";
import { exportBackup, lastBackup } from "../lib/backup";
import { status as syncStatus } from "../lib/sync";
import { toast } from "../ui";
import { weekWords } from "../data/slang";

export function Today({ go }: { go: (t: string) => void }) {
  useStore();
  const d = today();
  const due = dueCards().length;
  const left = newLeft();
  const next = nextPoints(Math.max(1, left));
  const [wk, setWk] = useState<WK | null>(wkCached());
  const [wkErr, setWkErr] = useState("");
  const [anki, setAnki] = useState<AnkiDay | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    if (SEC.wanikani) wkStatus().then(setWk).catch(e => setWkErr(e.message));
    ankiAlive().then(ok => { if (ok) ankiToday().then(setAnki).catch(() => {}); });
  }, []);
  useEffect(() => {
    if (wk && wk.reviews === 0 && wk.lessons === 0 && !d.wk && wk.at > Date.now() - 6e5) bump({ wk: true });
    if (anki && anki.due === 0 && anki.done > 0 && !d.anki) bump({ anki: true });
  }, [wk, anki]);

  const h = new Date().getHours();
  const hello = h >= 4 && h < 11 ? "おはよう" : h >= 11 && h < 18 ? "こんにちは" : "こんばんは";
  const st = streak();
  const lib = useLib();
  const lastRead = lib.filter(l => l.opened && !l.done).sort((a, b) => b.opened! - a.opened!)[0];
  // Progress lives on this device unless sync is on, so nudge a backup every two weeks once there's something worth keeping.
  const worth = Object.keys(S.learned).length + Object.keys(S.words).length + lib.filter(l => l.kind !== "story").length > 15;
  const needBackup = worth && !syncStatus.signedIn && Date.now() - lastBackup() > 14 * 864e5;
  const imm = Math.round(((d.rsec || 0) + (d.lsec || 0)) / 60);
  const immGoal = 10;
  const tasks = [d.anki, d.wk, due === 0, left === 0, d.speak > 0, imm >= immGoal];
  const doneN = tasks.filter(Boolean).length;

  return (
    <div class="page">
      <header class="today-head">
        <div><div class="hello" lang="ja">{hello}</div><div class="muted small">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</div></div>
        <div class="streak" title="Day streak"><span>🔥</span><b>{st}</b></div>
      </header>
      <div class="card hero">
        <Ring v={d.xp} max={S.settings.goalXp} size={92} label={<><b>{d.xp}</b><small>/{S.settings.goalXp} XP</small></>} />
        <div><h3>{doneN === tasks.length ? "Everything done. お疲れさま！" : `${doneN} of ${tasks.length} done today`}</h3><p class="muted small">Anki and WaniKani for vocabulary, then grammar, reading and speaking here.</p></div>
      </div>

      <div class="tasks">
        <Task icon="🃏" title="Anki" done={!!d.anki}
          sub={anki ? `${anki.due} due · ${anki.done} reviewed today` : "Do your Anki reviews, then tick this off."}
          onTick={() => { sfx.right(1); bump({ anki: !d.anki }); }} />
        <Task icon="漢" title="WaniKani" done={!!d.wk}
          sub={wk ? `Level ${wk.level} · ${wk.reviews} reviews · ${wk.lessons} lessons` : wkErr || (SEC.wanikani ? "Loading…" : "Add your token in Settings to see your queue.")}
          href="https://www.wanikani.com/dashboard" onTick={() => { sfx.right(1); bump({ wk: !d.wk }); }} />
        <Task icon="🔁" title="Grammar reviews" done={due === 0}
          sub={due ? `${due} due now` : d.rev ? `${d.rev} done today` : "Nothing due"} action={due ? "Review" : undefined} onAction={() => go("review")} />
        <Task icon="🌱" title="New grammar" done={left === 0}
          sub={left ? `${left} to learn today` : "Today's new points are done"} action={left ? "Learn" : undefined}
          onAction={() => next[0] && setOpen(next[0].id)}>
          {left > 0 && <div class="chips">{next.map(p => <button class="chipbtn" onClick={() => setOpen(p.id)} lang="ja">{plain(p.p)}{!lessonFor(p.id) && " ✎"}</button>)}</div>}
        </Task>
        <Task icon="📖" title="Read & listen" done={imm >= immGoal}
          sub={imm ? `${imm} of ${immGoal} min today` + (d.lq ? ` · ${d.lq} new LingQs` : "") + (d.read ? ` · ${d.read} words read` : "") : `${immGoal} minutes with a video, story or article`}
          action={imm >= immGoal ? undefined : lastRead ? "Continue" : "Read"} onAction={() => go(lastRead ? "read/" + lastRead.id : "read")}>
          {lastRead && imm < immGoal && <div class="muted small ellip" lang="ja">↳ {lastRead.title}</div>}
        </Task>
        <Task icon="🎙️" title="Speaking" done={d.speak > 0}
          sub={d.speak ? `${d.speak} session${d.speak > 1 ? "s" : ""} today` : "One scene or a shadowing set"} action={d.speak ? undefined : "Speak"} onAction={() => go("speak")} />
      </div>
      <button class="card soft linkcard netcard" onClick={() => go("net")}><span>🌐</span><span class="task-b"><b>Net Japanese this week</b><small lang="ja">{weekWords().map(s => s.w).join("・")}</small></span></button>
      {Object.values(S.mine).filter(m => !m.del && !m.sent).length > 0 && (
        <button class="card soft linkcard" onClick={() => go("progress")}>⛏️ {Object.values(S.mine).filter(m => !m.del && !m.sent).length} mined words waiting to go to Anki →</button>
      )}
      {needBackup && (
        <div class="card soft row">
          <span>💾</span><div class="task-b"><b>Back up your progress</b><small>It's stored only on this device. Save a copy to Files or iCloud Drive.</small></div>
          <button class="btn sm" onClick={async () => { const m = await exportBackup(); toast(m); if (!/cancelled/.test(m)) sfx.done(); }}>Back up</button>
        </div>
      )}
      {open && <Sheet onClose={() => setOpen(null)}><LessonFlow id={open} onDone={() => setOpen(null)} /></Sheet>}
    </div>
  );
}

function Task(p: { icon: string; title: string; sub: string; done: boolean; action?: string; onAction?: () => void; onTick?: () => void; href?: string; children?: any }) {
  return (
    <div class={"task" + (p.done ? " done" : "")}>
      <button class="tick" onClick={p.onTick} disabled={!p.onTick} aria-label={p.done ? "Done" : "Mark done"}>{p.done ? "✓" : p.icon}</button>
      <div class="task-b"><b>{p.title}</b><small>{p.sub}</small>{p.children}</div>
      {p.href && <a class="btn sm ghost" href={p.href} target="_blank" rel="noopener">Open</a>}
      {p.action && <button class="btn sm" onClick={p.onAction}>{p.action}</button>}
    </div>
  );
}
