import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import {
  deleteCategory,
  deleteContentBlock,
  deleteProduct,
  deletePromotion,
  getCatalogCounts,
  getPublicProduct,
  getStoreSettings,
  listAdminCategories,
  listAdminContentBlocks,
  listAdminProducts,
  listAdminPromotions,
  listPublicCategories,
  listPublicContentBlocks,
  listPublicProducts,
  listPublicPromotions,
  saveCategory,
  saveContentBlock,
  saveProduct,
  saveBulkProducts,
  savePromotion,
  saveStoreSettings,
  setContentBlockVisibility,
  setProductVisibility,
  setPromotionVisibility,
} from "./db";
import { storagePut } from "./storage";
import { createOwnerSession, OWNER_SESSION_MAX_AGE_MS, STORE_OWNER_COOKIE, verifyOwnerCredentials } from "./ownerAccess";
import {
  broadcastPushNotification,
  disablePushSubscription,
  getPublicVapidKey,
  savePushSubscription,
} from "./pushNotifications";

const optionalText = z.string().trim().max(5000).optional().nullable();

function queuePushNotification(message: Parameters<typeof broadcastPushNotification>[0]) {
  void broadcastPushNotification(message).catch(error => {
    console.warn("[Push] Background notification failed:", error);
  });
}
const imageInput = z.object({
  dataUrl: z.string().min(30).max(9_000_000),
  fileName: z.string().trim().max(100).optional(),
});
const mediaUploadInput = z.object({
  dataUrl: z.string().min(30).max(45_000_000),
  fileName: z.string().trim().max(160).optional(),
});
const categoryInput = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2).max(120),
  description: optionalText,
  imageUrl: z.string().max(1000).optional().nullable(),
  imageKey: z.string().max(512).optional().nullable(),
  isVisible: z.boolean().default(true),
  displayOrder: z.number().int().min(-1000).max(1000).default(0),
});
const productInput = z.object({
  id: z.number().int().positive().optional(),
  categoryId: z.number().int().positive().optional().nullable(),
  name: z.string().trim().min(2).max(160),
  description: optionalText,
  price: z.number().int().min(0).max(99_999_999),
  compareAtPrice: z.number().int().min(0).max(99_999_999).optional().nullable(),
  discountLabel: z.string().trim().max(80).optional().nullable(),
  imageUrl: z.string().max(1000).optional().nullable(),
  imageKey: z.string().max(512).optional().nullable(),
  images: z.array(z.object({
    imageUrl: z.string().max(1000),
    imageKey: z.string().max(512).optional().nullable(),
    displayOrder: z.number().int().min(0).max(1000),
  })).max(12).default([]),
  badge: z.enum(["new", "popular", "available", "soldout"]).default("available"),
  isVisible: z.boolean().default(true),
  isAvailable: z.boolean().default(true),
  displayOrder: z.number().int().min(-1000).max(1000).default(0),
}).superRefine((value, context) => {
  if (value.compareAtPrice !== null && value.compareAtPrice !== undefined && value.compareAtPrice <= value.price) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["compareAtPrice"], message: "السعر السابق يجب أن يكون أكبر من السعر الحالي" });
  }
});
const settingsInput = z.object({
  storeName: z.string().trim().min(2).max(160),
  heroLabel: z.string().trim().min(2).max(160),
  heroTitle: z.string().trim().min(2).max(500),
  heroDescription: z.string().trim().min(2).max(1500),
  announcement: optionalText,
  logoUrl: z.string().max(1000).optional().nullable(),
  logoKey: z.string().max(512).optional().nullable(),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  secondaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  whatsappNumber: z.string().trim().min(8).max(32),
  phoneNumber: z.string().trim().min(8).max(32),
  address: z.string().trim().min(5).max(1000),
  mapUrl: z.string().url().max(1000),
  aboutText: optionalText,
});
const promotionInput = z.object({
  id: z.number().int().positive().optional(),
  mediaType: z.enum(["image", "video"]),
  mediaUrl: z.string().max(1000),
  mediaKey: z.string().max(512).optional().nullable(),
  title: z.string().trim().max(180).optional().nullable(),
  subtitle: z.string().trim().max(240).optional().nullable(),
  buttonLabel: z.string().trim().max(100).optional().nullable(),
  buttonUrl: z.string().trim().max(1000).optional().nullable().refine(value => !value || /^(https?:\/\/|\/|tel:|mailto:)/i.test(value), { message: "رابط العرض يجب أن يبدأ بـ https:// أو / أو tel: أو mailto:" }),
  durationSeconds: z.number().int().min(3).max(20).default(5),
  isVisible: z.boolean().default(true),
  displayOrder: z.number().int().min(-1000).max(1000).default(0),
});
const pushSubscriptionInput = z.object({
  endpoint: z.string().url().max(2048),
  keys: z.object({
    p256dh: z.string().min(20).max(255),
    auth: z.string().min(12).max(255),
  }),
});
const contentBlockInput = z.object({
  id: z.number().int().positive().optional(),
  kind: z.enum(["banner", "button", "text", "image"]),
  title: z.string().trim().min(1).max(180),
  subtitle: z.string().trim().max(240).optional().nullable(),
  body: optionalText,
  buttonLabel: z.string().trim().max(100).optional().nullable(),
  buttonUrl: z.string().trim().max(1000).optional().nullable().refine(value => !value || /^(https?:\/\/|\/|tel:|mailto:)/i.test(value), { message: "رابط الزر يجب أن يبدأ بـ https:// أو / أو tel: أو mailto:" }),
  imageUrl: z.string().max(1000).optional().nullable(),
  imageKey: z.string().max(512).optional().nullable(),
  isVisible: z.boolean().default(true),
  displayOrder: z.number().int().min(-1000).max(1000).default(0),
});

