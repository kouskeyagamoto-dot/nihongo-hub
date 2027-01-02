import { useEffect, useState } from "preact/hooks";
import { get, set, del, keys } from "idb-keyval";
import { isNative } from "./native";
import LIST from "../data/mt-files.json";
import { pieces } from "./subs";

// Offline Japanese → English translation. About 40 MB is downloaded once from this app's own site and kept on the device;
// after that the text is translated here, with no internet, and never leaves the phone. It's rough: see mt.worker.ts for the engine.

const V = LIST.version, READY = "mt:ready";
const KEY = Object.fromEntries(LIST.files.map(f => [f.id, `mt:${V}:${f.id}`]));
const TOTAL = LIST.files.reduce((n, f) => n + f.gz, 0), UNPACKED = LIST.files.reduce((n, f) => n + f.size, 0);
export const MT_MB = Math.round(TOTAL / 1e6), MT_DISK = Math.round(UNPACKED / 1e6);
/** The Android app doesn't carry the files, so it gets them from the website. The beta shares the main app's copy. */
const ROOT = isNative ? "https://kouskeyagamoto-dot.github.io/nihongo-hub/" : new URL(import.meta.env.BASE_URL, location.href).href.replace(/beta\/$/, "");

export interface MTState { ready: boolean; pct: number | null; err: string }
let st: MTState = { ready: false, pct: null, err: "" };
const subs = new Set<() => void>();
const put = (p: Partial<MTState>) => { st = { ...st, ...p }; subs.forEach(f => f()); };
export const mtReady = () => st.ready;
export function useMT(): MTState {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick(n => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return st;
}
export async function initMT() {
  if ((await get<string>(READY).catch(() => "")) === V) put({ ready: true });
}

// The engine needs WebAssembly with SIMD (iOS 16.4, Chrome 91), and unpacking needs DecompressionStream.
const SIMD = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);
export const mtSupported = (() => { try { return "DecompressionStream" in globalThis && !!globalThis.crypto?.subtle && WebAssembly.validate(SIMD); } catch { return false; } })();

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
let ctl: AbortController | null = null;

/** Download what's missing, check every file's fingerprint, then try one sentence to be sure this phone can run it. */
export async function downloadMT() {
  if (ctl) return;
  ctl = new AbortController();
  const { signal } = ctl;
  put({ pct: 0, err: "" });
  try {
    if (!mtSupported) throw new Error("This phone's system is too old for the offline translator. It needs iOS 16.4 or a current Chrome.");
    await navigator.storage?.persist?.().catch(() => false);
    const have = new Set((await keys()).map(String)), room = await navigator.storage?.estimate?.().catch(() => undefined);
    if (room?.quota && room.quota - (room.usage || 0) < UNPACKED * 1.3) throw new Error(`Not enough storage. It needs about ${MT_DISK} MB free.`);
    for (const k of have) if (k.startsWith("mt:") && k !== READY && !Object.values(KEY).includes(k)) await del(k); // an older version's files
    let got = 0;
    for (const f of LIST.files) {
      const start = got;
      got += f.gz;
      if (have.has(KEY[f.id])) { put({ pct: got / TOTAL }); continue; } // kept from a download that was interrupted
      const r = await fetch(`${ROOT}mt/v${V}/${f.name}`, { signal });
      if (!r.ok || !r.body) throw new Error("The site answered " + r.status + ". Try again later.");
      let n = 0;
      const buf = new Uint8Array(await new Response(r.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
        transform(c, t) { n += c.length; if (n > f.size + 1e6) throw new Error("The download was the wrong size."); put({ pct: Math.min(got, start + n) / TOTAL }); t.enqueue(c); },
      }))).arrayBuffer());
      // Some hosts undo the gzip themselves, so look before unpacking.
      const raw = buf[0] === 0x1f && buf[1] === 0x8b ? await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : buf.buffer;
      if (raw.byteLength !== f.size || hex(await crypto.subtle.digest("SHA-256", raw)) !== f.sha256) throw new Error("A file arrived damaged, so it wasn't kept. Try again.");
      if (signal.aborted) throw signal.reason;
      await set(KEY[f.id], new Blob([raw]));
    }
    put({ pct: 1 });
    const [test] = await ask(["これはテストです。"]);
    if (!/[a-z]/i.test(test)) throw new Error("The translator doesn't work on this phone.");
    await set(READY, V);
    put({ ready: true, pct: null });
  } catch (e: any) {
    const stopped = signal.aborted;
    put({ pct: null, err: stopped ? "" : /failed to fetch|load failed|networkerror|network error/i.test(e?.message) ? "The connection dropped. Try again: finished parts are kept." : /quota/i.test(e?.name + e?.message) ? `Not enough storage. It needs about ${MT_DISK} MB free.` : String(e?.message || e) });
    if (!stopped) throw new Error(st.err);
  } finally { ctl = null; }
}
export const cancelMT = () => ctl?.abort();
export async function removeMT() {
  stop(); put({ ready: false, err: "" });
  await del(READY);
  for (const k of (await keys()).map(String)) if (k.startsWith("mt:")) await del(k);
}

// ---------------- translating ----------------
let worker: Worker | null = null, seq = 0, idle = 0;
const waiting = new Map<number, { ok: (s: string[]) => void; no: (e: Error) => void }>();
/** The engine holds about 500 MB while it's loaded (mostly unpacked copies of its word table, whatever the settings), so it's
 *  closed when it hasn't been used for a while or the app goes to the background; phones close big apps first. */
function stop(why = "The translator was closed.") {
  clearTimeout(idle); worker?.terminate(); worker = null;
  for (const w of waiting.values()) w.no(new Error(why));
  waiting.clear();
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && !waiting.size) stop(); });
function ask(texts: string[]): Promise<string[]> {
  if (!worker) {
    worker = new Worker(new URL("./mt.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<{ id: number; out?: string[]; err?: string }>) => {
      const w = waiting.get(e.data.id); if (!w) return;
      waiting.delete(e.data.id);
      if (e.data.out) w.ok(e.data.out);
      else w.no(new Error(/missing/.test(e.data.err!) ? "The translator's files are gone. Download it again in Settings." : /memory|allocat/i.test(e.data.err!) ? "Not enough free memory for the translator. Close some other apps and try again." : e.data.err!));
      clearTimeout(idle); if (!waiting.size) idle = window.setTimeout(stop, 60_000);
    };
    worker.onerror = e => { e.preventDefault?.(); stop("The translator couldn't start on this phone."); };
  }
  clearTimeout(idle);
  return new Promise((ok, no) => { const id = ++seq; waiting.set(id, { ok, no }); worker!.postMessage({ id, keys: KEY, texts }); });
}

const JA = /[\u3040-\u30ff\u3400-\u9fff々]/;
/** Translate lines on this device, a sentence at a time, which is what the engine does best. Lines with no Japanese in them come back empty. */
export async function translateOffline(lines: string[]): Promise<string[]> {
  const parts = lines.map(l => pieces(l.slice(0, 2000)).filter(p => JA.test(p))), flat = parts.flat();
  const res: string[] = [];
  for (let i = 0; i < flat.length; i += 8) res.push(...await ask(flat.slice(i, i + 8)));
  let k = 0;
  return parts.map(p => p.map(() => res[k++].trim()).join(" "));
}
