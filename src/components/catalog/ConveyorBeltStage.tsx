import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  useId,
} from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { Product } from '../../data/products';
import { PRODUCT_IMAGE_FALLBACKS } from '../../data/products';
import { ProductPlaceholder } from '../ProductPlaceholder';
import {
  getProductConveyorTier,
  getProductStartingPrice,
  deriveProductDetailChips,
  buildProductWhatsAppUrl,
  toWebpSrc,
} from './conveyorTiers';

const SHOW_PRICES = false;

export interface ConveyorBeltStageProps {
  categoryLabel: string;
  products: Product[];
  selectedProductId: string | null;
  focusRequest: { productId: string; nonce: number } | null;
  prefersReducedMotion: boolean;
  showPrices?: boolean;
  onSelectProduct: (
    product: Product,
    triggerEl?: HTMLButtonElement | null,
    sourceRect?: DOMRect | null
  ) => void;
}

type ViewportMode = 'mobile' | 'tablet' | 'desktop';

interface TrackGeometry {
  mode: ViewportMode;
  stageW: number;
  stageH: number;
  cx: number;
  cy: number;
  straightW: number;
  radius: number;
  perimeter: number;
  slotSpacing: number;
  plateSize: number;
}

interface BeltSlot {
  slotKey: string;
  product: Product;
  slotIndex: number;
  isFirstOccurrence: boolean;
  productOrder: number;
}

interface PointSample {
  x: number;
  y: number;
  tx: number;
  ty: number;
}

const DEFAULT_CRUISE_SPEED_PX = 24;
const TAB_SWITCH_BOOST_SPEED_PX = 148;
const HOVER_EASE_TAU_SEC = 0.25;
const INERTIA_DECAY_TAU_SEC = 0.6;
const MIN_VISUAL_SLOTS_DESKTOP = 6;
const MOBILE_BELT_HEIGHT_PX = 180;
const MOBILE_PLATE_SIZE_PX = 112;

/**
 * 26 dilimli dantel pasta kağıdı (doily) SVG yolu: tabağın 6px dışına taşan kenar.
 */
