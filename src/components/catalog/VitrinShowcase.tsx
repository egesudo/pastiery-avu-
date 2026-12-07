import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from 'react';
import type { Product, ProductCategory } from '../../data/products';
import { PRODUCT_IMAGE_FALLBACKS } from '../../data/products';
import { ProductPlaceholder } from '../ProductPlaceholder';
import { toWebpSrc } from './conveyorTiers';

export interface VitrinShowcaseProps {
  category: ProductCategory;
  products: Product[];
  prefersReducedMotion: boolean;
  registerProductTrigger: (
    productId: string,
    buttonEl: HTMLButtonElement | null,
    plateEl: HTMLDivElement | null
  ) => void;
  onSelectProduct: (
    product: Product,
    triggerEl: HTMLButtonElement | null,
    sourceRect: DOMRect | null
  ) => void;
}

type ViewportTier = 'mobile' | 'tablet' | 'desktop';
type RevealPhase = 'hidden' | 'leaving' | 'shown';

interface ShelfPlateImageProps {
  src?: string;
  alt: string;
  category: ProductCategory;
  name: string;
  eager: boolean;
}

const ShelfPlateImage: React.FC<ShelfPlateImageProps> = React.memo(
  ({ src, alt, category, name, eager }) => {
    const [activeSrc, setActiveSrc] = useState<string | undefined>(src);
    const [hasError, setHasError] = useState<boolean>(false);

    useEffect(() => {
      setActiveSrc(src);
      setHasError(false);
    }, [src]);

    const handleError = useCallback(() => {
      if (
        activeSrc &&
        PRODUCT_IMAGE_FALLBACKS[activeSrc] &&
        activeSrc !== PRODUCT_IMAGE_FALLBACKS[activeSrc]
      ) {
        setActiveSrc(PRODUCT_IMAGE_FALLBACKS[activeSrc]);
      } else {
        setHasError(true);
      }
    }, [activeSrc]);

    if (!activeSrc || hasError) {
      return <ProductPlaceholder category={category} name={name} />;
    }

    const webpSrc = toWebpSrc(activeSrc);

    return (
      <picture className="block w-full h-full">
        {webpSrc && <source type="image/webp" srcSet={webpSrc} />}
        <img
          src={activeSrc}
          alt={alt}
          width={360}
          height={360}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          onError={handleError}
          className="w-full h-full object-cover object-center select-none pointer-events-none"
        />
      </picture>
    );
  }
);
ShelfPlateImage.displayName = 'ShelfPlateImage';

function getViewportTier(): ViewportTier {
  if (typeof window === 'undefined') return 'desktop';
  if (window.innerWidth >= 1024) return 'desktop';
  if (window.innerWidth >= 768) return 'tablet';
  return 'mobile';
}

