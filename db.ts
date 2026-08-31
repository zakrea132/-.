import { and, asc, desc, eq, like, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  categories,
  contentBlocks,
  InsertContentBlock,
  InsertCategory,
  InsertProduct,
  InsertPromotion,
  InsertStoreSettings,
  InsertUser,
  productImages,
  products,
  promotions,
  storeSettings,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

const DEFAULT_STORE_SETTINGS: Omit<InsertStoreSettings, "id" | "createdAt" | "updatedAt"> = {
  storeName: "راجح شال للشيلان والأكوات",
  heroLabel: "أناقة أصيلة من قلب صنعاء القديمة",
  heroTitle: "الشيلان والأكوات… بهوية يمنية تليق بك",
  heroDescription: "اختر ما يناسبك من تشكيلتنا وأرسل طلبك في لحظات عبر واتساب.",
  announcement: "أهلاً بك في متجر راجح شال — اكتشف أحدث التشكيلات",
  logoUrl: "/manus-storage/logo_45700b01.png",
  logoKey: null,
  primaryColor: "#5D3022",
  secondaryColor: "#1F1512",
  accentColor: "#C87842",
  whatsappNumber: "774194594",
  phoneNumber: "774194594",
  address: "صنعاء القديمة، سوق البرعي",
  mapUrl: "https://www.google.com/maps/search/?api=1&query=%D8%B5%D9%86%D8%B9%D8%A7%D8%A1+%D8%A7%D9%84%D9%82%D8%AF%D9%8A%D9%85%D8%A9+%D8%B3%D9%88%D9%82+%D8%A7%D9%84%D8%A8%D8%B1%D8%B9%D9%8A",
  aboutText: "راجح شال للشيلان والأكوات، من قلب صنعاء القديمة إلى أناقتك اليومية.",
};

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId, lastSignedIn: user.lastSignedIn ?? new Date() };
  const updateSet: Record<string, unknown> = { lastSignedIn: values.lastSignedIn };
  (['name', 'email', 'loginMethod'] as const).forEach(field => {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  });
  values.role = user.role ?? (user.openId === ENV.ownerOpenId ? "admin" : "user");
  updateSet.role = values.role;
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function getStoreSettings() {
  const db = await getDb();
  if (!db) return undefined;
  const existing = await db.select().from(storeSettings).limit(1);
  if (existing[0]) return existing[0];
  await db.insert(storeSettings).values(DEFAULT_STORE_SETTINGS);
  const created = await db.select().from(storeSettings).limit(1);
  return created[0];
}

export async function saveStoreSettings(input: Partial<InsertStoreSettings>) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة حالياً");
  const current = await getStoreSettings();
  if (!current) {
    await db.insert(storeSettings).values({ ...DEFAULT_STORE_SETTINGS, ...input });
  } else {
    await db.update(storeSettings).set(input).where(eq(storeSettings.id, current.id));
  }
  return getStoreSettings();
}

export async function listPublicCategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(categories).where(eq(categories.isVisible, true)).orderBy(asc(categories.displayOrder), desc(categories.createdAt));
}

export async function listAdminCategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(categories).orderBy(asc(categories.displayOrder), desc(categories.createdAt));
}

export async function saveCategory(input: InsertCategory) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة حالياً");
  if (input.id) {
    const { id, createdAt, updatedAt, ...values } = input;
    await db.update(categories).set(values).where(eq(categories.id, id));
    return id;
  }
  const result = await db.insert(categories).values(input);
  return result[0].insertId;
}

export async function deleteCategory(id: number) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة حالياً");
  await db.update(products).set({ categoryId: null }).where(eq(products.categoryId, id));
  await db.delete(categories).where(eq(categories.id, id));
}

export async function listPublicProducts(filters: { categoryId?: number; query?: string }) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [eq(products.isVisible, true)];
  if (filters.categoryId) conditions.push(eq(products.categoryId, filters.categoryId));
  if (filters.query) {
    const term = `%${filters.query.trim()}%`;
    conditions.push(or(like(products.name, term), like(products.description, term))!);
  }
  const rows = await db
    .select({ product: products, categoryName: categories.name })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(...conditions))
    .orderBy(asc(products.displayOrder), desc(products.createdAt));
  return Promise.all(rows.map(async row => ({ ...row, images: await listProductImages(row.product.id) })));
}

export async function getPublicProduct(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select({ product: products, categoryName: categories.name })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.id, id), eq(products.isVisible, true)))
    .limit(1);
  if (!result[0]) return undefined;
  return { ...result[0], images: await listProductImages(result[0].product.id) };
}

export async function listAdminProducts() {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({ product: products, categoryName: categories.name })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .orderBy(asc(products.displayOrder), desc(products.createdAt));
  return Promise.all(rows.map(async row => ({ ...row, images: await listProductImages(row.product.id) })));
}

export type ProductImageInput = { imageUrl: string; imageKey?: string | null; displayOrder: number };

export async function listProductImages(productId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(productImages)
    .where(eq(productImages.productId, productId))
    .orderBy(asc(productImages.displayOrder), asc(productImages.id));
}

