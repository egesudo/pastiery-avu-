import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Icon } from './ui/IconRegistry';
import { contactConfig } from '../config/contactConfig';
import { WhatsAppActionButton } from './WhatsAppActionButton';
import { LeafletBranchMap } from './LeafletBranchMap';
import { ShopPin } from './ShopPin';
import {
  REVEAL_STAGGER_DELAY,
  SECTION_VIEWPORT,
  getSectionContainerVariants,
  getRevealItemVariants,
} from '../utils/motion';
import {
  TRUSTED_MAPS_EMBED_HOSTS,
  TRUSTED_MAPS_LINK_HOSTS,
  buildSafeWhatsAppUrl,
  sanitizeSafeHref,
} from '../utils/security';

export const LocationContact: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [isMapNearViewport, setIsMapNearViewport] = useState(false);
  const [isSectionVisible, setIsSectionVisible] = useState(false);
  const [fallbackToIframe, setFallbackToIframe] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const missingCoordsWarnedRef = useRef(false);
  const prefersReducedMotion = useReducedMotion();

  const sectionVariants = useMemo(
    () => getSectionContainerVariants(prefersReducedMotion, REVEAL_STAGGER_DELAY, 0.02),
    [prefersReducedMotion]
  );
  const headerBlockVariants = useMemo(
    () => getSectionContainerVariants(prefersReducedMotion, REVEAL_STAGGER_DELAY, 0.01),
    [prefersReducedMotion]
  );
  const cardStaggerVariants = useMemo(
    () => getSectionContainerVariants(prefersReducedMotion, REVEAL_STAGGER_DELAY, 0.02),
    [prefersReducedMotion]
  );
  const itemVariants = useMemo(
    () => getRevealItemVariants(prefersReducedMotion),
    [prefersReducedMotion]
  );

  // Harita script'i ve karoları bölüm görünüme yaklaşınca yüklenir;
  // iğne düşüş ve zıplama animasyonları bölümün gerçek görünürlüğünü izler.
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
      { rootMargin: '250px 0px' }
    );

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsSectionVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.08 }
    );

    preloadObserver.observe(mapTarget);
    visibilityObserver.observe(sectionTarget);
    return () => {
      preloadObserver.disconnect();
      visibilityObserver.disconnect();
    };
  }, []);

  // Koordinatlar null ise kullanıcıya hata göstermeden konsola uyarı yazıp iframe yedeğine düş
  useEffect(() => {
    if (
      contactConfig.mapProvider === 'leaflet-osm' &&
      !contactConfig.coordinates &&
      !missingCoordsWarnedRef.current
    ) {
      missingCoordsWarnedRef.current = true;
      console.warn(
        '[Konum Haritası] Dükkan koordinatları (contactConfig.coordinates) null olduğu için otomatik olarak yedek Google Haritalar iframe moduna geçildi.'
      );
      setFallbackToIframe(true);
    }
  }, []);

  const handleLeafletFallback = useCallback(() => {
    setFallbackToIframe(true);
  }, []);

  const handleCopyAddress = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(contactConfig.addressLine);
      } else {
        // Fallback: eski tarayıcı veya izin kısıtlaması durumunda
        const textArea = document.createElement('textarea');
        textArea.value = contactConfig.addressLine;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(false);
    }
  };

  const contactWhatsAppUrl = buildSafeWhatsAppUrl(
    contactConfig.whatsappNumber,
    contactConfig.whatsappDefaultMessage
  );
  const safeMapsEmbedUrl = sanitizeSafeHref(
    contactConfig.googleMapsEmbedUrl,
    TRUSTED_MAPS_EMBED_HOSTS,
    ''
  );
  const safeMapsDirectionsUrl = sanitizeSafeHref(
    contactConfig.googleMapsUrl,
    TRUSTED_MAPS_LINK_HOSTS
  );

  const shouldUseLeaflet =
    contactConfig.mapProvider === 'leaflet-osm' &&
    Boolean(contactConfig.coordinates) &&
    !fallbackToIframe;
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
      className="scroll-mt-24 pt-10 sm:pt-14 pb-16 sm:pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
    >
      {/* Bölüm Başlığı (60ms staggerChildren: Kicker -> H2 -> Paragraph) */}
      <motion.div variants={headerBlockVariants} className="max-w-2xl mb-10">
        <motion.div
          variants={itemVariants}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold tracking-wide text-[#4F6A1A] mb-2"
        >
          <Icon name="pin-kiraz" size={16} variant="duotone" className="text-[#4F6A1A]" />
          <span>Her Zaman Bekleriz</span>
        </motion.div>
        <motion.h2
          variants={itemVariants}
          className="font-serif-display font-bold text-2xl sm:text-4xl text-[#3E2723] tracking-tight"
          style={{ textWrap: 'balance' }}
        >
          Konum &amp; İletişim
        </motion.h2>
        <motion.p
          variants={itemVariants}
          className="mt-3 text-sm sm:text-base text-[#5D4037] leading-relaxed"
        >
          Sıcak bir çay molası vermek ya da taptaze tatlılarımızdan seçmek için Halkalı
          Merkez&apos;deki kapımız size her zaman açık. Adresi tek dokunuşla kopyalayabilir,
          yol tarifi alabilir veya WhatsApp&apos;tan hemen bize ulaşabilirsiniz.
        </motion.p>
      </motion.div>

      <motion.div
        variants={sectionVariants}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
      >
        {/* Sol: Adres Kartı ve Aksiyon Butonları (60ms staggerChildren) */}
        <motion.div
          variants={cardStaggerVariants}
          className="lg:col-span-5 rounded-[24px] bg-[#FFFDF9] border border-[#3E2723]/10 shadow-warm p-6 sm:p-8 flex flex-col justify-between gap-6"
        >
          <motion.div variants={cardStaggerVariants}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <motion.div
                  variants={itemVariants}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#B23A48] mb-3"
                >
                  <Icon name="pin-kiraz" size={16} variant="duotone" className="text-[#3B2314]" />
                  <span>{contactConfig.branchName}</span>
                </motion.div>

                <motion.h3
                  variants={itemVariants}
                  className="font-serif-display font-bold text-xl sm:text-2xl text-[#3E2723] mb-3"
                >
                  {contactConfig.businessName}
                </motion.h3>
              </div>

              {/* Mod "iframe" veya otomatik yedekte: iğne haritada değil sol kart başlığında rozet olarak görünür */}
              {!shouldUseLeaflet && (
                <div className="shrink-0 -mt-1">
                  <ShopPin
                    mode="badge"
                    storefrontImage={contactConfig.storefrontImage}
                    businessName={contactConfig.businessName}
                    isReady
                    isVisible={isSectionVisible}
                  />
                </div>
              )}
            </div>

            <motion.address
              variants={itemVariants}
              className="not-italic text-sm sm:text-base text-[#5D4037] leading-relaxed bg-[#F3ECE1]/70 rounded-2xl p-4 border border-[#3E2723]/8"
            >
              {contactConfig.addressLine}
            </motion.address>

            {/* Çalışma saatleri yalnızca contactConfig.openingHours tanımlıysa gösterilir */}
            {contactConfig.openingHours && (
              <motion.div
                variants={itemVariants}
                className="mt-4 flex items-center gap-2.5 text-sm text-[#5D4037]"
              >
                <Icon name="clock" size={16} className="text-[#4F6A1A]" />
                <span>Çalışma Saatleri: {contactConfig.openingHours.display}</span>
              </motion.div>
            )}

            {/* Ekran okuyucular için kopyalandı duyurusu */}
            <div aria-live="polite" className="sr-only">
              {copied ? 'Adres panoya kopyalandı.' : ''}
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Adresi Kopyala Butonu */}
              <button
                type="button"
                onClick={handleCopyAddress}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-full bg-[#F3ECE1] text-[#3E2723] text-sm font-semibold hover:bg-[#E7DDD0] active:scale-95 transition-all cursor-pointer"
              >
                {copied ? (
                  <>
                    <Icon name="onay" size={16} variant="duotone" className="text-[#4F6A1A]" />
                    <span className="text-[#4F6A1A]">Kopyalandı!</span>
                  </>
                ) : (
                  <>
                    <Icon name="copy" size={16} />
                    <span>Adresi Kopyala</span>
                  </>
                )}
              </button>

              {/* Yol Tarifi Al Bağlantısı */}
              <a
                href={safeMapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-full bg-[#3E2723] text-[#FFFDF9] text-sm font-semibold hover:bg-[#4E342E] active:scale-[0.96] transition-all text-center"
              >
                <Icon name="navigation" size={16} />
                <span>Yol Tarifi Al</span>
              </a>
            </div>

            {/* WhatsApp İletişim Butonu */}
            <WhatsAppActionButton
              href={contactWhatsAppUrl}
              label="WhatsApp ile İletişime Geçin"
              size="md"
              className="w-full"
            />
          </motion.div>
        </motion.div>

        {/* Sağ: Harita Alanı (leaflet-osm varsayılan, iframe yedek/alternatif mod; sol kartla aynı 24px köşe, kakao kenarlık ve hafif iç gölge) */}
        <motion.div
          ref={mapContainerRef}
          variants={itemVariants}
          className="lg:col-span-7 relative min-h-[320px] sm:min-h-[400px] rounded-[24px] overflow-hidden bg-[#F6EEDC] border border-[#3B2314]/15 shadow-warm flex flex-col justify-between"
        >
          <div
            role="region"
            aria-label={mapAriaLabel}
            className="relative flex-1 min-h-[320px] sm:min-h-[400px] flex flex-col"
          >
            {isMapNearViewport && shouldUseLeaflet && contactConfig.coordinates && (
              <LeafletBranchMap
                coordinates={contactConfig.coordinates}
                businessName={contactConfig.businessName}
                branchName={contactConfig.branchName}
                addressLine={contactConfig.addressLine}
                storefrontImage={contactConfig.storefrontImage}
                whatsappUrl={contactWhatsAppUrl}
                directionsUrl={safeMapsDirectionsUrl}
                isSectionVisible={isSectionVisible}
                ariaLabel={mapAriaLabel}
                onFallbackToIframe={handleLeafletFallback}
              />
            )}

            {isMapNearViewport && shouldRenderIframe && (
              <iframe
                src={safeMapsEmbedUrl}
                title="Gaziantepli Çavuşoğulları Pastaneleri Halkalı Merkez Google Haritalar Konumu"
                aria-label={mapAriaLabel}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                style={{
                  filter: 'sepia(0.18) saturate(0.86) hue-rotate(-6deg) brightness(1.03)',
                }}
                className="w-full h-full min-h-[320px] sm:min-h-[400px] border-0 flex-1"
                allowFullScreen
              />
            )}

            {/* İnce iç gölge çerçevesi (etkileşimi engellemez) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[1050] shadow-[inset_0_2px_10px_rgba(59,35,20,0.08)]"
            />
          </div>

          {/* Alt çubuk: adres + "Google Haritalar'da Aç" */}
          <div className="px-4 py-2.5 bg-[#FFFDF9]/95 border-t border-[#3E2723]/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5D4037]">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="map-pin" size={16} className="text-[#B23A48]" />
              <span>{contactConfig.shortAddressLine}</span>
            </span>
            <a
              href={safeMapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 min-h-[44px] px-1 font-semibold text-[#4F6A1A] hover:underline"
            >
              <span>Google Haritalar&apos;da Aç</span>
              <Icon name="arrow-up-right" size={16} />
            </a>
          </div>
        </motion.div>
      </motion.div>
    </motion.section>
  );
};
