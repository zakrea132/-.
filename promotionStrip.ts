import { describe, expect, it } from "vitest";
import { getAutomaticProductPromotions, getNextPromotionIndex, getPromotionDelayMs, isVideoPromotion, shouldAutoAdvancePromotion, sortVisiblePromotions, type PromotionStripItem } from "./promotionStrip";

const image = (overrides: Partial<PromotionStripItem> = {}): PromotionStripItem => ({ id: 1, mediaType: "image", durationSeconds: 5, displayOrder: 0, isVisible: true, ...overrides });

describe("promotion strip helpers", () => {
  it("يرتب العروض الظاهرة ويستبعد المخفية مع كسر التعادل بالمعرف", () => {
    const result = sortVisiblePromotions([
      image({ id: 8, displayOrder: 2 }),
      image({ id: 3, displayOrder: 1 }),
      image({ id: 4, displayOrder: 1, isVisible: false }),
      image({ id: 2, displayOrder: 1 }),
    ]);
    expect(result.map(item => item.id)).toEqual([2, 3, 8]);
  });

  it("ينتقل إلى البداية والنهاية بشكل دائري عند استخدام السابق أو التالي", () => {
    expect(getNextPromotionIndex(2, 3)).toBe(0);
    expect(getNextPromotionIndex(0, 3, -1)).toBe(2);
    expect(getNextPromotionIndex(0, 0)).toBe(0);
  });

  it("يشغّل التبديل التلقائي للصور فقط عندما توجد عدة عروض وغير متوقفة", () => {
    expect(shouldAutoAdvancePromotion(image(), false, 2)).toBe(true);
    expect(shouldAutoAdvancePromotion(image(), true, 2)).toBe(false);
    expect(shouldAutoAdvancePromotion(image({ mediaType: "video" }), false, 2)).toBe(false);
    expect(shouldAutoAdvancePromotion(image(), false, 1)).toBe(false);
  });

  it("يضمن حداً أدنى لمدة الصورة ويميز الفيديو بوضوح", () => {
    expect(getPromotionDelayMs(image({ durationSeconds: 2 }))).toBe(3000);
    expect(getPromotionDelayMs(image({ durationSeconds: 7 }))).toBe(7000);
    expect(isVideoPromotion(image({ mediaType: "video" }))).toBe(true);
    expect(isVideoPromotion(image())).toBe(false);
    expect(isVideoPromotion(undefined)).toBe(false);
  });

  it("ينشئ شرائح تلقائية للمخفض والجديد ويستبعد غير المتوفر", () => {
    const items = [
      { id: 12, name: "شال مخفض", categoryName: "الشيلان الصوف", price: 800, compareAtPrice: 1000, discountLabel: null, imageUrl: "/discount.jpg", badge: "available" as const, isAvailable: true },
      { id: 13, name: "شال جديد", categoryName: "الشيلان", price: 1200, compareAtPrice: null, discountLabel: null, imageUrl: "/new.jpg", badge: "new" as const, isAvailable: true },
      { id: 14, name: "غير متوفر", categoryName: null, price: 900, compareAtPrice: 1100, discountLabel: null, imageUrl: "/hidden.jpg", badge: "new" as const, isAvailable: false },
    ];

    const result = getAutomaticProductPromotions(items);
    expect(result.map(item => item.productId)).toEqual([12, 13]);
    expect(result[0]?.promotionTag).toBe("مخفض");
    expect(result[1]?.promotionTag).toBe("جديد");
    expect(result[0]?.buttonUrl).toBe("/product/12");
  });
});
