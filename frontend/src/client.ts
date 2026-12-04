let csrf = "";
export async function api<T>(
  path: string,
  method = "GET",
  data?: unknown,
): Promise<T> {
  if (method !== "GET" && !csrf) await api("/auth/me");
  const response = await fetch("/api/v1" + path, {
    method,
    keepalive: method === "POST" && path.endsWith("/pause"),
    headers: {
      ...(data === undefined ? {} : { "Content-Type": "application/json" }),
      ...(csrf ? { "X-CSRF-Token": csrf } : {}),
    },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(payload?.error ?? "The Braincepto server is unavailable.");
  if (payload?.csrf) csrf = payload.csrf;
  return payload as T;
}
export type Account = {
  id: string;
  name: string;
  email: string;
  credits: number;
  verified: boolean;
  role: string;
  leaderboard: boolean;
};
export type Me = {
  user: Account | null;
  child?: { id: string } | null;
  csrf: string;
};
export type GameSession = {
  id: string;
  seed: number;
  difficulty: number;
  status: string;
  remaining: number;
  state: import("./games/Board").BoardState | null;
  score: number | null;
};
