import { render } from "preact";
import { registerSW } from "virtual:pwa-register";
import { App } from "./app";
import { boot, onSave } from "./lib/store";
import { unlock } from "./lib/sound";
import { unlockVoice } from "./lib/voice";
import { initSync, scheduleSync } from "./lib/sync";
import { startAuto } from "./lib/auto";
import { isNative, hello, on } from "./lib/native";
import { initDownloads } from "./lib/downloads";
import { initMT } from "./lib/mt";
import { toast } from "./ui";
// Fonts ship with the app (no requests to Google): they work offline and nobody sees when you open the app.
import "@fontsource/zen-kaku-gothic-new/400.css";
import "@fontsource/zen-kaku-gothic-new/700.css";
import "@fontsource/shippori-mincho-b1/800.css";
import "./styles.css";

// Android's share sheet opens the app with ?url=&text=&title= (see share_target in the manifest); turn that into the import screen.
const q = new URLSearchParams(location.search);
if (q.has("url") || q.has("text")) {
  const u = q.get("url") || "", t = q.get("text") || "", ti = q.get("title") || "";
  history.replaceState(null, "", location.pathname + "#read/import?" + new URLSearchParams({ u, t, title: ti }).toString());
}

/** A link or text shared into the Android app opens the import screen with it. */
const openImport = (t: string) => { location.hash = "#read/import?" + new URLSearchParams({ t }).toString(); };

(async () => {
  await boot();
  await initMT();
  if (isNative) { on("shared", (d: { text: string }) => openImport(d.text)); await hello(); }
  render(<App />, document.getElementById("app")!);
  onSave(scheduleSync);
  initSync();
  addEventListener("online", () => scheduleSync());
  const first = () => { unlock(); unlockVoice(); removeEventListener("pointerdown", first); };
  addEventListener("pointerdown", first);
  if (isNative) {
    // The Android app carries every file inside it, so there's no service worker to install or update.
    initDownloads();
  } else {
    // Ask every launch: Safari decides case by case, and says yes more readily to apps on the Home Screen.
    navigator.storage?.persisted?.().then(p => { if (!p) navigator.storage.persist?.(); });
    // Updates download by themselves and switch in when the app opens or goes to the background, never in the
    // middle of a lesson. (Earlier versions waited to be asked, so an app that was never fully closed kept the old version.)
    let shownAt = Date.now(), pending = false, lastCheck = Date.now();
    let reg: ServiceWorkerRegistration | undefined;
    const justOpened = () => Date.now() - shownAt < 10_000;
    registerSW({
      immediate: true,
      onRegisteredSW(_url, r) { reg = r; },
      onNeedReload() {
        if (document.visibilityState === "hidden" || justOpened()) location.reload();
        else if (!pending) { pending = true; toast("A new version is ready.", { label: "Restart", fn: () => location.reload() }); }
      },
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") { if (pending) location.reload(); return; }
      shownAt = Date.now();
      // A Home Screen app coming back from the background doesn't reload, so check for a new version here too.
      if (navigator.onLine && Date.now() - lastCheck > 30 * 60_000) { lastCheck = Date.now(); reg?.update().catch(() => {}); }
    });
    // A part of the old version that's no longer on the server (after an update): start fresh instead of failing.
    addEventListener("vite:preloadError" as any, () => location.reload());
  }
  startAuto();
  addEventListener("save-failed", () => toast("Couldn't save your progress: this device is out of storage. Free some space, then make a backup."));
})();
