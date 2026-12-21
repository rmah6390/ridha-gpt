import { answerQuestion, parseRequest } from "./_shared/answer.mjs";

const json = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  body: JSON.stringify(body)
});

export const handler = async (event) => {
  if (!["GET", "POST"].includes(event.httpMethod)) return json(405, { error: "Method not allowed." });
  const request = parseRequest(event);
  if (!request) return json(400, { error: "Enter a question between 1 and 600 characters." });
  try {
    return json(200, await answerQuestion(request.question, request.history));
  } catch (error) {
    console.error("Profile unavailable", { name: error.name });
    return json(503, { error: "The assistant is temporarily unavailable. Please try again." });
  }
};
