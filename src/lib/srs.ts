import { fsrs, createEmptyCard, Rating, State as St, type Card as FCard, type Grade } from "ts-fsrs";
import type { Card, SrsCard } from "./store";

const f = fsrs({ request_retention: 0.9, maximum_interval: 365, enable_fuzz: true, learning_steps: ["1m", "10m"], relearning_steps: ["10m"] });

const toF = (c: SrsCard): FCard => ({ ...c, due: new Date(c.due), last_review: c.last_review ? new Date(c.last_review) : undefined } as FCard);
const fromF = (c: FCard): SrsCard => ({
  due: +c.due, stability: c.stability, difficulty: c.difficulty, elapsed_days: c.elapsed_days, scheduled_days: c.scheduled_days,
  learning_steps: c.learning_steps, reps: c.reps, lapses: c.lapses, state: c.state, last_review: c.last_review ? +c.last_review : undefined
});

export const newSrs = (): SrsCard => fromF(createEmptyCard(new Date()));
export const G = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy } as const;
export type GradeName = keyof typeof G;

export function grade(c: Card, g: GradeName, now = Date.now()): SrsCard {
  return fromF(f.next(toF(c.srs), new Date(now), G[g] as Grade).card);
}
/** Interval preview per button, e.g. { again: "1m", good: "3d" }. */
export function preview(c: Card, now = Date.now()): Record<GradeName, string> {
  const r = f.repeat(toF(c.srs), new Date(now));
  const out = {} as Record<GradeName, string>;
  for (const k of Object.keys(G) as GradeName[]) out[k] = span(+r[G[k] as Grade].card.due - now);
  return out;
}
export function span(ms: number): string {
  const m = ms / 6e4;
  if (m < 60) return Math.max(1, Math.round(m)) + "m";
  const h = m / 60; if (h < 24) return Math.round(h) + "h";
  const d = h / 24; if (d < 30) return Math.round(d) + "d";
  const mo = d / 30; return mo < 12 ? Math.round(mo) + "mo" : (d / 365).toFixed(1) + "y";
}
export const isDue = (c: Card, now = Date.now()) => !c.del && c.srs.due <= now;
/** Short-step cards (new, learning or relearning) are the "ghosts" that come back soon. */
export const isGhost = (c: Card) => c.srs.state === St.Learning || c.srs.state === St.Relearning;
/** Rough recall chance today, for the progress page. */
export function retr(c: Card, now = Date.now()): number {
  if (!c.srs.last_review || !c.srs.stability) return 0;
  return f.get_retrievability(toF(c.srs), new Date(now), false) as number;
}
export { St };
