/**
 * Mock API: the endpoints the frontend expects from the BartaLink backend,
 * with the barter rules from project-overview.md applied to the in-memory db.
 * Served by src/app/api/mock/[...path]/route.ts.
 */
import type {
  AuthSession,
  Exchange,
  Listing,
  Page,
  PublicProfile,
  Report,
  Review,
  SwapOffer,
  User,
} from "@/lib/types";
import {
  db,
  MOCK_OTP,
  type ExchangeRecord,
  type ListingRecord,
  type OfferRecord,
  type ReviewRecord,
  type UserRecord,
} from "./db";

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fieldErrors?: Record<string, string>,
  ) {
    super(message);
  }
}

type Body = Record<string, unknown>;

interface Ctx {
  params: Record<string, string>;
  query: URLSearchParams;
  body: Body;
  userId: string | null;
}

type Handler = (ctx: Ctx) => unknown;

const ACCESS_PREFIX = "mock-access.";
const REFRESH_PREFIX = "mock-refresh.";

const now = () => new Date().toISOString();
const newId = () => crypto.randomUUID();

// ── Helpers ──────────────────────────────────────────────────────────────

const notFound = (what: string) => new HttpError(404, "NOT_FOUND", `${what} not found`);
const forbidden = (message: string) => new HttpError(403, "FORBIDDEN", message);
const conflict = (message: string) => new HttpError(409, "CONFLICT", message);
const invalid = (field: string, message: string) =>
  new HttpError(422, "VALIDATION_ERROR", message, { [field]: message });

function text(body: Body, key: string, label = key): string {
  const value = body[key];
  if (typeof value !== "string" || !value.trim()) throw invalid(key, `${label} is required`);
  return value.trim();
}

function optionalText(body: Body, key: string): string | null {
  const value = body[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function oneOf<T extends string>(body: Body, key: string, allowed: readonly T[]): T {
  const value = body[key];
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    throw invalid(key, `${key} must be one of ${allowed.join(", ")}`);
  }
  return value as T;
}

function location(body: Body) {
  const value = body.location;
  if (!value || typeof value !== "object") throw invalid("location", "location is required");
  const loc = value as Body;
  return { city: text(loc, "city"), state: text(loc, "state") };
}

function requireUser(ctx: Ctx): UserRecord {
  const user = db.users.find((u) => u.id === ctx.userId);
  if (!user) throw new HttpError(401, "UNAUTHENTICATED", "Sign in to continue");
  if (user.status === "SUSPENDED") throw forbidden("This account is suspended");
  return user;
}

function session(user: UserRecord): AuthSession {
  return {
    accessToken: ACCESS_PREFIX + user.id,
    refreshToken: REFRESH_PREFIX + user.id,
    user: toUser(user),
  };
}

/** Reads the user id out of an Authorization header, if it carries a mock token. */
export function userIdFromAuthHeader(header: string | null): string | null {
  const prefix = `Bearer ${ACCESS_PREFIX}`;
  return header?.startsWith(prefix) ? header.slice(prefix.length) : null;
}

function paginate<T>(items: T[], query: URLSearchParams): Page<T> {
  const page = Math.max(1, Number(query.get("page")) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(query.get("pageSize")) || 12));
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page,
    pageSize,
    totalItems: items.length,
    totalPages: Math.max(1, Math.ceil(items.length / pageSize)),
  };
}

// ── Record → API shape ───────────────────────────────────────────────────

function toProfile(user: UserRecord): PublicProfile {
  const reviews = db.reviews.filter((r) => r.revieweeId === user.id);
  const completedSwaps = db.exchanges.filter(
    (e) => e.status === "COMPLETED" && e.confirmedByUserIds.includes(user.id),
  ).length;
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    location: user.location,
    ratingAverage: reviews.length
      ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) * 10) / 10
      : null,
    reviewCount: reviews.length,
    completedSwaps,
    createdAt: user.createdAt,
  };
}

function toUser(user: UserRecord): User {
  return {
    ...toProfile(user),
    email: user.email,
    phone: user.phone,
    emailVerified: user.emailVerified,
    role: user.role,
    status: user.status,
  };
}

const profileOf = (userId: string) => toProfile(db.users.find((u) => u.id === userId)!);

