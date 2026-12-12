import { S } from "./store";

// AnkiConnect runs inside desktop Anki. It is not available on phones, so every caller has a manual fallback.
async function call<T>(action: string, params: object = {}): Promise<T> {
  const r = await fetch(S.settings.ankiUrl, { method: "POST", body: JSON.stringify({ action, version: 6, params }) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result as T;
}
/** Phones can't run AnkiConnect, so don't probe there. */
export const ankiPossible = () => !/Android|iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export async function ankiAlive(): Promise<boolean> {
  if (!ankiPossible()) return false;
  try { const c = new AbortController(); setTimeout(() => c.abort(), 1500); const r = await fetch(S.settings.ankiUrl, { method: "POST", body: JSON.stringify({ action: "version", version: 6 }), signal: c.signal }); return r.ok; }
  catch { return false; }
}
export interface AnkiDay { due: number; done: number }
export async function ankiToday(): Promise<AnkiDay> {
  const [due, done] = await Promise.all([call<number[]>("findCards", { query: "is:due" }), call<number>("getNumCardsReviewedToday")]);
  return { due: due.length, done };
}
/** Which of these words already have a note anywhere in the collection. */
export async function ankiHas(words: string[]): Promise<Set<string>> {
  const has = new Set<string>();
  await Promise.all(words.map(async w => { const ids = await call<number[]>("findNotes", { query: `"${w.replace(/"/g, "")}"` }); if (ids.length) has.add(w); }));
  return has;
}
export async function ankiAdd(cards: { w: string; r?: string; m?: string; src?: string }[]) {
  await call("createDeck", { deck: S.settings.ankiDeck });
  return call<(number | null)[]>("addNotes", {
    notes: cards.map(c => ({
      deckName: S.settings.ankiDeck, modelName: "Basic",
      fields: { Front: c.w, Back: [c.r, c.m, c.src].filter(Boolean).join("<br>") },
      options: { allowDuplicate: false }, tags: ["nihongo-hub"]
    }))
  });
}
/** Tab-separated file that Anki's File → Import reads (works on phone via AnkiMobile too). */
export function ankiFile(cards: { w: string; r?: string; m?: string; src?: string }[]) {
  const esc = (s = "") => s.replace(/[\t\n]/g, " ");
  const body = "#separator:tab\n#html:true\n#deck:" + S.settings.ankiDeck + "\n#tags:nihongo-hub\n" + cards.map(c => esc(c.w) + "\t" + [c.r, c.m, c.src].filter(Boolean).map(esc).join("<br>")).join("\n");
  return new Blob([body], { type: "text/plain" });
}
