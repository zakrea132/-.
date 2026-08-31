import {
  boolean,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const categories = mysqlTable(
  "categories",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description"),
    imageUrl: text("imageUrl"),
    imageKey: varchar("imageKey", { length: 512 }),
    isVisible: boolean("isVisible").default(true).notNull(),
    displayOrder: int("displayOrder").default(0).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("categories_visible_order_idx").on(table.isVisible, table.displayOrder)],
);

export const productBadges = ["new", "popular", "available", "soldout"] as const;

export const products = mysqlTable(
  "products",
  {
    id: int("id").autoincrement().primaryKey(),
    categoryId: int("categoryId").references(() => categories.id, { onDelete: "set null" }),
    name: varchar("name", { length: 160 }).notNull(),
    description: text("description"),
    price: int("price").notNull(),
    compareAtPrice: int("compareAtPrice"),
    discountLabel: varchar("discountLabel", { length: 80 }),
    imageUrl: text("imageUrl"),
    imageKey: varchar("imageKey", { length: 512 }),
    badge: mysqlEnum("badge", productBadges).default("available").notNull(),
    isVisible: boolean("isVisible").default(true).notNull(),
    isAvailable: boolean("isAvailable").default(true).notNull(),
    displayOrder: int("displayOrder").default(0).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("products_category_idx").on(table.categoryId),
    index("products_visible_order_idx").on(table.isVisible, table.displayOrder),
  ],
);

export const productImages = mysqlTable(
  "productImages",
  {
    id: int("id").autoincrement().primaryKey(),
    productId: int("productId")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    imageUrl: text("imageUrl").notNull(),
    imageKey: varchar("imageKey", { length: 512 }),
    displayOrder: int("displayOrder").default(0).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("product_images_product_order_idx").on(table.productId, table.displayOrder)],
);

export const storeSettings = mysqlTable("storeSettings", {
  id: int("id").autoincrement().primaryKey(),
  storeName: varchar("storeName", { length: 160 }).notNull(),
  heroLabel: varchar("heroLabel", { length: 160 }).notNull(),
  heroTitle: text("heroTitle").notNull(),
  heroDescription: text("heroDescription").notNull(),
  announcement: text("announcement"),
  logoUrl: text("logoUrl"),
  logoKey: varchar("logoKey", { length: 512 }),
  primaryColor: varchar("primaryColor", { length: 16 }).notNull(),
  secondaryColor: varchar("secondaryColor", { length: 16 }).notNull(),
  accentColor: varchar("accentColor", { length: 16 }).notNull(),
  whatsappNumber: varchar("whatsappNumber", { length: 32 }).notNull(),
  phoneNumber: varchar("phoneNumber", { length: 32 }).notNull(),
  address: text("address").notNull(),
  mapUrl: text("mapUrl").notNull(),
  aboutText: text("aboutText"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const promotionMediaTypes = ["image", "video"] as const;

export const promotions = mysqlTable(
  "promotions",
  {
    id: int("id").autoincrement().primaryKey(),
    mediaType: mysqlEnum("mediaType", promotionMediaTypes).default("image").notNull(),
    mediaUrl: text("mediaUrl").notNull(),
    mediaKey: varchar("mediaKey", { length: 512 }),
    title: varchar("title", { length: 180 }),
    subtitle: varchar("subtitle", { length: 240 }),
    buttonLabel: varchar("buttonLabel", { length: 100 }),
    buttonUrl: text("buttonUrl"),
    durationSeconds: int("durationSeconds").default(5).notNull(),
    isVisible: boolean("isVisible").default(true).notNull(),
    displayOrder: int("displayOrder").default(0).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("promotions_visible_order_idx").on(table.isVisible, table.displayOrder)],
);

export const contentBlockKinds = ["banner", "button", "text", "image"] as const;

export const contentBlocks = mysqlTable(
  "contentBlocks",
  {
    id: int("id").autoincrement().primaryKey(),
    kind: mysqlEnum("kind", contentBlockKinds).default("banner").notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    subtitle: varchar("subtitle", { length: 240 }),
    body: text("body"),
    buttonLabel: varchar("buttonLabel", { length: 100 }),
    buttonUrl: text("buttonUrl"),
    imageUrl: text("imageUrl"),
    imageKey: varchar("imageKey", { length: 512 }),
    isVisible: boolean("isVisible").default(true).notNull(),
    displayOrder: int("displayOrder").default(0).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("content_blocks_visible_order_idx").on(table.isVisible, table.displayOrder)],
);

export const pushSubscriptions = mysqlTable(
  "pushSubscriptions",
  {
    id: int("id").autoincrement().primaryKey(),
    endpoint: text("endpoint").notNull(),
    endpointHash: varchar("endpointHash", { length: 64 }).notNull().unique(),
    p256dh: varchar("p256dh", { length: 255 }).notNull(),
    auth: varchar("auth", { length: 255 }).notNull(),
    userAgent: varchar("userAgent", { length: 512 }),
    isActive: boolean("isActive").default(true).notNull(),
    lastNotifiedAt: timestamp("lastNotifiedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("push_subscriptions_active_idx").on(table.isActive)],
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;
export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;
export type ProductImage = typeof productImages.$inferSelect;
export type InsertProductImage = typeof productImages.$inferInsert;
export type StoreSettings = typeof storeSettings.$inferSelect;
export type InsertStoreSettings = typeof storeSettings.$inferInsert;
export type ContentBlock = typeof contentBlocks.$inferSelect;
export type InsertContentBlock = typeof contentBlocks.$inferInsert;
export type Promotion = typeof promotions.$inferSelect;
export type PushSubscription = typeof pushSubscriptions.$inferSelect;
export type InsertPushSubscription = typeof pushSubscriptions.$inferInsert;
export type InsertPromotion = typeof promotions.$inferInsert;
