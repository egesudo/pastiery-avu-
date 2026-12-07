import { buildWhatsAppUrl } from '../../config/site';

export interface ProductWhatsAppOption {
  portionLabel?: string;
  price?: number;
}

/**
 * İşletmenin mevcut WhatsApp sabiti üzerinden ürün adı ve varsa seçilen
 * porsiyon/fiyat bilgisiyle hazır WhatsApp sipariş veya bilgi mesajı üretir.
 */
export function buildProductWhatsAppUrl(
  productName: string,
  option?: ProductWhatsAppOption
): string {
  if (option?.portionLabel && typeof option.price === 'number') {
    return buildWhatsAppUrl(
      `Merhaba, ${productName} (${option.portionLabel} · ${option.price} TL) sipariş etmek istiyorum.`
    );
  }
  return buildWhatsAppUrl(
    `Merhaba, ${productName} hakkında bilgi almak istiyorum.`
  );
}

/**
 * /products/*.jpg varlıkları için diskte üretilmiş karşılık gelen .webp yolunu döndürür.
 */
export function toWebpSrc(src?: string): string | undefined {
  if (!src) return undefined;
  if (src.startsWith('/products/') && /\.jpe?g$/i.test(src)) {
    return src.replace(/\.jpe?g$/i, '.webp');
  }
  return undefined;
}
