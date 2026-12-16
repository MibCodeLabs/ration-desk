import { relations } from "drizzle-orm";
import {
  date,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const desks = pgTable("desks", {
  id: text("id").primaryKey(),
  nextSlip: integer("next_slip").notNull().default(1),
});

export const areas = pgTable(
  "areas",
  {
    id: serial("id").primaryKey(),
    deskId: text("desk_id")
      .notNull()
      .references(() => desks.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    position: integer("position").notNull(),
  },
  (table) => [uniqueIndex("areas_desk_name_uq").on(table.deskId, table.name)],
);

export const families = pgTable(
  "families",
  {
    id: serial("id").primaryKey(),
    deskId: text("desk_id")
      .notNull()
      .references(() => desks.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    cnic: text("cnic").notNull(),
    phone: text("phone").notNull(),
    area: text("area").notNull(),
    members: integer("members").notNull(),
    income: integer("income").notNull(),
    status: text("status").notNull(),
  },
  (table) => [
    uniqueIndex("families_desk_cnic_uq").on(table.deskId, table.cnic),
    uniqueIndex("families_desk_phone_uq").on(table.deskId, table.phone),
  ],
);

export const stock = pgTable(
  "stock",
  {
    deskId: text("desk_id")
      .notNull()
      .references(() => desks.id, { onDelete: "cascade" }),
    item: text("item").notNull(),
    quantity: integer("quantity").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.deskId, table.item] })],
);

export const distributions = pgTable(
  "distributions",
  {
    id: serial("id").primaryKey(),
    deskId: text("desk_id")
      .notNull()
      .references(() => desks.id, { onDelete: "cascade" }),
    slip: text("slip").notNull(),
    cnic: text("cnic").notNull(),
    name: text("name").notNull(),
    area: text("area").notNull(),
    members: integer("members").notNull(),
    date: date("date", { mode: "string" }).notNull(),
    package: jsonb("package").$type<Record<string, number>>().notNull(),
  },
  (table) => [uniqueIndex("distributions_desk_slip_uq").on(table.deskId, table.slip)],
);

export const desksRelations = relations(desks, ({ many }) => ({
  areas: many(areas),
  families: many(families),
  stock: many(stock),
  distributions: many(distributions),
}));

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    deskId: text("desk_id")
      .notNull()
      .references(() => desks.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull(), // volunteer | supervisor | admin
    status: text("status").notNull(), // unverified | verified
    createdAt: text("created_at").notNull(),
  },
  (table) => [uniqueIndex("users_desk_email_uq").on(table.deskId, table.email)],
);

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  deskId: text("desk_id")
    .notNull()
    .references(() => desks.id, { onDelete: "cascade" }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: text("expires_at").notNull(),
});
