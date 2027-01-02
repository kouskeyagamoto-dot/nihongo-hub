import { useState } from "preact/hooks";
import { POINTS, LEVELS, plain, type Level } from "../data/grammar";
import { S, useStore } from "../lib/store";
import { newLeft, learnedToday, lessonFor } from "../lib/study";
import { Sheet } from "../ui";
import { LessonFlow } from "./lesson";
import { sfx } from "../lib/sound";

const ORDER: Level[] = ["n5", "n4", "kd", "n3", "kg", "n2", "n1", "po"];
const UNIT = 6;

export function Learn() {
  useStore();
  const [open, setOpen] = useState<string | null>(null);
  const [lv, setLv] = useState<Level>(() => ORDER.find(l => POINTS.some(p => p.s === l && !S.learned[p.id])) || "n4");
  const pts = POINTS.filter(p => p.s === lv);
  const nextId = POINTS.find(p => !S.learned[p.id])?.id;
  const units: typeof pts[] = [];
  for (let k = 0; k < pts.length; k += UNIT) units.push(pts.slice(k, k + UNIT));
  const left = newLeft();

  return (
    <div class="page">
      <h1>Learn</h1>
      <p class="muted">{left > 0 ? `${left} new ${left === 1 ? "point" : "points"} left today (${learnedToday()}/${S.settings.newPerDay}).` : `Today's ${S.settings.newPerDay} new points are done. More is fine if reviews feel easy.`}</p>
      <div class="levels">
        {ORDER.map(l => {
          const all = POINTS.filter(p => p.s === l); const n = all.filter(p => S.learned[p.id]).length;
          return <button class={"lvl" + (lv === l ? " on" : "")} onClick={() => { sfx.tap(); setLv(l); }}><b>{LEVELS[l]}</b><small>{n}/{all.length}</small><i style={{ width: (100 * n / all.length) + "%" }} /></button>;
        })}
      </div>
      <div class="path">
        {units.map((u, ui) => {
          const done = u.filter(p => S.learned[p.id]).length;
          return (
            <section class="unit">
              <header><span>Unit {ui + 1}</span><small>{done}/{u.length}</small></header>
              <div class="nodes">
                {u.map((p, k) => {
                  const st = S.learned[p.id] ? "done" : p.id === nextId ? "next" : "todo";
                  return (
                    <button class={"node " + st} style={{ marginLeft: (Math.sin((k + ui) * 1.1) * 28 + 28) + "%" }} onClick={() => { sfx.tap(); setOpen(p.id); }}>
                      <span class="dot">{st === "done" ? "✓" : st === "next" ? "★" : lessonFor(p.id) ? "" : "✎"}</span>
                      <span class="lbl"><b lang="ja">{plain(p.p)}</b><small>{p.m}</small></span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      {open && <Sheet onClose={() => setOpen(null)}><LessonFlow id={open} onDone={() => setOpen(null)} /></Sheet>}
    </div>
  );
}
