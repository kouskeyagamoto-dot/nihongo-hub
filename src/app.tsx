import { useEffect, useState } from "preact/hooks";
import { useStore } from "./lib/store";
import { dueCards } from "./lib/study";
import { Today } from "./views/today";
import { Learn } from "./views/learn";
import { Review } from "./views/review";
import { Speak } from "./views/speak";
import { Progress } from "./views/progress";
import { Settings } from "./views/settings";
import { Library } from "./views/library";
import { Reader } from "./views/reader";
import { Toaster } from "./ui";
import { sfx } from "./lib/sound";

const TABS = [
  { id: "today", label: "Today", icon: "☀️" },
  { id: "learn", label: "Learn", icon: "🌱" },
  { id: "review", label: "Review", icon: "🔁" },
  { id: "read", label: "Read", icon: "📖" },
  { id: "speak", label: "Speak", icon: "🎙️" },
  { id: "progress", label: "Progress", icon: "📈" },
] as const;

const fromHash = () => location.hash.slice(1) || "today";

export function App() {
  useStore();
  const [tab, setTab] = useState(fromHash());
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const h = () => setTab(fromHash());
    const on = () => setOnline(navigator.onLine);
    addEventListener("hashchange", h); addEventListener("online", on); addEventListener("offline", on);
    return () => { removeEventListener("hashchange", h); removeEventListener("online", on); removeEventListener("offline", on); };
  }, []);
  const go = (t: string) => { if (t !== tab) { location.hash = t; window.scrollTo(0, 0); } };
  const due = dueCards().length;
  const [top, sub] = tab.split("/");

  return (
    <div class={"app" + (top === "read" && sub ? " reading" : "")}>
      <div class="topbar">
        <span class="brand" lang="ja">日本語<b>Hub</b></span>
        {!online && <span class="offline">Offline</span>}
        <button class={"gear" + (tab === "settings" ? " on" : "")} onClick={() => { sfx.tap(); go("settings"); }} aria-label="Settings">⚙︎</button>
      </div>
      <main>
        {tab === "today" && <Today go={go} />}
        {tab === "learn" && <Learn />}
        {tab === "review" && <Review go={go} />}
        {top === "read" && !sub && <Library open={id => go("read/" + id)} />}
        {top === "read" && sub && <Reader key={sub} id={sub} back={() => go("read")} />}
        {tab === "speak" && <Speak />}
        {tab === "progress" && <Progress />}
        {tab === "settings" && <Settings />}
      </main>
      <nav class="tabs">
        {TABS.map(t => (
          <button class={top === t.id ? "on" : ""} onClick={() => { sfx.tap(); go(t.id); }}>
            <span class="ti">{t.icon}{t.id === "review" && due > 0 && <i class="badge">{due > 99 ? "99+" : due}</i>}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
      <Toaster />
    </div>
  );
}
