import type { ApiErrorBody } from "@/lib/types";

/**
 * Where the API lives. Defaults to the built-in mock; set NEXT_PUBLIC_API_URL
 * (for example http://localhost:8080/api/v1) to talk to the real backend.
 */
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api/mock";

function baseUrl(): string {
  if (/^https?:\/\//.test(API_URL) || typeof window !== "undefined") return API_URL;
  // Server-side fetch needs an absolute URL to reach this app's own mock routes.
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000") + API_URL;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// The access token for requests made in the browser. Server-side callers pass
// `token` explicitly, because module state there is shared between users.
let browserToken: string | null = null;

export function setAccessToken(token: string | null) {
  browserToken = token;
}

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  query?: object;
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", query, body, signal } = options;
  const token = options.token ?? (typeof window !== "undefined" ? browserToken : null);

  const search = new URLSearchParams();
  for (const [key, value] of Object.entries((query ?? {}) as Record<string, QueryValue>)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const url = `${baseUrl()}${path}${search.size ? `?${search}` : ""}`;

  const response = await fetch(url, {
    method,
    signal,
    headers: {
      Accept: "application/json",
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) return undefined as T;

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (data ?? {}) as Partial<ApiErrorBody>;
    throw new ApiError(
      response.status,
      error.code ?? "UNKNOWN",
      error.message ?? "Something went wrong. Try again.",
      error.fieldErrors,
    );
  }
  return data as T;
}
