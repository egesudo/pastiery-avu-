import type { Product } from '../../data/products';
import { buildWhatsAppUrl } from '../../config/site';

export const SHOW_PRICES = false;

export type ConveyorTierId = 'gold' | 'pistachio' | 'caramel' | 'cream';

export interface ConveyorTierSpec {
  id: ConveyorTierId;
  label: string;
  tryMarks: '₺' | '₺₺' | '₺₺₺' | '₺₺₺₺';
  rangeLabel: string;
  /** Tekil düz halka rengi */
  ringColor: string;
  /** Dış tabak halkası arkaplanı (renk veya degrade) */
  ringBackground: string;
  /** Dış tabak halkası kontrast kenarlık rengi */
  ringBorderColor: string;
  /** Halka seviyesi için ek CSS gölge / çift halka stili */
  ringBoxShadow?: string;
  /** Efsane (legend) noktası Tailwind sınıfları */
  dotClassName: string;
}

export const CONVEYOR_TIERS: ConveyorTierSpec[] = [
  {
    id: 'cream',
    label: 'Krem',
    tryMarks: '₺',
    rangeLabel: '220 ₺ altı',
    ringColor: '#FFF8EC',
    ringBackground: '#FFF8EC',
    ringBorderColor: '#3B2218',
    ringBoxShadow: 'inset 0 0 0 1px rgba(59, 34, 24, 0.14)',
    dotClassName: 'bg-[#FFF8EC] border border-[#3B2218]',
  },
  {
    id: 'caramel',
    label: 'Karamel',
    tryMarks: '₺₺',
    rangeLabel: '220 – 499 ₺',
    ringColor: '#B8742E',
    ringBackground: '#B8742E',
    ringBorderColor: '#7A4918',
    dotClassName: 'bg-[#B8742E] border border-[#3B2218]',
  },
  {
    id: 'pistachio',
    label: 'Antep Fıstığı',
    tryMarks: '₺₺₺',
    rangeLabel: '500 – 829 ₺',
    ringColor: '#4F6A1A',
    ringBackground: '#4F6A1A',
    ringBorderColor: '#344710',
    ringBoxShadow:
      'inset 0 0 0 2px #FFF8EC, inset 0 0 0 4px #4F6A1A',
    dotClassName:
      'bg-[#4F6A1A] border border-[#3B2218] shadow-[inset_0_0_0_2px_#FFF8EC,inset_0_0_0_3.5px_#4F6A1A]',
  },
  {
    id: 'gold',
    label: 'Altın Varak',
    tryMarks: '₺₺₺₺',
    rangeLabel: '830 ₺ ve üzeri',
    ringColor: '#C8A24A',
    ringBackground:
      'linear-gradient(135deg, #C8A24A 0%, #E6C76F 48%, #C8A24A 100%)',
    ringBorderColor: '#8B6B23',
    ringBoxShadow: 'inset 0 1px 2px rgba(255, 248, 236, 0.55)',
    dotClassName:
      'bg-[linear-gradient(135deg,#C8A24A_0%,#E6C76F_50%,#C8A24A_100%)] border border-[#3B2218]',
  },
];

export function formatPriceTRY(amount: number): string {
  return `${new Intl.NumberFormat('tr-TR').format(amount)} ₺`;
}

export function getProductStartingPrice(product: Product): {
  amount: number;
  label: string;
  portionSummary: string;
} {
  if (product.priceByPortion && product.portions?.length) {
    const minPrice = product.priceByPortion[product.portions[0]];
    return {
      amount: minPrice,
      label: `${formatPriceTRY(minPrice)}'den`,
      portionSummary: `${product.portions.join(' / ')} Kişilik`,
    };
  }
  const amount = product.price ?? 0;
  return {
    amount,
    label: formatPriceTRY(amount),
    portionSummary: product.weight ?? product.priceUnit ?? 'Porsiyon',
  };
}

export function getProductConveyorTier(product: Product): ConveyorTierSpec {
  const { amount } = getProductStartingPrice(product);
  if (amount >= 830) {
    return CONVEYOR_TIERS[3]; // gold
  }
  if (amount >= 500) {
    return CONVEYOR_TIERS[2]; // pistachio
  }
  if (amount >= 220) {
    return CONVEYOR_TIERS[1]; // caramel
  }
  return CONVEYOR_TIERS[0]; // cream
}

/**
 * Mevcut ürün verisindeki porsiyon, gramaj ve birim alanlarından detay çipleri türetir.
 * Alanlar yoksa boş dizi döner; asla metin uydurmaz.
 */
export function deriveProductDetailChips(product: Product): string[] {
  const chips: string[] = [];

  if (product.portions && product.portions.length > 0) {
    for (const p of product.portions) {
      chips.push(`${p} Kişilik`);
    }
    return chips;
  }

  if (product.priceUnit && product.weight) {
    if (product.priceUnit.toLowerCase().includes(product.weight.toLowerCase())) {
      chips.push(product.priceUnit);
    } else {
      chips.push(product.weight, product.priceUnit);
    }
    return chips;
  }

  if (product.weight) {
    chips.push(product.weight);
  } else if (product.priceUnit) {
    chips.push(product.priceUnit);
  }

  return chips;
}

/**
 * Navbar ile aynı işletme WhatsApp numarasına standart ürün sipariş/bilgi bağlantısı üretir.
 */
export function buildProductWhatsAppUrl(productName: string): string {
  return buildWhatsAppUrl(
    `Merhaba, ${productName} hakkında bilgi almak ve sipariş vermek istiyorum.`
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

