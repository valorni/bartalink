/**
 * In-memory mock database. Lives on the dev server's globalThis so it survives
 * hot reloads; restarting the dev server resets it to the seed data.
 *
 * Every seed user signs in with the password "password123".
 */
import type {
  Category,
  ExchangeStatus,
  ID,
  ISODate,
  ItemCondition,
  ListingStatus,
  ListingType,
  Location,
  Message,
  OfferStatus,
  Report,
  UserRole,
  UserStatus,
} from "@/lib/types";

export interface UserRecord {
  id: ID;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  avatarUrl: string | null;
  bio: string | null;
  location: Location | null;
  emailVerified: boolean;
  role: UserRole;
  status: UserStatus;
  createdAt: ISODate;
}

export interface ListingRecord {
  id: ID;
  ownerId: ID;
  categoryId: ID;
  type: ListingType;
  title: string;
  description: string;
  condition: ItemCondition | null;
  images: string[];
  wantedInExchange: string;
  location: Location;
  status: ListingStatus;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface OfferRecord {
  id: ID;
  listingId: ID;
  offeredListingId: ID;
  senderId: ID;
  receiverId: ID;
  note: string | null;
  status: OfferStatus;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface ExchangeRecord {
  id: ID;
  offerId: ID;
  status: ExchangeStatus;
  confirmedByUserIds: ID[];
  createdAt: ISODate;
  completedAt: ISODate | null;
}

export interface ReviewRecord {
  id: ID;
  exchangeId: ID;
  reviewerId: ID;
  revieweeId: ID;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string | null;
  createdAt: ISODate;
}

export interface Db {
  users: UserRecord[];
  categories: Category[];
  listings: ListingRecord[];
  offers: OfferRecord[];
  messages: Message[];
  exchanges: ExchangeRecord[];
  reviews: ReviewRecord[];
  reports: Report[];
}

/** The code the mock accepts for email verification and password reset. */
export const MOCK_OTP = "123456";

const lagos = (city: string): Location => ({ city, state: "Lagos" });

function seed(): Db {
  const user = (
    id: string,
    firstName: string,
    lastName: string,
    location: Location,
    bio: string,
    extra: Partial<UserRecord> = {},
  ): UserRecord => ({
    id,
    email: `${firstName.toLowerCase()}@example.com`,
    password: "password123",
    firstName,
    lastName,
    phone: null,
    avatarUrl: null,
    bio,
    location,
    emailVerified: true,
    role: "USER",
    status: "ACTIVE",
    createdAt: "2026-09-01T09:00:00.000Z",
    ...extra,
  });

  const users: UserRecord[] = [
    user("u-ada", "Ada", "Okafor", lagos("Yaba"), "Designer. I swap design work for gadgets and books."),
    user("u-tunde", "Tunde", "Bello", lagos("Ikeja"), "Phone repairs and accessories."),
    user("u-zainab", "Zainab", "Musa", { city: "Wuse", state: "Abuja" }, "Tailor and fabric lover."),
    user("u-chidi", "Chidi", "Eze", { city: "Bodija", state: "Oyo" }, "Final year student clearing out my room."),
    user("u-admin", "Admin", "User", lagos("Lekki"), "BartaLink moderator.", { role: "ADMIN" }),
  ];

  const category = (slug: string, name: string, type: ListingType): Category => ({
    id: `c-${slug}`,
    slug,
    name,
    type,
  });

  const categories: Category[] = [
    category("phones", "Phones & Tablets", "GOODS"),
    category("computers", "Laptops & Computers", "GOODS"),
    category("electronics", "Electronics", "GOODS"),
    category("fashion", "Clothes & Shoes", "GOODS"),
    category("books", "Books", "GOODS"),
    category("furniture", "Furniture", "GOODS"),
    category("appliances", "Home Appliances", "GOODS"),
    category("design", "Design & Creative", "SERVICE"),
    category("repairs", "Repairs", "SERVICE"),
    category("tutoring", "Tutoring", "SERVICE"),
    category("beauty", "Hair & Beauty", "SERVICE"),
    category("tailoring", "Tailoring", "SERVICE"),
  ];

  let day = 1;
  const listing = (
    id: string,
    ownerId: string,
    categorySlug: string,
    title: string,
    description: string,
    wantedInExchange: string,
    condition: ItemCondition | null,
    status: ListingStatus = "AVAILABLE",
  ): ListingRecord => {
    const owner = users.find((u) => u.id === ownerId)!;
    const cat = categories.find((c) => c.slug === categorySlug)!;
    const createdAt = `2026-12-${String(day++).padStart(2, "0")}T10:00:00.000Z`;
    return {
      id,
      ownerId,
      categoryId: cat.id,
      type: cat.type,
      title,
      description,
      condition,
      images: [],
      wantedInExchange,
      location: owner.location!,
      status,
      createdAt,
      updatedAt: createdAt,
    };
  };

  const listings: ListingRecord[] = [
    listing("l-1", "u-chidi", "books", "Engineering maths textbooks (set of 4)", "K.A. Stroud Engineering Mathematics and three others, lightly highlighted.", "Novels, a desk lamp, or tutoring in Python", "GOOD", "SWAPPED"),
    listing("l-2", "u-ada", "design", "Flyer or social media design", "One flyer plus three resized versions for social media.", "Books, plants, or a haircut", null, "SWAPPED"),
    listing("l-3", "u-tunde", "repairs", "Phone screen replacement", "I replace cracked screens for most Android phones. You supply the screen or we agree on one.", "A power bank, shoes (size 44), or graphic design", null, "RESERVED"),
    listing("l-4", "u-ada", "design", "Logo design for a small business", "Three concepts, two rounds of revisions, final files in PNG and SVG.", "A used tablet, phone repair, or tailoring", null, "RESERVED"),
    listing("l-5", "u-ada", "phones", "iPhone 11, 64GB", "Battery health 82%. Small scratch on the back, screen is clean.", "A good Android phone or a laptop bag plus accessories", "GOOD"),
    listing("l-6", "u-tunde", "electronics", "JBL Bluetooth speaker", "Works perfectly, comes with the charging cable.", "Wireless earbuds or a smartwatch", "LIKE_NEW"),
    listing("l-7", "u-zainab", "tailoring", "Custom-made kaftan or gown", "Bring your fabric and measurements, ready in a week.", "Photography for my shop, or a sewing machine table", null),
    listing("l-8", "u-zainab", "fashion", "Ankara fabric, 6 yards", "Brand new, never cut. Blue and orange pattern.", "Shoes (size 39) or a handbag", "NEW"),
    listing("l-9", "u-chidi", "computers", "HP EliteBook 840 G5", "Core i5, 8GB RAM, 256GB SSD. Battery lasts about 3 hours.", "A phone with a good camera, or a PS4", "GOOD"),
    listing("l-10", "u-chidi", "furniture", "Reading table and chair", "Sturdy wooden table with a padded chair. Pick up in Bodija.", "A standing fan or a small fridge", "FAIR"),
    listing("l-11", "u-tunde", "phones", "Samsung Galaxy A52", "128GB, dual SIM, comes with a case.", "An iPhone XR or newer, I can add accessories", "GOOD"),
    listing("l-12", "u-zainab", "tutoring", "Hausa language lessons", "Four one-hour beginner lessons, in person in Abuja or on a video call.", "English proofreading or web design", null),
  ];

  const offers: OfferRecord[] = [
    // Completed swap: Ada's flyer design for Chidi's textbooks.
    { id: "o-1", listingId: "l-1", offeredListingId: "l-2", senderId: "u-ada", receiverId: "u-chidi", note: "I can do your project flyer for the textbooks.", status: "ACCEPTED", createdAt: "2026-12-03T12:00:00.000Z", updatedAt: "2026-12-04T08:00:00.000Z" },
    // Accepted, exchange in progress: Tunde's screen repair for Ada's logo design.
    { id: "o-2", listingId: "l-4", offeredListingId: "l-3", senderId: "u-tunde", receiverId: "u-ada", note: "I need a logo for my repair shop. I'll fix your screen in return.", status: "ACCEPTED", createdAt: "2026-12-15T14:00:00.000Z", updatedAt: "2026-12-16T09:30:00.000Z" },
    // Still being negotiated: Tunde's Galaxy A52 for Ada's iPhone 11.
    { id: "o-3", listingId: "l-5", offeredListingId: "l-11", senderId: "u-tunde", receiverId: "u-ada", note: "Straight swap? I can add a case and screen guard.", status: "PENDING", createdAt: "2026-12-20T16:00:00.000Z", updatedAt: "2026-12-20T16:00:00.000Z" },
    // Waiting on Zainab: Chidi's table and chair for her fabric.
    { id: "o-4", listingId: "l-8", offeredListingId: "l-10", senderId: "u-chidi", receiverId: "u-zainab", note: null, status: "PENDING", createdAt: "2026-12-22T11:00:00.000Z", updatedAt: "2026-12-22T11:00:00.000Z" },
  ];

  const messages: Message[] = [
    { id: "m-1", offerId: "o-3", senderId: "u-ada", body: "Hi Tunde. What's the battery like on the A52?", createdAt: "2026-12-20T17:10:00.000Z" },
    { id: "m-2", offerId: "o-3", senderId: "u-tunde", body: "It lasts a full day. I changed the battery in October.", createdAt: "2026-12-20T17:25:00.000Z" },
    { id: "m-3", offerId: "o-3", senderId: "u-ada", body: "Okay. Can we meet in Yaba on Saturday so I can check it?", createdAt: "2026-12-21T08:05:00.000Z" },
    { id: "m-4", offerId: "o-2", senderId: "u-ada", body: "Accepted! Send me your shop name and the colours you like.", createdAt: "2026-12-16T09:35:00.000Z" },
  ];

  const exchanges: ExchangeRecord[] = [
    { id: "e-1", offerId: "o-1", status: "COMPLETED", confirmedByUserIds: ["u-ada", "u-chidi"], createdAt: "2026-12-04T08:00:00.000Z", completedAt: "2026-12-08T15:00:00.000Z" },
    { id: "e-2", offerId: "o-2", status: "ACTIVE", confirmedByUserIds: [], createdAt: "2026-12-16T09:30:00.000Z", completedAt: null },
  ];

  const reviews: ReviewRecord[] = [
    { id: "r-1", exchangeId: "e-1", reviewerId: "u-chidi", revieweeId: "u-ada", rating: 5, comment: "The flyer was ready in two days and looked great.", createdAt: "2026-12-08T18:00:00.000Z" },
  ];

  return { users, categories, listings, offers, messages, exchanges, reviews, reports: [] };
}

const store = globalThis as typeof globalThis & { __bartalinkMockDb?: Db };

export const db: Db = (store.__bartalinkMockDb ??= seed());
