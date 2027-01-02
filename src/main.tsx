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
    // Updates download quietly and switch in while the app is in the background, never in the middle of a lesson.
    let ready = false;
    const update = registerSW({
      immediate: true,
      onNeedRefresh() { ready = true; toast("A new version is ready.", { label: "Restart", fn: () => update(true) }); },
    });
    document.addEventListener("visibilitychange", () => { if (ready && document.visibilityState === "hidden") update(true); });
  }
  startAuto();
})();