export const VitrinShowcase: React.FC<VitrinShowcaseProps> = ({
  category,
  products,
  prefersReducedMotion,
  registerProductTrigger,
  onSelectProduct,
}) => {
  const cabinetRef = useRef<HTMLDivElement | null>(null);
  const plateRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const [viewportTier, setViewportTier] = useState<ViewportTier>(() =>
    getViewportTier()
  );
  const [hasEnteredView, setHasEnteredView] = useState<boolean>(
    prefersReducedMotion
  );
  const [renderedCategory, setRenderedCategory] =
    useState<ProductCategory>(category);
  const [renderedProducts, setRenderedProducts] =
    useState<Product[]>(products);
  const [phase, setPhase] = useState<RevealPhase>(
    prefersReducedMotion ? 'shown' : 'hidden'
  );
  const activeKeyRef = useRef<string>(
    `${category}:${products.map((p) => p.id).join(',')}`
  );

  // Ekran genişliği dinleyicisi (mobil 2, tablet 3, masaüstü 3/4 sütun)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateTier = () => {
      const next = getViewportTier();
      setViewportTier((prev) => (prev === next ? prev : next));
    };
    updateTier();
    window.addEventListener('resize', updateTier, { passive: true });
    return () => window.removeEventListener('resize', updateTier);
  }, []);

  // Bölüm ilk kez görünür olunca tek seferlik giriş tetikleyicisi
  useEffect(() => {
    if (prefersReducedMotion) {
      setHasEnteredView(true);
      setPhase('shown');
      return;
    }
    if (hasEnteredView) return;

    const el = cabinetRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setHasEnteredView(true);
      setPhase('shown');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEnteredView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasEnteredView, prefersReducedMotion]);

  // İlk giriş ve sekme değişiminde 150ms fade-out ardından yeni rafların yukarıdan aşağıya dizilmesi
  useEffect(() => {
    const nextKey = `${category}:${products.map((p) => p.id).join(',')}`;

    if (prefersReducedMotion) {
      activeKeyRef.current = nextKey;
      setRenderedCategory(category);
      setRenderedProducts(products);
      setPhase('shown');
      return;
    }

    if (!hasEnteredView) {
      activeKeyRef.current = nextKey;
      setRenderedCategory(category);
      setRenderedProducts(products);
      setPhase('hidden');
      return;
    }

    if (activeKeyRef.current === nextKey) {
      const rafId = window.requestAnimationFrame(() => setPhase('shown'));
      return () => window.cancelAnimationFrame(rafId);
    }

    activeKeyRef.current = nextKey;
    setPhase('leaving');
    let raf1: number | null = null;
    let raf2: number | null = null;

    const swapTimer = window.setTimeout(() => {
      setRenderedCategory(category);
      setRenderedProducts(products);
      setPhase('hidden');
      raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setPhase('shown');
        });
      });
    }, 150);

    return () => {
      window.clearTimeout(swapTimer);
      if (raf1 !== null) window.cancelAnimationFrame(raf1);
      if (raf2 !== null) window.cancelAnimationFrame(raf2);
    };
  }, [category, products, hasEnteredView, prefersReducedMotion]);

  const isFourColDesktop =
    renderedCategory === 'ekler-ibiza' || renderedCategory === 'kuru-pasta';

  const activeColumns =
    viewportTier === 'mobile'
      ? 2
      : viewportTier === 'tablet'
        ? 3
        : isFourColDesktop
          ? 4
          : 3;

  const shelves = useMemo(() => {
    const rows: Product[][] = [];
    for (let i = 0; i < renderedProducts.length; i += activeColumns) {
      rows.push(renderedProducts.slice(i, i + activeColumns));
    }
    return rows;
  }, [renderedProducts, activeColumns]);

  const itemWidthClass = isFourColDesktop
    ? 'w-[calc((100%-12px)/2)] sm:w-[calc((100%-20px)/2)] md:w-[calc((100%-40px)/3)] lg:w-[calc((100%-84px)/4)]'
    : 'w-[calc((100%-12px)/2)] sm:w-[calc((100%-20px)/2)] md:w-[calc((100%-40px)/3)] lg:w-[calc((100%-56px)/3)]';

  const setSlotRefs = useCallback(
    (productId: string) => (el: HTMLButtonElement | null) => {
      if (el) {
        buttonRefs.current.set(productId, el);
      } else {
        buttonRefs.current.delete(productId);
      }
      registerProductTrigger(
        productId,
        el,
        plateRefs.current.get(productId) ?? null
      );
    },
    [registerProductTrigger]
  );

  const setPlateDiskRef = useCallback(
    (productId: string) => (el: HTMLDivElement | null) => {
      if (el) {
        plateRefs.current.set(productId, el);
      } else {
        plateRefs.current.delete(productId);
      }
      registerProductTrigger(
        productId,
        buttonRefs.current.get(productId) ?? null,
        el
      );
    },
    [registerProductTrigger]
  );

  const handleOpenProduct = useCallback(
    (product: Product) => {
      const btnEl = buttonRefs.current.get(product.id) ?? null;
      const diskEl = plateRefs.current.get(product.id) ?? null;
      const sourceRect = (diskEl ?? btnEl)?.getBoundingClientRect() ?? null;
      onSelectProduct(product, btnEl, sourceRect);
    },
    [onSelectProduct]
  );

  const shelfDrawn = phase === 'shown' || prefersReducedMotion;

  return (
    <div
      ref={cabinetRef}
      className="relative w-full max-w-6xl mx-auto rounded-[24px] border border-[#3E2723]/10 bg-gradient-to-b from-[#FFFDF9]/95 via-[#FFFDF9]/82 to-[#F6EDE0]/75 px-3.5 py-7 sm:px-8 sm:py-10 lg:px-10 lg:py-11 overflow-hidden shadow-[0_12px_32px_-12px_rgba(62,39,35,0.08)]"
    >
      {/* Üst cam vitrin sıcak ışık bandı */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#FFF8EC]/95 via-[#F3DFB5]/24 to-transparent"
      />

      {/* 8-10 saniyede bir yavaşça geçen ince eğik cam parıltısı (<= %12 opaklık) */}
      {!prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <span className="vitrin-glass-sheen block absolute -inset-y-10 left-0 w-[26%] bg-gradient-to-r from-transparent via-[#FFFDF9] to-transparent opacity-0" />
        </div>
      )}

      {/* Katmanlı Cam Vitrin Rafları */}
      <div className="relative z-10 flex flex-col gap-8 sm:gap-10 lg:gap-11">
        {shelves.map((shelfItems, shelfIndex) => {
          const baseIndex = shelfIndex * activeColumns;
          const isFirstShelf = shelfIndex === 0;

          return (
            <div key={`${renderedCategory}-shelf-${shelfIndex}`} className="w-full">
              {/* Raf üzerindeki simetrik ortalanmış ürün sırası */}
              <div className="flex flex-nowrap items-start justify-center gap-3 sm:gap-5 lg:gap-7 pb-4 sm:pb-5">
                {shelfItems.map((product, colIndex) => {
                  const overallIndex = baseIndex + colIndex;
                  const delayMs = prefersReducedMotion ? 0 : overallIndex * 40;
                  const stateClass =
                    phase === 'leaving'
                      ? 'is-leaving'
                      : phase === 'shown' || prefersReducedMotion
                        ? 'is-shown'
                        : '';

                  const minCakePrice =
                    product.category === 'yas-pasta' && product.priceByPortion
                      ? Math.min(...Object.values(product.priceByPortion))
                      : null;
                  const fixedPrice =
                    minCakePrice === null && typeof product.price === 'number'
                      ? product.price
                      : null;
                  const shelfUnitLabel =
                    fixedPrice !== null
                      ? product.weight ??
                        (product.priceUnit?.startsWith('Porsiyon')
                          ? 'Porsiyon'
                          : product.priceUnit ?? '')
                      : '';

                  return (
                    <div
                      key={product.id}
                      style={{ ['--vitrin-delay' as string]: `${delayMs}ms` }}
                      className={`${itemWidthClass} vitrin-plate-item ${stateClass} shrink-0 flex justify-center`}
                    >
                      <button
                        ref={setSlotRefs(product.id)}
                        type="button"
                        onClick={() => handleOpenProduct(product)}
                        aria-label={
                          minCakePrice !== null
                            ? `${product.name}, ${minCakePrice} TL'den başlayan fiyatlarla, boyut seçimi`
                            : fixedPrice !== null
                              ? `${product.name}, ${shelfUnitLabel ? `${shelfUnitLabel}, ` : ''}${fixedPrice} TL, sipariş detayları`
                              : `${product.name}, hızlı bakış`
                        }
                        className="vitrin-plate-btn group w-full min-h-[44px] py-1 flex flex-col items-center text-center cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-4"
                      >
                        {/* Yuvarlak Tabak (masaüstünde >=160px, tek tip ince krem-altın kenar) */}
                        <div className="relative mb-3 sm:mb-3.5 flex items-center justify-center">
                          <span
                            aria-hidden="true"
                            className="vitrin-plate-shadow pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-[78%] h-4 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(62,39,35,0.22)_0%,rgba(62,39,35,0.08)_55%,transparent_75%)] opacity-80"
                          />
                          <div
                            ref={setPlateDiskRef(product.id)}
                            className="vitrin-plate-disk relative w-[116px] h-[116px] min-[380px]:w-[136px] min-[380px]:h-[136px] sm:w-[156px] sm:h-[156px] lg:w-[168px] lg:h-[168px] xl:w-[184px] xl:h-[184px] rounded-full p-[4px] bg-gradient-to-b from-[#FFFDF9] via-[#FFF8EC] to-[#F3DFB5] ring-1 ring-[#C8A24A]/45 shadow-[0_10px_22px_-8px_rgba(62,39,35,0.18),0_2px_6px_-1px_rgba(62,39,35,0.08)]"
                          >
                            <div className="w-full h-full rounded-full overflow-hidden bg-[#F3ECE1]">
                              <ShelfPlateImage
                                src={product.image}
                                alt={product.name}
                                category={product.category}
                                name={product.name}
                                eager={isFirstShelf}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Ürün Adı (serif, 14-15px, en fazla 2 satır, asla kesilmez) */}
                        <span className="block w-full max-w-[230px] px-0.5 font-serif-display font-semibold text-[14px] sm:text-[15px] leading-[1.3] text-[#3B2218] text-balance">
                          {product.name}
                        </span>

                        {/* Yaş Pasta Başlangıç Fiyatı */}
                        {minCakePrice !== null && (
                          <span className="mt-1 inline-flex items-baseline gap-0.5 text-[13px] sm:text-[13.5px] leading-none tabular-nums text-[#7A4B1B] whitespace-nowrap">
                            <span className="font-semibold">{minCakePrice} TL</span>
                            <span className="text-[11.5px] sm:text-[12px] font-medium text-[#5D4037]">
                              ’den
                            </span>
                          </span>
                        )}

                        {/* Ekler, Kuru Pasta & Sütlü Tatlılar Birim ve Sabit Fiyat */}
                        {fixedPrice !== null && (
                          <span className="mt-1 inline-flex items-baseline gap-1 text-[12.5px] sm:text-[13.5px] leading-none tabular-nums whitespace-nowrap">
                            {shelfUnitLabel && (
                              <>
                                <span className="font-medium text-[#5D4037]">
                                  {shelfUnitLabel}
                                </span>
                                <span aria-hidden="true" className="text-[#C8A24A]">
                                  ·
                                </span>
                              </>
                            )}
                            <span className="font-semibold text-[#7A4B1B]">
                              {fixedPrice} TL
                            </span>
                          </span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Her rafın altında ince, yarı saydam krem cam raf çizgisi (soldan sağa 300ms çizilir) */}
              <div
                aria-hidden="true"
                className={`vitrin-shelf-line ${
                  shelfDrawn ? 'is-drawn' : ''
                } w-full`}
              >
                <div className="h-[2px] w-full rounded-full bg-gradient-to-r from-transparent via-[#FFFDF9]/95 to-transparent" />
                <div className="h-[3px] w-full rounded-b-full bg-gradient-to-r from-[#3E2723]/[0.03] via-[#C8A24A]/20 to-[#3E2723]/[0.03] border-t border-[#3E2723]/10 shadow-[0_4px_10px_-3px_rgba(62,39,35,0.08)]" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
