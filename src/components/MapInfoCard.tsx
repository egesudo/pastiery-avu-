import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { Icon } from './ui/IconRegistry';
import { WhatsAppActionButton } from './WhatsAppActionButton';
import { StorefrontAwningSvg } from './ShopPin';

export interface MapPinPoint {
  x: number;
  y: number;
}

export interface MapInfoCardProps {
  isOpen: boolean;
  onClose: () => void;
  pinPoint: MapPinPoint | null;
  containerSize: { width: number; height: number };
  businessName: string;
  branchName: string;
  addressLine: string;
  storefrontImage: string | null;
  whatsappUrl: string;
  directionsUrl: string;
  triggerButtonRef?: React.RefObject<HTMLButtonElement | null>;
}

const DESKTOP_CARD_WIDTH = 310;
const CARD_HORIZONTAL_MARGIN = 12;
const PIN_HEAD_CLEARANCE_PX = 82;

/**
 * Leaflet varsayılan popup'ı yerine harita konteyneri içinde konumlanan
 * özel React bilgi kartı (masaüstünde iğnenin üstünde okla, mobilde bottom-sheet gibi).
 */
export const MapInfoCard: React.FC<MapInfoCardProps> = ({
  isOpen,
  onClose,
  pinPoint,
  containerSize,
  businessName,
  branchName,
  addressLine,
  storefrontImage,
  whatsappUrl,
  directionsUrl,
  triggerButtonRef,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [storefrontImage]);

  // Esc tuşu ve kart dışı tıklama ile kapatma
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        triggerButtonRef?.current?.focus();
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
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
  }, [isOpen, onClose, triggerButtonRef]);

  // Kart açıldığında klavye erişilebilirliği için kapat butonuna odaklan
  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => {
        closeBtnRef.current?.focus({ preventScroll: true });
      }, 20);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isDesktopLayout = containerSize.width >= 640 && pinPoint !== null;
  const maxWidth = Math.max(
    240,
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
    desktopTop = Math.max(CARD_HORIZONTAL_MARGIN, pinPoint.y - PIN_HEAD_CLEARANCE_PX);
  }

  const showPhoto = Boolean(storefrontImage) && !imageError;

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-label={`${branchName} konum bilgileri`}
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
        className={`relative rounded-[20px] bg-[#FFF8EC] border border-[#3B2314]/20 shadow-[0_18px_36px_-8px_rgba(59,35,20,0.34)] p-4 text-[#3B2314] ${
          prefersReducedMotion ? '' : 'map-info-card-enter'
        }`}
      >
        {/* Başlık ve Kapat (X) butonu */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-[#3B2314]/15 bg-[#F3DFB5]/60">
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
            </div>
            <div className="min-w-0">
              <p className="font-serif-display font-bold text-base sm:text-lg leading-tight text-[#3B2314]">
                Hoş geldiniz
              </p>
              <p className="text-xs font-semibold text-[#7A4A2B] truncate mt-0.5">
                {branchName}
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => {
              onClose();
              triggerButtonRef?.current?.focus();
            }}
            aria-label="Bilgi kartını kapat"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mt-1.5 -mr-1.5 rounded-full text-[#3B2314] hover:bg-[#F3DFB5]/70 active:scale-95 transition-colors cursor-pointer shrink-0"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        {/* Adres */}
        <p className="mt-2.5 text-xs sm:text-sm text-[#5D4037] leading-relaxed bg-[#FFFDF9]/80 rounded-xl px-3 py-2 border border-[#3B2314]/10">
          {addressLine}
        </p>

        {/* Aşama 3'te bağlanacak "Bugünün saatleri" için gizli yer tutucu alan */}
        <div
          hidden
          aria-hidden="true"
          data-stage3-hours-slot="true"
          className="mt-2 text-xs text-[#5D4037]"
        >
          <span>Bugünün saatleri</span>
        </div>

        {/* Aksiyon butonları: WhatsApp ve Yol Tarifi */}
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
          <WhatsAppActionButton
            href={whatsappUrl}
            label="WhatsApp"
            size="sm"
            ariaLabel={`${businessName} WhatsApp ile iletişime geçin`}
            className="w-full !px-3.5"
          />

          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-[#3B2314] text-[#FFF8EC] text-xs sm:text-sm font-semibold hover:bg-[#4E342E] active:scale-[0.97] transition-all whitespace-nowrap"
          >
            <Icon name="navigation" size={16} />
            <span>Yol Tarifi Al</span>
          </a>
        </div>

        {/* Masaüstünde kartın altında iğneyi gösteren küçük ok */}
        {isDesktopLayout && (
          <span
            aria-hidden="true"
            style={{ left: `${arrowOffsetPx}px` }}
            className="pointer-events-none absolute -bottom-[8px] -translate-x-1/2 w-4 h-4 rotate-45 bg-[#FFF8EC] border-r border-b border-[#3B2314]/20"
          />
        )}
      </div>
    </div>
  );
};
