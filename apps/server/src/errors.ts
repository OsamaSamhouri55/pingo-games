// One error shape for every API response (OPS-014): {"error": "<code>"} as JSON. The web client keys off the code.
export const jsonError = (code: string, status: number, headers: Record<string, string> = {}) =>
  Response.json({ error: code }, { status, headers });
