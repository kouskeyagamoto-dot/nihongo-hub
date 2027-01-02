import { useEffect, useMemo, useState } from "preact/hooks";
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
import { Net } from "./views/net";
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
    h(); // a link shared while the app was starting may have changed the address before this was listening
    return () => { removeEventListener("hashchange", h); removeEventListener("online", on); removeEventListener("offline", on); };
  }, []);
  const go = (t: string) => { if (t !== tab) { location.hash = t; window.scrollTo(0, 0); } };
  const due = dueCards().length;
  const [top, ...rest] = tab.split("/");
  const sub = rest.join("/");
  const importing = top === "read" && sub.startsWith("import");
  // #read/import?u=<link>&t=<text>&title= opens the import sheet filled in (used by Android's share sheet and bookmarks).
  const prefill = useMemo(() => (importing ? Object.fromEntries(new URLSearchParams(sub.split("?")[1] || "")) : undefined), [sub]);

  return (
    <div class={"app" + (top === "read" && sub && !importing ? " reading" : "")}>
      <div class="topbar">
        <span class="brand" lang="ja">日本語<b>Hub</b></span>
        {!online && <span class="offline">Offline</span>}
        <button class={"gear" + (tab === "settings" ? " on" : "")} onClick={() => { sfx.tap(); go("settings"); }} aria-label="Settings">⚙︎</button>
      </div>
      <main>
        {tab === "today" && <Today go={go} />}
        {tab === "learn" && <Learn />}
        {tab === "review" && <Review go={go} />}
        {top === "read" && (!sub || importing) && <Library open={id => go("read/" + id)} prefill={prefill} />}
        {top === "read" && sub && !importing && <Reader key={sub} id={sub} back={() => go("read")} />}
        {tab === "net" && <Net go={go} />}
        {tab === "speak" && <Speak />}
        {tab === "progress" && <Progress />}
        {tab === "settings" && <Settings />}
      </main>
      <nav class="tabs">
        {TABS.map(t => (
          <button class={top === t.id || (top === "net" && t.id === "read") ? "on" : ""} onClick={() => { sfx.tap(); go(t.id); }}>
            <span class="ti">{t.icon}{t.id === "review" && due > 0 && <i class="badge">{due > 99 ? "99+" : due}</i>}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
      <Toaster />
    </div>
  );
}
