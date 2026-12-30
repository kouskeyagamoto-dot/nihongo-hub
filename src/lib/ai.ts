import { SEC } from "./store";

// Optional: the free AI role-play and feedback need the user's own Anthropic API key, kept on this device.
export const hasAI = () => !!SEC.anthropic;

async function ask<T>(system: string, messages: { role: "user" | "assistant"; content: string }[], schema: object, maxTokens = 1500): Promise<T> {
  if (!SEC.anthropic) throw new Error("Add your Anthropic API key in Settings to use this.");
  if (!navigator.onLine) throw new Error("You're offline. The scripted version still works.");
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic({ apiKey: SEC.anthropic, dangerouslyAllowBrowser: true });
  const r = await client.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: maxTokens,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    messages,
    output_config: { effort: "low", format: { type: "json_schema", schema: schema as Record<string, unknown> } }
  });
  if (r.stop_reason === "refusal") throw new Error("Claude declined that one. Try rephrasing.");
  const txt = r.content.map(b => (b.type === "text" ? b.text : "")).join("");
  try { return JSON.parse(txt) as T; } catch { throw new Error("The reply was cut off. Try again."); }
}

const str = { type: "string" } as const;

export interface RpTurn { reply: string; kana: string; en: string; fix: string; why: string; ok: boolean; done: boolean }
export function roleplay(scene: string, level: string, history: { who: "me" | "them"; jp: string }[]) {
  const system = `You are a conversation partner for a Japanese learner around JLPT ${level}. Stay in the role: ${scene}
Reply in natural spoken Japanese, one or two short sentences at the learner's level, and keep the scene moving.
Also check the learner's last line. "ok" is true if a Japanese speaker would accept it as natural. If not, put a corrected natural version in "fix" and a one-sentence English reason in "why"; otherwise leave both empty.
"kana" is your reply in hiragana and katakana only. "en" is a plain English translation. Set "done" when the scene has reached a natural end.`;
  const messages = history.map(h => ({ role: h.who === "me" ? "user" as const : "assistant" as const, content: h.jp }));
  if (!messages.length || messages[0].role !== "user") messages.unshift({ role: "user", content: "（会話を始めてください）" });
  return ask<RpTurn>(system, messages, {
    type: "object", additionalProperties: false, required: ["reply", "kana", "en", "fix", "why", "ok", "done"],
    properties: { reply: str, kana: str, en: str, fix: str, why: str, ok: { type: "boolean" }, done: { type: "boolean" } }
  });
}

export interface Notes { x: string; ex: string[] }
/** Explanation and examples for points with no built-in lesson (mostly N2). Cached by the caller. */
export function explain(pattern: string, meaning: string) {
  const system = `You write short grammar lessons for an English-speaking learner of Japanese.`;
  const prompt = `Grammar point: ${pattern} (${meaning}).
Write "x": two or three plain sentences explaining the meaning, when to use it, and how it differs from similar patterns.
Write "ex": three example sentences. Each one has this exact shape: Japanese sentence with the grammar part in braces | full reading in kana | English.
In the braces, put the grammar part as written; if it contains kanji, add its kana reading after a pipe, like {に関して|にかんして}.
Example: 時間が経つ{につれて}、痛みが消えた。|じかんがたつにつれて、いたみがきえた。|As time passed, the pain went away.`;
  return ask<Notes>(system, [{ role: "user", content: prompt }], {
    type: "object", additionalProperties: false, required: ["x", "ex"],
    properties: { x: str, ex: { type: "array", items: str } }
  }, 2000);
}

export interface SpeakCheck { score: number; fix: string; why: string; words: { w: string; r: string; m: string }[] }
/** Feedback on something the learner said freely; also suggests a few words worth mining. */
export function checkSpeech(prompt: string, said: string) {
  const system = `You are a supportive Japanese speaking coach. Judge naturalness, grammar and politeness for the situation. Be brief and concrete.`;
  return ask<SpeakCheck>(system, [{ role: "user", content: `Situation: ${prompt}\nThe learner said: ${said}\nGive "score" from 0 to 100, "fix" as a natural version (empty if already natural), "why" as one English sentence, and "words": up to three useful words from your version that the learner may not know, each with reading and English meaning.` }], {
    type: "object", additionalProperties: false, required: ["score", "fix", "why", "words"],
    properties: {
      score: { type: "integer" }, fix: str, why: str,
      words: { type: "array", items: { type: "object", additionalProperties: false, required: ["w", "r", "m"], properties: { w: str, r: str, m: str } } }
    }
  });
}

