import { answerQuestion, parseRequest } from "./_shared/answer.mjs";

// Netlify enforces this rule at the network edge, before invoking the AI function.
// Keep all paid answers on this one path so legacy endpoints cannot skip the rule.
export const config = {
  path: "/api/ask",
  rateLimit: {
    windowLimit: 10,
    windowSize: 180,
    aggregateBy: ["ip", "domain"]
  }
};

export default async function portfolioAnswer(request) {
  const url = new URL(request.url);
  const stream = url.searchParams.get("format") === "sse";
  const respond = (status, data) => new Response(
    stream ? `data: ${JSON.stringify(data)}\n\n` : JSON.stringify(data),
    { status, headers: { "Content-Type": stream ? "text/event-stream" : "application/json", "Cache-Control": "no-store" } }
  );

  if (!["GET", "POST"].includes(request.method)) return respond(405, { error: "Method not allowed." });
  // Do not accept paid requests through another path if this function is ever misrouted.
  if (url.pathname !== "/api/ask") return respond(404, { error: "Not found." });
  let body;
  try { if (request.method === "POST") body = await request.text(); }
  catch { return respond(400, { error: "Unable to read question." }); }
  const parsed = parseRequest({ httpMethod: request.method, body, queryStringParameters: Object.fromEntries(url.searchParams) });
  if (!parsed) return respond(400, { error: "Enter a question between 1 and 600 characters." });
  try {
    return respond(200, await answerQuestion(parsed.question, parsed.history));
  } catch (error) {
    console.error("Profile unavailable", { name: error.name });
    return respond(503, { error: "The assistant is temporarily unavailable. Please try again." });
  }
}
