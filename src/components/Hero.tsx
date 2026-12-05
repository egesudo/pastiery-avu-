import React, { useMemo, useCallback, useState, useEffect, useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { Icon } from '@/components/ui/IconRegistry';
import { BakerMascot } from '@/components/hero/BakerMascot';
import { Floating, FloatingElement } from '@/components/ui/parallax-floating';
import { siteConfig, getStoreOpenStatus } from '@/config/site';
import { PRODUCT_IMAGE_FALLBACKS, type ProductCategory } from '@/data/products';

export interface HeroProps {
  splashDone?: boolean;
}

interface HeroPastryItem {
  id: string;
  name: string;
  category: ProductCategory;
  image: string;
  fallbackImage: string;
  alt: string;
  shape: 'arch' | 'circle' | 'rounded-square';
  depth: 1.5 | 3;
  entranceOrder: number;
  eager: boolean;
  desktopWidth: number;
  desktopHeight: number;
  mobileWidth: number;
  mobileHeight: number;
  desktopPosClass: string;
  hoverResetClass: string;
  idleAmpPx: number;
  idleRotateDeg: number;
  idleDurationSec: number;
  idlePhaseSec: number;
  idleReverse?: boolean;
  mobileOrder?: number;
}

const HERO_PASTRY_ITEMS: HeroPastryItem[] = [
  // Sol Ray (3–24%)
  {
    id: 'karamelli-trilece',
    name: 'Karamelli Trileçe',
    category: 'sutlu-tatlilar',
    image: '/products/karamelli-trilece.jpg',
    fallbackImage: PRODUCT_IMAGE_FALLBACKS['/products/karamelli-trilece.jpg'],
    alt: 'Üç süt karışımı ve karamel sosuyla hazırlanan Karamelli Trileçe',
    shape: 'circle',
    depth: 1.5,
    entranceOrder: 0,
    eager: true,
    desktopWidth: 144,
    desktopHeight: 144,
    mobileWidth: 92,
    mobileHeight: 92,
    desktopPosClass:
      'top-[6%] left-[max(24px,8%)] md:w-[116px] md:h-[116px] lg:w-[144px] lg:h-[144px]',
    hoverResetClass: '-rotate-[3deg] md:hover:rotate-0',
    idleAmpPx: 7,
    idleRotateDeg: 1.1,
    idleDurationSec: 6.4,
    idlePhaseSec: 0,
    mobileOrder: 2,
  },
  {
    id: 'antep-fistikli-cikolatali-pasta',
    name: 'Antep Fıstıklı Çikolatalı Pasta',
    category: 'yas-pasta',
    image: '/products/antep-fistikli-cikolatali-pasta.jpg',
    fallbackImage:
      PRODUCT_IMAGE_FALLBACKS['/products/antep-fistikli-cikolatali-pasta.jpg'],
    alt: 'Kavrulmuş Antep fıstığı ve ganaj çikolatalı yaş pasta',
    shape: 'arch',
    depth: 3,
    entranceOrder: 4,
    eager: true,
    desktopWidth: 200,
    desktopHeight: 250,
    mobileWidth: 92,
    mobileHeight: 110,
    desktopPosClass:
      'top-[28%] left-[max(24px,3%)] md:w-[152px] md:h-[190px] lg:w-[200px] lg:h-[250px]',
    hoverResetClass: '-rotate-[4deg] md:hover:rotate-0',
    idleAmpPx: 9,
    idleRotateDeg: 1.2,
    idleDurationSec: 7.2,
    idlePhaseSec: 0.4,
    idleReverse: true,
    mobileOrder: 1,
  },
  {
    id: 'karisik-kuru-pasta',
    name: 'Karışık Kuru Pasta',
    category: 'kuru-pasta',
    image: '/products/karisik-kuru-pasta.jpg',
    fallbackImage: PRODUCT_IMAGE_FALLBACKS['/products/karisik-kuru-pasta.jpg'],
    alt: 'Günlük tereyağlı tatlı ve tuzlu karışık kuru pasta çeşitleri',
    shape: 'rounded-square',
    depth: 1.5,
    entranceOrder: 2,
    eager: true,
    desktopWidth: 146,
    desktopHeight: 146,
    mobileWidth: 92,
    mobileHeight: 92,
    desktopPosClass:
      'top-[70%] left-[max(24px,9%)] md:w-[116px] md:h-[116px] lg:w-[146px] lg:h-[146px]',
    hoverResetClass: 'rotate-[2.5deg] md:hover:rotate-0',
    idleAmpPx: 6,
    idleRotateDeg: 1.0,
    idleDurationSec: 8.1,
    idlePhaseSec: 0.9,
  },

  // Sağ Ray (76–97%)
  {
    id: 'ibiza-tatlisi-muzlu-500gr',
    name: 'İbiza Tatlısı Muzlu',
    category: 'ekler-ibiza',
    image: '/products/ibiza-tatlisi-muzlu-500gr.jpg',
    fallbackImage:
      PRODUCT_IMAGE_FALLBACKS['/products/ibiza-tatlisi-muzlu-500gr.jpg'],
    alt: 'Muz dolgulu ve kakaolu sarma dokulu İbiza tatlısı',
    shape: 'rounded-square',
    depth: 1.5,
    entranceOrder: 1,
    eager: false,
    desktopWidth: 144,
    desktopHeight: 144,
    mobileWidth: 92,
    mobileHeight: 92,
    desktopPosClass:
      'top-[7%] right-[max(24px,8%)] md:w-[116px] md:h-[116px] lg:w-[144px] lg:h-[144px]',
    hoverResetClass: 'rotate-[2.5deg] md:hover:rotate-0',
    idleAmpPx: 8,
    idleRotateDeg: 1.15,
    idleDurationSec: 5.8,
    idlePhaseSec: 0.6,
    idleReverse: true,
    mobileOrder: 3,
  },
  {
    id: 'profiterollu-cikolatali-pasta',
    name: 'Profiterollü Çikolatalı Pasta',
    category: 'yas-pasta',
    image: '/products/profiterollu-cikolatali-pasta.jpg',
    fallbackImage:
      PRODUCT_IMAGE_FALLBACKS['/products/profiterollu-cikolatali-pasta.jpg'],
    alt: 'El yapımı profiterol topları ve yoğun çikolata soslu yaş pasta',
    shape: 'arch',
    depth: 3,
    entranceOrder: 5,
    eager: false,
    desktopWidth: 200,
    desktopHeight: 250,
    mobileWidth: 92,
    mobileHeight: 110,
    desktopPosClass:
      'top-[30%] right-[max(24px,3%)] md:w-[152px] md:h-[190px] lg:w-[200px] lg:h-[250px]',
    hoverResetClass: 'rotate-[4deg] md:hover:rotate-0',
    idleAmpPx: 10,
    idleRotateDeg: 1.2,
    idleDurationSec: 8.6,
    idlePhaseSec: 0.2,
    mobileOrder: 4,
  },
  {
    id: 'firin-guvec-sutlac',
    name: 'Fırın Güveç Sütlaç',
    category: 'sutlu-tatlilar',
    image: '/products/firin-guvec-sutlac.jpg',
    fallbackImage: PRODUCT_IMAGE_FALLBACKS['/products/firin-guvec-sutlac.jpg'],
    alt: 'Toprak güveçte üzeri kızartılarak fırınlanmış geleneksel sütlaç',
    shape: 'circle',
    depth: 1.5,
    entranceOrder: 3,
    eager: false,
    desktopWidth: 146,
    desktopHeight: 146,
    mobileWidth: 92,
    mobileHeight: 92,
    desktopPosClass:
      'top-[69%] right-[max(24px,9%)] md:w-[116px] md:h-[116px] lg:w-[146px] lg:h-[146px]',
    hoverResetClass: '-rotate-[3deg] md:hover:rotate-0',
    idleAmpPx: 7,
    idleRotateDeg: 1.05,
    idleDurationSec: 6.9,
    idlePhaseSec: 1.1,
    idleReverse: true,
  },
];

const SHAPE_RADIUS_CLASSES: Record<HeroPastryItem['shape'], string> = {
  arch: 'rounded-t-[100px] rounded-b-2xl',
  circle: 'rounded-full',
  'rounded-square': 'rounded-2xl',
};

const MOBILE_SHAPE_CLASSES: Record<HeroPastryItem['shape'], string> = {
  arch: 'w-[92px] h-[110px] rounded-t-[46px] rounded-b-xl',
  circle: 'w-[92px] h-[92px] rounded-full',
  'rounded-square': 'w-[92px] h-[92px] rounded-2xl',
};

interface HeroPastryFrameProps {
  item: HeroPastryItem;
  className: string;
  imgWidth: number;
  imgHeight: number;
  compactCaption?: boolean;
  onSelect: (item: HeroPastryItem) => void;
}

/**
 * Katman 3 (İç): Varsayılan eğim açısı, vanilya çerçeve ve masaüstü hover
 * tepkileri (1.06x görsel yakınlaşması, 0° düzelme, derinleşen gölge, 200ms başlık).
 */
const HeroPastryFrame: React.FC<HeroPastryFrameProps> = ({
  item,
  className,
  imgWidth,
  imgHeight,
  compactCaption = false,
  onSelect,
}) => {
  const [activeSrc, setActiveSrc] = useState(item.image);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setActiveSrc(item.image);
    setHasError(false);
  }, [item.image]);

  const handleImageError = useCallback(() => {
    if (item.fallbackImage && activeSrc !== item.fallbackImage) {
      setActiveSrc(item.fallbackImage);
      return;
    }
    setHasError(true);
  }, [item.fallbackImage, activeSrc]);

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      aria-label={`${item.name} — Katalogda gör`}
      className={`group pointer-events-auto relative overflow-hidden border-4 border-[#FFF8EC] bg-[#FBF1E0] shadow-[0_18px_40px_-12px_rgba(59,34,24,0.35)] md:hover:shadow-[0_26px_54px_-12px_rgba(59,34,24,0.48)] transition-[transform,box-shadow] duration-200 ease-out cursor-pointer focus-visible:outline-3 focus-visible:outline-[#4F6A1A] focus-visible:outline-offset-3 motion-reduce:transition-none ${className}`}
    >
      {hasError ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-1 p-2 text-center bg-gradient-to-br from-[#FBF1E0] to-[#FFF8EC] text-[#3B2218]">
          <Icon name="yas-pasta" size={24} variant="duotone" />
          <span className="text-[11px] font-semibold leading-tight line-clamp-2">
            {item.name}
          </span>
        </div>
      ) : (
        <img
          src={activeSrc}
          alt={item.alt}
          width={imgWidth}
          height={imgHeight}
          loading={item.eager ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleImageError}
          className="w-full h-full object-cover object-center transition-transform duration-200 ease-out md:group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:md:group-hover:scale-100"
        />
      )}

      {/* Sıcak krem-karamel multiply tonlama */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#FFE9C7]/[0.12] mix-blend-multiply"
      />

      {/* Hover alt yazısı: isim + "Katalogda gör ↗" (200ms fade-in) */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-col justify-end text-left bg-gradient-to-t from-[#3B2218]/70 via-[#3B2218]/35 to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 ${
          compactCaption ? 'px-2 pt-5 pb-1.5' : 'px-3 pt-8 pb-2.5'
        } ${item.shape === 'circle' ? 'items-center text-center pb-3' : ''}`}
      >
        <span
          className={`font-semibold text-white leading-tight line-clamp-2 ${
            compactCaption ? 'text-[10px]' : 'text-xs'
          }`}
        >
          {item.name}
        </span>
        {!compactCaption && (
          <span className="mt-0.5 text-[10px] font-medium text-white/95">
            Katalogda gör ↗
          </span>
        )}
      </span>
    </button>
  );
};

interface AnimatedPastryCardProps {
  item: HeroPastryItem;
  entered: boolean;
  idleReady: boolean;
  loopsActive: boolean;
  prefersReducedMotion: boolean;
  isMobileVariant?: boolean;
  onSelect: (item: HeroPastryItem) => void;
}

/**
 * Üç katmanlı hareket mimarisi:
 * 1) FloatingElement -> imleç + mobil scroll paralaksı
 * 2) motion.div      -> açılış düşüşü + kesintisiz salınım (idle float)
 * 3) HeroPastryFrame -> varsayılan eğim + masaüstü hover
 */
const AnimatedPastryCard: React.FC<AnimatedPastryCardProps> = ({
  item,
  entered,
  idleReady,
  loopsActive,
  prefersReducedMotion,
  isMobileVariant = false,
  onSelect,
}) => {
  const ySign = item.idleReverse ? -1 : 1;
  const rSign = item.idleReverse ? 1 : -1;
  const mobileTilt =
    item.mobileOrder && item.mobileOrder % 2 === 1
      ? '-rotate-[3deg]'
      : 'rotate-[3deg]';

  const entranceTarget = prefersReducedMotion
    ? { opacity: entered ? 1 : 0 }
    : {
        opacity: entered ? 1 : 0,
        y: entered ? 0 : -28,
        scale: entered ? 1 : 0.94,
      };

  const idleAnimate = loopsActive
    ? {
        opacity: 1,
        scale: 1,
        y: [0, ySign * item.idleAmpPx, -ySign * item.idleAmpPx, 0],
        rotate: [0, rSign * item.idleRotateDeg, -rSign * item.idleRotateDeg, 0],
      }
    : {
        opacity: 1,
        scale: 1,
        y: 0,
        rotate: 0,
      };

  const innerTransition = !idleReady
    ? prefersReducedMotion
      ? { duration: 0.35, delay: item.entranceOrder * 0.06 }
      : {
          type: 'spring' as const,
          stiffness: 220,
          damping: 22,
          mass: 0.75,
          delay: item.entranceOrder * 0.12,
        }
    : loopsActive
      ? {
          y: {
            duration: item.idleDurationSec,
            repeat: Infinity,
            repeatType: 'loop' as const,
            ease: 'easeInOut' as const,
            delay: item.idlePhaseSec,
          },
          rotate: {
            duration: item.idleDurationSec * 1.12,
            repeat: Infinity,
            repeatType: 'loop' as const,
            ease: 'easeInOut' as const,
            delay: item.idlePhaseSec,
          },
        }
      : { duration: 0.35, ease: 'easeOut' as const };

  return (
    <FloatingElement
      depth={item.depth}
      className={
        isMobileVariant
          ? 'pointer-events-none'
          : `pointer-events-none absolute ${item.desktopPosClass}`
      }
    >
      <motion.div
        initial={
          prefersReducedMotion
            ? { opacity: 0 }
            : { opacity: 0, y: -28, scale: 0.94 }
        }
        animate={idleReady ? idleAnimate : entranceTarget}
        transition={innerTransition}
        style={{ willChange: loopsActive ? 'transform' : undefined }}
        className="w-full h-full"
      >
        <HeroPastryFrame
          item={item}
          onSelect={onSelect}
          compactCaption={isMobileVariant}
          imgWidth={isMobileVariant ? item.mobileWidth : item.desktopWidth}
          imgHeight={isMobileVariant ? item.mobileHeight : item.desktopHeight}
          className={
            isMobileVariant
              ? `${MOBILE_SHAPE_CLASSES[item.shape]} ${mobileTilt}`
              : `w-full h-full ${SHAPE_RADIUS_CLASSES[item.shape]} ${item.hoverResetClass}`
          }
        />
      </motion.div>
    </FloatingElement>
  );
};

interface SprinkleSpec {
  id: string;
  top: string;
  left?: string;
  right?: string;
  kind: 'sprinkle' | 'star' | 'dot';
  color: string;
  sizePx: number;
  rotate?: string;
  opacityClass: string;
  driftDurationSec: number;
  driftX: number;
  driftY: number;
  driftPhaseSec: number;
}

const HERO_SPRINKLES: SprinkleSpec[] = [
  {
    id: 'sp-1',
    top: '14%',
    left: '26%',
    kind: 'star',
    color: '#B8742E',
    sizePx: 9,
    opacityClass: 'opacity-35',
    driftDurationSec: 14,
    driftX: 6,
    driftY: -8,
    driftPhaseSec: 0,
  },
  {
    id: 'sp-2',
    top: '22%',
    right: '26%',
    kind: 'sprinkle',
    color: '#4F6A1A',
    sizePx: 8,
    rotate: 'rotate-[28deg]',
    opacityClass: 'opacity-35',
    driftDurationSec: 17,
    driftX: -7,
    driftY: 7,
    driftPhaseSec: 0.8,
  },
  {
    id: 'sp-3',
    top: '44%',
    left: '27%',
    kind: 'dot',
    color: '#B23A48',
    sizePx: 6,
    opacityClass: 'opacity-30',
    driftDurationSec: 13,
    driftX: 5,
    driftY: 6,
    driftPhaseSec: 1.4,
  },
  {
    id: 'sp-4',
    top: '56%',
    right: '27%',
    kind: 'star',
    color: '#B8742E',
    sizePx: 8,
    opacityClass: 'opacity-35',
    driftDurationSec: 19,
    driftX: -6,
    driftY: -7,
    driftPhaseSec: 0.5,
  },
  {
    id: 'sp-5',
    top: '78%',
    left: '28%',
    kind: 'sprinkle',
    color: '#4F6A1A',
    sizePx: 9,
    rotate: '-rotate-[24deg]',
    opacityClass: 'opacity-35',
    driftDurationSec: 15,
    driftX: 7,
    driftY: -5,
    driftPhaseSec: 1.9,
  },
  {
    id: 'sp-6',
    top: '19%',
    left: '4%',
    kind: 'dot',
    color: '#B8742E',
    sizePx: 5,
    opacityClass: 'opacity-35',
    driftDurationSec: 12.5,
    driftX: 4,
    driftY: 7,
    driftPhaseSec: 0.3,
  },
  {
    id: 'sp-7',
    top: '61%',
    left: '19%',
    kind: 'star',
    color: '#B23A48',
    sizePx: 7,
    opacityClass: 'opacity-30',
    driftDurationSec: 18,
    driftX: -5,
    driftY: 6,
    driftPhaseSec: 1.1,
  },
  {
    id: 'sp-8',
    top: '21%',
    right: '4%',
    kind: 'sprinkle',
    color: '#B8742E',
    sizePx: 8,
    rotate: '-rotate-[36deg]',
    opacityClass: 'opacity-35',
    driftDurationSec: 16,
    driftX: -6,
    driftY: -6,
    driftPhaseSec: 0.7,
  },
  {
    id: 'sp-9',
    top: '63%',
    right: '19%',
    kind: 'dot',
    color: '#4F6A1A',
    sizePx: 6,
    opacityClass: 'opacity-35',
    driftDurationSec: 14.5,
    driftX: 5,
    driftY: -7,
    driftPhaseSec: 1.6,
  },
  {
    id: 'sp-10',
    top: '83%',
    right: '29%',
    kind: 'star',
    color: '#B8742E',
    sizePx: 9,
    opacityClass: 'opacity-35',
    driftDurationSec: 20,
    driftX: -7,
    driftY: 5,
    driftPhaseSec: 0.2,
  },
];

export const Hero: React.FC<HeroProps> = ({ splashDone = true }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const initialSplashDoneRef = useRef<boolean>(splashDone);

  const prefersReducedMotion = Boolean(useReducedMotion());
  const isInView = useInView(sectionRef, { amount: 0.05 });

  const [isTabVisible, setIsTabVisible] = useState<boolean>(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );
  const [entered, setEntered] = useState<boolean>(false);
  const [idleReady, setIdleReady] = useState<boolean>(false);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => setIsTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', handleVisibility);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  // Açılış girişi: splash bitince (veya splash yoksa 200ms sonra) arkadan öne düşer
  useEffect(() => {
    if (!splashDone) {
      setEntered(false);
      setIdleReady(false);
      return;
    }

    const startDelayMs = initialSplashDoneRef.current ? 200 : 0;
    let idleTimerId: number | undefined;

    const enterTimerId = window.setTimeout(() => {
      setEntered(true);
      const settleMs = prefersReducedMotion ? 360 : 1150;
      idleTimerId = window.setTimeout(() => {
        setIdleReady(true);
      }, settleMs);
    }, startDelayMs);

    return () => {
      window.clearTimeout(enterTimerId);
      if (idleTimerId !== undefined) {
        window.clearTimeout(idleTimerId);
      }
    };
  }, [splashDone, prefersReducedMotion]);

  const loopsActive =
    entered && idleReady && isInView && isTabVisible && !prefersReducedMotion;

  const openStatus = useMemo(() => getStoreOpenStatus(siteConfig.hours), []);

  const branchAddressText = openStatus
    ? `${siteConfig.branchName} · ${openStatus.label}`
    : `${siteConfig.branchName} · Karadut Sokağı No:14`;

  const handleSelectDessert = useCallback((item: HeroPastryItem) => {
    window.dispatchEvent(
      new CustomEvent('select-catalog-product', {
        detail: { productId: item.id, category: item.category },
      })
    );
    const catalogSection = document.getElementById('lezzetlerimiz');
    if (catalogSection) {
      const reduceMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      catalogSection.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }, []);

  const mobileTopItems = useMemo(
    () =>
      HERO_PASTRY_ITEMS.filter(
        (item) => item.mobileOrder === 1 || item.mobileOrder === 2
      ).sort((a, b) => (a.mobileOrder ?? 0) - (b.mobileOrder ?? 0)),
    []
  );

  const mobileBottomItems = useMemo(
    () =>
      HERO_PASTRY_ITEMS.filter(
        (item) => item.mobileOrder === 3 || item.mobileOrder === 4
      ).sort((a, b) => (a.mobileOrder ?? 0) - (b.mobileOrder ?? 0)),
    []
  );

  return (
    <section
      ref={sectionRef}
      id="ana-sayfa"
      lang="tr"
      className="relative isolate w-full overflow-hidden pt-16 sm:pt-20 scroll-mt-24 bg-[radial-gradient(ellipse_at_top,#FFF8EC_0%,#FBF1E0_100%)]"
    >
      {/* Inline SVG fractalNoise doku (%5 opaklık) + alt kenarda hafif kakao vinyeti */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-[0.05]"
      >
        <filter id="hero-paper-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#hero-paper-grain)" />
      </svg>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-44 -z-10 bg-gradient-to-t from-[#3B2218]/[0.06] via-[#3B2218]/[0.02] to-transparent"
      />

      {/* İmleç & dokunmatik paralaks sarmalayıcı (touch-action: pan-y) */}
      <Floating
        sensitivity={-0.6}
        disabled={prefersReducedMotion || !isInView || !isTabVisible}
        className="relative w-full max-w-[1440px] mx-auto min-h-[calc(100svh-4rem)] sm:min-h-[calc(100svh-5rem)] px-6 sm:px-8 pt-6 pb-24 sm:pb-16 flex flex-col justify-center"
      >
        {/* Dekoratif pastane süsleri / yıldızlar (0.5 derinlik paralaksı + 12–20s süzülme) */}
        <div
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute inset-0"
        >
          {HERO_SPRINKLES.map((sp) => (
            <FloatingElement
              key={sp.id}
              depth={0.5}
              style={{
                top: sp.top,
                left: sp.left,
                right: sp.right,
                width: `${sp.sizePx}px`,
                height: `${sp.sizePx}px`,
              }}
              className="pointer-events-none absolute"
            >
              <motion.span
                initial={false}
                animate={
                  loopsActive
                    ? {
                        x: [0, sp.driftX, -sp.driftX, 0],
                        y: [0, sp.driftY, -sp.driftY, 0],
                        rotate: [0, 12, -12, 0],
                      }
                    : { x: 0, y: 0, rotate: 0 }
                }
                transition={
                  loopsActive
                    ? {
                        duration: sp.driftDurationSec,
                        repeat: Infinity,
                        repeatType: 'loop',
                        ease: 'easeInOut',
                        delay: sp.driftPhaseSec,
                      }
                    : { duration: 0.3 }
                }
                style={{ willChange: loopsActive ? 'transform' : undefined }}
                className={`flex items-center justify-center w-full h-full ${sp.opacityClass} ${sp.rotate ?? ''}`}
              >
                {sp.kind === 'star' ? (
                  <svg
                    viewBox="0 0 12 12"
                    className="w-full h-full"
                    fill={sp.color}
                  >
                    <path d="M6 0L7.4 4.6L12 6L7.4 7.4L6 12L4.6 7.4L0 6L4.6 4.6Z" />
                  </svg>
                ) : sp.kind === 'sprinkle' ? (
                  <span
                    style={{ backgroundColor: sp.color }}
                    className="block w-full h-[3.5px] rounded-full"
                  />
                ) : (
                  <span
                    style={{ backgroundColor: sp.color }}
                    className="block w-full h-full rounded-full"
                  />
                )}
              </motion.span>
            </FloatingElement>
          ))}
        </div>

        {/* Masaüstü Görsel Rayları: Sol (3–24%) ve Sağ (76–97%), Merkez 34–66% boş */}
        <div
          aria-label="Öne çıkan pastane lezzetleri"
          className="hidden md:block pointer-events-none absolute inset-x-0 top-6 bottom-12 z-10"
        >
          {HERO_PASTRY_ITEMS.map((item) => (
            <AnimatedPastryCard
              key={item.id}
              item={item}
              entered={entered}
              idleReady={idleReady}
              loopsActive={loopsActive}
              prefersReducedMotion={prefersReducedMotion}
              onSelect={handleSelectDessert}
            />
          ))}
        </div>

        {/* Mobil Üst Şerit (4 karttan ilk 2'si: idle float + scroll translateY + dokunmatik paralaks) */}
        <div className="md:hidden flex items-center justify-center gap-4 mb-6">
          {mobileTopItems.map((item) => (
            <AnimatedPastryCard
              key={item.id}
              item={item}
              entered={entered}
              idleReady={idleReady}
              loopsActive={loopsActive}
              prefersReducedMotion={prefersReducedMotion}
              isMobileVariant
              onSelect={handleSelectDessert}
            />
          ))}
        </div>

        {/* Merkezdeki Ana İçerik Kolonu (Metinler hemen görünür; yalnızca "Tazelik" altı çizgisi çizilir) */}
        <div className="relative z-20 mx-auto w-full md:max-w-[52%] lg:max-w-[560px] xl:max-w-[640px] text-center flex flex-col items-center">
          <p
            lang="tr"
            className="inline-flex items-center justify-center gap-2 uppercase text-[13px] tracking-[0.14em] font-semibold text-[#B8742E] mb-4"
          >
            <span aria-hidden="true">✦</span>
            <span>Günlük Taze Üretim · Gaziantep Lezzet Geleneği</span>
            <span aria-hidden="true">✦</span>
          </p>

          <h1
            id="main-hero-heading"
            className="font-hero-fraunces text-[clamp(2.6rem,5.4vw,4.6rem)] leading-[1.1] tracking-[-0.01em] text-[#3B2218] text-balance mb-5"
          >
            <span>Her Dilimde Geleneksel Ustalık,</span>{' '}
            <br className="hidden sm:inline" />
            <span>Her Lokmada </span>
            <span className="relative inline-block italic text-[#4F6A1A]">
              Tazelik
              <svg
                aria-hidden="true"
                viewBox="0 0 180 14"
                preserveAspectRatio="none"
                className="pointer-events-none absolute left-0 right-0 -bottom-1.5 w-full h-[10px] sm:h-[12px] text-[#4F6A1A]"
                fill="none"
              >
                <motion.path
                  d="M3 9.5C40 3.8 98 2.6 177 8.5"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={
                    entered
                      ? { pathLength: 1, opacity: 1 }
                      : { pathLength: 0, opacity: 0 }
                  }
                  transition={{
                    duration: prefersReducedMotion ? 0.3 : 0.9,
                    delay: prefersReducedMotion ? 0.15 : 0.72,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
                <motion.path
                  d="M18 12.2C66 8.6 122 8.2 162 11"
                  stroke="currentColor"
                  strokeOpacity="0.45"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={
                    entered
                      ? { pathLength: 1, opacity: 1 }
                      : { pathLength: 0, opacity: 0 }
                  }
                  transition={{
                    duration: prefersReducedMotion ? 0.3 : 0.75,
                    delay: prefersReducedMotion ? 0.2 : 0.9,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </svg>
            </span>
          </h1>

          <p className="font-hero-nunito text-[18px] leading-[1.7] max-w-[46ch] text-[#6B4A3A] mb-7">
            Kapımızdan adım attığınız anda taze pişmiş hamur ve çikolata kokusuyla
            karşılanın. Halkalı Merkez&apos;deki sıcak yuvamızda her gün özenle
            hazırladığımız yaş pastalar, sütlü tatlılar ve İbiza çeşitleriyle
            evinizdeki tatlı molalara eşlik ediyoruz.
          </p>

          {/* CTA Satırı */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 w-full sm:w-auto">
            <a
              href="#lezzetlerimiz"
              className="group h-[56px] min-h-[56px] w-full sm:w-auto px-7 rounded-full inline-flex items-center justify-center gap-2.5 bg-[#4F6A1A] text-white text-sm sm:text-base font-semibold shadow-[0_12px_28px_-8px_rgba(79,106,26,0.45)] hover:bg-[#415815] transition-colors whitespace-nowrap shrink-0"
            >
              <Icon
                name="yas-pasta"
                size={20}
                variant="duotone"
                style={{ ['--icon-accent' as string]: 'var(--icon-vanilya)' }}
              />
              <span>Lezzetleri Keşfet</span>
              <Icon name="arrow-down-right" size={16} />
            </a>

            <a
              href="#atmosfer"
              className="group h-[56px] min-h-[56px] w-full sm:w-auto px-7 rounded-full inline-flex items-center justify-center gap-2.5 bg-[#FFF8EC]/85 text-[#3B2218] border border-[#3B2218]/22 text-sm sm:text-base font-semibold hover:bg-[#FBF1E0] transition-colors whitespace-nowrap shrink-0"
            >
              <Icon name="store" size={16} className="text-[#6B4A3A]" />
              <span>Sıcak Yuvamızı Görün</span>
            </a>
          </div>

          {/* Pastacı Ustası Maskot: Butonlardan ayrı, CTA satırının altında ortalı 56px */}
          <div className="mt-5 flex justify-center">
            <BakerMascot className="w-[56px] h-[56px] drop-shadow-[0_4px_8px_rgba(59,34,24,0.12)]" />
          </div>

          <p className="mt-3 font-hero-nunito text-xs sm:text-sm font-semibold text-[#6B4A3A] flex items-center justify-center gap-1.5">
            <Icon
              name="pin-kiraz"
              size={16}
              variant="duotone"
              className="text-[#3B2218] shrink-0"
            />
            <span>{branchAddressText}</span>
          </p>
        </div>

        {/* Mobil Alt Şerit (4 karttan son 2'si) */}
        <div className="md:hidden flex items-center justify-center gap-4 mt-7">
          {mobileBottomItems.map((item) => (
            <AnimatedPastryCard
              key={item.id}
              item={item}
              entered={entered}
              idleReady={idleReady}
              loopsActive={loopsActive}
              prefersReducedMotion={prefersReducedMotion}
              isMobileVariant
              onSelect={handleSelectDessert}
            />
          ))}
        </div>
      </Floating>

      {/* Alt Kenar: Sonraki bölüm rengiyle (#F4EDE2) statik dalgalı / krema damlalı SVG ayırıcı */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 leading-none select-none overflow-hidden"
      >
        <svg
          viewBox="0 0 1440 44"
          preserveAspectRatio="none"
          className="block w-full h-7 sm:h-10"
        >
          <path
            d="M0,18 C36,4 72,4 108,18 C144,32 180,32 216,18 C252,4 288,4 324,18 C360,32 396,32 432,18 C468,4 504,4 540,18 C576,32 612,32 648,18 C684,4 720,4 756,18 C792,32 828,32 864,18 C900,4 936,4 972,18 C1008,32 1044,32 1080,18 C1116,4 1152,4 1188,18 C1224,32 1260,32 1296,18 C1332,4 1368,4 1404,18 C1422,25 1434,27 1440,24 L1440,44 L0,44 Z"
            fill="#F4EDE2"
          />
        </svg>
      </div>
    </section>
  );
};