function decodeImage(dataUrl: string) {
  const match = dataUrl.match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new TRPCError({ code: "BAD_REQUEST", message: "صيغة الصورة غير مدعومة" });
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length > 5_000_000) {
    throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "حجم الصورة بعد الضغط يجب ألا يتجاوز 5 ميغابايت" });
  }
  const extension = match[1] === "image/jpeg" ? "jpg" : match[1].replace("image/", "");
  return { buffer, contentType: match[1], extension };
}

function decodePromotionMedia(dataUrl: string) {
  const match = dataUrl.match(/^data:(image\/(?:webp|jpeg|png)|video\/(?:mp4|webm|quicktime));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new TRPCError({ code: "BAD_REQUEST", message: "صيغة العرض غير مدعومة؛ استخدم WebP أو JPG أو PNG أو MP4 أو WebM" });
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length > 30_000_000) {
    throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "حجم فيديو العرض يجب ألا يتجاوز 30 ميغابايت" });
  }
  const contentType = match[1];
  const extension = contentType === "video/quicktime" ? "mov" : contentType.split("/")[1] === "jpeg" ? "jpg" : contentType.split("/")[1];
  return { buffer, contentType, extension, mediaType: contentType.startsWith("video/") ? "video" as const : "image" as const };
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  notifications: router({
    vapidPublicKey: publicProcedure.query(() => getPublicVapidKey()),
    subscribe: publicProcedure
      .input(pushSubscriptionInput)
      .mutation(({ ctx, input }) => savePushSubscription(input, ctx.req.get("user-agent") ?? undefined)),
    unsubscribe: publicProcedure
      .input(z.object({ endpoint: z.string().url().max(2048) }))
      .mutation(({ input }) => disablePushSubscription(input.endpoint)),
  }),
  owner: router({
    session: publicProcedure.query(({ ctx }) => ({ authenticated: ctx.isStoreOwner })),
    login: publicProcedure
      .input(z.object({ username: z.string().trim().min(2).max(120), password: z.string().min(1).max(256) }))
      .mutation(async ({ ctx, input }) => {
        if (!verifyOwnerCredentials(input.username, input.password)) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "بيانات الدخول غير صحيحة" });
        }
        const token = await createOwnerSession();
        ctx.res.cookie(STORE_OWNER_COOKIE, token, { ...getSessionCookieOptions(ctx.req), maxAge: OWNER_SESSION_MAX_AGE_MS });
        return { success: true } as const;
      }),
    logout: publicProcedure.mutation(({ ctx }) => {
      ctx.res.clearCookie(STORE_OWNER_COOKIE, { ...getSessionCookieOptions(ctx.req), maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  catalog: router({
    settings: publicProcedure.query(() => getStoreSettings()),
    categories: publicProcedure.query(() => listPublicCategories()),
    products: publicProcedure
      .input(z.object({ categoryId: z.number().int().positive().optional(), query: z.string().trim().max(120).optional() }))
      .query(({ input }) => listPublicProducts(input)),
    product: publicProcedure.input(z.object({ id: z.number().int().positive() })).query(({ input }) => getPublicProduct(input.id)),
    contentBlocks: publicProcedure.query(() => listPublicContentBlocks()),
    promotions: publicProcedure.query(() => listPublicPromotions()),
    adminSettings: adminProcedure.query(() => getStoreSettings()),
    adminCategories: adminProcedure.query(() => listAdminCategories()),
    adminProducts: adminProcedure.query(() => listAdminProducts()),
    adminCounts: adminProcedure.query(() => getCatalogCounts()),
    adminContentBlocks: adminProcedure.query(() => listAdminContentBlocks()),
    adminPromotions: adminProcedure.query(() => listAdminPromotions()),
    saveSettings: adminProcedure.input(settingsInput).mutation(({ input }) => saveStoreSettings(input)),
    saveCategory: adminProcedure.input(categoryInput).mutation(({ input }) => saveCategory(input)),
    deleteCategory: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteCategory(input.id)),
    saveProduct: adminProcedure.input(productInput).mutation(async ({ input }) => {
      const { images, ...product } = input;
      const isNewProduct = !input.id;
      const productId = await saveProduct(product, images);
      if (isNewProduct && input.isVisible !== false) {
        queuePushNotification({
          title: "تشكيلة جديدة من راجح شال",
          body: `${input.name} — ${input.price.toLocaleString("ar-YE")} ريال يمني`,
          url: `/product/${productId}`,
          tag: `new-product-${productId}`,
        });
      }
      return productId;
    }),
    setProductVisibility: adminProcedure
      .input(z.object({ id: z.number().int().positive(), isVisible: z.boolean() }))
      .mutation(({ input }) => setProductVisibility(input.id, input.isVisible)),
    deleteProduct: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteProduct(input.id)),
    saveBulkProducts: adminProcedure
      .input(z.object({
        common: productInput.omit({ id: true, imageUrl: true, imageKey: true, images: true }),
        images: z.array(z.object({
          imageUrl: z.string().max(1000),
          imageKey: z.string().max(512).optional().nullable(),
        })).max(70),
      }))
      .mutation(async ({ input }) => {
        const productIds = await saveBulkProducts(input.common, input.images);
        
        // Notify about the new batch
        if (input.common.isVisible !== false && productIds.length > 0) {
          queuePushNotification({
            title: "وصل حديثاً: تشكيلة جديدة",
            body: `تم إضافة ${productIds.length} منتج جديد في قسم ${input.common.name} — استعرضها الآن!`,
            url: "/",
            tag: `bulk-add-${Date.now()}`,
          });
        }
        
        return productIds;
      }),
    savePromotion: adminProcedure.input(promotionInput).mutation(async ({ input }) => {
      const isNewPromotion = !input.id;
      const promotionId = await savePromotion(input);
      if (isNewPromotion && input.isVisible !== false) {
        queuePushNotification({
          title: "عرض جديد من راجح شال",
          body: input.title?.trim() || "اكتشف أحدث عروض الشيلان والأكوات",
          url: input.buttonUrl?.trim() || "/",
          tag: `new-promotion-${promotionId}`,
        });
      }
      return promotionId;
    }),
    setPromotionVisibility: adminProcedure.input(z.object({ id: z.number().int().positive(), isVisible: z.boolean() })).mutation(({ input }) => setPromotionVisibility(input.id, input.isVisible)),
    deletePromotion: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deletePromotion(input.id)),
    saveContentBlock: adminProcedure.input(contentBlockInput).mutation(({ input }) => saveContentBlock(input)),
    setContentBlockVisibility: adminProcedure
      .input(z.object({ id: z.number().int().positive(), isVisible: z.boolean() }))
      .mutation(({ input }) => setContentBlockVisibility(input.id, input.isVisible)),
    deleteContentBlock: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteContentBlock(input.id)),
    uploadImage: adminProcedure.input(imageInput).mutation(async ({ input }) => {
      const image = decodeImage(input.dataUrl);
      const { key, url } = await storagePut(`store-images/${Date.now()}.${image.extension}`, image.buffer, image.contentType);
      return { key, url };
    }),
    uploadPromotionMedia: adminProcedure.input(mediaUploadInput).mutation(async ({ input }) => {
      const media = decodePromotionMedia(input.dataUrl);
      const { key, url } = await storagePut(`store-promotions/${Date.now()}-${Math.random().toString(36).slice(2)}.${media.extension}`, media.buffer, media.contentType);
      return { key, url, mediaType: media.mediaType, contentType: media.contentType };
    }),
  }),
});

export type AppRouter = typeof appRouter;
