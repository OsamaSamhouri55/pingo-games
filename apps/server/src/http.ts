// One error shape for every route: { "error": "<code>" } with the HTTP status. The web app matches on the code,
// so the code strings are part of the contract (see docs/api.md).
export function jsonError(status: number, code: string): Response {
  return Response.json({ error: code }, { status });
}
