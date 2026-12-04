import { sql } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { FrequencyId } from "../lib/settings.ts";

/* Banii sunt mereu integer, în bani (RON × 100). Orele sunt timestamptz. */

export const roleEnum = pgEnum("role", ["customer", "staff", "admin"]);

export const bookingStatusEnum = pgEnum("booking_status", [
  "pending_payment", // slot ținut cât clientul plătește (holdExpiresAt)
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
  "expired", // plata nu s-a finalizat la timp, slotul s-a eliberat
]);

export const paymentModeEnum = pgEnum("payment_mode", ["per_session", "prepaid"]);

export const subscriptionStatusEnum = pgEnum("subscription_status", ["active", "paused", "cancelled", "finished"]);

export const paymentKindEnum = pgEnum("payment_kind", ["charge", "refund"]);
export const paymentStatusEnum = pgEnum("payment_status", ["pending", "succeeded", "failed"]);

export const jobEventEnum = pgEnum("job_event", ["on_the_way", "arrived", "started", "finished"]);

/** Setările de business (prețuri, reduceri, anulare). Cheia "business". */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: uuid("updated_by"),
});

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    role: roleEnum("role").notNull().default("customer"),
    stripeCustomerId: text("stripe_customer_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_email_idx").on(sql`lower(${t.email})`)],
);

export const addresses = pgTable("addresses", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  street: text("street").notNull(),
  details: text("details"), // bloc, scară, etaj, apartament, interfon
  area: text("area").notNull(), // Sector 1 … 6
  /** Coordonate pentru verificarea „Am ajuns” a personalului. */
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  accessNotes: text("access_notes"), // cheie, cutie cu cifru etc.
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const teams = pgTable("teams", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  active: boolean("active").notNull().default(true),
});

export const teamMembers = pgTable(
  "team_members",
  {
    teamId: uuid("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.teamId, t.userId] })],
);

/** Configurația aleasă de client, salvată ca snapshot pe rezervare. */
export interface BookingConfig {
  serviceTypeId: string;
  hours: number;
  extras: { id: string; qty: number }[];
  frequencyId: FrequencyId;
  /** Doar informativ, pentru echipă: câte camere și cât de murdar. */
  rooms: number;
  conditionId: string;
}

/** Politica de anulare din momentul rezervării; schimbările ulterioare din admin nu o afectează. */
export interface PolicySnapshot {
  freeHoursBefore: number;
  lateFeePercent: number;
}

export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id")
    .notNull()
    .references(() => users.id),
  addressId: uuid("address_id")
    .notNull()
    .references(() => addresses.id),
  config: jsonb("config").$type<BookingConfig>().notNull(),
  frequencyId: text("frequency_id").$type<FrequencyId>().notNull(),
  paymentMode: paymentModeEnum("payment_mode").notNull(),
  /** Pentru prepaid: câte ședințe au fost plătite în avans. */
  sessionsTotal: integer("sessions_total"),
  pricePerSession: integer("price_per_session").notNull(),
  discountPercent: doublePrecision("discount_percent").notNull(),
  /** Card salvat (Stripe) pentru plata per ședință. */
  stripePaymentMethodId: text("stripe_payment_method_id"),
  status: subscriptionStatusEnum("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Cod scurt afișat clientului, ex. MSC-7K2Q */
    code: text("code").notNull().unique(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => users.id),
    addressId: uuid("address_id")
      .notNull()
      .references(() => addresses.id),
    subscriptionId: uuid("subscription_id").references(() => subscriptions.id),
    /** A câta ședință din abonament (1, 2, 3 …). */
    sequence: integer("sequence"),
    teamId: uuid("team_id").references(() => teams.id),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    config: jsonb("config").$type<BookingConfig>().notNull(),
    priceBani: integer("price_bani").notNull(),
    discountPercent: doublePrecision("discount_percent").notNull().default(0),
    policy: jsonb("policy").$type<PolicySnapshot>().notNull(),
    status: bookingStatusEnum("status").notNull().default("pending_payment"),
    holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }),
    notes: text("notes"),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancellationFeeBani: integer("cancellation_fee_bani"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("bookings_starts_at_idx").on(t.startsAt),
    index("bookings_team_idx").on(t.teamId, t.startsAt),
    index("bookings_customer_idx").on(t.customerId),
  ],
  // Suprapunerile pe aceeași echipă sunt interzise printr-un exclusion
  // constraint adăugat în migrarea drizzle/0001_no_overlap.sql.
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id").references(() => bookings.id),
    subscriptionId: uuid("subscription_id").references(() => subscriptions.id),
    kind: paymentKindEnum("kind").notNull(),
    amountBani: integer("amount_bani").notNull(),
    provider: text("provider").notNull(), // "stripe" | "demo"
    /** Cheia noastră, unică: id-ul sesiunii Checkout (cs_…) sau cheia de idempotență a refundului. */
    providerRef: text("provider_ref").notNull(),
    /** Id-ul de la Stripe: payment intent (pi_…) la încasare, refund (re_…) la rambursare. */
    providerPaymentId: text("provider_payment_id"),
    status: paymentStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("payments_provider_ref_idx").on(t.provider, t.providerRef)],
);

/** Pașii personalului la o curățenie: plec / am ajuns / încep / termin. */
export const jobEvents = pgTable(
  "job_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    staffId: uuid("staff_id")
      .notNull()
      .references(() => users.id),
    type: jobEventEnum("type").notNull(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    accuracyMeters: doublePrecision("accuracy_meters"),
    /** Distanța față de adresă la „Am ajuns” (verificare GPS). */
    distanceMeters: doublePrecision("distance_meters"),
    photoUrl: text("photo_url"),
  },
  (t) => [uniqueIndex("job_events_once_idx").on(t.bookingId, t.type)],
);

/**
 * Locația live, doar între „Plec spre client” și „Am ajuns”.
 * GDPR: se șterge automat după 30 de zile (job de curățare).
 */
export const locationPings = pgTable(
  "location_pings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    staffId: uuid("staff_id")
      .notNull()
      .references(() => users.id),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    accuracyMeters: doublePrecision("accuracy_meters"),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("location_pings_booking_idx").on(t.bookingId, t.at)],
);

/** Perioade blocate (concedii, sărbători), pe o echipă sau pe toate (teamId null). */
export const blockedPeriods = pgTable("blocked_periods", {
  id: uuid("id").primaryKey().defaultRandom(),
  teamId: uuid("team_id").references(() => teams.id, { onDelete: "cascade" }),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  reason: text("reason"),
});
