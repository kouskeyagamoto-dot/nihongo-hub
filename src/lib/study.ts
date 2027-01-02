import { S, commit, bump, dayKey, type Card } from "./store";
import { newSrs, isDue } from "./srs";
import { LESSONS, parseExample, type Lesson } from "../data/content";
import { POINTS, BY_ID, plain } from "../data/grammar";
import { norm } from "./jp";

/** Built-in lesson, or one generated earlier and cached in notes. */
export function lessonFor(id: string): Lesson | null {
  if (LESSONS[id]) return LESSONS[id];
  const n = S.notes[id];
  if (n?.x) return { x: n.x, f: plain(BY_ID[id]?.p || ""), ex: (n.ex || []).map(parseExample).filter((e): e is NonNullable<typeof e> => !!e) };
  return null;
}

export const learnedToday = () => Object.values(S.learned).filter(t => dayKey(t) === dayKey()).length;
export const nextPoints = (n = 3) => POINTS.filter(p => !S.learned[p.id]).slice(0, n);
/** New points still to learn today; nothing once the whole course is done. */
export const newLeft = () => nextPoints(Math.max(0, S.settings.newPerDay - learnedToday())).length;

export function learnPoint(id: string) {
  const now = Date.now();
  commit(s => {
    s.learned = { ...s.learned, [id]: now };
    const cid = "g:" + id;
    if (!s.cards[cid]) s.cards = { ...s.cards, [cid]: { id: cid, kind: "g", ref: id, srs: newSrs(), turn: 0, upd: now } };
  });
  bump({ learn: 1, xp: 10 });
}

export function dueCards(now = Date.now()): Card[] {
  return Object.values(S.cards).filter(c => isDue(c, now)).sort((a, b) => a.srs.due - b.srs.due);
}
export function nextDue(): number | null {
  const t = Object.values(S.cards).filter(c => !c.del).map(c => c.srs.due);
  return t.length ? Math.min(...t) : null;
}

/** Map from a normalised answer to the points that use it, so a valid-but-different answer gets a nudge, not a miss. */
let forms: Map<string, string[]> | null = null;
export function otherPointFor(input: string, self: string): string | null {
  if (!forms) {
    forms = new Map();
    for (const [id, l] of Object.entries(LESSONS)) for (const e of l.ex) for (const a of e.accept) {
      const k = norm(a); const arr = forms.get(k) || []; if (!arr.includes(id)) arr.push(id); forms.set(k, arr);
    }
  }
  const k = norm(input);
  const hit = forms.get(k);
  // Single particles are shared by many points, and a form this point also uses is simply wrong here.
  if (!hit || k.length < 2 || hit.includes(self)) return null;
  return hit[0];
}
