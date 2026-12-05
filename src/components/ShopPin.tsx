import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

export interface ShopPinProps {
  /** 'interactive': Leaflet harita üzerinde bilgi kartını açar; 'badge': iframe/yedek modda rozet olarak zıplar */
  mode?: 'interactive' | 'badge';
  storefrontImage: string | null;
  businessName: string;
  isReady?: boolean;
  isVisible?: boolean;
  isCardOpen?: boolean;
  isPaused?: boolean;
  onActivate?: () => void;
  buttonRef?: React.RefObject<HTMLButtonElement | null>;
}

const IDLE_BOUNCE_INTERVAL_MS = 7000;
const BOUNCE_DURATION_MS = 620;
const DROP_DURATION_MS = 620;
const RIPPLE_DELAY_MS = 320;
const RIPPLE_CLEAR_MS = 1450;

/**
 * Yazısız, zeytin/krem çizgili tente çatılı, vitrinli ve kapılı stilize pastane illüstrasyonu.
 */
export const StorefrontAwningSvg: React.FC<{ className?: string }> = React.memo(
  ({ className = 'w-full h-full' }) => (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Sıcak krem gökyüzü / arka fon */}
      <rect width="64" height="64" fill="#FFF8EC" />
      <circle cx="32" cy="30" r="26" fill="#F3DFB5" fillOpacity="0.48" />

      {/* Dükkan cephe duvarı */}
      <rect
        x="11"
        y="26"
        width="42"
        height="27"
        rx="2.5"
        fill="#FFFDF9"
        stroke="#3B2314"
        strokeWidth="2"
      />

      {/* Vitrin penceresi ve sıcak iç ışık */}
      <rect
        x="15.5"
        y="32"
        width="18.5"
        height="13.5"
        rx="2"
        fill="#F3DFB5"
        stroke="#3B2314"
        strokeWidth="1.75"
      />
      {/* Vitrin içi pasta siluetleri (yazısız) */}
      <path
        d="M19 42.5C19 40.5 21 39.5 24.5 39.5C28 39.5 30 40.5 30 42.5Z"
        fill="#C98A3E"
      />
      <circle cx="24.5" cy="38.2" r="1.4" fill="#D9566B" />
      <path
        d="M18.5 35L21 37.5"
        stroke="#FFF8EC"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Kemerli pastane kapısı */}
      <path
        d="M38.5 53V36.5C38.5 33.8 40.7 31.8 43.3 31.8C45.9 31.8 48 33.8 48 36.5V53H38.5Z"
        fill="#7A4A2B"
        stroke="#3B2314"
        strokeWidth="1.75"
      />
      <circle cx="40.8" cy="43" r="1.15" fill="#F3DFB5" />

      {/* Zeytin / krem çizgili ve scallop kenarlı tente çatısı */}
      <path
        d="M9 24.5L13 15.5H51L55 24.5H9Z"
        fill="#FFF8EC"
        stroke="#3B2314"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Zeytin yeşili tente şeritleri */}
      <path d="M13 15.5H19.5L17.5 24.5H9.5L13 15.5Z" fill="#4F6A1A" />
      <path d="M25.5 15.5H32L31.5 24.5H24.5L25.5 15.5Z" fill="#4F6A1A" />
      <path d="M38 15.5H44.5L46.5 24.5H39.5L38 15.5Z" fill="#4F6A1A" />

      {/* Scallop (dilimli) tente alt eteği */}
      <path
        d="M9 24.5C9 26.9 11.4 28.4 13.7 28.4C16 28.4 18.4 26.9 18.4 24.5C18.4 26.9 20.8 28.4 23.1 28.4C25.4 28.4 27.6 26.9 27.6 24.5C27.6 26.9 29.8 28.4 32 28.4C34.2 28.4 36.4 26.9 36.4 24.5C36.4 26.9 38.6 28.4 40.9 28.4C43.2 28.4 45.6 26.9 45.6 24.5C45.6 26.9 48 28.4 50.3 28.4C52.6 28.4 55 26.9 55 24.5"
        fill="#4F6A1A"
        stroke="#3B2314"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Kaldırım çizgisi */}
      <path
        d="M7 53H57"
        stroke="#3B2314"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
);
StorefrontAwningSvg.displayName = 'StorefrontAwningSvg';

