import { buildWhatsAppUrl } from '../../config/site';

/**
 * İşletmenin mevcut WhatsApp sabiti üzerinden ürün adı ile hazır bilgi mesajı bağlantısı üretir.
 */
export function buildProductWhatsAppUrl(productName: string): string {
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