async function replaceProductImages(productId: number, images: ProductImageInput[]) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة حالياً");
  await db.delete(productImages).where(eq(productImages.productId, productId));
  if (images.length) {
    await db.insert(productImages).values(
      images.map((image, displayOrder) => ({
        productId,
        imageUrl: image.imageUrl,
        imageKey: image.imageKey ?? null,
        displayOrder,
      })),
    );
  }
}

export async function saveProduct(input: InsertProduct, images: ProductImageInput[] = []) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة حالياً");
  const primary = images[0];
  const productValues: InsertProduct = {
    ...input,
    imageUrl: primary?.imageUrl ?? input.imageUrl ?? null,
    imageKey: primary?.imageKey ?? input.imageKey ?? null,
  };
  const existingProductId = productValues.id;
  if (existingProductId !== undefined) {
    const { id, createdAt, updatedAt, ...values } = productValues;
    await db.update(products).set(values).where(eq(products.id, existingProductId));
    await replaceProductImages(existingProductId, images);
    return existingProductId;
  }
  const result = await db.insert(products).values(productValues);
  const productId = Number(result[0].insertId);
  await replaceProductImages(productId, images);
  return productId;
}

export async function saveBulkProducts(common: Omit<InsertProduct, "id" | "imageUrl" | "imageKey" | "createdAt" | "updatedAt">, images: { imageUrl: string; imageKey?: string | null }[]) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة حالياً");
  
  const productIds: number[] = [];
  
  // We process them in a loop to ensure each product gets its primary image and gallery entry
  for (const image of images) {
    const productValues: InsertProduct = {
      ...common,
      imageUrl: image.imageUrl,
      imageKey: image.imageKey ?? null,
    };
    
    const result = await db.insert(products).values(productValues);
    const productId = Number(result[0].insertId);
    
    // Each product in bulk mode has exactly one image (itself)
    await db.insert(productImages).values({
      productId,
      imageUrl: image.imageUrl,
      imageKey: image.imageKey ?? null,
      displayOrder: 0,
    });
    
    productIds.push(productId);
  }
  
  return productIds;
}

export async function setProductVisibility(id: number, isVisible: boolean) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة حالياً");
  await db.update(products).set({ isVisible }).where(eq(products.id, id));
}

export async function deleteProduct(id: number) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة حالياً");
  await db.delete(productImages).where(eq(productImages.productId, id));
  await db.delete(products).where(eq(products.id, id));
}

export async function getCatalogCounts() {
  const db = await getDb();
  if (!db) return { products: 0, categories: 0, hiddenProducts: 0 };
  const [productCount] = await db.select({ count: sql<number>`count(*)` }).from(products);
  const [categoryCount] = await db.select({ count: sql<number>`count(*)` }).from(categories);
  const [hiddenCount] = await db.select({ count: sql<number>`count(*)` }).from(products).where(eq(products.isVisible, false));
  return {
    products: Number(productCount?.count ?? 0),
    categories: Number(categoryCount?.count ?? 0),
    hiddenProducts: Number(hiddenCount?.count ?? 0),
  };
}

export async function listPublicPromotions() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(promotions).where(eq(promotions.isVisible, true)).orderBy(asc(promotions.displayOrder), desc(promotions.createdAt));
}

export async function listAdminPromotions() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(promotions).orderBy(asc(promotions.displayOrder), desc(promotions.createdAt));
}

export async function savePromotion(input: InsertPromotion) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة حالياً");
  if (input.id) {
    const { id, createdAt, updatedAt, ...values } = input;
    await db.update(promotions).set(values).where(eq(promotions.id, id));
    return id;
  }
  const result = await db.insert(promotions).values(input);
  return result[0].insertId;
}

export async function setPromotionVisibility(id: number, isVisible: boolean) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة حالياً");
  await db.update(promotions).set({ isVisible }).where(eq(promotions.id, id));
}

export async function deletePromotion(id: number) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة حالياً");
  await db.delete(promotions).where(eq(promotions.id, id));
}

export async function listPublicContentBlocks() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(contentBlocks).where(eq(contentBlocks.isVisible, true)).orderBy(asc(contentBlocks.displayOrder), desc(contentBlocks.createdAt));
}

export async function listAdminContentBlocks() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(contentBlocks).orderBy(asc(contentBlocks.displayOrder), desc(contentBlocks.createdAt));
}

export async function saveContentBlock(input: InsertContentBlock) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة حالياً");
  if (input.id) {
    const { id, createdAt, updatedAt, ...values } = input;
    await db.update(contentBlocks).set(values).where(eq(contentBlocks.id, id));
    return id;
  }
  const result = await db.insert(contentBlocks).values(input);
  return result[0].insertId;
}

export async function setContentBlockVisibility(id: number, isVisible: boolean) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة حالياً");
  await db.update(contentBlocks).set({ isVisible }).where(eq(contentBlocks.id, id));
}

export async function deleteContentBlock(id: number) {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة حالياً");
  await db.delete(contentBlocks).where(eq(contentBlocks.id, id));
}
