import { SEC } from "./store";

export interface WK { level: number; user: string; lessons: number; reviews: number; next?: string; at: number }
const KEY = "wk-cache";
export const wkCached = (): WK | null => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; } };

async function wk(path: string) {
  const r = await fetch("https://api.wanikani.com/v2/" + path, { headers: { Authorization: "Bearer " + SEC.wanikani, "Wanikani-Revision": "20170710" } });
  if (r.status === 401) throw new Error("WaniKani didn't accept the token. Check it in Settings.");
  if (!r.ok) throw new Error("WaniKani error " + r.status);
  return r.json();
}
/** Level and what's waiting right now. Uses the cached copy when offline. */
export async function wkStatus(): Promise<WK | null> {
  if (!SEC.wanikani) return null;
  if (!navigator.onLine) return wkCached();
  const [u, s] = await Promise.all([wk("user"), wk("summary")]);
  const now = Date.now();
  const lessons = s.data.lessons.filter((l: any) => Date.parse(l.available_at) <= now).reduce((n: number, l: any) => n + l.subject_ids.length, 0);
  const reviews = s.data.reviews.filter((l: any) => Date.parse(l.available_at) <= now).reduce((n: number, l: any) => n + l.subject_ids.length, 0);
  const res: WK = { level: u.data.level, user: u.data.username, lessons, reviews, next: s.data.next_reviews_at || undefined, at: now };
  localStorage.setItem(KEY, JSON.stringify(res));
  return res;
}
