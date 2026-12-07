import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { Icon } from './ui/IconRegistry';

export interface MapPinPoint {
  x: number;
  y: number;
}

export interface DirectionProviderLink {
  name: string;
  href: string;
}

export interface MapInfoCardProps {
  isOpen: boolean;
  onClose: () => void;
  pinPoint: MapPinPoint | null;
  containerSize: { width: number; height: number };
  businessName: string;
  shortAddress: string;
  isOpenNow: boolean;
  directionProviders: readonly DirectionProviderLink[];
  triggerButtonRef?: React.RefObject<HTMLButtonElement | null>;
}

const DESKTOP_CARD_WIDTH = 320;
const CARD_HORIZONTAL_MARGIN = 12;
const PIN_HEAD_CLEARANCE_PX = 82;

/**
 * Leaflet varsayılan popup'ı yerine iğnenin üzerinde açılan vanilya/pirinç
 * özel bilgi kartı ve 3 sağlayıcılı "Yol Tarifi" açılır menüsü.
 */
export const MapInfoCard: React.FC<MapInfoCardProps> = ({
  isOpen,
  onClose,
  pinPoint,
  containerSize,
  businessName,
  shortAddress,
  isOpenNow,
  directionProviders,
  triggerButtonRef,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const directionsWrapRef = useRef<HTMLDivElement | null>(null);
  const directionsBtnRef = useRef<HTMLButtonElement | null>(null);
  const directionsItemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const prefersReducedMotion = Boolean(useReducedMotion());

  const [directionsOpen, setDirectionsOpen] = useState(false);

  // Kart kapanınca Yol Tarifi menüsünü de kapat
  useEffect(() => {
    if (!isOpen) {
      setDirectionsOpen(false);
    }
  }, [isOpen]);

  // Esc tuşu ve kart dışı tıklama ile kapatma
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (directionsOpen) {
          setDirectionsOpen(false);
          directionsBtnRef.current?.focus();
          return;
        }
        onClose();
        triggerButtonRef?.current?.focus();
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (
        directionsOpen &&
        directionsWrapRef.current &&
        !directionsWrapRef.current.contains(target)
      ) {
        setDirectionsOpen(false);
      }
      if (cardRef.current?.contains(target)) return;
      if (triggerButtonRef?.current?.contains(target)) return;
      onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isOpen, directionsOpen, onClose, triggerButtonRef]);

  // Kart açıldığında klavye erişilebilirliği için kapat butonuna odaklan
  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => {
        closeBtnRef.current?.focus({ preventScroll: true });
      }, 20);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  const handlePopoverKeyDown = (
    event: React.KeyboardEvent<HTMLAnchorElement>,
    index: number
  ) => {
    const items = directionsItemRefs.current.filter(
      (el): el is HTMLAnchorElement => Boolean(el)
    );
    if (items.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(index + 1) % items.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

  if (!isOpen) return null;

  const isDesktopLayout = containerSize.width >= 640 && pinPoint !== null;
  const maxWidth = Math.max(
    256,
    Math.min(DESKTOP_CARD_WIDTH, containerSize.width - CARD_HORIZONTAL_MARGIN * 2)
  );

  let desktopLeft = CARD_HORIZONTAL_MARGIN;
  let desktopTop = CARD_HORIZONTAL_MARGIN;
  let arrowOffsetPx = maxWidth / 2;

  if (isDesktopLayout && pinPoint) {
    const minLeft = CARD_HORIZONTAL_MARGIN;
    const maxLeft = Math.max(
      CARD_HORIZONTAL_MARGIN,
      containerSize.width - maxWidth - CARD_HORIZONTAL_MARGIN
    );
    const idealLeft = pinPoint.x - maxWidth / 2;
    desktopLeft = Math.min(maxLeft, Math.max(minLeft, idealLeft));
    arrowOffsetPx = Math.min(
      maxWidth - 22,
      Math.max(22, pinPoint.x - desktopLeft)
    );
    desktopTop = Math.max(
      CARD_HORIZONTAL_MARGIN,
      pinPoint.y - PIN_HEAD_CLEARANCE_PX
    );
  }

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-label={`${businessName} konum bilgi kartı`}
      style={
        isDesktopLayout
          ? {
              left: `${desktopLeft}px`,
              top: `${desktopTop}px`,
              width: `${maxWidth}px`,
              transform: 'translate3d(0, -100%, 0)',
            }
          : undefined
      }
      className={
        isDesktopLayout
          ? 'absolute z-[1020]'
          : 'absolute inset-x-3 bottom-3 z-[1020]'
      }
    >
      <div
        className={`relative rounded-[18px] bg-[#FFF9EF] border border-[#D9C5A5] shadow-[0_18px_38px_-10px_rgba(73,49,38,0.26)] p-4 text-[#493126] ${
          prefersReducedMotion ? '' : 'map-info-card-enter'
        }`}
      >
        {/* Başlık ve Kapat (X) butonu */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h4 className="font-editorial-serif font-bold text-lg sm:text-xl leading-snug text-[#493126]">
              {businessName}
            </h4>
            <p className="mt-1 text-sm text-[#78685B] leading-snug">
              {shortAddress}
            </p>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => {
              onClose();
              triggerButtonRef?.current?.focus();
            }}
            aria-label="Harita bilgi kartını kapat"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mt-2 -mr-2 rounded-full text-[#493126] hover:bg-[#F4EBDD] active:scale-[0.97] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#627638]"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        {/* Canlı açık/kapalı durumu */}
        <div className="mt-2.5 flex items-center gap-2 text-sm">
          <Icon
            name="clock"
            size={16}
            className={`shrink-0 ${
              isOpenNow ? 'text-[#465626]' : 'text-[#78685B]'
            }`}
          />
          <span
            className={`font-bold ${
              isOpenNow ? 'text-[#465626]' : 'text-[#78685B]'
            }`}
          >
            {isOpenNow
              ? "Şu an açık · 00:00'a kadar"
              : "Şu an kapalı · 09:00'da açılıyoruz"}
          </span>
        </div>

        {/* Yol Tarifi butonu ve 3 sağlayıcılı açılır menü */}
        <div ref={directionsWrapRef} className="relative mt-3.5">
          <button
            ref={directionsBtnRef}
            type="button"
            onClick={() => setDirectionsOpen((prev) => !prev)}
            aria-expanded={directionsOpen}
            aria-haspopup="menu"
            aria-controls="map-popup-directions-menu"
            className="w-full min-h-[44px] px-4 py-2 rounded-[12px] bg-[#627638] hover:bg-[#52642D] text-[#FFF9EF] text-sm font-bold inline-flex items-center justify-center gap-2 active:scale-[0.97] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#627638] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFF9EF]"
          >
            <Icon name="navigation" size={16} className="shrink-0" />
            <span>Yol Tarifi</span>
          </button>

          {directionsOpen && (
            <div
              id="map-popup-directions-menu"
              role="menu"
              aria-label="Harita uygulaması seçin"
              className="absolute bottom-full left-0 right-0 mb-2 rounded-[14px] bg-[#FFF9EF] border border-[#D9C5A5] shadow-[0_18px_38px_-10px_rgba(73,49,38,0.26)] p-1.5 z-40"
            >
              {directionProviders.map((provider, idx) => (
                <a
                  key={provider.name}
                  ref={(el) => {
                    directionsItemRefs.current[idx] = el;
                  }}
                  role="menuitem"
                  href={provider.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setDirectionsOpen(false)}
                  onKeyDown={(e) => handlePopoverKeyDown(e, idx)}
                  className="flex items-center justify-between min-h-[44px] px-3.5 py-2 rounded-[10px] text-sm font-bold text-[#493126] hover:bg-[#F4EBDD] active:scale-[0.97] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#627638]"
                >
                  <span>{provider.name}</span>
                  <Icon
                    name="arrow-up-right"
                    size={16}
                    className="text-[#627638] shrink-0"
                  />
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Masaüstünde kartın altında iğneyi işaret eden üçgen ok */}
        {isDesktopLayout && (
          <span
            aria-hidden="true"
            style={{ left: `${arrowOffsetPx}px` }}
            className="pointer-events-none absolute -bottom-[8px] -translate-x-1/2 w-4 h-4 rotate-45 bg-[#FFF9EF] border-r border-b border-[#D9C5A5]"
          />
        )}
      </div>
    </div>
  );
};
