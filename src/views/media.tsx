import { useEffect, useRef } from "preact/hooks";

// One interface over the YouTube player and the browser's own <video>/<audio>, so the reader can sync lines to either.
export interface Media { play(): void; pause(): void; seek(t: number): void; time(): number; playing(): boolean; rate(r: number): void; title?(): string }

let ytLoad: Promise<any> | null = null;
function loadYT(): Promise<any> {
  const w = window as any;
  if (w.YT?.Player) return Promise.resolve(w.YT);
  if (ytLoad) return ytLoad;
  ytLoad = new Promise((res, rej) => {
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => { prev?.(); res(w.YT); };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => { ytLoad = null; rej(new Error("Couldn't load YouTube. Check your connection.")); };
    document.head.appendChild(s);
  });
  return ytLoad;
}

export function YouTube({ id, start, onReady, onError }: { id: string; start?: number; onReady: (m: Media) => void; onError: (e: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let p: any = null, dead = false;
    loadYT().then(YT => {
      if (dead || !host.current) return;
      const el = document.createElement("div"); host.current.appendChild(el);
      p = new YT.Player(el, {
        videoId: id, width: "100%", height: "100%",
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1, start: Math.floor(start || 0), cc_load_policy: 0, iv_load_policy: 3 },
        events: {
          onReady: () => onReady({
            play: () => p.playVideo(), pause: () => p.pauseVideo(), seek: t => p.seekTo(t, true),
            time: () => p.getCurrentTime?.() || 0, playing: () => p.getPlayerState?.() === 1, rate: r => p.setPlaybackRate(r),
            title: () => p.getVideoData?.()?.title || "",
          }),
          onError: (e: any) => onError(e.data === 101 || e.data === 150 ? "The owner doesn't allow this video to play in other apps. Open it on YouTube instead." : "YouTube couldn't play this video."),
        },
      });
    }).catch(e => onError(String(e.message || e)));
    return () => { dead = true; try { p?.destroy(); } catch { /* gone */ } };
  }, [id]);
  return <div class="yt" ref={host} />;
}

export function LocalMedia({ blob, type, start, onReady }: { blob: Blob; type: "video" | "audio"; start?: number; onReady: (m: Media) => void }) {
  const ref = useRef<HTMLVideoElement & HTMLAudioElement>(null);
  const url = useRef("");
  if (!url.current) url.current = URL.createObjectURL(blob);
  useEffect(() => {
    const el = ref.current!;
    const ready = () => {
      if (start) el.currentTime = start;
      onReady({ play: () => el.play(), pause: () => el.pause(), seek: t => { el.currentTime = t; }, time: () => el.currentTime, playing: () => !el.paused && !el.ended, rate: r => { el.playbackRate = r; } });
    };
    if (el.readyState >= 1) ready(); else el.addEventListener("loadedmetadata", ready, { once: true });
    return () => { el.pause(); URL.revokeObjectURL(url.current); };
  }, []);
  return type === "video"
    ? <video ref={ref} class="vid" src={url.current} controls playsInline preload="metadata" />
    : <audio ref={ref} class="aud" src={url.current} controls preload="metadata" />;
}
