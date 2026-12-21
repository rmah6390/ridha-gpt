import { answerQuestion, parseRequest } from "./_shared/answer.mjs";

const sse = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" },
  body: "data: " + JSON.stringify(body) + "\n\n"
});

export const handler = async (event) => {
  if (!["GET", "POST"].includes(event.httpMethod)) return sse(405, { error: "Method not allowed." });
  const request = parseRequest(event);
  if (!request) return sse(400, { error: "Enter a question between 1 and 600 characters." });
  try { return sse(200, await answerQuestion(request.question, request.history)); }
  catch { return sse(503, { error: "The assistant is temporarily unavailable." }); }
};
