import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const dbMocks = vi.hoisted(() => ({
  deleteCategory: vi.fn(),
  deleteContentBlock: vi.fn(),
  deleteProduct: vi.fn(),
  deletePromotion: vi.fn(),
  getCatalogCounts: vi.fn(),
  getPublicProduct: vi.fn(),
  getStoreSettings: vi.fn(),
  listAdminCategories: vi.fn(),
  listAdminContentBlocks: vi.fn(),
  listAdminProducts: vi.fn(),
  listAdminPromotions: vi.fn(),
  listPublicCategories: vi.fn(),
  listPublicContentBlocks: vi.fn(),
  listPublicProducts: vi.fn(),
  listPublicPromotions: vi.fn(),
  saveCategory: vi.fn(),
  saveContentBlock: vi.fn(),
  saveProduct: vi.fn(),
  savePromotion: vi.fn(),
  saveStoreSettings: vi.fn(),
  setProductVisibility: vi.fn(),
  setPromotionVisibility: vi.fn(),
  setContentBlockVisibility: vi.fn(),
}));
const storageMocks = vi.hoisted(() => ({ storagePut: vi.fn() }));

vi.mock("./db", () => dbMocks);
vi.mock("./storage", () => storageMocks);

import { appRouter } from "./routers";

function createContext(role: "admin" | "user", isStoreOwner = false): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "store-owner",
      name: "مالك المتجر",
      email: "owner@example.com",
      loginMethod: "manus",
      role,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    isStoreOwner,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

const settingsInput = {
  storeName: "راجح شال للشيلان والأكوات",
  heroLabel: "أناقة أصيلة من قلب صنعاء القديمة",
  heroTitle: "شيلان وأكوات بهوية يمنية",
  heroDescription: "اطلب تشكيلتك المفضلة بسهولة عبر واتساب.",
  announcement: "أهلاً بك في متجر راجح شال",
  logoUrl: "/manus-storage/logo.png",
  logoKey: "logo.png",
  primaryColor: "#5D3022",
  secondaryColor: "#1F1512",
  accentColor: "#C87842",
  whatsappNumber: "774194594",
  phoneNumber: "774194594",
  address: "صنعاء القديمة، سوق البرعي",
  mapUrl: "https://www.google.com/maps/search/?api=1&query=Sanaa",
  aboutText: "تشكيلة مختارة بعناية من قلب صنعاء القديمة.",
};

