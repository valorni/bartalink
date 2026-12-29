/**
 * Stand-in for the BartaLink backend while it is being built. Every request
 * under /api/mock/* is answered from the in-memory mock in src/lib/mock.
 * Point NEXT_PUBLIC_API_URL at the real API to stop using it.
 */
import { handle, HttpError, userIdFromAuthHeader } from "@/lib/mock/handlers";
import type { ApiErrorBody } from "@/lib/types";

async function respond(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname
    .replace(/^\/api\/mock/, "")
    .split("/")
    .filter(Boolean);

  let body: Record<string, unknown> = {};
  if (request.method !== "GET" && request.method !== "DELETE") {
    try {
      const parsed: unknown = await request.json();
      if (parsed && typeof parsed === "object") body = parsed as Record<string, unknown>;
    } catch {
      // No body, or not JSON: handlers report the missing fields.
    }
  }

  try {
    const data = handle(
      request.method,
      path,
      url.searchParams,
      body,
      userIdFromAuthHeader(request.headers.get("authorization")),
    );
    return data === undefined ? new Response(null, { status: 204 }) : Response.json(data);
  } catch (error) {
    if (!(error instanceof HttpError)) throw error;
    const errorBody: ApiErrorBody = {
      code: error.code,
      message: error.message,
      fieldErrors: error.fieldErrors,
    };
    return Response.json(errorBody, { status: error.status });
  }
}

export const GET = respond;
export const POST = respond;
export const PATCH = respond;
export const DELETE = respond;
