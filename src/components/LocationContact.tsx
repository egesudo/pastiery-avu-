import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Icon } from './ui/IconRegistry';
import { contactConfig } from '../config/contactConfig';
import { siteConfig, buildWhatsAppUrl } from '../config/site';
import { WhatsAppIcon } from './WhatsAppIcon';
import { LeafletBranchMap } from './LeafletBranchMap';
import {
  REVEAL_STAGGER_DELAY,
  SECTION_VIEWPORT,
  getSectionContainerVariants,
  getRevealItemVariants,
} from '../utils/motion';
import {
  TRUSTED_MAPS_EMBED_HOSTS,
  TRUSTED_MAPS_LINK_HOSTS,
  sanitizeSafeHref,
} from '../utils/security';

export const SHOP_PHONE_DISPLAY = '0542 327 34 27';
export const SHOP_PHONE_TEL = '+905423273427';
export const OPEN_HOUR = 9;
export const CLOSE_HOUR = 24;
// TODO: Mevcut harita gömme URL'si sayısal koordinat içermediğinden doğrulanmış koordinatları ekleyin
export const SHOP_LAT: number | null = null; // TODO: Doğrulanmış şube enlemi (ör. 41.03xxxx)
export const SHOP_LNG: number | null = null; // TODO: Doğrulanmış şube boylamı (ör. 28.79xxxx)

const FALLBACK_DIRECTIONS_ADDRESS =
  'Karadut Sokağı No:14 Halkalı Küçükçekmece İstanbul';

interface WhatsAppTopicOption {
  id: string;
  label: string;
  ctaHint: string;
  message: string;
}

const WHATSAPP_TOPICS: readonly WhatsAppTopicOption[] = [
  {
    id: 'pasta',
    label: 'Özel Gün Pastası',
    ctaHint: 'Özel gün veya doğum günü pastası için hızlı bilgi alın',
    message:
      'Merhaba, özel gün veya doğum günü pastası siparişi için bilgi ve fiyat almak istiyorum.',
  },
  {
    id: 'gunluk',
    label: 'Günlük Tatlı & Ekler',
    ctaHint: 'Günün taze ekler, sütlü tatlı ve kuru pasta çeşitlerini sorun',
    message:
      'Merhaba, bugünkü taze ekler, sütlü tatlı ve kuru pasta çeşitleriniz hakkında bilgi almak istiyorum.',
  },
  {
    id: 'kurumsal',
    label: 'Kurumsal İkram',
    ctaHint: 'Toplantı ve toplu ikram siparişleriniz için görüşün',
    message:
      'Merhaba, kurumsal ikram veya toplu sipariş hazırlığı hakkında bilgi almak istiyorum.',
  },
  {
    id: 'genel',
    label: 'Genel Bilgi',
    ctaHint: 'Şube, ürün içerikleri ve çalışma saatleri hakkında yazın',
    message:
      'Merhaba, Halkalı Merkez şubeniz ve ürünleriniz hakkında bilgi almak istiyorum.',
  },
];

export function getIstanbulOpenState(): boolean {
  try {
    const formatter = new Intl.DateTimeFormat('tr-TR', {
      timeZone: 'Europe/Istanbul',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      hourCycle: 'h23',
    });
    const parts = formatter.formatToParts(new Date());
    const hourRaw = parseInt(parts.find((p) => p.type === 'hour')?.value ?? '0', 10);
    const minuteRaw = parseInt(
      parts.find((p) => p.type === 'minute')?.value ?? '0',
      10
    );
    const hour = hourRaw === 24 ? 0 : hourRaw;
    const currentMinutes = hour * 60 + minuteRaw;
    return currentMinutes >= OPEN_HOUR * 60 && currentMinutes < CLOSE_HOUR * 60;
  } catch {
    return true;
  }
}