// ---------------- reader ----------------
export interface ChunkAnalysis { summary: string; level: string; en: string[]; vocab: { w: string; r: string; m: string }[]; grammar: { id: string; line: number }[] }
/** Translate a lesson's lines and pick out its key words and grammar, in chunks so long transcripts fit. */
export async function analyzeLines(title: string, lines: string[], points: { id: string; p: string; m: string }[], onChunk?: (done: number, total: number) => void): Promise<ChunkAnalysis> {
  const size = 60, out: ChunkAnalysis = { summary: "", level: "", en: [], vocab: [], grammar: [] };
  const list = points.map(g => `${g.id}: ${g.p} (${g.m})`).join("\n");
  const system = `You help an English-speaking learner of Japanese (around JLPT N4 to N3) study a text or video transcript.
Grammar points the learner's course covers, as "id: pattern (meaning)":
${list}`;
  for (let s = 0; s < lines.length; s += size) {
    const part = lines.slice(s, s + size);
    const first = s === 0;
    const prompt = `Title: ${title}
Lines ${s + 1}-${s + part.length} of ${lines.length}, numbered:
${part.map((l, i) => `${s + i + 1}. ${l}`).join("\n")}

Return:
- "en": a natural English translation of each numbered line, one string per line, in order (exactly ${part.length} strings).
- "vocab": up to 8 words from these lines that are most worth learning at N4-N3 (skip very basic words), each with reading and a short English meaning.
- "grammar": grammar points from the list above that clearly appear in these lines, as {"id", "line"} with the line number where it appears. Only ids from the list.
${first ? `- "summary": two or three English sentences on what the whole piece is about.\n- "level": the JLPT level that best fits it, one of N5, N4, N3, N2, N1.` : `- "summary" and "level": leave empty.`}`;
    const r = await ask<ChunkAnalysis>(system, [{ role: "user", content: prompt }], {
      type: "object", additionalProperties: false, required: ["summary", "level", "en", "vocab", "grammar"],
      properties: {
        summary: str, level: str, en: { type: "array", items: str },
        vocab: { type: "array", items: { type: "object", additionalProperties: false, required: ["w", "r", "m"], properties: { w: str, r: str, m: str } } },
        grammar: { type: "array", items: { type: "object", additionalProperties: false, required: ["id", "line"], properties: { id: str, line: { type: "integer" } } } }
      }
    }, 8000);
    if (first) { out.summary = r.summary; out.level = r.level; }
    for (let i = 0; i < part.length; i++) out.en[s + i] = r.en[i] || "";
    out.vocab.push(...r.vocab);
    out.grammar.push(...r.grammar.map(g => ({ id: g.id, line: g.line - 1 })));
    onChunk?.(Math.min(s + size, lines.length), lines.length);
  }
  return out;
}

export interface TutorTurn { reply: string; en: string }
/** Chat about the open lesson. Replies in simple Japanese unless the learner asks for an explanation in English. */
export function tutor(lesson: { title: string; text: string }, learning: string[], history: { who: "me" | "them"; text: string }[]) {
  const system = `You are a friendly Japanese tutor for an English-speaking learner around JLPT N4 to N3. You are discussing this lesson with them.
Lesson title: ${lesson.title}
Lesson text:
${lesson.text.slice(0, 8000)}

Words the learner is currently learning: ${learning.slice(0, 60).join("、") || "(none yet)"}
When you can, use those words and the lesson's grammar in your replies.
Reply in short, natural Japanese at the learner's level, then give an English translation in "en".
If the learner asks for an explanation (grammar, meaning, nuance), write "reply" in English with Japanese examples, and leave "en" empty.
For quizzes, ask one question at a time and wait for the answer.`;
  const messages = history.map(h => ({ role: h.who === "me" ? "user" as const : "assistant" as const, content: h.text }));
  return ask<TutorTurn>(system, messages, { type: "object", additionalProperties: false, required: ["reply", "en"], properties: { reply: str, en: str } }, 2000);
}

/** English for one line, using its neighbours as context. */
export async function translateLine(jp: string, before: string[], after: string[]) {
  const r = await ask<{ en: string }>(`You translate Japanese into natural English for a learner. Translate only the target line; the other lines are context.`,
    [{ role: "user", content: `Context before:\n${before.join("\n") || "(none)"}\n\nTarget line:\n${jp}\n\nContext after:\n${after.join("\n") || "(none)"}` }],
    { type: "object", additionalProperties: false, required: ["en"], properties: { en: str } }, 600);
  return r.en;
}
