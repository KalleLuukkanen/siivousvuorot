// Shared fetch helper for the app's own API.
// Paths are relative ("/api/..."): the API is on the same address as the page, behind Vite's
// proxy in development and the host's rewrite in production, so the session cookie goes along.

export class ApiError extends Error {
  status: number;
  // The whole error body, for errors that carry more than a message (e.g. conflictDates)
  body: unknown;

  constructor(status: number, message: string, body: unknown = null) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  if (!res.ok) {
    // The server answers errors as { message }, but fall back if the body isn't JSON
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, body?.message ?? res.statusText, body);
  }

  return res.json() as Promise<T>;
}
