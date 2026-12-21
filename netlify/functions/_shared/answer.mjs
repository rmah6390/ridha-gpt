import { SYSTEM_PROMPT, getOpenAI, buildContext, loadResume } from "./rag.mjs";
import { profileAnswer } from "../../../frontend/src/lib/profileAnswers.mjs";

let cooldownUntil = 0;
const local = (question, profile) => ({ answer: profileAnswer(question, profile), mode: "profile" });

export async function answerQuestion(question) {
  const profile = await loadResume();
  if (!process.env.OPENAI_API_KEY || Date.now() < cooldownUntil) return local(question, profile);
  try {
    const { context } = await buildContext(question);
    const result = await getOpenAI().chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.25,
      max_tokens: 350,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: "Profile Context:\n" + context + "\n\nUser Question:\n" + question }
      ]
    });
    const answer = result.choices?.[0]?.message?.content?.trim();
    return answer ? { answer, mode: "ai" } : local(question, profile);
  } catch (error) {
    // Keep deployment details and upstream error messages out of public responses.
    console.warn("AI unavailable", { status: error.status, code: error.code });
    cooldownUntil = Date.now() + (error.status === 429 ? 5 * 60_000 : 30_000);
    return local(question, profile);
  }
}

export function parseQuestion(event) {
  let payload = {};
  if (event.httpMethod === "POST") {
    try { payload = JSON.parse(event.body || "{}"); } catch { return null; }
  }
  const raw = payload?.question ?? payload?.q ?? event.queryStringParameters?.q;
  if (typeof raw !== "string") return null;
  const question = raw.trim();
  return question && question.length <= 600 ? question : null;
}