describe("catalog admin procedures", () => {
  beforeEach(() => vi.clearAllMocks());

  it("يرفض جميع عمليات الإدارة للحساب غير الإداري", async () => {
    const caller = appRouter.createCaller(createContext("user"));
    await expect(caller.catalog.adminCounts()).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(dbMocks.getCatalogCounts).not.toHaveBeenCalled();
  });

  it("يمنح جلسة المالك الرئيسية التحكم الإداري كاملاً دون دور admin تقليدي", async () => {
    dbMocks.getCatalogCounts.mockResolvedValue({ products: 1, categories: 1, hiddenProducts: 0 });
    dbMocks.getStoreSettings.mockResolvedValue({ id: 1, ...settingsInput });
    dbMocks.listAdminCategories.mockResolvedValue([]);
    dbMocks.listAdminProducts.mockResolvedValue([]);
    dbMocks.listAdminContentBlocks.mockResolvedValue([]);
    dbMocks.listAdminPromotions.mockResolvedValue([]);
    dbMocks.saveStoreSettings.mockResolvedValue({ id: 1, ...settingsInput });
    dbMocks.saveCategory.mockResolvedValue(2);
    dbMocks.saveProduct.mockResolvedValue(3);
    dbMocks.saveContentBlock.mockResolvedValue(4);
    dbMocks.savePromotion.mockResolvedValue(5);
    dbMocks.setPromotionVisibility.mockResolvedValue(undefined);
    dbMocks.deletePromotion.mockResolvedValue(undefined);
    storageMocks.storagePut.mockResolvedValue({ key: "store-images/test.png", url: "/manus-storage/test.png" });
    const caller = appRouter.createCaller(createContext("user", true));

    await caller.catalog.adminCounts();
    await caller.catalog.adminSettings();
    await caller.catalog.adminCategories();
    await caller.catalog.adminProducts();
    await caller.catalog.adminContentBlocks();
    await caller.catalog.adminPromotions();
    await caller.catalog.saveSettings(settingsInput);
    await caller.catalog.saveCategory({ name: "الأكوات", description: null, imageUrl: null, imageKey: null, isVisible: true, displayOrder: 0 });
    await caller.catalog.saveProduct({ categoryId: null, name: "كوت شتوي", description: null, price: 22000, imageUrl: null, imageKey: null, badge: "available", isVisible: true, isAvailable: true, displayOrder: 0 });
    await caller.catalog.saveContentBlock({ kind: "text", title: "وصول جديد", subtitle: null, body: "نص تجريبي", buttonLabel: null, buttonUrl: null, imageUrl: null, imageKey: null, isVisible: true, displayOrder: 0 });
    await caller.catalog.savePromotion({ mediaType: "image", mediaUrl: "/manus-storage/promotion.webp", mediaKey: "store-promotions/promotion.webp", title: "عرض جديد", subtitle: "تشكيلة مختارة", buttonLabel: "شاهد الآن", buttonUrl: "/#products", durationSeconds: 5, isVisible: true, displayOrder: 0 });
    await caller.catalog.setProductVisibility({ id: 3, isVisible: false });
    await caller.catalog.setContentBlockVisibility({ id: 4, isVisible: false });
    await caller.catalog.setPromotionVisibility({ id: 5, isVisible: false });
    await caller.catalog.deleteProduct({ id: 3 });
    await caller.catalog.deleteCategory({ id: 2 });
    await caller.catalog.deleteContentBlock({ id: 4 });
    await caller.catalog.deletePromotion({ id: 5 });
    await caller.catalog.uploadImage({ dataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB", fileName: "test.png" });
    await caller.catalog.uploadPromotionMedia({ dataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB", fileName: "promotion.png" });
    await caller.catalog.uploadPromotionMedia({ dataUrl: "data:video/mp4;base64,AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", fileName: "promotion.mp4" });

    expect(dbMocks.saveStoreSettings).toHaveBeenCalled();
    expect(dbMocks.deleteProduct).toHaveBeenCalledWith(3);
    expect(dbMocks.deleteCategory).toHaveBeenCalledWith(2);
    expect(dbMocks.deleteContentBlock).toHaveBeenCalledWith(4);
    expect(dbMocks.savePromotion).toHaveBeenCalledWith(expect.objectContaining({ title: "عرض جديد", mediaType: "image" }));
    expect(dbMocks.setPromotionVisibility).toHaveBeenCalledWith(5, false);
    expect(dbMocks.deletePromotion).toHaveBeenCalledWith(5);
    expect(storageMocks.storagePut).toHaveBeenCalled();
  });

  it("يمرر حفظ إعدادات الهوية إلى طبقة البيانات للمالك", async () => {
    dbMocks.saveStoreSettings.mockResolvedValue({ id: 1, ...settingsInput });
    const caller = appRouter.createCaller(createContext("admin"));

    await caller.catalog.saveSettings(settingsInput);

    expect(dbMocks.saveStoreSettings).toHaveBeenCalledWith(settingsInput);
  });

  it("يعرض للمتجر الإعدادات الأخيرة بعد حفظها من لوحة المالك", async () => {
    const updatedSettings = { ...settingsInput, heroTitle: "عنوان جديد يظهر للعميل", primaryColor: "#6B3C28" };
    dbMocks.saveStoreSettings.mockResolvedValue({ id: 1, ...updatedSettings });
    dbMocks.getStoreSettings.mockResolvedValue({ id: 1, ...updatedSettings });

    await appRouter.createCaller(createContext("user", true)).catalog.saveSettings(updatedSettings);
    const visibleSettings = await appRouter.createCaller(createContext("user")).catalog.settings();

    expect(visibleSettings).toMatchObject({ heroTitle: "عنوان جديد يظهر للعميل", primaryColor: "#6B3C28" });
    expect(dbMocks.getStoreSettings).toHaveBeenCalledTimes(1);
  });

  it("يغيّر ظهور المنتج دون استدعاء الحذف", async () => {
    dbMocks.setProductVisibility.mockResolvedValue({ id: 12, isVisible: false });
    const caller = appRouter.createCaller(createContext("admin"));

    await caller.catalog.setProductVisibility({ id: 12, isVisible: false });

    expect(dbMocks.setProductVisibility).toHaveBeenCalledWith(12, false);
    expect(dbMocks.deleteProduct).not.toHaveBeenCalled();
  });

  it("يحفظ القسم والمنتج من خلال إجراءات المالك", async () => {
    dbMocks.saveCategory.mockResolvedValue({ id: 3, name: "الشيلان" });
    dbMocks.saveProduct.mockResolvedValue({ id: 8, name: "شال صنعاني" });
    const caller = appRouter.createCaller(createContext("admin"));

    await caller.catalog.saveCategory({ name: "الشيلان", description: "تشكيلة شيلان", isVisible: true, displayOrder: 1 });
    const images = [{ imageUrl: "https://cdn.example.com/shal-front.webp", imageKey: "store-images/shal-front.webp", displayOrder: 0 }, { imageUrl: "https://cdn.example.com/shal-side.webp", imageKey: "store-images/shal-side.webp", displayOrder: 1 }];
    await caller.catalog.saveProduct({ categoryId: 3, name: "شال صنعاني", description: "شال عملي أنيق", price: 18500, images, badge: "new", isVisible: true, isAvailable: true, displayOrder: 1 });

    expect(dbMocks.saveCategory).toHaveBeenCalledWith(expect.objectContaining({ name: "الشيلان", isVisible: true }));
    expect(dbMocks.saveProduct).toHaveBeenCalledWith(expect.objectContaining({ name: "شال صنعاني", price: 18500, badge: "new" }), images);
  });

  it("يمرر بيانات الخصم ويرفض السعر السابق الأقل من سعر البيع", async () => {
    const caller = appRouter.createCaller(createContext("admin"));
    const validProduct = { categoryId: 3, name: "شال مخفّض", description: "عرض", price: 15000, compareAtPrice: 22000, discountLabel: "عرض الشتاء", images: [], badge: "available" as const, isVisible: true, isAvailable: true, displayOrder: 0 };

    await caller.catalog.saveProduct(validProduct);
    expect(dbMocks.saveProduct).toHaveBeenCalledWith(expect.objectContaining({ compareAtPrice: 22000, discountLabel: "عرض الشتاء" }), []);

    await expect(caller.catalog.saveProduct({ ...validProduct, compareAtPrice: 14000 })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("يحفظ عرض فيديو ويبدّل ظهوره دون حذفه", async () => {
    dbMocks.savePromotion.mockResolvedValue(11);
    dbMocks.setPromotionVisibility.mockResolvedValue(undefined);
    const caller = appRouter.createCaller(createContext("admin"));
    await caller.catalog.savePromotion({ mediaType: "video", mediaUrl: "/manus-storage/promotion.mp4", mediaKey: "store-promotions/promotion.mp4", title: "فيديو التخفيض", subtitle: null, buttonLabel: null, buttonUrl: null, durationSeconds: 5, isVisible: true, displayOrder: 2 });
    await caller.catalog.setPromotionVisibility({ id: 11, isVisible: false });
    await caller.catalog.setPromotionVisibility({ id: 11, isVisible: true });
    expect(dbMocks.savePromotion).toHaveBeenCalledWith(expect.objectContaining({ mediaType: "video", title: "فيديو التخفيض" }));
    expect(dbMocks.setPromotionVisibility).toHaveBeenNthCalledWith(1, 11, false);
    expect(dbMocks.setPromotionVisibility).toHaveBeenNthCalledWith(2, 11, true);
  });

  it("يعرض العروض العامة ويمنح المالك مساراً مستقلاً لإدارتها", async () => {
    const promotions = [{ id: 9, mediaType: "video", mediaUrl: "/manus-storage/promotion.mp4", title: "عرض فيديو", isVisible: true, displayOrder: 1 }];
    dbMocks.listPublicPromotions.mockResolvedValue(promotions);
    dbMocks.listAdminPromotions.mockResolvedValue([...promotions, { ...promotions[0], id: 10, isVisible: false }]);
    const publicPromotions = await appRouter.createCaller(createContext("user")).catalog.promotions();
    const adminPromotions = await appRouter.createCaller(createContext("admin")).catalog.adminPromotions();
    expect(publicPromotions).toEqual(promotions);
    expect(adminPromotions).toHaveLength(2);
    expect(dbMocks.listPublicPromotions).toHaveBeenCalledTimes(1);
    expect(dbMocks.listAdminPromotions).toHaveBeenCalledTimes(1);
  });

  it("يحفظ عنصر واجهة ويخفيه دون حذفه", async () => {
    dbMocks.saveContentBlock.mockResolvedValue(4);
    dbMocks.setContentBlockVisibility.mockResolvedValue(undefined);
    const caller = appRouter.createCaller(createContext("admin"));
    await caller.catalog.saveContentBlock({ kind: "button", title: "تسوق العروض", subtitle: null, body: null, buttonLabel: "شاهد العروض", buttonUrl: "/#products", imageUrl: null, imageKey: null, isVisible: true, displayOrder: 3 });
    await caller.catalog.setContentBlockVisibility({ id: 4, isVisible: false });

    expect(dbMocks.saveContentBlock).toHaveBeenCalledWith(expect.objectContaining({ kind: "button", title: "تسوق العروض" }));
    expect(dbMocks.setContentBlockVisibility).toHaveBeenCalledWith(4, false);
    expect(dbMocks.deleteContentBlock).not.toHaveBeenCalled();
  });
});
