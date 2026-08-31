export type ProductVisibilityFilter = "all" | "visible" | "hidden";

export type AdminProductEntry = {
  product: {
    id: number;
    name: string;
    categoryId: number | null;
    description?: string | null;
    price: number;
    compareAtPrice?: number | null;
    discountLabel?: string | null;
    imageUrl?: string | null;
    imageKey?: string | null;
    badge: "new" | "popular" | "available" | "soldout";
    isVisible: boolean;
    isAvailable: boolean;
    displayOrder: number;
  };
  categoryName?: string | null;
  images: Array<{
    imageUrl: string;
    imageKey?: string | null;
    displayOrder: number;
  }>;
};

export function filterAdminProducts(
  products: AdminProductEntry[],
  query: string,
  categoryId: "all" | number,
  visibility: ProductVisibilityFilter,
) {
  const normalizedQuery = query.trim().toLocaleLowerCase("ar");
  return products.filter(({ product, categoryName }) => {
    const matchesQuery = !normalizedQuery || product.name.toLocaleLowerCase("ar").includes(normalizedQuery) || String(product.id).includes(normalizedQuery) || (categoryName ?? "").toLocaleLowerCase("ar").includes(normalizedQuery);
    const matchesCategory = categoryId === "all" || product.categoryId === categoryId;
    const matchesVisibility = visibility === "all" || (visibility === "visible" ? product.isVisible : !product.isVisible);
    return matchesQuery && matchesCategory && matchesVisibility;
  });
}

export function buildQuickProductPayload(input: { name: string; price: number; compareAtPrice?: number | null; discountLabel?: string; categoryId: number | null; imageUrl: string | null; imageKey: string | null }) {
  const hasImage = Boolean(input.imageUrl);
  return {
    id: undefined,
    categoryId: input.categoryId,
    name: input.name,
    description: "",
    price: input.price,
    compareAtPrice: input.compareAtPrice ?? null,
    discountLabel: input.discountLabel?.trim() || "",
    imageUrl: input.imageUrl,
    imageKey: input.imageKey,
    images: hasImage ? [{ imageUrl: input.imageUrl as string, imageKey: input.imageKey, displayOrder: 0 }] : [],
    badge: "available" as const,
    isVisible: true,
    isAvailable: true,
    displayOrder: 0,
  };
}

export function getNextProductVisibility(isVisible: boolean) {
  return !isVisible;
}

export function getProductThumbnail({ product, images }: AdminProductEntry) {
  const primaryImage = [...images].sort((left, right) => left.displayOrder - right.displayOrder)[0];
  return primaryImage?.imageUrl ?? product.imageUrl ?? null;
}
