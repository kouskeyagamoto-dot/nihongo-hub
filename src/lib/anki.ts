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
const bare = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\[[^\]]*\]/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, "");
const html = (s = "") => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** Which of these words already have a note anywhere in the collection. */
export async function ankiHas(words: string[]): Promise<Set<string>> {
  const has = new Set<string>();
  await Promise.all(words.map(async w => {
    // Anki's search also finds the word inside longer text (手 in 手紙, or in an example sentence), so check for a field that is exactly the word.
    const ids = await call<number[]>("findNotes", { query: `"${w.replace(/["\\*_:]/g, "")}"` });
    for (let i = 0; i < ids.length && i < 2000 && !has.has(w); i += 400) {
      const notes = await call<{ fields: Record<string, { value: string }> }[]>("notesInfo", { notes: ids.slice(i, i + 400) });
      if (notes.some(n => Object.values(n.fields || {}).some(f => bare(f.value) === w))) has.add(w);
    }
  }));
  return has;
}
/** Adds the words Anki will take and returns how many that was. One refused note would make Anki reject the whole batch, so ask first. */
export async function ankiAdd(cards: { w: string; r?: string; m?: string; src?: string }[]): Promise<number> {
  await call("createDeck", { deck: S.settings.ankiDeck });
  const notes = cards.map(c => ({
    deckName: S.settings.ankiDeck, modelName: "Basic",
    fields: { Front: html(c.w), Back: [c.r, c.m, c.src].filter(Boolean).map(x => html(x)).join("<br>") },
    options: { allowDuplicate: false }, tags: ["nihongo-hub"]
  }));
  const can = await call<boolean[]>("canAddNotes", { notes }), ok = notes.filter((_, i) => can[i]);
  if (!ok.length && notes.length) throw new Error("Anki didn't accept the words. They may be duplicates, or your Anki has no note type called “Basic”.");
  return (await call<(number | null)[]>("addNotes", { notes: ok })).filter(Boolean).length;
}
/** Tab-separated file that Anki's File → Import reads (works on phone via AnkiMobile too). */
export function ankiFile(cards: { w: string; r?: string; m?: string; src?: string }[]) {
  const esc = (s = "") => html(s).replace(/[\t\n]/g, " ");
  const body = "#separator:tab\n#html:true\n#deck:" + S.settings.ankiDeck + "\n#tags:nihongo-hub\n" + cards.map(c => esc(c.w) + "\t" + [c.r, c.m, c.src].filter(Boolean).map(esc).join("<br>")).join("\n");
  return body;
}
