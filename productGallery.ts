export type ProductGalleryImage = {
  id?: number;
  imageUrl: string;
  imageKey?: string | null;
  displayOrder: number;
};

export function resolveProductGallery(
  images: ProductGalleryImage[],
  primary: { id: number; imageUrl?: string | null; imageKey?: string | null },
) {
  const ordered = [...images].sort((first, second) => first.displayOrder - second.displayOrder);
  if (ordered.length) return ordered;
  if (!primary.imageUrl) return [];
  return [{ id: 0, imageUrl: primary.imageUrl, imageKey: primary.imageKey ?? null, displayOrder: 0 }];
}
