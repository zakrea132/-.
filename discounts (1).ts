export type DiscountableProduct = {
  price: number;
  compareAtPrice?: number | null;
  discountLabel?: string | null;
  isAvailable?: boolean;
};

export function getDiscountPercent(product: DiscountableProduct): number | null {
  const currentPrice = Number(product.price);
  const previousPrice = Number(product.compareAtPrice);

  if (!Number.isFinite(currentPrice) || !Number.isFinite(previousPrice) || currentPrice <= 0 || previousPrice <= currentPrice) {
    return null;
  }

  return Math.round(((previousPrice - currentPrice) / previousPrice) * 100);
}

export function isDiscounted(product: DiscountableProduct): boolean {
  return getDiscountPercent(product) !== null;
}

export function getDiscountLabel(product: DiscountableProduct): string | null {
  const customLabel = product.discountLabel?.trim();
  if (customLabel) return customLabel;

  const percent = getDiscountPercent(product);
  return percent ? `خصم ${percent}%` : null;
}

export function getDiscountedProducts<T extends DiscountableProduct>(items: T[], limit = 6): T[] {
  return items.filter(item => item.isAvailable !== false && isDiscounted(item)).slice(0, Math.max(0, limit));
}
