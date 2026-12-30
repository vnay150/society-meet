import {
  sqliteTable,
  text,
  integer,
  index,
  primaryKey,
} from "drizzle-orm/sqlite-core";

export const circles = sqliteTable("circles", {
  id: text().primaryKey(),
  label: text().notNull(),
  admin: text().notNull(),
  invite: text().unique(),
  expires: integer().notNull().default(0),
});
export const members = sqliteTable(
  "members",
  {
    id: text().primaryKey(),
    account: text().notNull().unique(),
    room: text().notNull(),
    name: text().notNull(),
    face: integer().notNull(),
    bio: text().notNull(),
    topics: text().notNull(),
  },
  (t) => [index("membership").on(t.room)],
);
export const pairs = sqliteTable(
  "pairs",
  {
    lo: text().notNull(),
    hi: text().notNull(),
    sender: text().notNull(),
    state: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.lo, t.hi] })],
);
export const blocks = sqliteTable(
  "blocks",
  {
    actor: text().notNull(),
    target: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.actor, t.target] })],
);
export const chats = sqliteTable(
  "chats",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    sender: text().notNull(),
    target: text().notNull(),
    body: text().notNull(),
    at: integer().notNull(),
    seen: integer().notNull().default(0),
  },
  (t) => [
    index("sent").on(t.sender, t.target, t.id),
    index("received").on(t.target, t.sender, t.id),
  ],
);
export const reports = sqliteTable("reports", {
  id: text().primaryKey(),
  room: text().notNull(),
  actor: text().notNull(),
  target: text().notNull(),
  reason: text().notNull(),
});
