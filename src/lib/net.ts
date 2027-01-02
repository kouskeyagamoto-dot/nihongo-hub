import { get, set } from "idb-keyval";
import { useEffect, useState } from "preact/hooks";
import { isNative } from "./native";

// The week's headlines: public/net.json, refreshed every Monday by .github/workflows/net.yml. The last copy is kept on this device for offline use.
export interface Headline { t: string; u: string; s: string; d: string }
export interface NetPage { at: string; weeks: { w: string; items: Headline[] }[] }
const LIVE = "https://kouskeyagamoto-dot.github.io/nihongo-hub/net.json";

const str = (x: unknown, n: number) => (typeof x === "string" ? x.slice(0, n) : "");
/** Only plain text and https links get through. */
function tidy(j: any): NetPage | null {
  if (!j || !Array.isArray(j.weeks)) return null;
  const weeks = j.weeks.slice(0, 8).map((w: any) => ({ w: str(w?.w, 10), items: (Array.isArray(w?.items) ? w.items : []).slice(0, 40)
    .map((i: any) => ({ t: str(i?.t, 200), u: str(i?.u, 400), s: str(i?.s, 40), d: str(i?.d, 10) })).filter((i: Headline) => i.t && i.u.startsWith("https://")) })).filter((w: any) => w.items.length);
  return weeks.length ? { at: str(j.at, 30), weeks } : null;
}
const read = (url: string) => fetch(url, { cache: "no-cache" }).then(r => (r.ok ? r.json() : null)).then(tidy).catch(() => null);

let page: NetPage | null = null, asked = 0;
/** undefined while loading, null when there's nothing saved and no connection. */
export function useNet(): NetPage | null | undefined {
  const [p, setP] = useState<NetPage | null | undefined>(page || undefined);
  useEffect(() => {
    let on = true;
    (async () => {
      if (!page) { page = (await get<NetPage>("net").catch(() => null)) || null; if (on && page) setP(page); }
      if (Date.now() - asked > 36e5) {
        // The Android app carries the copy it was built with, so it asks the website for a newer one first.
        const fresh = (isNative ? await read(LIVE) : null) || await read(import.meta.env.BASE_URL + "net.json");
        if (fresh) { asked = Date.now(); if (!page || fresh.at > page.at) { page = fresh; set("net", fresh); } }
      }
      if (on) setP(page);
    })();
    return () => { on = false; };
  }, []);
  return p;
}
