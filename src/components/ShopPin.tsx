import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

export interface ShopPinProps {
  mode?: 'interactive' | 'badge';
  storefrontImage: string | null;
  storefrontFallback?: string | null;
  businessName: string;
  isReady?: boolean;
  isVisible?: boolean;
  isCardOpen?: boolean;
  isPaused?: boolean;
  onActivate?: () => void;
  buttonRef?: React.RefObject<HTMLButtonElement | null>;
}

const BOUNCE_DURATION_MS = 520;
const DROP_DURATION_MS = 900;
const RIPPLE_DELAY_MS = 420;
const RIPPLE_CLEAR_MS = 1450;

/**
 * Gerçek fotoğraf yüklenemezse kullanılacak zarif pastane cephesi yedeği.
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
      <rect width="64" height="64" fill="#FFF8EC" />
      <circle cx="32" cy="30" r="26" fill="#F3DFB5" fillOpacity="0.48" />
      <rect
        x="11"
        y="26"
        width="42"
        height="27"
        rx="2.5"
        fill="#FFFDF9"
        stroke="#3E2723"
        strokeWidth="2"
      />
      <rect
        x="15.5"
        y="32"
        width="18.5"
        height="13.5"
        rx="2"
        fill="#F3DFB5"
        stroke="#3E2723"
        strokeWidth="1.75"
      />
      <path
        d="M38.5 53V36.5C38.5 33.8 40.7 31.8 43.3 31.8C45.9 31.8 48 33.8 48 36.5V53H38.5Z"
        fill="#7A4A2B"
        stroke="#3E2723"
        strokeWidth="1.75"
      />
      <path
        d="M9 24.5L13 15.5H51L55 24.5H9Z"
        fill="#FFF8EC"
        stroke="#3E2723"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M13 15.5H19.5L17.5 24.5H9.5L13 15.5Z" fill="#4F6A1A" />
      <path d="M25.5 15.5H32L31.5 24.5H24.5L25.5 15.5Z" fill="#4F6A1A" />
      <path d="M38 15.5H44.5L46.5 24.5H39.5L38 15.5Z" fill="#4F6A1A" />
      <path d="M7 53H57" stroke="#3E2723" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
);
StorefrontAwningSvg.displayName = 'StorefrontAwningSvg';

/**
 * Özel 56px dükkan vitrin fotoğrafı pini:
 * 3px kakao çerçeve + karamel halka + alt sivri uç + yumuşak gölge.
 */
export const ShopPin: React.FC<ShopPinProps> = ({
  mode = 'interactive',
  storefrontImage,
  storefrontFallback = null,
  businessName,
  isReady = true,
  isVisible = true,
  isCardOpen = false,
  onActivate,
  buttonRef,
}) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeSrc, setActiveSrc] = useState<string | null>(storefrontImage);
  const [imageError, setImageError] = useState(false);
  const [hasDropped, setHasDropped] = useState(prefersReducedMotion);
  const [isDropping, setIsDropping] = useState(false);
  const [isBouncing, setIsBouncing] = useState(false);
  const [rippleCycle, setRippleCycle] = useState(0);

  const dropStartedRef = useRef(false);
  const bounceTimeoutRef = useRef<number | null>(null);
  const dropEndTimeoutRef = useRef<number | null>(null);
  const rippleTimeoutRef = useRef<number | null>(null);
  const rippleClearTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    setActiveSrc(storefrontImage);
    setImageError(false);
  }, [storefrontImage]);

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

  // Harita ilk kez görüş alanına girdiğinde 60px yukarıdan 2 sekmeli iniş (~900ms)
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

  const triggerSingleHop = useCallback(() => {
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

  const handlePointerEnter = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === 'touch') return;
      triggerSingleHop();
    },
    [triggerSingleHop]
  );

  const handleFocus = useCallback(() => {
    triggerSingleHop();
  }, [triggerSingleHop]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      triggerSingleHop();
      onActivate?.();
    },
    [triggerSingleHop, onActivate]
  );

  const handleImageError = () => {
    if (activeSrc === storefrontImage && storefrontFallback) {
      setActiveSrc(storefrontFallback);
    } else {
      setImageError(true);
    }
  };

  const showPhoto = Boolean(activeSrc) && !imageError;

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
    ? 'opacity-30'
    : isDropping
      ? 'shop-pin-shadow--drop'
      : !hasDropped
        ? 'shop-pin-shadow--hidden'
        : isBouncing
          ? 'shop-pin-shadow--bounce'
          : 'opacity-30';

  return (
    <div className="shop-pin-inner relative w-[64px] h-[74px] select-none pointer-events-none">
      {/* Yerde büyüyen yumuşak elips gölge */}
      <span
        aria-hidden="true"
        className={`shop-pin-shadow pointer-events-none absolute left-1/2 bottom-[2px] -translate-x-1/2 w-[32px] h-[9px] rounded-full bg-[#3E2723] blur-[2px] ${shadowAnimClass}`}
      />

      {/* İniş anında krem dalga halkası */}
      {!prefersReducedMotion && rippleCycle > 0 && (
        <span
          key={rippleCycle}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 bottom-[3px] -translate-x-1/2 w-[26px] h-[10px]"
        >
          <span className="shop-pin-ripple-ring absolute inset-0 rounded-full border-2 border-[#FFF8EC] bg-[#C8A24A]/30" />
        </span>
      )}

      {/* 56px dairesel vitrin fotoğrafı + 3px kakao çerçeve + karamel halka + alt sivri uç */}
      <button
        ref={buttonRef}
        type="button"
        aria-label={
          mode === 'interactive'
            ? `${businessName} harita konumu, şube kartını aç`
            : `${businessName} konumu`
        }
        aria-expanded={mode === 'interactive' ? isCardOpen : undefined}
        onPointerEnter={handlePointerEnter}
        onFocus={handleFocus}
        onClick={handleClick}
        className={`shop-pin-body pointer-events-auto relative flex flex-col items-center w-[64px] min-h-[44px] min-w-[44px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F6A1A] focus-visible:ring-offset-2 rounded-full ${bodyAnimClass}`}
      >
        <span className="relative w-[56px] h-[56px] rounded-full border-[3px] border-[#3E2723] ring-2 ring-[#C8A24A] ring-offset-1 ring-offset-[#FFF8EC] bg-[#FFF8EC] shadow-[0_8px_18px_rgba(62,39,35,0.28)] overflow-hidden flex items-center justify-center">
          {showPhoto ? (
            <img
              src={activeSrc!}
              alt={businessName}
              loading="lazy"
              decoding="async"
              onError={handleImageError}
              className="w-full h-full object-cover"
            />
          ) : (
            <StorefrontAwningSvg className="w-full h-full" />
          )}
        </span>

        {/* Alt küçük sivri uç */}
        <span
          aria-hidden="true"
          className="-mt-[1px] w-0 h-0 border-l-[7px] border-r-[7px] border-t-[10px] border-l-transparent border-r-transparent border-t-[#3E2723] drop-shadow-[0_2px_2px_rgba(62,39,35,0.25)]"
        />
      </button>
    </div>
  );
};
