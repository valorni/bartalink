/**
 * Domain types for BartaLink, shaped after the MVP modules in project-overview.md.
 * These are the frontend's view of the API. When the Spring Boot API is ready,
 * adjust them here (or map in src/lib/api) and the rest of the app follows.
 */

export type ID = string;
export type ISODate = string;

export interface Location {
  city: string;
  state: string;
}

// ── Users ────────────────────────────────────────────────────────────────

export type UserRole = "USER" | "ADMIN";
export type UserStatus = "ACTIVE" | "SUSPENDED";

/** What anyone can see about a user. */
export interface PublicProfile {
  id: ID;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  bio: string | null;
  location: Location | null;
  ratingAverage: number | null;
  reviewCount: number;
  completedSwaps: number;
  createdAt: ISODate;
}

/** The signed-in user's own account. */
export interface User extends PublicProfile {
  email: string;
  phone: string | null;
  emailVerified: boolean;
  role: UserRole;
  status: UserStatus;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: User;
}

// ── Categories and listings ──────────────────────────────────────────────

export type ListingType = "GOODS" | "SERVICE";
export type ListingStatus = "AVAILABLE" | "RESERVED" | "SWAPPED" | "REMOVED";
export type ItemCondition = "NEW" | "LIKE_NEW" | "GOOD" | "FAIR";

export interface Category {
  id: ID;
  name: string;
  slug: string;
  /** Which listing type the category applies to. */
  type: ListingType;
}

export interface Listing {
  id: ID;
  owner: PublicProfile;
  category: Category;
  type: ListingType;
  title: string;
  description: string;
  /** Only for goods. */
  condition: ItemCondition | null;
  images: string[];
  /** Free text: what the owner would like in return. */
  wantedInExchange: string;
  location: Location;
  status: ListingStatus;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface ListingInput {
  title: string;
  description: string;
  type: ListingType;
  categoryId: ID;
  condition?: ItemCondition | null;
  images?: string[];
  wantedInExchange: string;
  location: Location;
}

export interface ListingFilters {
  q?: string;
  categoryId?: ID;
  type?: ListingType;
  state?: string;
  city?: string;
  ownerId?: ID;
  page?: number;
  pageSize?: number;
}

// ── Offers, messages, exchanges ──────────────────────────────────────────

export type OfferStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED";

export interface SwapOffer {
  id: ID;
  /** The listing the sender wants. */
  listing: Listing;
  /** The sender's listing offered in return. */
  offeredListing: Listing;
  sender: PublicProfile;
  receiver: PublicProfile;
  note: string | null;
  status: OfferStatus;
  /** Set once the offer is accepted. */
  exchangeId: ID | null;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface OfferInput {
  listingId: ID;
  offeredListingId: ID;
  note?: string;
}

export interface Message {
  id: ID;
  offerId: ID;
  senderId: ID;
  body: string;
  createdAt: ISODate;
}

export type ExchangeStatus = "ACTIVE" | "COMPLETED" | "CANCELLED";

export interface Exchange {
  id: ID;
  offer: SwapOffer;
  status: ExchangeStatus;
  /** Users who have confirmed the swap happened. Completed when both have. */
  confirmedByUserIds: ID[];
  /** Users who have already left their review. */
  reviewedByUserIds: ID[];
  createdAt: ISODate;
  completedAt: ISODate | null;
}

// ── Reviews and reports ──────────────────────────────────────────────────

export interface Review {
  id: ID;
  exchangeId: ID;
  reviewer: PublicProfile;
  revieweeId: ID;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string | null;
  createdAt: ISODate;
}

export interface ReviewInput {
  rating: number;
  comment?: string;
}

export type ReportTargetType = "LISTING" | "USER";
export type ReportReason =
  | "SPAM"
  | "FRAUD"
  | "PROHIBITED_ITEM"
  | "HARASSMENT"
  | "MISLEADING"
  | "OTHER";
export type ReportStatus = "OPEN" | "RESOLVED" | "DISMISSED";

export interface Report {
  id: ID;
  reporterId: ID;
  targetType: ReportTargetType;
  targetId: ID;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  createdAt: ISODate;
}

export interface ReportInput {
  targetType: ReportTargetType;
  targetId: ID;
  reason: ReportReason;
  details?: string;
}

// ── Shared ───────────────────────────────────────────────────────────────

export interface Page<T> {
  items: T[];
  /** 1-based. */
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
}