export const LocationContact: React.FC = () => {
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    WHATSAPP_TOPICS[0].id
  );
  const [copied, setCopied] = useState(false);
  const [isOpenNow, setIsOpenNow] = useState<boolean>(() =>
    getIstanbulOpenState()
  );
  const [directionsOpen, setDirectionsOpen] = useState(false);
  const [storefrontSrc, setStorefrontSrc] = useState<string>(
    siteConfig.assets.storefront
  );
  const [storefrontFailed, setStorefrontFailed] = useState(false);

  const [isMapNearViewport, setIsMapNearViewport] = useState(false);
  const [isSectionVisible, setIsSectionVisible] = useState(false);
  const [fallbackToIframe, setFallbackToIframe] = useState(false);
  const [isEmbedActive, setIsEmbedActive] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const missingCoordsWarnedRef = useRef(false);
  const copyTimerRef = useRef<number | null>(null);
  const directionsWrapRef = useRef<HTMLDivElement | null>(null);
  const directionsBtnRef = useRef<HTMLButtonElement | null>(null);
  const directionsItemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const topicRadioRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const prefersReducedMotion = useReducedMotion();

  const sectionVariants = useMemo(
    () =>
      getSectionContainerVariants(
        prefersReducedMotion,
        REVEAL_STAGGER_DELAY,
        0.02
      ),
    [prefersReducedMotion]
  );
  const headerBlockVariants = useMemo(
    () =>
      getSectionContainerVariants(
        prefersReducedMotion,
        REVEAL_STAGGER_DELAY,
        0.01
      ),
    [prefersReducedMotion]
  );
  const cardStaggerVariants = useMemo(
    () =>
      getSectionContainerVariants(
        prefersReducedMotion,
        REVEAL_STAGGER_DELAY,
        0.02
      ),
    [prefersReducedMotion]
  );
  const itemVariants = useMemo(
    () => getRevealItemVariants(prefersReducedMotion),
    [prefersReducedMotion]
  );

  const selectedTopic = useMemo(
    () =>
      WHATSAPP_TOPICS.find((t) => t.id === selectedTopicId) ?? WHATSAPP_TOPICS[0],
    [selectedTopicId]
  );

  // Europe/Istanbul saatine göre 60 saniyede bir Açık/Kapalı durumunu güncelle
  useEffect(() => {
    setIsOpenNow(getIstanbulOpenState());
    const intervalId = window.setInterval(() => {
      setIsOpenNow(getIstanbulOpenState());
    }, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  // Kopyalama geri bildirim zamanlayıcısı temizliği
  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Yol Tarifi açılır menüsü: dış tıklama ve Escape ile kapanma
  useEffect(() => {
    if (!directionsOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        directionsWrapRef.current &&
        !directionsWrapRef.current.contains(event.target as Node)
      ) {
        setDirectionsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setDirectionsOpen(false);
        directionsBtnRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [directionsOpen]);

  // Harita alanı görünüme 200px yaklaşınca başlatılır ve görünürlük izlenir
  useEffect(() => {
    const mapTarget = mapContainerRef.current;
    const sectionTarget = sectionRef.current ?? mapTarget;
    if (!mapTarget || !sectionTarget || typeof IntersectionObserver === 'undefined') {
      setIsMapNearViewport(true);
      setIsSectionVisible(true);
      return;
    }

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsMapNearViewport(true);
          preloadObserver.disconnect();
        }
      },
      { rootMargin: '200px 0px' }
    );

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsSectionVisible(true);
        }
      },
      { threshold: 0.12 }
    );

    preloadObserver.observe(mapTarget);
    visibilityObserver.observe(mapTarget);
    return () => {
      preloadObserver.disconnect();
      visibilityObserver.disconnect();
    };
  }, []);

  // Yedek gömme harita dışına dokunulduğunda tekrar kilitle
  useEffect(() => {
    if (!isEmbedActive) return;

    const handleOutsidePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        mapContainerRef.current &&
        target &&
        !mapContainerRef.current.contains(target)
      ) {
        setIsEmbedActive(false);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [isEmbedActive]);

  useEffect(() => {
    if (
      contactConfig.mapProvider === 'leaflet-osm' &&
      !contactConfig.coordinates &&
      !missingCoordsWarnedRef.current
    ) {
      missingCoordsWarnedRef.current = true;
      setFallbackToIframe(true);
    }
  }, []);

  const handleLeafletFallback = useCallback(() => {
    setFallbackToIframe(true);
  }, []);

  const handleStorefrontError = () => {
    if (
      storefrontSrc === siteConfig.assets.storefront &&
      siteConfig.assets.storefrontFallback
    ) {
      setStorefrontSrc(siteConfig.assets.storefrontFallback);
    } else {
      setStorefrontFailed(true);
    }
  };

  const handleCopyAddress = async () => {
    const addressText = contactConfig.addressLine;
    let success = false;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(addressText);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = addressText;
        textArea.setAttribute('readonly', '');
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        textArea.style.pointerEvents = 'none';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        success = document.execCommand('copy');
        document.body.removeChild(textArea);
      } catch {
        success = false;
      }
    }

    if (success) {
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2600);
    }
  };

  const handleTopicKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % WHATSAPP_TOPICS.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + WHATSAPP_TOPICS.length) % WHATSAPP_TOPICS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = WHATSAPP_TOPICS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetTopic = WHATSAPP_TOPICS[nextIndex];
      setSelectedTopicId(targetTopic.id);
      topicRadioRefs.current[nextIndex]?.focus();
    }
  };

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

  const resolvedLat = contactConfig.coordinates?.lat ?? SHOP_LAT;
  const resolvedLng = contactConfig.coordinates?.lng ?? SHOP_LNG;
  const hasCoords =
    typeof resolvedLat === 'number' &&
    Number.isFinite(resolvedLat) &&
    typeof resolvedLng === 'number' &&
    Number.isFinite(resolvedLng);

  const encodedFallbackAddress = encodeURIComponent(FALLBACK_DIRECTIONS_ADDRESS);
  const coordsPair = hasCoords ? `${resolvedLat},${resolvedLng}` : '';

  const directionProviders = [
    {
      name: 'Google Haritalar',
      href: hasCoords
        ? `https://www.google.com/maps/dir/?api=1&destination=${coordsPair}`
        : `https://www.google.com/maps/dir/?api=1&destination=${encodedFallbackAddress}`,
    },
    {
      name: 'Apple Haritalar',
      href: hasCoords
        ? `https://maps.apple.com/?daddr=${coordsPair}&dirflg=d`
        : `https://maps.apple.com/?daddr=${encodedFallbackAddress}&dirflg=d`,
    },
    {
      name: 'Yandex Haritalar',
      href: hasCoords
        ? `https://yandex.com.tr/maps/?rtext=~${coordsPair}&rtt=auto`
        : `https://yandex.com.tr/maps/?rtext=~${encodedFallbackAddress}&rtt=auto`,
    },
  ] as const;

  const smartWhatsAppUrl = buildWhatsAppUrl(selectedTopic.message);
  const safeMapsEmbedUrl = sanitizeSafeHref(
    contactConfig.googleMapsEmbedUrl,
    TRUSTED_MAPS_EMBED_HOSTS,
    ''
  );
  const safeMapsExternalUrl = sanitizeSafeHref(
    contactConfig.googleMapsUrl,
    TRUSTED_MAPS_LINK_HOSTS,
    ''
  );

  const shouldUseLeaflet = hasCoords && !fallbackToIframe;
  const shouldRenderIframe = Boolean(safeMapsEmbedUrl) && !shouldUseLeaflet;
  const mapAriaLabel = `${contactConfig.businessName} ${contactConfig.branchName} konum haritası`;

  return (
    <motion.section
      ref={sectionRef}
      id="iletisim"
      initial="hidden"
      whileInView="visible"
      viewport={SECTION_VIEWPORT}
      variants={sectionVariants}
      className="font-editorial-sans scroll-mt-24 bg-[#F4EBDD] pt-12 sm:pt-16 pb-16 sm:pb-24 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-7xl mx-auto">
        {/* Bölüm Başlığı (Warm Artisan + Modern Editorial) */}
        <motion.div variants={headerBlockVariants} className="max-w-2xl mb-8 sm:mb-11">
          <motion.div
            variants={itemVariants}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold tracking-wide text-[#493126] mb-2"
          >
            <Icon name="map-pin" size={16} className="text-[#627638] shrink-0" />
            <span>Sizi Bekliyoruz</span>
            <span
              aria-hidden="true"
              className="w-5 h-[1.5px] rounded-full bg-[#B87553]"
            />
          </motion.div>

          <motion.h2
            variants={itemVariants}
            className="font-editorial-serif font-bold text-3xl sm:text-[42px] leading-[1.12] text-[#493126] tracking-tight text-balance"
          >
            Konum &amp; İletişim
          </motion.h2>

          <motion.p
            variants={itemVariants}
            className="mt-3 text-sm sm:text-base text-[#78685B] leading-relaxed"
          >
            Halkalı Merkez&apos;deki sıcak yuvamıza uğrayıp taptaze lezzetlerimizi
            yerinde seçin ya da konunuzu belirleyip WhatsApp&apos;tan hemen yazın.
          </motion.p>
        </motion.div>

        {/* Mobil sıra: Başlık -> Sol İletişim & Sipariş Kartı -> Sağ Harita Kartı */}
        <motion.div
          variants={sectionVariants}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch"
        >
          {/* Sol: Şube Bilgisi & Akıllı WhatsApp Dönüşüm Kartı */}
          <motion.div
            variants={cardStaggerVariants}
            className="lg:col-span-5 rounded-[20px] bg-[#FFF9EF] border border-[#D9C5A5] shadow-[0_12px_30px_-16px_rgba(73,49,38,0.14)] p-4 sm:p-6 flex flex-col justify-between gap-5"
          >
            {/* Üst Grup: Dış Cephe Fotoğrafı + Şube Başlığı + Satır İçi Durum + Adres */}
            <div className="flex flex-col gap-4">
              {/* Engelsiz 16:9 Mağaza Cephesi Fotoğrafı */}
              <motion.div
                variants={itemVariants}
                className="atmosfer-editorial-card relative aspect-video w-full rounded-[14px] overflow-hidden bg-[#EFE4D2] border border-[#D9C5A5]/80"
              >
                {!storefrontFailed ? (
                  <img
                    src={storefrontSrc}
                    onError={handleStorefrontError}
                    alt="Gaziantepli Çavuşoğulları Pastaneleri Halkalı Merkez dükkân cephesi"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center atmosfer-editorial-media"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-4 text-center text-sm text-[#78685B]">
                    Halkalı Merkez Şubesi Cephe Görseli
                  </div>
                )}
              </motion.div>

              {/* Şube Adı + Satır İçi Açık/Kapalı Durum Göstergesi */}
              <motion.div variants={itemVariants} className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-editorial-serif font-bold text-2xl sm:text-[28px] leading-tight text-[#493126]">
                    Halkalı Merkez Şubesi
                  </h3>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold whitespace-nowrap shrink-0 ${
                      isOpenNow
                        ? 'bg-[#DCE2D0]/70 border-[#627638]/30 text-[#465626]'
                        : 'bg-[#F4EBDD] border-[#D9C5A5] text-[#493126]'
                    }`}
                  >
                    <Icon
                      name="clock"
                      size={16}
                      className={isOpenNow ? 'text-[#465626]' : 'text-[#78685B]'}
                    />
                    <span>{isOpenNow ? 'Şu an açık' : 'Şu an kapalı'}</span>
                  </span>
                </div>

                <p className="text-sm text-[#78685B] tabular-nums leading-relaxed">
                  <span>Her gün 09:00 – 00:00</span>
                  <span aria-hidden="true" className="mx-1.5">
                    ·
                  </span>
                  <span>
                    {isOpenNow
                      ? "00:00'a kadar hizmetteyiz"
                      : "09:00'da açılıyoruz"}
                  </span>
                </p>
              </motion.div>

              {/* Adres Satırı + Kopyala Düğmesi */}
              <motion.div
                variants={itemVariants}
                className="pt-4 border-t border-[#D9C5A5]/70"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Icon
                      name="map-pin"
                      size={16}
                      className="text-[#627638] mt-1 shrink-0"
                    />
                    <address className="not-italic text-sm sm:text-[15px] text-[#493126] leading-relaxed">
                      {contactConfig.addressLine}
                    </address>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    aria-label="Adresi kopyala"
                    title="Adresi kopyala"
                    className="shrink-0 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-[10px] bg-[#F4EBDD]/65 border border-[#D9C5A5] text-[#493126] hover:bg-[#DCE2D0]/60 hover:border-[#627638]/40 active:scale-[0.97] transition-[background-color,border-color,transform] duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#627638]"
                  >
                    <span className="relative w-[18px] h-[18px] flex items-center justify-center">
                      <Icon
                        name="copy"
                        size={16}
                        className={`transition-all duration-200 ${
                          copied
                            ? 'opacity-0 scale-50'
                            : 'opacity-100 scale-100'
                        }`}
                      />
                      <Icon
                        name="check"
                        size={16}
                        className={`absolute text-[#465626] transition-all duration-200 ${
                          copied
                            ? 'opacity-100 scale-100'
                            : 'opacity-0 scale-50'
                        }`}
                      />
                    </span>
                  </button>
                </div>

                <div aria-live="polite" className="min-h-0">
                  {copied && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#465626]">
                      <Icon name="check" size={16} className="shrink-0" />
                      <span>Adres panoya kopyalandı</span>
                    </p>
                  )}
                </div>
              </motion.div>
            </div>

            {/* Orta & Alt Grup: Etkileşimli Konu Seçici + Akıllı WhatsApp CTA + Yol Tarifi & Telefon */}
            <motion.div
              variants={itemVariants}
              className="pt-4 border-t border-[#D9C5A5]/70 flex flex-col gap-3.5"
            >
              <div>
                <p
                  id="whatsapp-topic-label"
                  className="text-xs font-bold tracking-wide text-[#493126] mb-2"
                >
                  Ne için yazmak istersiniz?
                </p>

                <div
                  role="radiogroup"
                  aria-labelledby="whatsapp-topic-label"
                  className="grid grid-cols-2 gap-2"
                >
                  {WHATSAPP_TOPICS.map((topic, index) => {
                    const isSelected = topic.id === selectedTopic.id;
                    return (
                      <button
                        key={topic.id}
                        ref={(el) => {
                          topicRadioRefs.current[index] = el;
                        }}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        tabIndex={isSelected ? 0 : -1}
                        onClick={() => setSelectedTopicId(topic.id)}
                        onKeyDown={(e) => handleTopicKeyDown(e, index)}
                        className={`min-h-[44px] px-3 py-2 rounded-[10px] border text-left text-xs sm:text-[13px] font-bold flex items-center justify-between gap-1.5 transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#627638] ${
                          isSelected
                            ? 'bg-[#DCE2D0]/75 border-[#627638] text-[#493126]'
                            : 'bg-[#F4EBDD]/45 border-[#D9C5A5] text-[#78685B] hover:bg-[#F4EBDD] hover:text-[#493126]'
                        }`}
                      >
                        <span className="truncate">{topic.label}</span>
                        {isSelected && (
                          <Icon
                            name="check"
                            size={16}
                            className="text-[#465626] shrink-0"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Seçili Konuya Göre Canlı Mesaj Önizlemesi */}
              <div className="rounded-[10px] bg-[#F4EBDD]/60 border border-[#D9C5A5]/70 px-3.5 py-2.5">
                <p className="text-xs font-bold text-[#493126]">
                  {selectedTopic.ctaHint}
                </p>
                <p className="mt-1 text-xs text-[#78685B] leading-relaxed italic">
                  &ldquo;{selectedTopic.message}&rdquo;
                </p>
              </div>

              {/* Birincil Akıllı WhatsApp Aksiyonu */}
              <a
                href={smartWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${selectedTopic.label} konusunda WhatsApp ile yazın`}
                className="w-full min-h-[52px] px-5 py-3 rounded-[12px] bg-[#627638] hover:bg-[#52642D] text-[#FFF9EF] text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2.5 shadow-[0_8px_20px_-10px_rgba(73,49,38,0.4)] active:scale-[0.98] transition-[background-color,transform] duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#627638] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFF9EF]"
              >
                <WhatsAppIcon className="w-5 h-5 shrink-0" />
                <span>WhatsApp ile Yazın</span>
              </a>

              {/* İkincil Eylemler: Yol Tarifi Menüsü + Görünür Telefon Numarası */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div ref={directionsWrapRef} className="relative">
                  <button
                    ref={directionsBtnRef}
                    type="button"
                    onClick={() => setDirectionsOpen((prev) => !prev)}
                    aria-expanded={directionsOpen}
                    aria-haspopup="menu"
                    aria-controls="directions-provider-popover"
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-[12px] border border-[#D9C5A5] bg-[#FFF9EF] hover:bg-[#F4EBDD]/80 hover:border-[#627638]/45 text-[#493126] text-sm font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-[background-color,border-color,transform] duration-200 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#627638]"
                  >
                    <Icon
                      name="navigation"
                      size={16}
                      className="text-[#627638] shrink-0"
                    />
                    <span>Yol Tarifi Al</span>
                  </button>

                  {directionsOpen && (
                    <div
                      id="directions-provider-popover"
                      role="menu"
                      aria-label="Harita uygulaması seçin"
                      className="absolute bottom-full left-0 mb-2 w-60 rounded-[14px] bg-[#FFF9EF] border border-[#D9C5A5] shadow-[0_18px_36px_-12px_rgba(73,49,38,0.24)] p-1.5 z-30"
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
                          className="flex items-center justify-between min-h-[44px] px-3.5 py-2 rounded-[10px] text-sm font-bold text-[#493126] hover:bg-[#F4EBDD] active:scale-[0.98] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#627638]"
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

                {/* Doğrudan Görünür Telefon Bağlantısı */}
                <a
                  href={`tel:${SHOP_PHONE_TEL}`}
                  aria-label={`Halkalı Merkez Şubesi'ni ara (${SHOP_PHONE_DISPLAY})`}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-[12px] border border-[#D9C5A5] bg-[#FFF9EF] hover:bg-[#F4EBDD]/80 hover:border-[#627638]/45 text-[#493126] text-sm font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-[background-color,border-color,transform] duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#627638]"
                >
                  <Icon
                    name="phone"
                    size={16}
                    className="text-[#627638] shrink-0"
                  />
                  <span className="tabular-nums">{SHOP_PHONE_DISPLAY}</span>
                </a>
              </div>
            </motion.div>
          </motion.div>

          {/* Sağ: Editoryal Çerçeveli Etkileşimli Harita Kartı */}
          <motion.div
            ref={mapContainerRef}
            variants={itemVariants}
            onMouseLeave={() => setIsEmbedActive(false)}
            className="lg:col-span-7 rounded-[20px] bg-[#FFF9EF] border border-[#D9C5A5] shadow-[0_12px_30px_-16px_rgba(73,49,38,0.14)] p-2.5 sm:p-3 flex flex-col gap-2.5"
          >
            <div
              role="region"
              aria-label={mapAriaLabel}
              className="relative flex-1 min-h-[320px] lg:min-h-[460px] w-full rounded-[14px] overflow-hidden border border-[#D9C5A5]/75 bg-[#EFE4D2] flex flex-col"
            >
              {isMapNearViewport &&
                shouldUseLeaflet &&
                resolvedLat !== null &&
                resolvedLng !== null && (
                  <LeafletBranchMap
                    coordinates={{ lat: resolvedLat, lng: resolvedLng }}
                    businessName={contactConfig.businessName}
                    shortAddress="Karadut Sokağı No:14 · Halkalı Merkez"
                    storefrontImage={siteConfig.assets.storefront}
                    storefrontFallback={siteConfig.assets.storefrontFallback}
                    isOpenNow={isOpenNow}
                    directionProviders={directionProviders}
                    isSectionVisible={isSectionVisible}
                    ariaLabel={mapAriaLabel}
                    onFallbackToIframe={handleLeafletFallback}
                  />
                )}

              {isMapNearViewport && shouldRenderIframe && (
                <div className="relative flex-1 w-full h-full">
                  <iframe
                    src={safeMapsEmbedUrl}
                    title="Gaziantepli Çavuşoğulları Pastaneleri Halkalı Merkez Google Haritalar Konumu"
                    aria-label={mapAriaLabel}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                    style={{
                      filter:
                        'sepia(0.2) saturate(0.85) hue-rotate(-6deg) contrast(0.96)',
                    }}
                    className="w-full h-full min-h-[320px] border-0"
                    allowFullScreen
                  />

                  {/* Sayfa kaydırmasını engellemeyen dokunarak etkinleştirme katmanı */}
                  {!isEmbedActive && (
                    <div
                      onClick={() => setIsEmbedActive(true)}
                      className="absolute inset-0 z-10 flex items-end sm:items-center justify-center p-4 bg-[#493126]/5 cursor-pointer"
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsEmbedActive(true);
                        }}
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-[12px] bg-[#FFF9EF]/95 backdrop-blur-sm border border-[#D9C5A5] text-[#493126] text-sm font-bold shadow-[0_8px_22px_-8px_rgba(73,49,38,0.28)] hover:bg-[#DCE2D0] active:scale-[0.98] transition-[background-color,transform] duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#627638]"
                      >
                        <Icon
                          name="hand"
                          size={16}
                          className="text-[#627638] shrink-0"
                        />
                        <span>Haritayı kullanmak için dokunun</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* İnce iç çerçeve gölgesi */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[1050] shadow-[inset_0_2px_10px_rgba(73,49,38,0.06)]"
              />
            </div>

            {/* Harita Altı Şube & Hızlı Harita Bağlantısı Şeridi */}
            <div className="px-1.5 pb-0.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#78685B]">
              <span className="inline-flex items-center gap-2">
                <Icon
                  name="store"
                  size={16}
                  className="text-[#627638] shrink-0"
                />
                <span>Karadut Sokağı No:14 · Halkalı Merkez, Küçükçekmece</span>
              </span>

              {safeMapsExternalUrl && (
                <a
                  href={safeMapsExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 min-h-[36px] text-xs sm:text-sm font-bold text-[#627638] hover:text-[#493126] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#627638] rounded-md px-1"
                >
                  <span>Haritada Aç</span>
                  <Icon name="arrow-up-right" size={16} className="shrink-0" />
                </a>
              )}
            </div>
          </motion.div>
        </motion.div>
      </div>
    </motion.section>
  );
};
