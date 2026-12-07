import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  CakePortion,
  Product,
  PRODUCT_IMAGE_FALLBACKS,
  YAS_PASTA_PORTIONS,
} from '../../data/products';
import { ProductPlaceholder } from '../ProductPlaceholder';
import { WhatsAppActionButton } from '../WhatsAppActionButton';
import {
  buildProductWhatsAppUrl,
  toWebpSrc,
} from './conveyorTiers';

export interface ProductDetailModalProps {
  product: Product | null;
  sourceRect?: DOMRect | null;
  getReturnRect?: (productId: string) => DOMRect | null;
  hasMultipleProducts?: boolean;
  onPrevProduct?: () => void;
  onNextProduct?: () => void;
  onClose: (finalProductId?: string) => void;
  prefersReducedMotion: boolean;
}

const PLATE_SCALE_BY_PORTION: Record<CakePortion, number> = {
  '4-6': 0.94,
  '7-8': 1,
  '10-12': 1.06,
};

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  sourceRect = null,
  getReturnRect,
  hasMultipleProducts = false,
  onPrevProduct,
  onNextProduct,
  onClose,
  prefersReducedMotion,
}) => {
  const [imgSrc, setImgSrc] = useState<string | undefined>(product?.image);
  const [imgError, setImgError] = useState<boolean>(false);
  const [backdropVisible, setBackdropVisible] = useState<boolean>(false);
  const [isClosing, setIsClosing] = useState<boolean>(false);
  const [selectedPortion, setSelectedPortion] = useState<CakePortion>('4-6');
  const [priceDir, setPriceDir] = useState<1 | -1>(1);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const portionBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const hasAnimatedOpenRef = useRef<boolean>(false);
  const closeTimerRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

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
    } else {
      hasAnimatedOpenRef.current = false;
      setBackdropVisible(false);
      setIsClosing(false);
      setSelectedPortion('4-6');
      setPriceDir(1);
    }
  }, [product]);

  const handleSelectPortion = useCallback(
    (nextPortion: CakePortion) => {
      if (nextPortion === selectedPortion) return;
      const prevIdx = YAS_PASTA_PORTIONS.findIndex(
        (opt) => opt.id === selectedPortion
      );
      const nextIdx = YAS_PASTA_PORTIONS.findIndex(
        (opt) => opt.id === nextPortion
      );
      setPriceDir(nextIdx >= prevIdx ? 1 : -1);
      setSelectedPortion(nextPortion);
    },
    [selectedPortion]
  );

  const handlePortionKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
      let targetIdx: number | null = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        targetIdx = (currentIdx + 1) % YAS_PASTA_PORTIONS.length;
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        targetIdx =
          (currentIdx - 1 + YAS_PASTA_PORTIONS.length) %
          YAS_PASTA_PORTIONS.length;
      }
      if (targetIdx === null) return;
      e.preventDefault();
      e.stopPropagation();
      const targetOption = YAS_PASTA_PORTIONS[targetIdx];
      if (targetOption) {
        handleSelectPortion(targetOption.id);
        portionBtnRefs.current[targetIdx]?.focus({ preventScroll: true });
      }
    },
    [handleSelectPortion]
  );

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  // Açılış FLIP animasyonu (pencere ürünün yerinden büyüyerek açılır)
  useLayoutEffect(() => {
    const dialogEl = dialogRef.current;
    if (!product || !dialogEl || hasAnimatedOpenRef.current) return;
    hasAnimatedOpenRef.current = true;
    setIsClosing(false);

    if (prefersReducedMotion) {
      dialogEl.style.transition = '';
      dialogEl.style.transform = '';
      dialogEl.style.opacity = '1';
      setBackdropVisible(true);
      return;
    }

    if (isMobileViewport || !sourceRect) {
      dialogEl.style.transition = 'none';
      dialogEl.style.transform = isMobileViewport
        ? 'translate3d(0, 28px, 0)'
        : 'scale(0.95)';
      dialogEl.style.opacity = '0';
      void dialogEl.getBoundingClientRect();

      const rafId = window.requestAnimationFrame(() => {
        setBackdropVisible(true);
        dialogEl.style.transition =
          'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out';
        dialogEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
        dialogEl.style.opacity = '1';
      });
      return () => window.cancelAnimationFrame(rafId);
    }

    const destRect = dialogEl.getBoundingClientRect();
    if (destRect.width === 0 || destRect.height === 0) {
      setBackdropVisible(true);
      return;
    }

    const dx =
      sourceRect.left +
      sourceRect.width / 2 -
      (destRect.left + destRect.width / 2);
    const dy =
      sourceRect.top +
      sourceRect.height / 2 -
      (destRect.top + destRect.height / 2);
    const scale = Math.max(
      0.24,
      Math.min(0.85, sourceRect.width / destRect.width)
    );

    dialogEl.style.transition = 'none';
    dialogEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(
      1
    )}px, 0) scale(${scale.toFixed(3)})`;
    dialogEl.style.opacity = '0.35';
    void dialogEl.getBoundingClientRect();

    const rafId = window.requestAnimationFrame(() => {
      setBackdropVisible(true);
      dialogEl.style.transition =
        'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out';
      dialogEl.style.transform = 'translate3d(0px, 0px, 0px) scale(1)';
      dialogEl.style.opacity = '1';
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [product, sourceRect, prefersReducedMotion, isMobileViewport]);

  // Kapanış animasyonu (ürünün yerine geri küçülür)
  const requestClose = useCallback(() => {
    if (!product || isClosing) return;

    if (prefersReducedMotion) {
      onClose(product.id);
      return;
    }

    setIsClosing(true);
    setBackdropVisible(false);

    const dialogEl = dialogRef.current;
    const returnRect = getReturnRect?.(product.id) ?? sourceRect;

    if (dialogEl) {
      if (isMobileViewport || !returnRect) {
        dialogEl.style.transition =
          'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-in';
        dialogEl.style.transform = isMobileViewport
          ? 'translate3d(0, 32px, 0)'
          : 'scale(0.95)';
        dialogEl.style.opacity = '0';
      } else {
        const currentRect = dialogEl.getBoundingClientRect();
        const dx =
          returnRect.left +
          returnRect.width / 2 -
          (currentRect.left + currentRect.width / 2);
        const dy =
          returnRect.top +
          returnRect.height / 2 -
          (currentRect.top + currentRect.height / 2);
        const scale = Math.max(
          0.24,
          Math.min(0.85, returnRect.width / Math.max(1, currentRect.width))
        );

        dialogEl.style.transition =
          'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-in';
        dialogEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(
          1
        )}px, 0) scale(${scale.toFixed(3)})`;
        dialogEl.style.opacity = '0';
      }
    }

    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      onClose(product.id);
    }, 220);
  }, [
    product,
    isClosing,
    prefersReducedMotion,
    getReturnRect,
    sourceRect,
    isMobileViewport,
    onClose,
  ]);

  // Odak tuzağı, Escape, Ok tuşları ile önceki/sonraki ürün ve arka plan kaydırma kilidi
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
        requestClose();
        return;
      }

      if (e.key === 'ArrowRight' && hasMultipleProducts) {
        e.preventDefault();
        onNextProduct?.();
        return;
      }

      if (e.key === 'ArrowLeft' && hasMultipleProducts) {
        e.preventDefault();
        onPrevProduct?.();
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
  }, [
    product,
    hasMultipleProducts,
    onNextProduct,
    onPrevProduct,
    requestClose,
  ]);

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

  const isYasPasta = product.category === 'yas-pasta';
  const activePortionIdx = Math.max(
    0,
    YAS_PASTA_PORTIONS.findIndex((opt) => opt.id === selectedPortion)
  );
  const activeOption =
    YAS_PASTA_PORTIONS[activePortionIdx] ?? YAS_PASTA_PORTIONS[0];
  const activePrice =
    product.priceByPortion?.[activeOption.id] ?? activeOption.price;
  const plateScale =
    isYasPasta && !prefersReducedMotion
      ? PLATE_SCALE_BY_PORTION[activeOption.id]
      : 1;

  const fixedPrice =
    !isYasPasta && typeof product.price === 'number' ? product.price : null;
  const fixedUnitLabel = product.priceUnit ?? product.weight ?? 'Porsiyon';
  const hasOrderPrice = isYasPasta || fixedPrice !== null;

  const whatsappUrl = isYasPasta
    ? buildProductWhatsAppUrl(product.name, {
        portionLabel: activeOption.label,
        price: activePrice,
      })
    : fixedPrice !== null
      ? buildProductWhatsAppUrl(product.name, {
          portionLabel: fixedUnitLabel,
          price: fixedPrice,
        })
      : buildProductWhatsAppUrl(product.name);
  const webpSrc = toWebpSrc(imgSrc);

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-end md:items-center justify-center p-0 md:p-6"
      role="presentation"
    >
      {/* Arka Plan Karartma */}
      <div
        aria-hidden="true"
        onClick={requestClose}
        className={`fixed inset-0 bg-[#2C1810]/60 md:backdrop-blur-[2px] transition-opacity duration-200 ${
          backdropVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Hızlı Bakış: Mobilde Alt Sayfa (Bottom Sheet) / Tablet & Masaüstünde Yerinden Büyüyen Pencere */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-product-title"
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          if (!hasMultipleProducts) return;
          const start = touchStartRef.current;
          const end = e.changedTouches[0];
          touchStartRef.current = null;
          if (!start || !end) return;
          const dx = end.clientX - start.x;
          const dy = end.clientY - start.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) {
              onNextProduct?.();
            } else {
              onPrevProduct?.();
            }
          }
        }}
        className="relative z-10 w-full md:max-w-[460px] max-h-[92dvh] overflow-y-auto flex flex-col items-center rounded-t-[28px] md:rounded-[28px] bg-[#FFFDF9] border-t md:border border-[#3E2723]/12 shadow-[0_-14px_40px_-10px_rgba(44,24,16,0.35)] md:shadow-[0_28px_60px_-12px_rgba(44,24,16,0.38)] px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:p-7"
      >
        {/* Yalnızca Mobil: Tutamaç Çubuğu */}
        <div
          aria-hidden="true"
          className="md:hidden w-10 h-1 rounded-full bg-[#3B2218]/20 mb-2 shrink-0"
        />

        {/* Üst Sağ Kapat İkon Düğmesi (metinsiz) */}
        <div className="w-full flex items-center justify-end mb-1 shrink-0">
          <button
            ref={closeBtnRef}
            type="button"
            onClick={requestClose}
            aria-label="Kapat"
            title="Kapat"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-[#F3E6CF] text-[#3B2218] hover:bg-[#E7D3B0] active:scale-95 transition-[background-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Büyük Ürün Görseli + Önceki / Sonraki İkon Okları */}
        <div className="w-full flex items-center justify-center gap-3 sm:gap-4 my-1.5 shrink-0">
          {hasMultipleProducts && (
            <button
              type="button"
              onClick={onPrevProduct}
              aria-label="Önceki ürün"
              title="Önceki ürün"
              className="relative z-20 inline-flex items-center justify-center min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-[#F6E9D2] text-[#3B2218] border border-[#3E2723]/10 hover:bg-[#E7D3B0] active:scale-95 transition-[background-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          <div
            style={{
              transform: `scale(${plateScale})`,
            }}
            className={`relative rounded-full p-[6px] bg-gradient-to-b from-[#FFFDF9] via-[#FFF8EC] to-[#F3DFB5] ring-1 ring-[#C8A24A]/50 shadow-[0_14px_32px_-8px_rgba(62,39,35,0.22)] shrink-0 ${
              isYasPasta
                ? 'w-[176px] h-[176px] sm:w-[216px] sm:h-[216px]'
                : 'w-[196px] h-[196px] sm:w-[248px] sm:h-[248px]'
            } ${
              prefersReducedMotion
                ? ''
                : 'transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform'
            }`}
          >
            <div className="w-full h-full rounded-full overflow-hidden bg-[#F3ECE1]">
              {imgSrc && !imgError ? (
                <picture className="block w-full h-full">
                  {webpSrc && <source type="image/webp" srcSet={webpSrc} />}
                  <img
                    src={imgSrc}
                    alt={product.name}
                    width={360}
                    height={360}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={handleImageError}
                    className="w-full h-full object-cover object-center select-none"
                  />
                </picture>
              ) : (
                <ProductPlaceholder
                  category={product.category}
                  name={product.name}
                />
              )}
            </div>
          </div>

          {hasMultipleProducts && (
            <button
              type="button"
              onClick={onNextProduct}
              aria-label="Sonraki ürün"
              title="Sonraki ürün"
              className="relative z-20 inline-flex items-center justify-center min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-[#F6E9D2] text-[#3B2218] border border-[#3E2723]/10 hover:bg-[#E7D3B0] active:scale-95 transition-[background-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 cursor-pointer shrink-0"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Ürün Adı */}
        <div
          className={`flex flex-col items-center text-center ${
            isYasPasta ? 'mt-3.5 mb-4' : 'mt-4 mb-5'
          }`}
        >
          <h3
            id="modal-product-title"
            className="font-serif-display font-bold text-xl sm:text-2xl text-[#3B2218] leading-snug text-balance max-w-[28ch]"
          >
            {product.name}
          </h3>
        </div>

        {/* Yaş Pasta İçin Boyut Seçimi ve Kayan Fiyat Paneli */}
        {isYasPasta && (
          <div className="w-full mb-5 flex flex-col gap-3.5">
            <div>
              <div className="flex items-center justify-between px-1 mb-2">
                <span
                  id="modal-portion-label"
                  className="text-[13px] font-semibold text-[#5D4037]"
                >
                  Pasta Boyutu
                </span>
                <span className="text-[12.5px] font-medium text-[#7A4B1B] tabular-nums">
                  {activeOption.label}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-labelledby="modal-portion-label"
                className="relative grid grid-cols-3 p-1 rounded-2xl bg-[#F3E8D4]/95 border border-[#C8A24A]/35"
              >
                {/* Aktif seçeneğin altına kayan sıcak vanilya-krem gösterge */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-1 grid grid-cols-3"
                >
                  <span
                    style={{
                      transform: `translate3d(${activePortionIdx * 100}%, 0, 0)`,
                    }}
                    className={`h-full rounded-[12px] bg-[#FFFDF9] border border-[#C8A24A]/50 shadow-[0_4px_12px_-3px_rgba(62,39,35,0.16)] ${
                      prefersReducedMotion
                        ? ''
                        : 'transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform'
                    }`}
                  />
                </div>

                {YAS_PASTA_PORTIONS.map((opt, idx) => {
                  const isSelected = opt.id === selectedPortion;
                  return (
                    <button
                      key={opt.id}
                      ref={(el) => {
                        portionBtnRefs.current[idx] = el;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={`${opt.label}, ${opt.price} TL`}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => handleSelectPortion(opt.id)}
                      onKeyDown={(e) => handlePortionKeyDown(e, idx)}
                      className={`relative z-10 min-h-[46px] px-2 py-1.5 rounded-[12px] flex flex-col items-center justify-center text-center cursor-pointer active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-1 ${
                        prefersReducedMotion
                          ? ''
                          : 'transition-[color,transform] duration-200'
                      } ${
                        isSelected
                          ? 'text-[#3B2218]'
                          : 'text-[#5D4037]/85 hover:text-[#3B2218]'
                      }`}
                    >
                      <span className="text-[14px] sm:text-[15px] font-bold leading-tight tabular-nums whitespace-nowrap">
                        {opt.shortRange}
                      </span>
                      <span
                        className={`text-[11px] leading-tight whitespace-nowrap ${
                          isSelected
                            ? 'font-semibold text-[#7A4B1B]'
                            : 'font-medium text-[#5D4037]/80'
                        }`}
                      >
                        kişilik
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Kayan Rakamlı Sabit Fiyat Satırı */}
            <div
              aria-live="polite"
              className="flex items-center justify-between gap-4 pt-3 border-t border-[#C8A24A]/25 px-1"
            >
              <span className="text-[13.5px] font-medium text-[#5D4037]">
                Seçili Boyut Fiyatı
              </span>
              <div className="relative h-9 min-w-[112px] overflow-hidden flex items-center justify-end tabular-nums">
                <AnimatePresence
                  mode="popLayout"
                  initial={false}
                  custom={priceDir}
                >
                  <motion.span
                    key={activeOption.id}
                    custom={priceDir}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1, y: 0 }
                        : { opacity: 0, y: priceDir * 18 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0, y: 0 }
                        : { opacity: 0, y: priceDir * -18 }
                    }
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
                    }
                    className="inline-flex items-baseline gap-1 font-serif-display font-bold text-[24px] sm:text-[26px] leading-none text-[#3B2218] whitespace-nowrap"
                  >
                    <span>{activePrice}</span>
                    <span className="font-sans text-[14px] font-semibold text-[#7A4B1B]">
                      TL
                    </span>
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>
          </div>
        )}

        {/* Ekler, Kuru Pasta ve Sütlü Tatlılar İçin Gramaj / Porsiyon & Sabit Fiyat Şeridi */}
        {fixedPrice !== null && (
          <motion.div
            key={product.id}
            initial={
              prefersReducedMotion
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: 8 }
            }
            animate={{ opacity: 1, y: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
            }
            className="w-full mb-5 pt-3.5 border-t border-[#C8A24A]/25 flex items-center justify-between gap-4 px-1"
          >
            <div className="flex flex-col text-left">
              <span className="text-[12px] font-medium text-[#5D4037]/80">
                {product.weight ? 'Paket Gramajı' : 'Sunum'}
              </span>
              <span className="text-[14.5px] font-semibold text-[#3B2218] tabular-nums">
                {fixedUnitLabel}
              </span>
            </div>

            <div className="inline-flex items-baseline gap-1 font-serif-display font-bold text-[24px] sm:text-[26px] leading-none text-[#3B2218] tabular-nums whitespace-nowrap">
              <span>{fixedPrice}</span>
              <span className="font-sans text-[14px] font-semibold text-[#7A4B1B]">
                TL
              </span>
            </div>
          </motion.div>
        )}

        {/* WhatsApp Sipariş / Bilgi Düğmesi */}
        <WhatsAppActionButton
          href={whatsappUrl}
          label={hasOrderPrice ? 'WhatsApp ile Sipariş Ver' : "WhatsApp'ta Sor"}
          size="md"
          singleIcon
          className={
            hasOrderPrice
              ? 'w-full focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2'
              : 'w-full sm:w-auto min-w-[220px] focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2'
          }
        />
      </div>
    </div>
  );
};
