import { render } from "preact";
import { registerSW } from "virtual:pwa-register";
import { App } from "./app";
import { boot, onSave } from "./lib/store";
import { unlock } from "./lib/sound";
import { unlockVoice } from "./lib/voice";
import { initSync, scheduleSync } from "./lib/sync";
// Fonts ship with the app (no requests to Google): they work offline and nobody sees when you open the app.
import "@fontsource/zen-kaku-gothic-new/400.css";
import "@fontsource/zen-kaku-gothic-new/700.css";
import "@fontsource/shippori-mincho-b1/800.css";
import "./styles.css";

(async () => {
  await boot();
  render(<App />, document.getElementById("app")!);
  onSave(scheduleSync);
  initSync();
  addEventListener("online", () => scheduleSync());
  const first = () => { unlock(); unlockVoice(); removeEventListener("pointerdown", first); };
  addEventListener("pointerdown", first);
  if (navigator.storage?.persist) navigator.storage.persist();
  registerSW({ immediate: true });
})();
