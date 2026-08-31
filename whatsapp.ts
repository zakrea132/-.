export function normalizeWhatsappNumber(number: string) {
  const cleaned = number.replace(/[^0-9]/g, "").replace(/^00/, "");
  return cleaned.length === 9 ? `967${cleaned}` : cleaned;
}

export function whatsappLink(number: string, message: string) {
  return `https://wa.me/${normalizeWhatsappNumber(number)}?text=${encodeURIComponent(message)}`;
}

type SelectedImage = { url: string; position: number; total: number };
type ProductOrderOptions = { quantity?: number; note?: string; productUrl?: string; originalPrice?: number | null; discountLabel?: string };

export function productOrderMessage(
  name: string,
  price: number,
  selectedImage?: SelectedImage,
  options: ProductOrderOptions = {},
) {
  const quantity = Math.max(1, Math.floor(options.quantity ?? 1));
  const imageDetails = selectedImage
    ? `\n• الصورة المختارة: صورة ${selectedImage.position} من ${selectedImage.total}\n• رابط الصورة: ${selectedImage.url}`
    : "";
  const note = options.note?.trim() ? `\n• ملاحظة العميل: ${options.note.trim()}` : "";
  const productUrl = options.productUrl?.trim() ? `\n• رابط المنتج: ${options.productUrl.trim()}` : "";
  const total = price * quantity;
  const hasDiscount = Number.isFinite(Number(options.originalPrice)) && Number(options.originalPrice) > price;
  const offerDetails = hasDiscount ? `\n• السعر السابق: ${Number(options.originalPrice).toLocaleString("ar-YE")} ريال يمني\n• العرض: ${options.discountLabel?.trim() || "خصم خاص"}` : "";
  return `السلام عليكم، أرغب في طلب المنتج التالي من راجح شال:\n\n• المنتج: ${name}\n• السعر للوحدة: ${price.toLocaleString("ar-YE")} ريال يمني${offerDetails}\n• الكمية: ${quantity.toLocaleString("ar-YE")}\n• الإجمالي التقريبي: ${total.toLocaleString("ar-YE")} ريال يمني${imageDetails}${productUrl}${note}\n\nأرجو تأكيد التوفر وطريقة الاستلام.`;
}
