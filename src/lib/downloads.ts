import { useEffect, useState } from "preact/hooks";
import { set } from "idb-keyval";
import { S } from "./store";
import { isNative, call, on, fileUrl } from "./native";
import { loadLib, metaOf, update, linesOf, saveLines } from "./library";
import { parseTranscript } from "./subs";
import { sfx } from "./sound";
import { toast } from "../ui";
import { hasAI } from "./ai";
import { runQueue, runMT } from "./auto";
import { mtReady } from "./mt";

// Downloads run in the Android app (yt-dlp in a foreground service, so they carry on while you're in YouTube).
// One job per lesson, with the lesson id as the job id. When a job finishes, the file is copied into this app's
// storage with the lesson, Japanese subtitles become its transcript if it has none, and the app's copy is deleted.

export interface Job { job: string; state: "queued" | "running" | "done" | "error"; pct?: number; eta?: number; msg?: string }
interface Done { job: string; state: "done"; file: string; type: "video" | "audio"; size: number; title?: string; subs?: { name: string; text: string }[] }

const live = new Map<string, Job>();
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());

export function useJobs(): Map<string, Job> {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick(n => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return live;
}

/** Plain-language reasons for the usual yt-dlp failures. */
export function dlError(msg = ""): string {
  if (/confirm your age|age.?restricted|inappropriate/i.test(msg)) return "YouTube only shows this video to signed-in adults, so it can't be downloaded.";
  if (/not a bot|sign in to confirm|429|too many requests/i.test(msg)) return "YouTube asked to check you're not a bot. Try again later, or from another network (Wi-Fi ↔ mobile data).";
  if (/private video|members-only|join this channel/i.test(msg)) return "This video is private or members-only.";
  if (/unavailable|removed|does not exist|404/i.test(msg)) return "This video isn't available.";
  if (/live event|premieres|is live/i.test(msg)) return "Live streams and premieres can be downloaded once they've finished.";
  if (/no space|enospc/i.test(msg)) return "Not enough storage on the phone.";
  if (/network|timed out|unable to download webpage|connection|resolve/i.test(msg)) return "The connection dropped. It'll work again once you're online.";
  if (/signature|nsig|player|extract|unsupported/i.test(msg)) return "YouTube changed something. Update the downloader in Settings, then retry.";
  return msg.split("\n").filter(Boolean).slice(-1)[0]?.replace(/^ERROR:\s*/, "").slice(0, 160) || "The download failed.";
}

/** Start downloading a YouTube video (with Japanese subtitles) into an existing lesson. */
export async function startDownload(id: string, url: string) {
  if (!isNative) return;
  live.set(id, { job: id, state: "queued" }); emit();
  update(id, { dl: "running", dlErr: undefined });
  try {
    await call("download", { job: id, url, audio: S.settings.dlQuality === "audio", height: S.settings.dlQuality === "720" ? 720 : 480 });
  } catch (e: any) { fail(id, e.message); }
}
export async function cancelDownload(id: string) {
  await call("cancel", { job: id }).catch(() => {});
  live.delete(id); emit(); update(id, { dl: undefined });
}

function fail(id: string, msg?: string) {
  live.delete(id); emit();
  const m = metaOf(id);
  update(id, { dl: "failed", dlErr: dlError(msg) });
  toast(`Couldn't download${m ? ` “${m.title.slice(0, 24)}”` : ""}: ${dlError(msg)}`, { label: "Retry", fn: () => m?.yt && startDownload(id, "https://www.youtube.com/watch?v=" + m.yt) });
}

/** Prefer subtitles someone wrote (…ja.vtt) over YouTube's automatic ones (…ja-orig.vtt, or any other Japanese track). */
export function pickSubs(list: { name: string; text: string }[] = []) {
  const ja = list.filter(s => /\.ja([-_][\w-]+)?\.(vtt|srt)$/i.test(s.name));
  return ja.find(s => /\.ja\.(vtt|srt)$/i.test(s.name)) || ja.find(s => /ja-orig/i.test(s.name)) || ja[0] || null;
}

const ingesting = new Set<string>();
async function ingest(d: Done) {
  if (ingesting.has(d.job)) return;
  ingesting.add(d.job);
  try {
    await loadLib();
    const m = metaOf(d.job);
    if (!m) { call("release", { file: d.file }); return; } // lesson was deleted meanwhile
    const r = await fetch(fileUrl(d.file));
    if (!r.ok) throw new Error("The downloaded file couldn't be read (" + r.status + ").");
    await set("media:" + d.job, await r.blob());
    const p: Parameters<typeof update>[1] = { media: { type: d.type, name: d.file, size: d.size }, dl: undefined, dlErr: undefined };
    if (d.title && (/^YouTube video/.test(m.title) || !m.title.trim())) p.title = d.title;
    const have = await linesOf(d.job);
    const st = pickSubs(d.subs);
    let added = false;
    if (!have.length && st) { const ls = parseTranscript(st.text); if (ls.length) { await saveLines(d.job, ls); added = true; } }
    if (added && S.settings.autoAI && hasAI()) p.pendingAI = true; // translate the new transcript too, if that's your default
    else if (added && S.settings.autoMT && mtReady()) p.pendingMT = true;
    update(d.job, p);
    if (p.pendingAI) runQueue();
    if (p.pendingMT) runMT();
    call("release", { file: d.file }).catch(() => {});
    live.delete(d.job); emit();
    sfx.done();
    toast(`Saved for offline: ${(p.title || m.title).slice(0, 30)}${!have.length && !st ? " (no Japanese subtitles on this video)" : ""}`);
  } catch (e: any) { fail(d.job, e.message); }
  finally { ingesting.delete(d.job); }
}

/** Hook up events and pick up jobs that finished while the app was closed or in the background. */
export async function initDownloads() {
  if (!isNative) return;
  on("dl", (j: Job | Done) => {
    if (j.state === "done") { ingest(j as Done); return; }
    if (j.state === "error") { fail(j.job, (j as Job).msg); return; }
    live.set(j.job, j as Job); emit();
  });
  const sync = async () => {
    const jobs = await call<(Job | Done)[]>("jobs").catch(() => []);
    const running = new Set(jobs.filter(j => j.state === "running" || j.state === "queued").map(j => j.job));
    for (const j of jobs) {
      if (j.state === "done") ingest(j as Done);
      else if (j.state === "error") fail(j.job, (j as Job).msg);
      else { live.set(j.job, j as Job); emit(); }
    }
    // A lesson still marked as downloading with no job behind it (the app was force-stopped): offer a retry.
    for (const m of await loadLib()) if (m.dl === "running" && !running.has(m.id) && !ingesting.has(m.id) && !jobs.some(j => j.job === m.id)) update(m.id, { dl: "failed", dlErr: "The download was interrupted." });
  };
  await sync();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sync(); });
}
