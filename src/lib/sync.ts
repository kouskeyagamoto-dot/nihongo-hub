import type { SupabaseClient } from "@supabase/supabase-js";
import { S, replaceState, type State, type Card, type Mine, DEFAULT_SETTINGS } from "./store";

// Free cloud sync through the user's own Supabase project. One row of JSON per user; records merge by last update.
let sb: SupabaseClient | null = null;
let sbFor = "";
export type SyncStatus = { signedIn: boolean; email?: string; last?: number; busy?: boolean; err?: string };
export const status: SyncStatus = { signedIn: false };
const listeners = new Set<() => void>();
export const onSync = (f: () => void) => { listeners.add(f); return () => listeners.delete(f); };
const emit = () => listeners.forEach(f => f());

export const syncReady = () => !!(S.settings.sbUrl && S.settings.sbKey);

async function client(): Promise<SupabaseClient | null> {
  if (!syncReady()) return null;
  const id = S.settings.sbUrl + S.settings.sbKey;
  if (sb && sbFor === id) return sb;
  const { createClient } = await import("@supabase/supabase-js");
  sb = createClient(S.settings.sbUrl, S.settings.sbKey, { auth: { persistSession: true, detectSessionInUrl: true } });
  sbFor = id;
  sb.auth.onAuthStateChange((_e, session) => { status.signedIn = !!session; status.email = session?.user.email; emit(); });
  const { data } = await sb.auth.getSession();
  status.signedIn = !!data.session; status.email = data.session?.user.email; emit();
  return sb;
}
export async function initSync() { try { await client(); if (status.signedIn) await syncNow(); } catch (e) { status.err = String((e as Error).message || e); emit(); } }

export async function signIn(email: string) {
  const c = await client(); if (!c) throw new Error("Add your Supabase URL and key first.");
  const { error } = await c.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
  if (error) throw error;
}
/** Sign in here with what the email holds: the link, pasted instead of opened, or the code if the project's emails have one.
 *  An opened link signs in the browser, which doesn't share that with a Home Screen or Android app. */
export async function signInWith(email: string, pasted: string) {
  const c = await client(); if (!c) throw new Error("Add your Supabase URL and key first.");
  const link = pasted.match(/https?:\/\/\S+/)?.[0], q = link ? new URL(link).searchParams : null;
  const hash = q?.get("token_hash") || q?.get("token"), code = pasted.replace(/\D/g, "");
  if (link ? !hash : code.length < 6) throw new Error("Paste the whole sign-in link from the email, or type its code.");
  const { error } = await c.auth.verifyOtp(hash ? { token_hash: hash, type: "email" } : { email: email.trim(), token: code, type: "email" });
  if (error) throw new Error(/expired|invalid/i.test(error.message) ? "That link or code has been used already or is too old. Send a new one, and copy the link without opening or previewing it." : error.message);
  status.signedIn = true; await syncNow();
}
export async function signOut() { const c = await client(); await c?.auth.signOut(); }

let pending = false;
export async function syncNow() {
  const c = await client(); if (!c || !status.signedIn || !navigator.onLine) return;
  if (status.busy) { pending = true; return; }
  status.busy = true; status.err = undefined; emit();
  try {
    const { data: u } = await c.auth.getUser();
    if (!u.user) throw new Error("Not signed in");
    const { data, error } = await c.from("hub_state").select("data").eq("user_id", u.user.id).maybeSingle();
    if (error) throw error;
    const merged = data?.data ? merge(S, data.data as State) : S;
    if (merged !== S) replaceState(merged, true);
    const up = await c.from("hub_state").upsert({ user_id: u.user.id, data: merged, updated_at: new Date().toISOString() });
    if (up.error) throw up.error;
    status.last = Date.now();
  } catch (e) { status.err = String((e as Error).message || e); }
  status.busy = false; emit();
  if (pending) { pending = false; syncNow(); }
}
let t: number | undefined;
/** Called after each local save; batches pushes. */
export function scheduleSync() { if (!status.signedIn) return; clearTimeout(t); t = window.setTimeout(syncNow, 4000); }

const newer = <T extends { upd: number }>(a: Record<string, T>, b: Record<string, T>) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b || {})) if (!out[k] || (v.upd || 0) > (out[k].upd || 0)) out[k] = v;
  return out;
};
/** When the settings were last changed by hand. A fresh install (all defaults) never wins over settings someone chose. */
const setAt = (s: State) => s.setUpd ?? (JSON.stringify({ ...DEFAULT_SETTINGS, ...s.settings }) === JSON.stringify(DEFAULT_SETTINGS) ? 0 : s.upd || 0);
export function merge(a: State, b: State): State {
  const log = { ...a.log };
  for (const [k, d] of Object.entries(b.log || {})) {
    const x = log[k];
    if (!x) { log[k] = d; continue; }
    const m: any = { ...d, ...x };
    for (const f of Object.keys(m)) { const u = (x as any)[f], v = (d as any)[f]; m[f] = typeof u === "number" || typeof v === "number" ? Math.max(+u || 0, +v || 0) : !!(u || v); }
    log[k] = m;
  }
  const learned = { ...b.learned, ...a.learned };
  for (const k in b.learned) learned[k] = Math.min(a.learned[k] ?? Infinity, b.learned[k]);
  const talks = [...a.talks]; const seen = new Set(talks.map(x => x.id));
  for (const x of b.talks || []) if (!seen.has(x.id)) talks.push(x);
  talks.sort((x, y) => y.at - x.at);
  const stars = { ...b.stars }; for (const k in a.stars) stars[k] = Math.max(a.stars[k], b.stars?.[k] || 0);
  return {
    ...b, ...a,
    words: newer(a.words || {}, b.words || {}),
    settings: setAt(b) > setAt(a) ? { ...DEFAULT_SETTINGS, ...b.settings } : a.settings, setUpd: Math.max(setAt(a), setAt(b)) || undefined,
    learned, log, talks: talks.slice(0, 300), stars,
    cards: newer<Card>(a.cards, b.cards), mine: newer<Mine>(a.mine, b.mine), notes: newer(a.notes, b.notes || {}),
    upd: Math.max(a.upd, b.upd || 0)
  };
}

export const SETUP_SQL = `create table hub_state (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null,
  updated_at timestamptz default now()
);
alter table hub_state enable row level security;
create policy "own row" on hub_state for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);`;
