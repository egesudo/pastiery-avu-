import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
} from 'react';
import { X } from 'lucide-react';
import {
  Product,
  PRODUCT_IMAGE_FALLBACKS,
} from '../../data/products';
import { ProductPlaceholder } from '../ProductPlaceholder';
import { WhatsAppActionButton } from '../WhatsAppActionButton';
import {
  getProductStartingPrice,
  getProductConveyorTier,
  deriveProductDetailChips,
  buildProductWhatsAppUrl,
  toWebpSrc,
  SHOW_PRICES,
} from './conveyorTiers';

export interface ProductDetailModalProps {
  product: Product | null;
  sourceRect?: DOMRect | null;
  showPrices?: boolean;
  onClose: () => void;
  prefersReducedMotion: boolean;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  sourceRect = null,
  showPrices = SHOW_PRICES,
  onClose,
  prefersReducedMotion,
}) => {
  const [imgSrc, setImgSrc] = useState<string | undefined>(product?.image);
  const [imgError, setImgError] = useState<boolean>(false);
  const [entered, setEntered] = useState<boolean>(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const imageFrameRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (product) {
      setImgSrc(product.image);
      setImgError(false);
      setEntered(false);
      const id = window.requestAnimationFrame(() => setEntered(true));
      return () => window.cancelAnimationFrame(id);
    }
    setEntered(false);
  }, [product]);

  // FLIP (~350ms): Masaüstü/tablette tabaktan diyaloga uçuş; mobilde & reduced-motion'da kapalı
  useLayoutEffect(() => {
    const frameEl = imageFrameRef.current;
    if (!product || !frameEl) return;

    if (prefersReducedMotion || isMobileViewport || !sourceRect) {
      frameEl.style.transition = '';
      frameEl.style.transform = '';
      frameEl.style.borderRadius = '';
      return;
    }

    const destRect = frameEl.getBoundingClientRect();
    if (destRect.width === 0 || destRect.height === 0) return;

    const dx =
      sourceRect.left +
      sourceRect.width / 2 -
      (destRect.left + destRect.width / 2);
    const dy =
      sourceRect.top +
      sourceRect.height / 2 -
      (destRect.top + destRect.height / 2);
    const scale = Math.max(0.2, sourceRect.width / destRect.width);

    frameEl.style.transition = 'none';
    frameEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(
      1
    )}px, 0) scale(${scale.toFixed(3)})`;
    frameEl.style.borderRadius = '9999px';

    void frameEl.getBoundingClientRect();

    const rafId = window.requestAnimationFrame(() => {
      frameEl.style.transition =
        'transform 350ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 350ms ease-out';
      frameEl.style.transform = 'translate3d(0px, 0px, 0px) scale(1)';
      frameEl.style.borderRadius = '22px';
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [product, sourceRect, prefersReducedMotion, isMobileViewport]);

  // Odak tuzağı (Tab/Shift+Tab), Escape ile kapatma ve arka plan kaydırma kilidi
  useEffect(() => {
    if (!product) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;

        const firstEl = focusables[0];
        const lastEl = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (
            document.activeElement === firstEl ||
            !dialogRef.current.contains(document.activeElement)
          ) {
            e.preventDefault();
            lastEl.focus();
          }
        } else if (
          document.activeElement === lastEl ||
          !dialogRef.current.contains(document.activeElement)
        ) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [product, onClose]);

  const handleImageError = useCallback(() => {
    if (
      imgSrc &&
      PRODUCT_IMAGE_FALLBACKS[imgSrc] &&
      imgSrc !== PRODUCT_IMAGE_FALLBACKS[imgSrc]
    ) {
      setImgSrc(PRODUCT_IMAGE_FALLBACKS[imgSrc]);
    } else {
      setImgError(true);
    }
  }, [imgSrc]);

  if (!product) return null;

  const tier = getProductConveyorTier(product);
  const priceMeta = getProductStartingPrice(product);
  const detailChips = deriveProductDetailChips(product);
  const hasDescription = Boolean(product.description?.trim());
  const whatsappUrl = buildProductWhatsAppUrl(product.name);
  const webpSrc = toWebpSrc(imgSrc);
  const imgPixelSize = isMobileViewport ? 96 : 340;

  const actionButtons = (
    <>
      <WhatsAppActionButton
        href={whatsappUrl}
        label="WhatsApp ile Sipariş Ver"
        size="md"
        className="flex-1 min-w-[180px] focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2"
      />
      <button
        ref={closeBtnRef}
        type="button"
        onClick={onClose}
        className="min-h-[48px] min-w-[44px] px-5 rounded-full bg-[#F3E6CF] text-[#3B2218] border border-[#3B2218]/20 text-sm font-semibold hover:bg-[#E7D3B0] active:scale-95 transition-[background-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 cursor-pointer whitespace-nowrap"
      >
        Kapat
      </button>
    </>
  );

  const surfaceMotionClass = prefersReducedMotion
    ? `transition-opacity duration-150 ${entered ? 'opacity-100' : 'opacity-0'}`
    : isMobileViewport
      ? `transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          entered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
        }`
      : `transition-opacity duration-150 ${entered ? 'opacity-100' : 'opacity-0'}`;

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-end md:items-center justify-center p-0 md:p-6"
      role="presentation"
    >
      {/* Arka Plan Karartma (Mobilde backdrop-blur devre dışı; tablet/masaüstünde statik 2px blur) */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 bg-[#2C1810]/60 md:backdrop-blur-[2px] transition-opacity duration-150 ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* <768px Kompakt Alt Çekmece (Bottom Sheet) / >=768px Ortalı FLIP Diyalog */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-product-title"
        className={`relative z-10 w-full md:max-w-2xl max-h-[86dvh] md:max-h-[90vh] flex flex-col overflow-hidden rounded-t-[28px] md:rounded-[28px] bg-[#FFFDF9] border-t md:border border-[#C8A24A]/45 shadow-[0_-12px_40px_-10px_rgba(44,24,16,0.38)] md:shadow-[0_28px_60px_-12px_rgba(44,24,16,0.42)] ${surfaceMotionClass}`}
      >
        {/* Yalnızca Mobil: Alt Çekmece Tutamaç Çubuğu */}
        <div
          aria-hidden="true"
          className="md:hidden flex justify-center pt-3 pb-1 shrink-0"
        >
          <span className="w-10 h-1 rounded-full bg-[#3B2218]/22" />
        </div>

        {/* Kaydırılabilir İçerik Alanı */}
        <div className="flex-1 overflow-y-auto px-5 pt-2 pb-4 md:p-7">
          <div className="flex flex-col md:grid md:grid-cols-12 gap-4 md:gap-6 md:items-center">
            {/* Görsel + Başlık Mobilde Kompakt Yan Yana; Tablet/Masaüstünde Sol Sütun */}
            <div className="flex items-center gap-4 md:block md:col-span-5">
              <div
                ref={imageFrameRef}
                style={{ borderColor: tier.ringColor }}
                className="relative w-24 h-24 md:w-full md:h-auto md:max-w-[300px] md:aspect-square rounded-[18px] md:rounded-[22px] overflow-hidden bg-[#F3E6CF] border-[3px] shadow-warm shrink-0"
              >
                {imgSrc && !imgError ? (
                  <picture className="block w-full h-full">
                    {webpSrc && <source type="image/webp" srcSet={webpSrc} />}
                    <img
                      src={imgSrc}
                      alt={product.name}
                      width={imgPixelSize}
                      height={imgPixelSize}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={handleImageError}
                      className="w-full h-full object-cover object-center"
                    />
                  </picture>
                ) : (
                  <ProductPlaceholder
                    category={product.category}
                    name={product.name}
                  />
                )}
              </div>

              {/* Mobil Üst Başlık + Kapat Düğmesi */}
              <div className="flex md:hidden flex-1 items-start justify-between gap-2 min-w-0">
                <h3
                  id={isMobileViewport ? 'modal-product-title' : undefined}
                  className="font-serif-display font-bold text-xl text-[#3B2218] leading-snug text-balance"
                >
                  {product.name}
                </h3>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Kapat"
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-[#F3E6CF] text-[#3B2218] hover:bg-[#E7D3B0] active:scale-95 transition-[background-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Sağ Sütun (Tablet/Masaüstü) & Alt Detaylar (Mobil) */}
            <div className="md:col-span-7 flex flex-col gap-3.5 md:gap-4 text-left">
              <div className="hidden md:flex items-start justify-between gap-3">
                <h3
                  id={!isMobileViewport ? 'modal-product-title' : undefined}
                  className="font-serif-display font-bold text-2xl sm:text-3xl text-[#3B2218] leading-snug text-balance"
                >
                  {product.name}
                </h3>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Kapat"
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-[#F3E6CF] text-[#3B2218] hover:bg-[#E7D3B0] active:scale-95 transition-[background-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {hasDescription && (
                <p className="text-sm sm:text-base text-[#5D4037] leading-relaxed">
                  {product.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {detailChips.map((chip) => (
                  <span
                    key={chip}
                    className="px-3 py-1 rounded-full bg-[#F3E6CF] border border-[#3B2218]/18 text-xs font-medium text-[#3B2218]"
                  >
                    {chip}
                  </span>
                ))}

                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF8EC] border border-[#3B2218]/25 text-xs font-semibold text-[#3B2218]">
                  <span
                    aria-hidden="true"
                    className={`w-3 h-3 rounded-full shrink-0 ${tier.dotClassName}`}
                  />
                  <span>
                    {tier.label} ·{' '}
                    {showPrices ? priceMeta.label : tier.tryMarks}
                  </span>
                </span>
              </div>

              {/* Tablet/Masaüstü Aksiyon Satırı */}
              {!isMobileViewport && (
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  {actionButtons}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Yalnızca Mobil: Yapışkan Alt Aksiyon Çubuğu */}
        {isMobileViewport && (
          <div className="sticky bottom-0 z-10 shrink-0 px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] bg-[#FFFDF9] border-t border-[#3B2218]/12 flex flex-wrap items-center gap-2.5">
            {actionButtons}
          </div>
        )}
      </div>
    </div>
  );
};
