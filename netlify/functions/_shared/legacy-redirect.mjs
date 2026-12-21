// A temporary redirect preserves the HTTP method and POST body. Neither legacy
// function invokes OpenAI: both route clients to the same protected function.
export function redirectToProtectedAnswer(event, stream = false) {
  const query = new URLSearchParams(event.queryStringParameters || {});
  if (stream) query.set("format", "sse");
  const suffix = query.toString();
  return {
    statusCode: 307,
    headers: { Location: "/api/ask" + (suffix ? "?" + suffix : ""), "Cache-Control": "no-store" },
    body: ""
  };
}
