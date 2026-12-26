import { sqliteTable, integer, text, index } from "drizzle-orm/sqlite-core";

export const rooms = sqliteTable(
  "rooms",
  {
    code: text("code").primaryKey(),
    version: integer("version").notNull(),
    activity: integer("activity").notNull(),
    state: text("state").notNull(),
  },
  (table) => [index("rooms_activity").on(table.activity)],
);