/**
 * Leaflet'ten bağımsız animasyonlu dükkan iğnesi (~64 px).
 * Tüm animasyon transform'ları iç sarmalayıcıda (.shop-pin-body / .shop-pin-shadow) uygulanır;
 * dış sarmalayıcı Leaflet marker konumlandırmasına tamamen açık bırakılır.
 */
export const ShopPin: React.FC<ShopPinProps> = ({
  mode = 'interactive',
  storefrontImage,
  businessName,
  isReady = true,
  isVisible = true,
  isCardOpen = false,
  isPaused = false,
  onActivate,
  buttonRef,
}) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [imageError, setImageError] = useState(false);
  const [hasDropped, setHasDropped] = useState(prefersReducedMotion);
  const [isDropping, setIsDropping] = useState(false);
  const [isBouncing, setIsBouncing] = useState(false);
  const [rippleCycle, setRippleCycle] = useState(0);
  const [isTabHidden, setIsTabHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );

  const dropStartedRef = useRef(false);
  const bounceTimeoutRef = useRef<number | null>(null);
  const dropEndTimeoutRef = useRef<number | null>(null);
  const rippleTimeoutRef = useRef<number | null>(null);
  const rippleClearTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    setImageError(false);
  }, [storefrontImage]);

  useEffect(() => {
    const onVisChange = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, []);

  useEffect(() => {
    return () => {
      if (bounceTimeoutRef.current !== null) window.clearTimeout(bounceTimeoutRef.current);
      if (dropEndTimeoutRef.current !== null) window.clearTimeout(dropEndTimeoutRef.current);
      if (rippleTimeoutRef.current !== null) window.clearTimeout(rippleTimeoutRef.current);
      if (rippleClearTimeoutRef.current !== null) {
        window.clearTimeout(rippleClearTimeoutRef.current);
      }
    };
  }, []);

  // Harita hazır + bölüm görünür olduğunda yerçekimi düşüşü + 2 krem dalga halkası
  useEffect(() => {
    if (prefersReducedMotion) {
      setHasDropped(true);
      setIsDropping(false);
      return;
    }

    if (!isReady || !isVisible || dropStartedRef.current) return;
    dropStartedRef.current = true;
    setIsDropping(true);

    rippleTimeoutRef.current = window.setTimeout(() => {
      setRippleCycle((c) => c + 1);
      rippleClearTimeoutRef.current = window.setTimeout(() => {
        setRippleCycle(0);
      }, RIPPLE_CLEAR_MS);
    }, RIPPLE_DELAY_MS);

    dropEndTimeoutRef.current = window.setTimeout(() => {
      setIsDropping(false);
      setHasDropped(true);
    }, DROP_DURATION_MS);
  }, [isReady, isVisible, prefersReducedMotion]);

  const triggerSingleBounce = useCallback(() => {
    if (prefersReducedMotion || !hasDropped || isDropping) return;
    setIsBouncing(false);
    window.requestAnimationFrame(() => {
      setIsBouncing(true);
      if (bounceTimeoutRef.current !== null) {
        window.clearTimeout(bounceTimeoutRef.current);
      }
      bounceTimeoutRef.current = window.setTimeout(() => {
        setIsBouncing(false);
      }, BOUNCE_DURATION_MS);
    });
  }, [prefersReducedMotion, hasDropped, isDropping]);

  // Yaklaşık 7 saniyede bir hafif "sıkış-uzan" zıplaması (kart açık, sürükleme veya sekme gizli ise durur)
  useEffect(() => {
    if (
      prefersReducedMotion ||
      !hasDropped ||
      !isVisible ||
      isCardOpen ||
      isPaused ||
      isTabHidden
    ) {
      return;
    }

    const intervalId = window.setInterval(() => {
      triggerSingleBounce();
    }, IDLE_BOUNCE_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [
    prefersReducedMotion,
    hasDropped,
    isVisible,
    isCardOpen,
    isPaused,
    isTabHidden,
    triggerSingleBounce,
  ]);

  const handlePointerEnter = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === 'touch') return;
      triggerSingleBounce();
    },
    [triggerSingleBounce]
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      triggerSingleBounce();
      onActivate?.();
    },
    [triggerSingleBounce, onActivate]
  );

  const showPhoto = Boolean(storefrontImage) && !imageError;

  const bodyAnimClass = prefersReducedMotion
    ? ''
    : isDropping
      ? 'shop-pin-body--drop'
      : !hasDropped
        ? 'shop-pin-body--hidden'
        : isBouncing
          ? 'shop-pin-body--bounce'
          : '';

  const shadowAnimClass = prefersReducedMotion
    ? 'opacity-25'
    : isDropping
      ? 'shop-pin-shadow--drop'
      : !hasDropped
        ? 'shop-pin-shadow--hidden'
        : isBouncing
          ? 'shop-pin-shadow--bounce'
          : 'opacity-25';

  return (
    <div className="shop-pin-inner relative w-[64px] h-[78px] select-none pointer-events-none">
      {/* Yerde yumuşak elips gölge */}
      <span
        aria-hidden="true"
        className={`shop-pin-shadow pointer-events-none absolute left-1/2 bottom-[3px] -translate-x-1/2 w-[30px] h-[9px] rounded-full bg-[#3B2314] blur-[1.5px] ${shadowAnimClass}`}
      />

      {/* İnişte 2 krem renkli dalga halkası */}
      {!prefersReducedMotion && rippleCycle > 0 && (
        <span
          key={rippleCycle}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 bottom-[4px] -translate-x-1/2 w-[26px] h-[10px]"
        >
          <span className="shop-pin-ripple-ring absolute inset-0 rounded-full border-2 border-[#FFF8EC] bg-[#F3DFB5]/35" />
          <span className="shop-pin-ripple-ring shop-pin-ripple-ring--delayed absolute inset-0 rounded-full border-2 border-[#FFF8EC] bg-[#F3DFB5]/25" />
        </span>
      )}

      {/* Tüm düşüş/ezilme/zıplama transform'ları iç gövdede; dış Leaflet marker konumuna dokunmaz */}
      <button
        ref={buttonRef}
        type="button"
        aria-label={
          mode === 'interactive'
            ? 'Dükkan konumu, detayları aç'
            : 'Dükkan konumu rozeti'
        }
        aria-expanded={mode === 'interactive' ? isCardOpen : undefined}
        onPointerEnter={handlePointerEnter}
        onClick={handleClick}
        className={`shop-pin-body pointer-events-auto relative flex flex-col items-center w-[64px] min-h-[44px] min-w-[44px] pt-[2px] cursor-pointer focus-visible:outline-3 focus-visible:outline-[#4F6A1A] focus-visible:outline-offset-2 rounded-full ${bodyAnimClass}`}
      >
        {/* Yuvarlak ~58 px dükkan çerçevesi */}
        <span className="relative w-[56px] h-[56px] rounded-full p-[3px] bg-[#FFF8EC] border-2 border-[#3B2314] shadow-[0_6px_14px_rgba(59,35,20,0.28)] overflow-hidden flex items-center justify-center">
          <span className="w-full h-full rounded-full overflow-hidden bg-[#F3DFB5] flex items-center justify-center">
            {showPhoto ? (
              <img
                src={storefrontImage!}
                alt={businessName}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <StorefrontAwningSvg className="w-full h-full" />
            )}
          </span>
        </span>

        {/* Alt küçük sivri uç (iconAnchor ucu buradaki en alt noktadadır) */}
        <span
          aria-hidden="true"
          className="-mt-[3px] w-0 h-0 border-l-[7px] border-r-[7px] border-t-[11px] border-l-transparent border-r-transparent border-t-[#3B2314] drop-shadow-[0_2px_2px_rgba(59,35,20,0.25)]"
        />
      </button>
    </div>
  );
};
