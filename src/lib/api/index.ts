/**
 * Typed functions for every endpoint the frontend uses. Screens import from
 * here and never call fetch directly, so swapping the mock for the real API
 * only touches this folder.
 *
 * Each function takes an optional `token` last, for server-side calls. In the
 * browser the token set with setAccessToken() is used.
 */
import type {
  AuthSession,
  Category,
  Exchange,
  ExchangeStatus,
  ID,
  Listing,
  ListingFilters,
  ListingInput,
  Location,
  Message,
  OfferInput,
  OfferStatus,
  Page,
  PublicProfile,
  Report,
  ReportInput,
  Review,
  ReviewInput,
  SwapOffer,
  User,
} from "@/lib/types";
import { request } from "./client";

export { ApiError, setAccessToken } from "./client";

type Token = string | null;
interface Ack {
  message: string;
}

export const auth = {
  register: (body: { firstName: string; lastName: string; email: string; password: string }) =>
    request<Ack>("/auth/register", { method: "POST", body }),
  verifyEmail: (body: { email: string; code: string }) =>
    request<AuthSession>("/auth/verify-email", { method: "POST", body }),
  resendVerification: (email: string) =>
    request<Ack>("/auth/resend-verification", { method: "POST", body: { email } }),
  login: (body: { email: string; password: string }) =>
    request<AuthSession>("/auth/login", { method: "POST", body }),
  refresh: (refreshToken: string) =>
    request<AuthSession>("/auth/refresh", { method: "POST", body: { refreshToken } }),
  logout: (token?: Token) => request<void>("/auth/logout", { method: "POST", token }),
  forgotPassword: (email: string) =>
    request<Ack>("/auth/forgot-password", { method: "POST", body: { email } }),
  resetPassword: (body: { email: string; code: string; password: string }) =>
    request<Ack>("/auth/reset-password", { method: "POST", body }),
};

export interface ProfileUpdate {
  firstName?: string;
  lastName?: string;
  phone?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  location?: Location | null;
}

export const users = {
  me: (token?: Token) => request<User>("/users/me", { token }),
  updateMe: (body: ProfileUpdate, token?: Token) =>
    request<User>("/users/me", { method: "PATCH", body, token }),
  get: (id: ID) => request<PublicProfile>(`/users/${id}`),
  reviews: (id: ID, query?: { page?: number; pageSize?: number }) =>
    request<Page<Review>>(`/users/${id}/reviews`, { query }),
};

export const categories = {
  list: () => request<Category[]>("/categories"),
};

export const listings = {
  /** Available listings only. */
  search: (filters: ListingFilters = {}) =>
    request<Page<Listing>>("/listings", { query: filters }),
  mine: (token?: Token) => request<Listing[]>("/listings/mine", { token }),
  get: (id: ID) => request<Listing>(`/listings/${id}`),
  create: (body: ListingInput, token?: Token) =>
    request<Listing>("/listings", { method: "POST", body, token }),
  update: (id: ID, body: Partial<ListingInput>, token?: Token) =>
    request<Listing>(`/listings/${id}`, { method: "PATCH", body, token }),
  remove: (id: ID, token?: Token) =>
    request<void>(`/listings/${id}`, { method: "DELETE", token }),
};

export const offers = {
  list: (query: { direction?: "sent" | "received"; status?: OfferStatus } = {}, token?: Token) =>
    request<SwapOffer[]>("/offers", { query, token }),
  get: (id: ID, token?: Token) => request<SwapOffer>(`/offers/${id}`, { token }),
  create: (body: OfferInput, token?: Token) =>
    request<SwapOffer>("/offers", { method: "POST", body, token }),
  /** Accepting creates the exchange and reserves both listings. */
  accept: (id: ID, token?: Token) =>
    request<Exchange>(`/offers/${id}/accept`, { method: "POST", token }),
  reject: (id: ID, token?: Token) =>
    request<SwapOffer>(`/offers/${id}/reject`, { method: "POST", token }),
  cancel: (id: ID, token?: Token) =>
    request<SwapOffer>(`/offers/${id}/cancel`, { method: "POST", token }),
  messages: (id: ID, token?: Token) => request<Message[]>(`/offers/${id}/messages`, { token }),
  sendMessage: (id: ID, body: string, token?: Token) =>
    request<Message>(`/offers/${id}/messages`, { method: "POST", body: { body }, token }),
};

export const exchanges = {
  list: (query: { status?: ExchangeStatus } = {}, token?: Token) =>
    request<Exchange[]>("/exchanges", { query, token }),
  get: (id: ID, token?: Token) => request<Exchange>(`/exchanges/${id}`, { token }),
  /** Completes the exchange once both users have confirmed. */
  confirm: (id: ID, token?: Token) =>
    request<Exchange>(`/exchanges/${id}/confirm`, { method: "POST", token }),
  cancel: (id: ID, token?: Token) =>
    request<Exchange>(`/exchanges/${id}/cancel`, { method: "POST", token }),
  review: (id: ID, body: ReviewInput, token?: Token) =>
    request<Review>(`/exchanges/${id}/reviews`, { method: "POST", body, token }),
};

export const reports = {
  create: (body: ReportInput, token?: Token) =>
    request<Report>("/reports", { method: "POST", body, token }),
};