function toListing(record: ListingRecord): Listing {
  const { ownerId, categoryId, ...rest } = record;
  return {
    ...rest,
    owner: profileOf(ownerId),
    category: db.categories.find((c) => c.id === categoryId)!,
  };
}

function toOffer(record: OfferRecord): SwapOffer {
  return {
    id: record.id,
    listing: toListing(findListing(record.listingId)),
    offeredListing: toListing(findListing(record.offeredListingId)),
    sender: profileOf(record.senderId),
    receiver: profileOf(record.receiverId),
    note: record.note,
    status: record.status,
    exchangeId: db.exchanges.find((e) => e.offerId === record.id)?.id ?? null,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function toExchange(record: ExchangeRecord): Exchange {
  return {
    id: record.id,
    offer: toOffer(findOffer(record.offerId)),
    status: record.status,
    confirmedByUserIds: record.confirmedByUserIds,
    reviewedByUserIds: db.reviews
      .filter((r) => r.exchangeId === record.id)
      .map((r) => r.reviewerId),
    createdAt: record.createdAt,
    completedAt: record.completedAt,
  };
}

function toReview(record: ReviewRecord): Review {
  return {
    id: record.id,
    exchangeId: record.exchangeId,
    reviewer: profileOf(record.reviewerId),
    revieweeId: record.revieweeId,
    rating: record.rating,
    comment: record.comment,
    createdAt: record.createdAt,
  };
}

// ── Lookups ──────────────────────────────────────────────────────────────

function findListing(id: string): ListingRecord {
  const listing = db.listings.find((l) => l.id === id);
  if (!listing) throw notFound("Listing");
  return listing;
}

function findOffer(id: string): OfferRecord {
  const offer = db.offers.find((o) => o.id === id);
  if (!offer) throw notFound("Offer");
  return offer;
}

/** Finds an offer and checks the user is one of its two parties. */
function findOfferFor(id: string, user: UserRecord): OfferRecord {
  const offer = findOffer(id);
  if (offer.senderId !== user.id && offer.receiverId !== user.id) throw notFound("Offer");
  return offer;
}

function findExchangeFor(id: string, user: UserRecord) {
  const exchange = db.exchanges.find((e) => e.id === id);
  const offer = exchange && findOffer(exchange.offerId);
  if (!exchange || !offer || (offer.senderId !== user.id && offer.receiverId !== user.id)) {
    throw notFound("Exchange");
  }
  return { exchange, offer };
}

function setListingStatus(ids: string[], status: ListingRecord["status"]) {
  for (const id of ids) {
    const listing = findListing(id);
    listing.status = status;
    listing.updatedAt = now();
  }
}

const newestFirst = <T extends { createdAt: string }>(a: T, b: T) =>
  b.createdAt.localeCompare(a.createdAt);

// ── Auth ─────────────────────────────────────────────────────────────────

const register: Handler = ({ body }) => {
  const email = text(body, "email").toLowerCase();
  const password = text(body, "password");
  if (!/^\S+@\S+\.\S+$/.test(email)) throw invalid("email", "Enter a valid email address");
  if (password.length < 8) throw invalid("password", "Password must be at least 8 characters");
  if (db.users.some((u) => u.email === email)) {
    throw invalid("email", "An account with this email already exists");
  }
  db.users.push({
    id: newId(),
    email,
    password,
    firstName: text(body, "firstName", "First name"),
    lastName: text(body, "lastName", "Last name"),
    phone: null,
    avatarUrl: null,
    bio: null,
    location: null,
    emailVerified: false,
    role: "USER",
    status: "ACTIVE",
    createdAt: now(),
  });
  return { message: `Verification code sent to ${email}` };
};

const verifyEmail: Handler = ({ body }) => {
  const email = text(body, "email").toLowerCase();
  const user = db.users.find((u) => u.email === email);
  if (!user || text(body, "code") !== MOCK_OTP) throw invalid("code", "That code is not correct");
  user.emailVerified = true;
  return session(user);
};

const resendVerification: Handler = ({ body }) => {
  text(body, "email");
  return { message: "Verification code sent" };
};

const login: Handler = ({ body }) => {
  const email = text(body, "email").toLowerCase();
  const password = text(body, "password");
  const user = db.users.find((u) => u.email === email && u.password === password);
  if (!user) throw new HttpError(401, "INVALID_CREDENTIALS", "Email or password is incorrect");
  if (user.status === "SUSPENDED") throw forbidden("This account is suspended");
  if (!user.emailVerified) {
    throw new HttpError(403, "EMAIL_NOT_VERIFIED", "Verify your email to sign in");
  }
  return session(user);
};

const refresh: Handler = ({ body }) => {
  const token = text(body, "refreshToken");
  const user = token.startsWith(REFRESH_PREFIX)
    ? db.users.find((u) => u.id === token.slice(REFRESH_PREFIX.length))
    : undefined;
  if (!user) throw new HttpError(401, "INVALID_REFRESH_TOKEN", "Sign in again");
  return session(user);
};

const forgotPassword: Handler = ({ body }) => {
  text(body, "email");
  // Same answer whether or not the account exists.
  return { message: "If that email has an account, a reset code is on its way" };
};

const resetPassword: Handler = ({ body }) => {
  const email = text(body, "email").toLowerCase();
  const password = text(body, "password");
  if (password.length < 8) throw invalid("password", "Password must be at least 8 characters");
  const user = db.users.find((u) => u.email === email);
  if (!user || text(body, "code") !== MOCK_OTP) throw invalid("code", "That code is not correct");
  user.password = password;
  return { message: "Password updated" };
};

// ── Users ────────────────────────────────────────────────────────────────

const getMe: Handler = (ctx) => toUser(requireUser(ctx));

const updateMe: Handler = (ctx) => {
  const user = requireUser(ctx);
  const { body } = ctx;
  if ("firstName" in body) user.firstName = text(body, "firstName", "First name");
  if ("lastName" in body) user.lastName = text(body, "lastName", "Last name");
  if ("phone" in body) user.phone = optionalText(body, "phone");
  if ("bio" in body) user.bio = optionalText(body, "bio");
  if ("avatarUrl" in body) user.avatarUrl = optionalText(body, "avatarUrl");
  if ("location" in body) user.location = body.location === null ? null : location(body);
  return toUser(user);
};

const getUser: Handler = ({ params }) => {
  const user = db.users.find((u) => u.id === params.id);
  if (!user) throw notFound("User");
  return toProfile(user);
};

const getUserReviews: Handler = ({ params, query }) =>
  paginate(
    db.reviews
      .filter((r) => r.revieweeId === params.id)
      .sort(newestFirst)
      .map(toReview),
    query,
  );

// ── Categories and listings ──────────────────────────────────────────────

const getCategories: Handler = () => db.categories;

const getListings: Handler = ({ query }) => {
  const q = query.get("q")?.trim().toLowerCase();
  const categoryId = query.get("categoryId");
  const type = query.get("type");
  const state = query.get("state")?.toLowerCase();
  const city = query.get("city")?.toLowerCase();
  const ownerId = query.get("ownerId");

  const matches = db.listings.filter(
    (l) =>
      l.status === "AVAILABLE" &&
      (!q || `${l.title} ${l.description} ${l.wantedInExchange}`.toLowerCase().includes(q)) &&
      (!categoryId || l.categoryId === categoryId) &&
      (!type || l.type === type) &&
      (!state || l.location.state.toLowerCase() === state) &&
      (!city || l.location.city.toLowerCase() === city) &&
      (!ownerId || l.ownerId === ownerId),
  );
  return paginate(matches.sort(newestFirst).map(toListing), query);
};

/** The signed-in user's own listings, in every status except removed. */
const getMyListings: Handler = (ctx) => {
  const user = requireUser(ctx);
  return db.listings
    .filter((l) => l.ownerId === user.id && l.status !== "REMOVED")
    .sort(newestFirst)
    .map(toListing);
};

const getListing: Handler = ({ params }) => {
  const listing = findListing(params.id);
  if (listing.status === "REMOVED") throw notFound("Listing");
  return toListing(listing);
};

function listingFields(body: Body) {
  const type = oneOf(body, "type", ["GOODS", "SERVICE"] as const);
  const categoryId = text(body, "categoryId", "Category");
  const category = db.categories.find((c) => c.id === categoryId);
  if (!category) throw invalid("categoryId", "Choose a category");
  if (category.type !== type) {
    throw invalid("categoryId", `That category is not for ${type.toLowerCase()}`);
  }
  const images = Array.isArray(body.images)
    ? body.images.filter((i): i is string => typeof i === "string")
    : [];
  return {
    type,
    categoryId,
    title: text(body, "title", "Title"),
    description: text(body, "description", "Description"),
    condition:
      type === "GOODS" ? oneOf(body, "condition", ["NEW", "LIKE_NEW", "GOOD", "FAIR"] as const) : null,
    images,
    wantedInExchange: text(body, "wantedInExchange", "What you want in exchange"),
    location: location(body),
  };
}

const createListing: Handler = (ctx) => {
  const user = requireUser(ctx);
  const timestamp = now();
  const record: ListingRecord = {
    id: newId(),
    ownerId: user.id,
    ...listingFields(ctx.body),
    status: "AVAILABLE",
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  db.listings.push(record);
  return toListing(record);
};

function findOwnEditableListing(ctx: Ctx): ListingRecord {
  const user = requireUser(ctx);
  const listing = findListing(ctx.params.id);
  if (listing.ownerId !== user.id) throw forbidden("You can only change your own listings");
  if (listing.status !== "AVAILABLE") {
    throw conflict("This listing is part of a swap and can't be changed");
  }
  return listing;
}

const updateListing: Handler = (ctx) => {
  const listing = findOwnEditableListing(ctx);
  // Fields left out of the request keep their current value.
  Object.assign(listing, listingFields({ ...listing, ...ctx.body }), { updatedAt: now() });
  return toListing(listing);
};

const removeListing: Handler = (ctx) => {
  const listing = findOwnEditableListing(ctx);
  listing.status = "REMOVED";
  listing.updatedAt = now();
  // Offers still waiting on this listing can't go ahead.
  for (const offer of db.offers) {
    const involved = offer.listingId === listing.id || offer.offeredListingId === listing.id;
    if (involved && offer.status === "PENDING") {
      offer.status = "CANCELLED";
      offer.updatedAt = now();
    }
  }
};

// ── Offers and messages ──────────────────────────────────────────────────

const createOffer: Handler = (ctx) => {
  const user = requireUser(ctx);
  const target = findListing(text(ctx.body, "listingId"));
  const offered = findListing(text(ctx.body, "offeredListingId"));

  if (target.ownerId === user.id) throw conflict("You can't make an offer on your own listing");
  if (offered.ownerId !== user.id) throw forbidden("You can only offer your own listings");
  if (target.status !== "AVAILABLE") throw conflict("This listing is no longer available");
  if (offered.status !== "AVAILABLE") throw conflict("The listing you offered is not available");
  const duplicate = db.offers.some(
    (o) =>
      o.status === "PENDING" &&
      o.senderId === user.id &&
      o.listingId === target.id &&
      o.offeredListingId === offered.id,
  );
  if (duplicate) throw conflict("You already have a pending offer with these two listings");

  const timestamp = now();
  const record: OfferRecord = {
    id: newId(),
    listingId: target.id,
    offeredListingId: offered.id,
    senderId: user.id,
    receiverId: target.ownerId,
    note: optionalText(ctx.body, "note"),
    status: "PENDING",
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  db.offers.push(record);
  return toOffer(record);
};

/** ?direction=sent | received. Without it, both. */
const getOffers: Handler = (ctx) => {
  const user = requireUser(ctx);
  const direction = ctx.query.get("direction");
  const status = ctx.query.get("status");
  return db.offers
    .filter(
      (o) =>
        ((direction !== "received" && o.senderId === user.id) ||
          (direction !== "sent" && o.receiverId === user.id)) &&
        (!status || o.status === status),
    )
    .sort(newestFirst)
    .map(toOffer);
};

const getOffer: Handler = (ctx) => toOffer(findOfferFor(ctx.params.id, requireUser(ctx)));

function resolvePendingOffer(ctx: Ctx, actor: "sender" | "receiver"): OfferRecord {
  const user = requireUser(ctx);
  const offer = findOfferFor(ctx.params.id, user);
  const actorId = actor === "sender" ? offer.senderId : offer.receiverId;
  if (actorId !== user.id) {
    throw forbidden(
      actor === "sender"
        ? "Only the person who made the offer can cancel it"
        : "Only the listing owner can respond to this offer",
    );
  }
  if (offer.status !== "PENDING") throw conflict(`This offer is already ${offer.status.toLowerCase()}`);
  return offer;
}

const acceptOffer: Handler = (ctx) => {
  const offer = resolvePendingOffer(ctx, "receiver");
  const listingIds = [offer.listingId, offer.offeredListingId];
  if (listingIds.some((id) => findListing(id).status !== "AVAILABLE")) {
    throw conflict("One of the listings is no longer available");
  }

  const timestamp = now();
  offer.status = "ACCEPTED";
  offer.updatedAt = timestamp;
  setListingStatus(listingIds, "RESERVED");

  // Any other pending offer that involves either listing can no longer happen.
  for (const other of db.offers) {
    const overlaps =
      listingIds.includes(other.listingId) || listingIds.includes(other.offeredListingId);
    if (other.id !== offer.id && other.status === "PENDING" && overlaps) {
      other.status = "REJECTED";
      other.updatedAt = timestamp;
    }
  }

  const exchange: ExchangeRecord = {
    id: newId(),
    offerId: offer.id,
    status: "ACTIVE",
    confirmedByUserIds: [],
    createdAt: timestamp,
    completedAt: null,
  };
  db.exchanges.push(exchange);
  return toExchange(exchange);
};

const rejectOffer: Handler = (ctx) => {
  const offer = resolvePendingOffer(ctx, "receiver");
  offer.status = "REJECTED";
  offer.updatedAt = now();
  return toOffer(offer);
};

const cancelOffer: Handler = (ctx) => {
  const offer = resolvePendingOffer(ctx, "sender");
  offer.status = "CANCELLED";
  offer.updatedAt = now();
  return toOffer(offer);
};

const getMessages: Handler = (ctx) => {
  const offer = findOfferFor(ctx.params.id, requireUser(ctx));
  return db.messages
    .filter((m) => m.offerId === offer.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
};

const sendMessage: Handler = (ctx) => {
  const user = requireUser(ctx);
  const offer = findOfferFor(ctx.params.id, user);
  if (offer.status === "REJECTED" || offer.status === "CANCELLED") {
    throw conflict("This conversation is closed");
  }
  const message = {
    id: newId(),
    offerId: offer.id,
    senderId: user.id,
    body: text(ctx.body, "body", "Message"),
    createdAt: now(),
  };
  db.messages.push(message);
  return message;
};

// ── Exchanges and reviews ────────────────────────────────────────────────

const getExchanges: Handler = (ctx) => {
  const user = requireUser(ctx);
  const status = ctx.query.get("status");
  return db.exchanges
    .filter((e) => {
      const offer = findOffer(e.offerId);
      const mine = offer.senderId === user.id || offer.receiverId === user.id;
      return mine && (!status || e.status === status);
    })
    .sort(newestFirst)
    .map(toExchange);
};

const getExchange: Handler = (ctx) =>
  toExchange(findExchangeFor(ctx.params.id, requireUser(ctx)).exchange);

const confirmExchange: Handler = (ctx) => {
  const user = requireUser(ctx);
  const { exchange, offer } = findExchangeFor(ctx.params.id, user);
  if (exchange.status !== "ACTIVE") throw conflict(`This exchange is ${exchange.status.toLowerCase()}`);
  if (!exchange.confirmedByUserIds.includes(user.id)) exchange.confirmedByUserIds.push(user.id);

  if (exchange.confirmedByUserIds.length === 2) {
    exchange.status = "COMPLETED";
    exchange.completedAt = now();
    setListingStatus([offer.listingId, offer.offeredListingId], "SWAPPED");
  }
  return toExchange(exchange);
};

const cancelExchange: Handler = (ctx) => {
  const { exchange, offer } = findExchangeFor(ctx.params.id, requireUser(ctx));
  if (exchange.status !== "ACTIVE") throw conflict(`This exchange is ${exchange.status.toLowerCase()}`);
  exchange.status = "CANCELLED";
  setListingStatus([offer.listingId, offer.offeredListingId], "AVAILABLE");
  return toExchange(exchange);
};

const createReview: Handler = (ctx) => {
  const user = requireUser(ctx);
  const { exchange, offer } = findExchangeFor(ctx.params.id, user);
  if (exchange.status !== "COMPLETED") {
    throw conflict("You can leave a review once the exchange is completed");
  }
  if (db.reviews.some((r) => r.exchangeId === exchange.id && r.reviewerId === user.id)) {
    throw conflict("You have already reviewed this exchange");
  }
  const rating = Number(ctx.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw invalid("rating", "Rating must be between 1 and 5");
  }
  const record: ReviewRecord = {
    id: newId(),
    exchangeId: exchange.id,
    reviewerId: user.id,
    revieweeId: offer.senderId === user.id ? offer.receiverId : offer.senderId,
    rating: rating as ReviewRecord["rating"],
    comment: optionalText(ctx.body, "comment"),
    createdAt: now(),
  };
  db.reviews.push(record);
  return toReview(record);
};

// ── Reports ──────────────────────────────────────────────────────────────

const createReport: Handler = (ctx) => {
  const user = requireUser(ctx);
  const targetType = oneOf(ctx.body, "targetType", ["LISTING", "USER"] as const);
  const targetId = text(ctx.body, "targetId");
  const exists =
    targetType === "LISTING"
      ? db.listings.some((l) => l.id === targetId)
      : db.users.some((u) => u.id === targetId);
  if (!exists) throw notFound(targetType === "LISTING" ? "Listing" : "User");

  const report: Report = {
    id: newId(),
    reporterId: user.id,
    targetType,
    targetId,
    reason: oneOf(ctx.body, "reason", [
      "SPAM",
      "FRAUD",
      "PROHIBITED_ITEM",
      "HARASSMENT",
      "MISLEADING",
      "OTHER",
    ] as const),
    details: optionalText(ctx.body, "details"),
    status: "OPEN",
    createdAt: now(),
  };
  db.reports.push(report);
  return report;
};

// ── Router ───────────────────────────────────────────────────────────────

/** Static segments must come before `:param` routes that would also match. */
const routes: [method: string, pattern: string, handler: Handler][] = [
  ["POST", "auth/register", register],
  ["POST", "auth/verify-email", verifyEmail],
  ["POST", "auth/resend-verification", resendVerification],
  ["POST", "auth/login", login],
  ["POST", "auth/refresh", refresh],
  ["POST", "auth/logout", () => undefined],
  ["POST", "auth/forgot-password", forgotPassword],
  ["POST", "auth/reset-password", resetPassword],

  ["GET", "users/me", getMe],
  ["PATCH", "users/me", updateMe],
  ["GET", "users/:id", getUser],
  ["GET", "users/:id/reviews", getUserReviews],

  ["GET", "categories", getCategories],

  ["GET", "listings", getListings],
  ["POST", "listings", createListing],
  ["GET", "listings/mine", getMyListings],
  ["GET", "listings/:id", getListing],
  ["PATCH", "listings/:id", updateListing],
  ["DELETE", "listings/:id", removeListing],

  ["GET", "offers", getOffers],
  ["POST", "offers", createOffer],
  ["GET", "offers/:id", getOffer],
  ["POST", "offers/:id/accept", acceptOffer],
  ["POST", "offers/:id/reject", rejectOffer],
  ["POST", "offers/:id/cancel", cancelOffer],
  ["GET", "offers/:id/messages", getMessages],
  ["POST", "offers/:id/messages", sendMessage],

  ["GET", "exchanges", getExchanges],
  ["GET", "exchanges/:id", getExchange],
  ["POST", "exchanges/:id/confirm", confirmExchange],
  ["POST", "exchanges/:id/cancel", cancelExchange],
  ["POST", "exchanges/:id/reviews", createReview],

  ["POST", "reports", createReport],
];

function match(pattern: string, path: string[]): Record<string, string> | null {
  const parts = pattern.split("/");
  if (parts.length !== path.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].startsWith(":")) params[parts[i].slice(1)] = path[i];
    else if (parts[i] !== path[i]) return null;
  }
  return params;
}

/** Runs the matching handler. Returns undefined for "no content". */
export function handle(
  method: string,
  path: string[],
  query: URLSearchParams,
  body: Body,
  userId: string | null,
): unknown {
  for (const [routeMethod, pattern, handler] of routes) {
    if (routeMethod !== method) continue;
    const params = match(pattern, path);
    if (params) return handler({ params, query, body, userId });
  }
  throw new HttpError(404, "NOT_FOUND", "No such endpoint");
}
