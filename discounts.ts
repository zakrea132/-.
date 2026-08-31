import { describe, expect, it } from "vitest";
import { getDiscountLabel, getDiscountPercent, getDiscountedProducts, isDiscounted } from "./discounts";

describe("discount helpers", () => {
  it("calculates a rounded percentage only for a valid previous price", () => {
    expect(getDiscountPercent({ price: 700, compareAtPrice: 1000 })).toBe(30);
    expect(getDiscountPercent({ price: 700, compareAtPrice: 699 })).toBeNull();
    expect(getDiscountPercent({ price: 0, compareAtPrice: 1000 })).toBeNull();
    expect(isDiscounted({ price: 700, compareAtPrice: 1000 })).toBe(true);
  });

  it("prefers a custom label and otherwise creates an Arabic percentage label", () => {
    expect(getDiscountLabel({ price: 700, compareAtPrice: 1000, discountLabel: "عرض خاص" })).toBe("عرض خاص");
    expect(getDiscountLabel({ price: 700, compareAtPrice: 1000, discountLabel: "   " })).toBe("خصم 30%");
    expect(getDiscountLabel({ price: 700, compareAtPrice: 700 })).toBeNull();
  });

  it("filters unavailable items and respects the requested limit", () => {
    const items = [
      { id: 1, price: 700, compareAtPrice: 1000, isAvailable: true },
      { id: 2, price: 500, compareAtPrice: 800, isAvailable: false },
      { id: 3, price: 900, compareAtPrice: 1200, isAvailable: true },
    ];
    expect(getDiscountedProducts(items, 1).map(item => item.id)).toEqual([1]);
    expect(getDiscountedProducts(items).map(item => item.id)).toEqual([1, 3]);
  });
});
