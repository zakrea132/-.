import { describe, expect, it } from "vitest";
import { getCategoryImageUrl, getCategoryProductCounts, sortCategoriesForCards } from "./categoryPresentation";

describe("category presentation helpers", () => {
  it("يرتب الأقسام حسب ترتيب العرض مع الحفاظ على النسخة الأصلية", () => {
    const categories = [
      { id: 2, displayOrder: 3, createdAt: "2026-01-02" },
      { id: 1, displayOrder: 1, createdAt: "2026-01-03" },
      { id: 3, displayOrder: 1, createdAt: "2026-01-01" },
    ];
    expect(sortCategoriesForCards(categories).map(category => category.id)).toEqual([3, 1, 2]);
    expect(categories.map(category => category.id)).toEqual([2, 1, 3]);
  });

  it("يحسب منتجات كل قسم ويتجاهل المنتجات غير المصنفة", () => {
    const counts = getCategoryProductCounts([
      { product: { categoryId: 4 } },
      { product: { categoryId: 4 } },
      { product: { categoryId: 5 } },
      { product: { categoryId: null } },
    ]);
    expect(counts.get(4)).toBe(2);
    expect(counts.get(5)).toBe(1);
    expect(counts.has(99)).toBe(false);
  });

  it("ينظف رابط الصورة ويعيد null للصورة الفارغة", () => {
    expect(getCategoryImageUrl("  /category.webp  ")).toBe("/category.webp");
    expect(getCategoryImageUrl("   ")).toBeNull();
    expect(getCategoryImageUrl(null)).toBeNull();
  });
});
