// The bridge to the private Android build of this app. In a browser there is no bridge: `isNative` is false and nothing here runs.
//
// The Android app injects `HubNative` with WebViewCompat.addWebMessageListener, only into pages from its own bundled origin,
// so third-party frames (the YouTube player) never see it. Messages are JSON strings both ways:
//   page → app:  { id, cmd, args }
//   app → page:  { id, ok, res | err }  (the answer to a call)   or   { ev, data }  (an event: download progress, shared link…)

interface Port { postMessage(s: string): void; onmessage: ((e: MessageEvent<string>) => void) | null }
const port: Port | undefined = (window as any).HubNative;
export const isNative = !!port;

type Fn = (d: any) => void;
let seq = 0;
const waiting = new Map<number, { ok: (v: any) => void; no: (e: Error) => void }>();
const events = new Map<string, Set<Fn>>();

if (port) {
  port.onmessage = e => {
    let m: any;
    try { m = JSON.parse(e.data); } catch { return; }
    if (typeof m?.id === "number") {
      const w = waiting.get(m.id); if (!w) return;
      waiting.delete(m.id);
      m.ok ? w.ok(m.res) : w.no(new Error(String(m.err || "The app couldn't do that.")));
    } else if (typeof m?.ev === "string") events.get(m.ev)?.forEach(f => f(m.data));
  };
}

/** Ask the Android app to do something. Rejects in a browser. */
export function call<T = any>(cmd: string, args: Record<string, unknown> = {}): Promise<T> {
  if (!port) return Promise.reject(new Error("Only available in the Android app."));
  const id = ++seq;
  return new Promise<T>((ok, no) => { waiting.set(id, { ok, no }); port.postMessage(JSON.stringify({ id, cmd, args })); });
}
/** Listen for events from the Android app; returns an unsubscribe function. */
export function on(ev: string, f: Fn): () => void {
  if (!events.has(ev)) events.set(ev, new Set());
  events.get(ev)!.add(f);
  return () => { events.get(ev)?.delete(f); };
}

export interface NativeInfo { app: string; ytdlp: string; tts?: { ok: boolean; voice?: string; offline?: boolean; engine?: string } }
/** Filled in at start-up. The app only starts sending events once the page has said hello. */
export let info: NativeInfo | null = null;
export const hello = () => (port ? call<NativeInfo>("hello").then(i => (info = i)).catch(() => null) : Promise.resolve(null));

/** Save a text file through Android's save dialog. */
export const saveFile = (name: string, mime: string, text: string) => call<{ saved: boolean }>("saveFile", { name, mime, text });
/** Hand a text file to the person: Android's save dialog, the share sheet on a phone (Files, iCloud Drive, Anki), or a download. */
export async function giveFile(name: string, mime: string, body: string): Promise<"saved" | "cancelled" | "downloaded"> {
  if (isNative) return (await saveFile(name, mime, body)).saved ? "saved" : "cancelled";
  const file = new File([body], name, { type: mime });
  if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
    try { await navigator.share({ files: [file], title: name }); return "saved"; }
    catch (e: any) { if (e?.name === "AbortError") return "cancelled"; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return "downloaded";
}
export const clipboardText = () => call<{ text: string }>("clipboard").then(r => r.text || "");
/** Where the app serves files it downloaded (same origin as the page, so fetch() can read them). */
export const fileUrl = (name: string) => location.origin + "/dl/" + encodeURIComponent(name);