function buildScallopedDoilyPath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  scallops = 26
): string {
  const parts: string[] = [];
  for (let i = 0; i < scallops; i++) {
    const a0 = (i / scallops) * Math.PI * 2;
    const aMid = ((i + 0.5) / scallops) * Math.PI * 2;
    const a1 = ((i + 1) / scallops) * Math.PI * 2;
    const x0 = cx + innerR * Math.cos(a0);
    const y0 = cy + innerR * Math.sin(a0);
    const xm = cx + outerR * Math.cos(aMid);
    const ym = cy + outerR * Math.sin(aMid);
    const x1 = cx + innerR * Math.cos(a1);
    const y1 = cy + innerR * Math.sin(a1);
    if (i === 0) {
      parts.push(`M ${x0.toFixed(2)} ${y0.toFixed(2)}`);
    }
    parts.push(`Q ${xm.toFixed(2)} ${ym.toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

const DOILY_PATH_D = buildScallopedDoilyPath(50, 50, 44.5, 49.6, 26);

function getViewportMode(viewportW: number): ViewportMode {
  if (viewportW < 768) return 'mobile';
  if (viewportW < 1024) return 'tablet';
  return 'desktop';
}

function computeTrackGeometry(
  stageW: number,
  viewportW: number,
  productCount: number
): TrackGeometry {
  const mode = getViewportMode(viewportW);
  const safeW = Math.max(300, stageW);

  if (mode === 'mobile') {
    const plateSize = MOBILE_PLATE_SIZE_PX;
    const stageH = MOBILE_BELT_HEIGHT_PX;
    const slotSpacing = Math.max(136, Math.round(safeW / 2.65));
    const minSlotsToWrap = Math.ceil((safeW + slotSpacing * 2) / slotSpacing) + 1;
    const slotCount = Math.max(productCount, Math.max(6, minSlotsToWrap));
    const perimeter = slotCount * slotSpacing;

    return {
      mode,
      stageW: safeW,
      stageH,
      cx: safeW / 2,
      cy: stageH / 2,
      straightW: safeW,
      radius: 0,
      perimeter,
      slotSpacing,
      plateSize,
    };
  }

  // Tablet (768–1023px): orantılı küçültülmüş stadyum; Masaüstü (>=1024px): 440px tam vitrin
  const isTablet = mode === 'tablet';
  const tabletScale = isTablet
    ? Math.max(0.78, Math.min(0.92, safeW / 1040))
    : 1;
  const stageH = isTablet ? Math.round(440 * tabletScale) : 440;
  const plateSize = isTablet ? Math.round(122 * tabletScale) : 122;
  const marginX = isTablet ? Math.round(90 * tabletScale) : 90;
  const marginY = isTablet ? Math.round(62 * tabletScale) : 66;

  const radius = Math.max(74, (stageH - marginY * 2) / 2);
  const straightW = Math.max(24, safeW - marginX * 2 - radius * 2);
  const perimeter = 2 * straightW + 2 * Math.PI * radius;

  return {
    mode,
    stageW: safeW,
    stageH,
    cx: safeW / 2,
    cy: stageH / 2,
    straightW,
    radius,
    perimeter,
    slotSpacing: 0,
    plateSize,
  };
}

function sampleTrack(rawS: number, geom: TrackGeometry): PointSample {
  if (geom.mode === 'mobile') {
    const p = geom.perimeter;
    const s = ((rawS % p) + p) % p;
    const xCenter = s > p - geom.slotSpacing ? s - p : s;
    return {
      x: xCenter,
      y: geom.cy,
      tx: 1,
      ty: 0,
    };
  }

  const p = geom.perimeter;
  const s = ((rawS % p) + p) % p;
  const halfW = geom.straightW / 2;
  const arcLen = Math.PI * geom.radius;

  if (s < geom.straightW) {
    return {
      x: geom.cx - halfW + s,
      y: geom.cy - geom.radius,
      tx: 1,
      ty: 0,
    };
  }

  if (s < geom.straightW + arcLen) {
    const theta = -Math.PI / 2 + (s - geom.straightW) / geom.radius;
    return {
      x: geom.cx + halfW + geom.radius * Math.cos(theta),
      y: geom.cy + geom.radius * Math.sin(theta),
      tx: -Math.sin(theta),
      ty: Math.cos(theta),
    };
  }

  if (s < 2 * geom.straightW + arcLen) {
    const u = s - (geom.straightW + arcLen);
    return {
      x: geom.cx + halfW - u,
      y: geom.cy + geom.radius,
      tx: -1,
      ty: 0,
    };
  }

  const theta =
    Math.PI / 2 + (s - (2 * geom.straightW + arcLen)) / geom.radius;
  return {
    x: geom.cx - halfW + geom.radius * Math.cos(theta),
    y: geom.cy + geom.radius * Math.sin(theta),
    tx: -Math.sin(theta),
    ty: Math.cos(theta),
  };
}

function findNearestTangent(
  px: number,
  py: number,
  geom: TrackGeometry
): { tx: number; ty: number } {
  if (geom.mode === 'mobile') {
    return { tx: 1, ty: 0 };
  }

  const sampleCount = 32;
  let bestDistSq = Infinity;
  let bestTangent = { tx: 1, ty: 0 };

  for (let i = 0; i < sampleCount; i++) {
    const s = (i / sampleCount) * geom.perimeter;
    const pt = sampleTrack(s, geom);
    const dx = px - pt.x;
    const dy = py - pt.y;
    const distSq = dx * dx + dy * dy;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestTangent = { tx: pt.tx, ty: pt.ty };
    }
  }
  return bestTangent;
}

interface PlateImageProps {
  src?: string;
  alt: string;
  category: Product['category'];
  name: string;
  size: number;
  eager: boolean;
  imgRef?: (el: HTMLImageElement | null) => void;
}

const PlateImage: React.FC<PlateImageProps> = React.memo(
  ({ src, alt, category, name, size, eager, imgRef }) => {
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
          ref={imgRef}
          src={activeSrc}
          alt={alt}
          width={size}
          height={size}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={eager ? 'high' : 'auto'}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={handleError}
          className="w-full h-full object-cover object-center pointer-events-none select-none"
        />
      </picture>
    );
  }
);
PlateImage.displayName = 'PlateImage';

export const ConveyorBeltStage: React.FC<ConveyorBeltStageProps> = ({
  categoryLabel,
  products,
  selectedProductId,
  focusRequest,
  prefersReducedMotion,
  showPrices = SHOW_PRICES,
  onSelectProduct,
}) => {
  const rawUid = useId().replace(/:/g, '');
  const marblePatternId = `marble-counter-veins-${rawUid}`;
  const marbleLightId = `marble-top-light-${rawUid}`;
  const brassRailId = `brass-rail-grad-${rawUid}`;
  const outerShadowFilterId = `marble-outer-shadow-${rawUid}`;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const slotElementsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const plateBtnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const plateImgRefs = useRef<Map<string, HTMLImageElement>>(new Map());
  const seamPathRef = useRef<SVGPathElement | SVGLineElement | null>(null);

  const [viewportInfo, setViewportInfo] = useState<{
    stageW: number;
    viewportW: number;
  }>(() => ({
    stageW:
      typeof window === 'undefined'
        ? 1120
        : Math.min(1180, Math.max(320, window.innerWidth - 32)),
    viewportW: typeof window === 'undefined' ? 1280 : window.innerWidth,
  }));

  const [isPausedByUser, setIsPausedByUser] = useState<boolean>(false);
  const [isSectionInView, setIsSectionInView] = useState<boolean>(true);
  const [isTabVisible, setIsTabVisible] = useState<boolean>(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );
  const [previewSlotKey, setPreviewSlotKey] = useState<string | null>(null);
  const [rovingIndex, setRovingIndex] = useState<number>(0);
  const [isDraggingUI, setIsDraggingUI] = useState<boolean>(false);
  const [isSwitchingCategory, setIsSwitchingCategory] = useState<boolean>(false);

  // Fizik durumu referansları
  const offsetRef = useRef<number>(0);
  const currentVelocityRef = useRef<number>(
    prefersReducedMotion ? 0 : DEFAULT_CRUISE_SPEED_PX
  );
  const inertiaVelocityRef = useRef<number>(0);
  const nudgeRemainingRef = useRef<number>(0);
  const tabBoostTimerRef = useRef<number>(0);
  const isPointerOverBeltRef = useRef<boolean>(false);
  const touchPauseUntilRef = useRef<number>(0);
  const isModalOpenRef = useRef<boolean>(Boolean(selectedProductId));
  const reducedMotionRef = useRef<boolean>(prefersReducedMotion);
  const prevCategoryRef = useRef<string>(categoryLabel);

  isModalOpenRef.current = Boolean(selectedProductId);
  reducedMotionRef.current = prefersReducedMotion;

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    pointerType: string;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    movedDistance: number;
    tangent: { tx: number; ty: number };
    samples: Array<{ t: number; ds: number }>;
  }>({
    active: false,
    pointerId: null,
    pointerType: 'mouse',
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    movedDistance: 0,
    tangent: { tx: 1, ty: 0 },
    samples: [],
  });

  const suppressNextClickRef = useRef<boolean>(false);

  // Görünürlük (IntersectionObserver + visibilitychange) takibi -> gizliyken döngüyü durdur
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const handleVisibility = () => setIsTabVisible(!document.hidden);
      document.addEventListener('visibilitychange', handleVisibility);
      return () =>
        document.removeEventListener('visibilitychange', handleVisibility);
    }
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsSectionInView(entry.isIntersecting);
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Ekran genişliği & konteyner ölçümü (rAF korumalı, 0 layout thrashing)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    let rafId: number | null = null;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const stageW = Math.max(300, Math.round(rect.width));
      const viewportW =
        typeof window !== 'undefined' ? window.innerWidth : stageW;
      setViewportInfo((prev) =>
        prev.stageW === stageW && prev.viewportW === viewportW
          ? prev
          : { stageW, viewportW }
      );
    };

    measure();

    const scheduleMeasure = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        measure();
      });
    };

    window.addEventListener('resize', scheduleMeasure, { passive: true });
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(scheduleMeasure);
      observer.observe(el);
    }

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', scheduleMeasure);
      observer?.disconnect();
    };
  }, []);

  const geom = useMemo(
    () =>
      computeTrackGeometry(
        viewportInfo.stageW,
        viewportInfo.viewportW,
        products.length
      ),
    [viewportInfo.stageW, viewportInfo.viewportW, products.length]
  );

  const isMobile = geom.mode === 'mobile';

  // Tabaklar: mobilde sonsuz yatay sarma için tam kaplama; tablet/masaüstünde stadyum dengesi
  const beltSlots = useMemo<BeltSlot[]>(() => {
    if (products.length === 0) return [];
    const targetCount = isMobile
      ? Math.max(products.length, Math.round(geom.perimeter / geom.slotSpacing))
      : Math.max(products.length, MIN_VISUAL_SLOTS_DESKTOP);

    const seenProducts = new Set<string>();
    const slots: BeltSlot[] = [];

    for (let i = 0; i < targetCount; i++) {
      const productIndex = i % products.length;
      const product = products[productIndex];
      const isFirstOccurrence = !seenProducts.has(product.id);
      if (isFirstOccurrence) {
        seenProducts.add(product.id);
      }

      slots.push({
        slotKey: `${product.id}__slot_${i}`,
        product,
        slotIndex: i,
        isFirstOccurrence,
        productOrder: productIndex,
      });
    }
    return slots;
  }, [products, isMobile, geom.perimeter, geom.slotSpacing]);

  // Mobil modda alt kart başlangıçta ve kategori değişiminde ilk/ortadaki tabağı hemen gösterir
  useEffect(() => {
    if (!isMobile) return;
    setPreviewSlotKey((prev) => {
      if (prev && beltSlots.some((s) => s.slotKey === prev)) return prev;
      return beltSlots[0]?.slotKey ?? null;
    });
  }, [isMobile, beltSlots]);

  // Kategori değişiminde sekme animasyonu ve çapraz geçiş
  useEffect(() => {
    if (prevCategoryRef.current === categoryLabel) return;
    prevCategoryRef.current = categoryLabel;
    setRovingIndex(0);
    setPreviewSlotKey(isMobile ? beltSlots[0]?.slotKey ?? null : null);

    setIsSwitchingCategory(true);
    if (!prefersReducedMotion) {
      tabBoostTimerRef.current = 0.5;
    }
    const t = window.setTimeout(() => setIsSwitchingCategory(false), 180);
    return () => window.clearTimeout(t);
  }, [categoryLabel, prefersReducedMotion, isMobile, beltSlots]);

  const applyPositionsToDom = useCallback(() => {
    const count = beltSlots.length;
    if (count === 0) return;
    const slotSpacing =
      geom.mode === 'mobile' ? geom.slotSpacing : geom.perimeter / count;

    for (let i = 0; i < count; i++) {
      const slot = beltSlots[i];
      const el = slotElementsRef.current.get(slot.slotKey);
      if (!el) continue;

      const pt = sampleTrack(i * slotSpacing + offsetRef.current, geom);
      const x = pt.x - geom.plateSize / 2;
      const y = pt.y - geom.plateSize / 2;
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0px)`;
    }

    if (seamPathRef.current) {
      seamPathRef.current.style.strokeDashoffset = `${(-offsetRef.current).toFixed(2)}`;
    }
  }, [beltSlots, geom]);

  // Hero'dan veya harici bir çağrıdan gelen ürün odaklanma isteğini uygula
  useEffect(() => {
    if (!focusRequest || beltSlots.length === 0) return;
    const targetIdx = beltSlots.findIndex(
      (s) => s.product.id === focusRequest.productId
    );
    if (targetIdx < 0) return;
    const targetSlot = beltSlots[targetIdx];

    setRovingIndex(targetIdx);
    setPreviewSlotKey(targetSlot.slotKey);

    const slotStep =
      geom.mode === 'mobile'
        ? geom.slotSpacing
        : geom.perimeter / beltSlots.length;
    const baseS = targetSlot.slotIndex * slotStep;
    const anchorS =
      geom.mode === 'mobile'
        ? geom.cx
        : geom.straightW + Math.PI * geom.radius + geom.straightW / 2;

    const desiredOffset =
      ((anchorS - baseS) % geom.perimeter + geom.perimeter) % geom.perimeter;

    if (prefersReducedMotion) {
      offsetRef.current = desiredOffset;
      nudgeRemainingRef.current = 0;
      applyPositionsToDom();
    } else {
      const currentWrapped =
        ((offsetRef.current % geom.perimeter) + geom.perimeter) % geom.perimeter;
      let delta = desiredOffset - currentWrapped;
      if (delta > geom.perimeter / 2) delta -= geom.perimeter;
      if (delta < -geom.perimeter / 2) delta += geom.perimeter;
      nudgeRemainingRef.current = delta;
    }
  }, [focusRequest, beltSlots, geom, prefersReducedMotion, applyPositionsToDom]);

  const registerSlotEl = useCallback(
    (slotKey: string) => (el: HTMLDivElement | null) => {
      if (el) {
        slotElementsRef.current.set(slotKey, el);
      } else {
        slotElementsRef.current.delete(slotKey);
      }
    },
    []
  );

  const registerPlateBtn = useCallback(
    (slotKey: string) => (el: HTMLButtonElement | null) => {
      if (el) {
        plateBtnRefs.current.set(slotKey, el);
      } else {
        plateBtnRefs.current.delete(slotKey);
      }
    },
    []
  );

  const registerPlateImg = useCallback(
    (slotKey: string) => (el: HTMLImageElement | null) => {
      if (el) {
        plateImgRefs.current.set(slotKey, el);
      } else {
        plateImgRefs.current.delete(slotKey);
      }
    },
    []
  );

  const shouldRunLoop =
    beltSlots.length > 0 &&
    !isPausedByUser &&
    isTabVisible &&
    isSectionInView &&
    !prefersReducedMotion;

  // Tekil rAF fizik döngüsü (duraklatma, gizli sekme, ekran dışı veya reduced-motion'da tamamen temizlenir)
  useEffect(() => {
    applyPositionsToDom();
    if (!shouldRunLoop) {
      currentVelocityRef.current = 0;
      return;
    }

    let rafId: number | null = null;
    let lastTime: number | null = null;

    const tick = (now: number) => {
      if (lastTime === null) lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!dragStateRef.current.active) {
        let targetCruise = DEFAULT_CRUISE_SPEED_PX;
        if (tabBoostTimerRef.current > 0) {
          tabBoostTimerRef.current = Math.max(0, tabBoostTimerRef.current - dt);
          const boostRatio = tabBoostTimerRef.current / 0.5;
          targetCruise =
            DEFAULT_CRUISE_SPEED_PX +
            (TAB_SWITCH_BOOST_SPEED_PX - DEFAULT_CRUISE_SPEED_PX) * boostRatio;
        }

        const isTouchBraked = now < touchPauseUntilRef.current;
        const shouldBrake =
          isPointerOverBeltRef.current ||
          isTouchBraked ||
          isModalOpenRef.current;
        const desiredSpeed = shouldBrake ? 0 : targetCruise;

        const hoverAlpha = 1 - Math.exp(-dt / HOVER_EASE_TAU_SEC);
        currentVelocityRef.current +=
          (desiredSpeed - currentVelocityRef.current) * hoverAlpha;

        let stepDelta =
          (currentVelocityRef.current + inertiaVelocityRef.current) * dt;
        inertiaVelocityRef.current *= Math.exp(-dt / INERTIA_DECAY_TAU_SEC);
        if (Math.abs(inertiaVelocityRef.current) < 0.8) {
          inertiaVelocityRef.current = 0;
        }

        if (Math.abs(nudgeRemainingRef.current) > 0.25) {
          const nudgeLerp = nudgeRemainingRef.current * Math.min(1, 10 * dt);
          stepDelta += nudgeLerp;
          nudgeRemainingRef.current -= nudgeLerp;
        } else if (nudgeRemainingRef.current !== 0) {
          stepDelta += nudgeRemainingRef.current;
          nudgeRemainingRef.current = 0;
        }

        offsetRef.current =
          ((offsetRef.current + stepDelta) % geom.perimeter + geom.perimeter) %
          geom.perimeter;
      }

      applyPositionsToDom();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [shouldRunLoop, geom.perimeter, applyPositionsToDom]);

  // Sürükleme (drag-to-scrub) & savurma ataleti (flick inertia) + dokunma duraklatması
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest('[data-center-panel="true"]')) return;

      const stageEl = stageRef.current;
      if (!stageEl) return;

      const rect = stageEl.getBoundingClientRect();
      const tangent = findNearestTangent(
        e.clientX - rect.left,
        e.clientY - rect.top,
        geom
      );

      if (e.pointerType === 'touch') {
        touchPauseUntilRef.current = performance.now() + 2600;
      }

      dragStateRef.current = {
        active: true,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        movedDistance: 0,
        tangent,
        samples: [],
      };
      inertiaVelocityRef.current = 0;
      nudgeRemainingRef.current = 0;
    },
    [geom]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId) return;

      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.movedDistance += Math.hypot(dx, dy);

      if (drag.movedDistance > 6 && !isDraggingUI) {
        setIsDraggingUI(true);
        try {
          stageRef.current?.setPointerCapture(e.pointerId);
        } catch {
          // Pointer capture kullanılamıyorsa sessizce sürdür
        }
      }

      const stageEl = stageRef.current;
      if (stageEl && geom.mode !== 'mobile') {
        const rect = stageEl.getBoundingClientRect();
        drag.tangent = findNearestTangent(
          e.clientX - rect.left,
          e.clientY - rect.top,
          geom
        );
      }

      const ds = dx * drag.tangent.tx + dy * drag.tangent.ty;
      offsetRef.current =
        ((offsetRef.current + ds) % geom.perimeter + geom.perimeter) %
        geom.perimeter;
      applyPositionsToDom();

      const now = performance.now();
      drag.samples.push({ t: now, ds });
      while (drag.samples.length > 0 && now - drag.samples[0].t > 110) {
        drag.samples.shift();
      }
    },
    [geom, isDraggingUI, applyPositionsToDom]
  );

  const finalizeDrag = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId) return;

      drag.active = false;
      drag.pointerId = null;
      setIsDraggingUI(false);

      if (drag.movedDistance > 8) {
        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 60);
      }

      if (!prefersReducedMotion && drag.samples.length >= 2) {
        const now = performance.now();
        const recent = drag.samples.filter((s) => now - s.t <= 110);
        if (recent.length >= 2) {
          const spanSec = Math.max(
            0.016,
            (recent[recent.length - 1].t - recent[0].t) / 1000
          );
          const totalDs = recent.reduce((sum, s) => sum + s.ds, 0);
          const releaseVel = Math.max(-720, Math.min(720, totalDs / spanSec));
          if (Math.abs(releaseVel) > 45) {
            touchPauseUntilRef.current = 0;
            inertiaVelocityRef.current = releaseVel;
          }
        }
      }
    },
    [prefersReducedMotion]
  );

  const stepPlateSelection = useCallback(
    (direction: -1 | 1, moveKeyboardFocus = false) => {
      if (beltSlots.length === 0) return;
      const stepPx =
        geom.mode === 'mobile'
          ? geom.slotSpacing
          : geom.perimeter / beltSlots.length;
      const nextIndex =
        (rovingIndex + direction + beltSlots.length) % beltSlots.length;
      const nextSlot = beltSlots[nextIndex];

      setRovingIndex(nextIndex);
      setPreviewSlotKey(nextSlot.slotKey);

      if (moveKeyboardFocus) {
        plateBtnRefs.current
          .get(nextSlot.slotKey)
          ?.focus({ preventScroll: true });
      }

      if (!shouldRunLoop) {
        offsetRef.current =
          ((offsetRef.current - direction * stepPx) % geom.perimeter +
            geom.perimeter) %
          geom.perimeter;
        applyPositionsToDom();
      } else {
        nudgeRemainingRef.current -= direction * stepPx;
      }
    },
    [beltSlots, geom, rovingIndex, shouldRunLoop, applyPositionsToDom]
  );

  const handlePlateKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepPlateSelection(1, true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepPlateSelection(-1, true);
      }
    },
    [stepPlateSelection]
  );

  const openDialogFromSlot = useCallback(
    (slot: BeltSlot, explicitTrigger?: HTMLButtonElement | null) => {
      const btn =
        explicitTrigger ?? plateBtnRefs.current.get(slot.slotKey) ?? null;
      const img = plateImgRefs.current.get(slot.slotKey) ?? null;
      const rectSource = img ?? btn;
      const sourceRect = rectSource ? rectSource.getBoundingClientRect() : null;
      onSelectProduct(slot.product, btn, sourceRect);
    },
    [onSelectProduct]
  );

  const activePreviewSlot = useMemo(() => {
    if (previewSlotKey) {
      const match = beltSlots.find((s) => s.slotKey === previewSlotKey);
      if (match) return match;
    }
    return isMobile ? beltSlots[0] ?? null : null;
  }, [beltSlots, previewSlotKey, isMobile]);

  const activePreviewProduct = activePreviewSlot?.product ?? null;
  const activePreviewTier = activePreviewProduct
    ? getProductConveyorTier(activePreviewProduct)
    : null;
  const activePreviewPrice = activePreviewProduct
    ? getProductStartingPrice(activePreviewProduct)
    : null;
  const activePreviewChips = activePreviewProduct
    ? deriveProductDetailChips(activePreviewProduct)
    : [];

  // Stadyum (tablet/masaüstü) ölçüleri
  const bandStrokeWidth = geom.plateSize + 18;
  const halfBand = bandStrokeWidth / 2;

  const buildStadiumAtOffset = useCallback(
    (radiusDelta: number) => {
      const r = Math.max(18, geom.radius + radiusDelta);
      const leftX = geom.cx - geom.straightW / 2;
      const rightX = geom.cx + geom.straightW / 2;
      const topY = geom.cy - r;
      const botY = geom.cy + r;
      return [
        `M ${leftX} ${topY}`,
        `L ${rightX} ${topY}`,
        `A ${r} ${r} 0 0 1 ${rightX} ${botY}`,
        `L ${leftX} ${botY}`,
        `A ${r} ${r} 0 0 1 ${leftX} ${topY}`,
        'Z',
      ].join(' ');
    },
    [geom]
  );

  const stadiumCenterPathD = useMemo(
    () => buildStadiumAtOffset(0),
    [buildStadiumAtOffset]
  );
  const outerBrassPathD = useMemo(
    () => buildStadiumAtOffset(halfBand + 1.5),
    [buildStadiumAtOffset, halfBand]
  );
  const innerBrassPathD = useMemo(
    () => buildStadiumAtOffset(-halfBand - 1.5),
    [buildStadiumAtOffset, halfBand]
  );

  const innerRadius = Math.max(54, geom.radius - halfBand - 4);
  const centerIslandWidth = Math.max(
    260,
    Math.min(geom.stageW - 28, geom.straightW + innerRadius * 2)
  );
  const centerIslandHeight = Math.max(188, innerRadius * 2);

  // Önizleme & Kontrol İçeriği (Mobilde bant altı kartı, tablet/masaüstünde merkez ada)
  const renderPreviewPanelContent = () => (
    <>
      <div
        aria-live="polite"
        className="w-full flex-1 flex flex-col items-center justify-center min-h-[118px]"
      >
        {activePreviewProduct && activePreviewSlot && activePreviewTier ? (
          <div
            key={activePreviewProduct.id}
            className="w-full flex flex-col items-center gap-1.5 transition-opacity duration-[180ms] ease-out motion-reduce:transition-none"
          >
            <h3 className="font-serif-display font-bold text-xl md:text-2xl lg:text-[30px] text-[#3B2218] leading-[1.15] line-clamp-1 max-w-full">
              {activePreviewProduct.name}
            </h3>

            {activePreviewProduct.description?.trim() && (
              <p className="text-xs sm:text-[13px] text-[#5D4037] line-clamp-2 md:line-clamp-1 max-w-[94%]">
                {activePreviewProduct.description}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {activePreviewChips.map((chip) => (
                <span
                  key={chip}
                  className="px-2.5 py-0.5 rounded-full bg-[#F3E6CF]/90 border border-[#3B2218]/18 text-xs font-medium text-[#3B2218]"
                >
                  {chip}
                </span>
              ))}
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF8EC] border border-[#3B2218]/22 text-xs font-semibold text-[#3B2218]">
                <span
                  aria-hidden="true"
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${activePreviewTier.dotClassName}`}
                />
                <span>
                  {activePreviewTier.label} ·{' '}
                  {showPrices && activePreviewPrice
                    ? activePreviewPrice.label
                    : activePreviewTier.tryMarks}
                </span>
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
              <button
                type="button"
                onClick={() => openDialogFromSlot(activePreviewSlot)}
                className="min-h-[44px] min-w-[44px] px-4 rounded-full bg-[#3B2218] text-[#FFF8EC] text-xs font-semibold hover:bg-[#523022] active:scale-95 transition-[background-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 cursor-pointer whitespace-nowrap"
              >
                Ayrıntı
              </button>
              <a
                href={buildProductWhatsAppUrl(activePreviewProduct.name)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] min-w-[44px] px-4 rounded-full bg-[#4F6A1A] text-white text-xs font-semibold hover:bg-[#415815] active:scale-95 transition-[background-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 inline-flex items-center justify-center whitespace-nowrap"
              >
                WhatsApp ile Sor
              </a>
            </div>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center justify-center gap-1 transition-opacity duration-[180ms] ease-out motion-reduce:transition-none">
            <span className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#8E541B]">
              Günlük Vitrin Bandı
            </span>
            <h3 className="font-serif-display font-bold text-xl md:text-2xl lg:text-[32px] text-[#3B2218] leading-tight line-clamp-1">
              {categoryLabel}
            </h3>
            <span className="text-[15px] font-medium text-[#5D4037] tabular-nums">
              {products.length} çeşit lezzet
            </span>
            <span className="text-xs text-[#5D4037] mt-0.5">
              Bir tabağın üzerine gel veya dokun
            </span>
          </div>
        )}
      </div>

      {/* Dahili Alt Kontrol Satırı: Prev / Duraklat / Next (>= 44px dokunma hedefleri) */}
      <div
        role="group"
        aria-label="Teşhir bandı kontrolleri"
        className="mt-2 pt-2 border-t border-[#C8A24A]/35 flex items-center justify-center gap-2"
      >
        <button
          type="button"
          onClick={() => stepPlateSelection(-1, false)}
          aria-label="Önceki tabak"
          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-[#F3E6CF] text-[#3B2218] hover:bg-[#E7D3B0] active:scale-95 transition-[background-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setIsPausedByUser((p) => !p)}
          aria-pressed={isPausedByUser}
          aria-label={isPausedByUser ? 'Bandı oynat' : 'Bandı duraklat'}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-4 rounded-full bg-[#3B2218] text-[#FFF8EC] text-xs font-semibold hover:bg-[#523022] active:scale-95 transition-[background-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 cursor-pointer whitespace-nowrap"
        >
          {isPausedByUser ? (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Oynat</span>
            </>
          ) : (
            <>
              <Pause className="w-3.5 h-3.5 fill-current" />
              <span>Duraklat</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => stepPlateSelection(1, false)}
          aria-label="Sonraki tabak"
          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-[#F3E6CF] text-[#3B2218] hover:bg-[#E7D3B0] active:scale-95 transition-[background-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </>
  );

  return (
    <div className="w-full max-w-[1180px] mx-auto flex flex-col items-center">
      {/* Mermer Tezgâh & Pirinç Raylı Vitrin Bandı (Mobilde 180px Düz Yatay, >=768px Stadyum) */}
      <div
        ref={stageRef}
        role="region"
        aria-label={`${categoryLabel} pastane vitrin bandı`}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'touch') {
            isPointerOverBeltRef.current = true;
          }
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'touch') {
            isPointerOverBeltRef.current = false;
            if (!isMobile) {
              setPreviewSlotKey(null);
            }
          }
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finalizeDrag}
        onPointerCancel={finalizeDrag}
        style={{ height: `${geom.stageH}px`, touchAction: 'pan-y' }}
        className={`relative w-full select-none ${
          isMobile
            ? 'overflow-hidden rounded-[24px] shadow-[0_10px_22px_-10px_rgba(59,34,24,0.2)]'
            : 'overflow-visible rounded-[36px]'
        } ${isDraggingUI ? 'cursor-grabbing' : 'cursor-grab'}`}
      >
        {/* Fildişi Mermer Yüzey & Çift 3px Pirinç Ray (SVG) */}
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${geom.stageW} ${geom.stageH}`}
          className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
        >
          <defs>
            {!isMobile && (
              <filter
                id={outerShadowFilterId}
                x="-12%"
                y="-15%"
                width="124%"
                height="135%"
              >
                <feDropShadow
                  dx="0"
                  dy="10"
                  stdDeviation="12"
                  floodColor="#3B2218"
                  floodOpacity="0.2"
                />
              </filter>
            )}

            <pattern
              id={marblePatternId}
              width="180"
              height="140"
              patternUnits="userSpaceOnUse"
            >
              <rect width="180" height="140" fill="#F3E6CF" />
              <path
                d="M-10 22 C 28 12, 54 44, 96 34 C 132 26, 152 6, 190 22"
                fill="none"
                stroke="#B89E7C"
                strokeOpacity="0.2"
                strokeWidth="1.35"
              />
              <path
                d="M12 68 C 46 84, 88 54, 134 72 C 154 80, 170 64, 186 58"
                fill="none"
                stroke="#A58A67"
                strokeOpacity="0.16"
                strokeWidth="1.05"
              />
              <path
                d="M-6 112 C 34 98, 72 128, 118 108 C 148 96, 168 124, 192 114"
                fill="none"
                stroke="#B89E7C"
                strokeOpacity="0.18"
                strokeWidth="1.2"
              />
              <path
                d="M28 0 C 44 46, 22 92, 56 140"
                fill="none"
                stroke="#FFF8EC"
                strokeOpacity="0.38"
                strokeWidth="1.6"
              />
              <path
                d="M128 0 C 110 52, 146 98, 122 140"
                fill="none"
                stroke="#FFF8EC"
                strokeOpacity="0.32"
                strokeWidth="1.25"
              />
            </pattern>

            <linearGradient id={marbleLightId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF8EC" stopOpacity="0.58" />
              <stop offset="48%" stopColor="#FFF8EC" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#3B2218" stopOpacity="0.06" />
            </linearGradient>

            <linearGradient id={brassRailId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#C8A24A" />
              <stop offset="50%" stopColor="#E6C76F" />
              <stop offset="100%" stopColor="#C8A24A" />
            </linearGradient>
          </defs>

          {isMobile ? (
            <>
              {/* Mobil (<768px): Düz yatay mermer tezgâh (180px yüksekliğinde) */}
              <rect
                x={0}
                y={18}
                width={geom.stageW}
                height={geom.stageH - 36}
                fill={`url(#${marblePatternId})`}
              />
              <rect
                x={0}
                y={18}
                width={geom.stageW}
                height={geom.stageH - 36}
                fill={`url(#${marbleLightId})`}
              />
              <line
                ref={seamPathRef as React.RefObject<SVGLineElement>}
                x1={0}
                y1={geom.cy}
                x2={geom.stageW}
                y2={geom.cy}
                stroke="#C8A24A"
                strokeOpacity="0.16"
                strokeWidth={geom.stageH - 64}
                strokeDasharray="2 52"
              />
              {/* Üst & Alt İç Gölge + Çift 3px Pirinç Ray */}
              <line
                x1={0}
                y1={20.5}
                x2={geom.stageW}
                y2={20.5}
                stroke="#3B2218"
                strokeOpacity="0.12"
                strokeWidth={3}
              />
              <line
                x1={0}
                y1={17.5}
                x2={geom.stageW}
                y2={17.5}
                stroke={`url(#${brassRailId})`}
                strokeWidth={3}
              />
              <line
                x1={0}
                y1={geom.stageH - 20.5}
                x2={geom.stageW}
                y2={geom.stageH - 20.5}
                stroke="#3B2218"
                strokeOpacity="0.12"
                strokeWidth={3}
              />
              <line
                x1={0}
                y1={geom.stageH - 17.5}
                x2={geom.stageW}
                y2={geom.stageH - 17.5}
                stroke={`url(#${brassRailId})`}
                strokeWidth={3}
              />
            </>
          ) : (
            <>
              {/* Tablet / Masaüstü (>=768px): Stadyum mermer tezgâh & çift 3px pirinç ray */}
              <g filter={`url(#${outerShadowFilterId})`}>
                <path
                  d={stadiumCenterPathD}
                  fill="none"
                  stroke={`url(#${marblePatternId})`}
                  strokeWidth={bandStrokeWidth}
                />
              </g>

              <path
                d={stadiumCenterPathD}
                fill="none"
                stroke={`url(#${marbleLightId})`}
                strokeWidth={bandStrokeWidth}
              />

              <path
                ref={seamPathRef as React.RefObject<SVGPathElement>}
                d={stadiumCenterPathD}
                fill="none"
                stroke="#C8A24A"
                strokeOpacity="0.16"
                strokeWidth={bandStrokeWidth - 18}
                strokeDasharray="2 52"
              />

              <path
                d={outerBrassPathD}
                fill="none"
                stroke={`url(#${brassRailId})`}
                strokeWidth={3}
              />
              <path
                d={buildStadiumAtOffset(halfBand - 2)}
                fill="none"
                stroke="#3B2218"
                strokeOpacity="0.1"
                strokeWidth={3}
              />

              <path
                d={buildStadiumAtOffset(-halfBand + 2)}
                fill="none"
                stroke="#3B2218"
                strokeOpacity="0.14"
                strokeWidth={4}
              />
              <path
                d={innerBrassPathD}
                fill="none"
                stroke={`url(#${brassRailId})`}
                strokeWidth={3}
              />
            </>
          )}
        </svg>

        {/* Tablet & Masaüstü (>=768px): Stadyum Merkez Adası Paneli (statik blur yalnızca md+) */}
        {!isMobile && (
          <div
            data-center-panel="true"
            style={{
              width: `${centerIslandWidth}px`,
              minHeight: `${centerIslandHeight}px`,
            }}
            className="pointer-events-auto absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 rounded-full bg-white/80 md:backdrop-blur-md border border-[#C8A24A]/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_14px_32px_-12px_rgba(59,34,24,0.18)] px-7 lg:px-9 py-2.5 lg:py-3 flex flex-col items-center justify-between text-center"
          >
            {renderPreviewPanelContent()}
          </div>
        )}

        {/* Hareketli Katmanlı Pastane Tabakları (yalnızca plakalarda will-change: transform) */}
        <div
          className={`pointer-events-none absolute inset-0 transition-opacity duration-[180ms] ${
            isSwitchingCategory ? 'opacity-25' : 'opacity-100'
          }`}
        >
          {beltSlots.map((slot, index) => {
            const { product, slotKey, isFirstOccurrence, productOrder } = slot;
            const tier = getProductConveyorTier(product);
            const isActivePreview = activePreviewSlot?.slotKey === slotKey;
            const isSelected = selectedProductId === product.id;
            const activeElevate = isActivePreview || isSelected;
            const isGoldTier = tier.id === 'gold';
            const isRovingFocusTarget = index === rovingIndex;
            const shouldLoadEager = isFirstOccurrence && productOrder < 4;

            return (
              <div
                key={slotKey}
                ref={registerSlotEl(slotKey)}
                style={{
                  width: `${geom.plateSize}px`,
                  height: `${geom.plateSize}px`,
                  zIndex: activeElevate ? 40 : 20,
                }}
                className="pointer-events-none absolute top-0 left-0 will-change-transform"
              >
                {/* Katman 1 (En Alt): Sabit radyal temas gölgesi (sıfır animasyonlu blur/filtre) */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute left-1/2 -bottom-2 -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(59,34,24,0.28)_0%,rgba(59,34,24,0.12)_52%,transparent_75%)] transition-[transform,opacity] duration-200 motion-reduce:transition-none ${
                    activeElevate
                      ? 'w-[96%] h-[24%] opacity-100 scale-105'
                      : 'w-[88%] h-[20%] opacity-85 scale-100'
                  }`}
                />

                <button
                  ref={registerPlateBtn(slotKey)}
                  type="button"
                  tabIndex={isRovingFocusTarget ? 0 : -1}
                  onKeyDown={handlePlateKeyDown}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'touch') {
                      setRovingIndex(index);
                      setPreviewSlotKey(slotKey);
                    }
                  }}
                  onFocus={() => {
                    setRovingIndex(index);
                    setPreviewSlotKey(slotKey);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (suppressNextClickRef.current) return;
                    setRovingIndex(index);
                    setPreviewSlotKey(slotKey);
                    openDialogFromSlot(slot, e.currentTarget);
                  }}
                  aria-label={`${product.name}, ${tier.label}`}
                  className={`group/plate pointer-events-auto relative w-full h-full min-w-[44px] min-h-[44px] rounded-full cursor-pointer transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 active:scale-95 ${
                    activeElevate
                      ? 'md:-translate-y-[10px] -translate-y-[6px] scale-[1.06] md:scale-[1.08] shadow-[0_14px_24px_-6px_rgba(59,34,24,0.32)]'
                      : 'shadow-[0_6px_12px_-3px_rgba(59,34,24,0.18)]'
                  } motion-reduce:transition-none motion-reduce:transform-none`}
                >
                  {/* Katman 2: Dışa 6px taşan soluk dantel pasta kağıdı (doily) kenarı */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 100 100"
                    className="pointer-events-none absolute -inset-[6px] w-[calc(100%+12px)] h-[calc(100%+12px)]"
                  >
                    <path
                      d={DOILY_PATH_D}
                      fill="#FFFDF8"
                      stroke="#3B2218"
                      strokeOpacity="0.14"
                      strokeWidth="0.65"
                    />
                  </svg>

                  {/* Katman 3: Fiyat grubu tabak halkası */}
                  <span
                    style={{
                      background: tier.ringBackground,
                      borderColor: tier.ringBorderColor,
                      boxShadow: tier.ringBoxShadow,
                    }}
                    className="relative flex items-center justify-center w-full h-full rounded-full border p-[7px] sm:p-[8px] overflow-hidden"
                  >
                    {isGoldTier && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-full bg-[linear-gradient(115deg,transparent_25%,rgba(255,255,255,0.5)_50%,transparent_75%)] opacity-0 group-hover/plate:opacity-100 group-focus-visible/plate:opacity-100 transition-opacity duration-200"
                      />
                    )}

                    {/* Katman 4: 5px vanilya (#FFF8EC) iç paspartu */}
                    <span className="relative flex items-center justify-center w-full h-full rounded-full bg-[#FFF8EC] p-[5px] shadow-[inset_0_1px_3px_rgba(59,34,24,0.14)]">
                      {/* Katman 5: Ürün fotoğrafı (WebP <picture>, açık width/height, ilk 4 eager) */}
                      <span className="relative block w-full h-full rounded-full overflow-hidden bg-[#FFFDF9]">
                        <PlateImage
                          imgRef={registerPlateImg(slotKey)}
                          src={product.image}
                          alt={product.name}
                          category={product.category}
                          name={product.name}
                          size={geom.plateSize}
                          eager={shouldLoadEager}
                        />
                        {/* Katman 6: Sol üstten %18 parlak sır yansıması */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_28%_22%,rgba(255,255,255,0.18)_0%,rgba(255,255,255,0.04)_44%,transparent_66%)]"
                        />
                      </span>
                    </span>
                  </span>
                </button>

                {/* Yalnızca Masaüstü >= 1024px Tabak Altı İsim Etiketi (mobilde ve tablette gizli) */}
                <span
                  aria-hidden="true"
                  className="hidden lg:block pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-1.5 w-[142px] text-center text-[13px] font-semibold leading-[1.2] text-[#3B2218] line-clamp-2 drop-shadow-[0_1px_2px_rgba(255,248,236,0.95)]"
                >
                  {product.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobil (<768px): Bant Altı Ürün Bilgi & Kontrol Kartı (blur yok, temiz krem yüzey) */}
      {isMobile && (
        <div
          data-center-panel="true"
          className="mt-3 w-full rounded-[24px] bg-[#FFFDF9] border border-[#C8A24A]/50 shadow-[0_10px_24px_-12px_rgba(59,34,24,0.16)] p-4 flex flex-col items-center justify-between text-center"
        >
          {renderPreviewPanelContent()}
        </div>
      )}
    </div>
  );
};
