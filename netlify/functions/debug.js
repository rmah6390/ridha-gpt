export const handler = async () => ({
  statusCode: 404,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  body: JSON.stringify({ error: "Not found." })
});
