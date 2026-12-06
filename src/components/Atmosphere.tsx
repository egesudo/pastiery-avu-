import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Icon } from './ui/IconRegistry';
import {
  CreamScallopTrim,
  CocoaCaramelDrizzle,
} from './PatisserieFrameAccents';
import { siteConfig } from '../config/site';
import type { ProductCategory } from '../data/products';

interface CounterHotspot {
  id: string;
  label: string;
  ariaLabel: string;
  x: number;
  y: number;
  kategori: ProductCategory;
}

/**
 * İç mekân fotoğrafı (object-[50%_62%], 4:3 kesim) üzerinde net seçilen cam vitrin ve dolap koordinatları.
 */
const HOTSPOTS: CounterHotspot[] = [
  {
    id: 'yas-pasta',
    label: 'Yaş Pastalar',
    ariaLabel: 'Yaş pastalara git',
    x: 24,
    y: 62,
    kategori: 'yas-pasta',
  },
  {
    id: 'sutlu-tatlilar',
    label: 'Sütlü Tatlılar',
    ariaLabel: 'Sütlü tatlılara git',
    x: 42,
    y: 71,
    kategori: 'sutlu-tatlilar',
  },
  {
    id: 'kuru-pasta',
    label: 'Kuru Pastalar',
    ariaLabel: 'Kuru pastalara git',
    x: 72,
    y: 60,
    kategori: 'kuru-pasta',
  },
];

type LightboxItemKind = 'interior' | 'video' | 'exterior';

export const Atmosphere: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);
  const lightboxCloseBtnRef = useRef<HTMLButtonElement>(null);
  const interiorTriggerRef = useRef<HTMLButtonElement>(null);
  const videoLightboxTriggerRef = useRef<HTMLButtonElement>(null);
  const exteriorTriggerRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const userPausedRef = useRef<boolean>(false);
  const [hasRevealed, setHasRevealed] = useState<boolean>(prefersReducedMotion);
  const [isVideo60Visible, setIsVideo60Visible] = useState<boolean>(false);
  const [isTabVisible, setIsTabVisible] = useState<boolean>(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);

  const [videoSrc, setVideoSrc] = useState<string>(
    siteConfig.assets.interiorVideo
  );
  const [videoFailed, setVideoFailed] = useState<boolean>(false);
  const [storefrontSrc, setStorefrontSrc] = useState<string>(
    siteConfig.assets.storefront
  );
  const [storefrontFailed, setStorefrontFailed] = useState<boolean>(false);
  const [interiorImgSrc, setInteriorImgSrc] = useState<string>(
    siteConfig.assets.interiorImage
  );
  const [interiorImgFailed, setInteriorImgFailed] = useState<boolean>(false);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // prefers-reduced-motion dinleyicisi
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = (matches: boolean) => {
      setPrefersReducedMotion(matches);
      if (matches) {
        setHasRevealed(true);
        if (videoRef.current && !videoRef.current.paused) {
          videoRef.current.pause();
          setIsPlaying(false);
        }
      }
    };
    sync(mq.matches);
    const onChange = (e: MediaQueryListEvent) => sync(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Tek seferlik soldan sağa clip-path giriş tetikleyicisi
  useEffect(() => {
    if (hasRevealed || prefersReducedMotion) {
      setHasRevealed(true);
      return;
    }
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setHasRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasRevealed, prefersReducedMotion]);

  // Sekme görünürlüğü (visibilitychange) takibi
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => setIsTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', handleVisibility);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  // Video IntersectionObserver: yalnızca >=%60 görünür olduğunda tetiklenir, <%60 olunca durur
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    videoEl.defaultMuted = true;

    if (typeof IntersectionObserver === 'undefined') {
      setIsVideo60Visible(false);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const meets60 = entry.isIntersecting && entry.intersectionRatio >= 0.6;
        if (!meets60) {
          userPausedRef.current = false;
        }
        setIsVideo60Visible(meets60);
      },
      { threshold: [0, 0.6] }
    );

    observer.observe(videoEl);
    return () => observer.disconnect();
  }, [videoSrc, videoFailed]);

  // Birleşik otomatik oynatma / duraklatma denetleyicisi
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || videoFailed) return;

    videoEl.defaultMuted = true;
    const shouldAutoPlay =
      isVideo60Visible &&
      isTabVisible &&
      lightboxIndex === null &&
      !prefersReducedMotion &&
      !userPausedRef.current;

    if (shouldAutoPlay) {
      videoEl
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else if (!videoEl.paused) {
      videoEl.pause();
      setIsPlaying(false);
    }
  }, [
    isVideo60Visible,
    isTabVisible,
    lightboxIndex,
    prefersReducedMotion,
    videoFailed,
  ]);

  const handleVideoError = useCallback(() => {
    if (
      videoSrc === siteConfig.assets.interiorVideo &&
      siteConfig.assets.interiorVideoFallback
    ) {
      setVideoSrc(siteConfig.assets.interiorVideoFallback);
    } else {
      setVideoFailed(true);
      setIsPlaying(false);
    }
  }, [videoSrc]);

  const handleStorefrontError = useCallback(() => {
    if (
      storefrontSrc === siteConfig.assets.storefront &&
      siteConfig.assets.storefrontFallback
    ) {
      setStorefrontSrc(siteConfig.assets.storefrontFallback);
    } else {
      setStorefrontFailed(true);
    }
  }, [storefrontSrc]);

  const handleInteriorImgError = useCallback(() => {
    if (
      interiorImgSrc === siteConfig.assets.interiorImage &&
      siteConfig.assets.interiorImageFallback
    ) {
      setInteriorImgSrc(siteConfig.assets.interiorImageFallback);
    } else {
      setInteriorImgFailed(true);
    }
  }, [interiorImgSrc]);

  const togglePlay = useCallback(() => {
    const videoEl = videoRef.current;
    if (!videoEl || videoFailed) return;
    if (videoEl.paused) {
      userPausedRef.current = false;
      videoEl
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      userPausedRef.current = true;
      videoEl.pause();
      setIsPlaying(false);
    }
  }, [videoFailed]);

  const toggleMute = useCallback(() => {
    const videoEl = videoRef.current;
    const nextMuted = !isMuted;
    if (videoEl) {
      videoEl.muted = nextMuted;
    }
    setIsMuted(nextMuted);
  }, [isMuted]);

  // Tezgâh noktası tıklaması: Katalog bölümüne yumuşak kaydır ve ilgili sekmeyi aç
  const handleHotspotNavigate = useCallback(
    (category: ProductCategory) => {
      window.dispatchEvent(
        new CustomEvent('select-catalog-category', { detail: category })
      );
      const catalogEl = document.getElementById('lezzetlerimiz');
      if (catalogEl) {
        catalogEl.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    },
    [prefersReducedMotion]
  );

  // Işık Kutusu (Lightbox) aç / kapat / gezinme
  const openLightbox = useCallback(
    (kind: LightboxItemKind, triggerEl: HTMLElement | null) => {
      lastTriggerRef.current = triggerEl;
      const idx = kind === 'interior' ? 0 : kind === 'video' ? 1 : 2;
      setLightboxIndex(idx);
    },
    []
  );

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
    const trigger = lastTriggerRef.current;
    window.requestAnimationFrame(() => {
      trigger?.focus({ preventScroll: true });
    });
  }, []);

  const stepLightbox = useCallback((dir: -1 | 1) => {
    setLightboxIndex((prev) => (prev === null ? 0 : (prev + dir + 3) % 3));
  }, []);

  // Lightbox açıkken sayfa kaydırma kilidi, Escape, Ok tuşları ve Odak Tuzağı (Focus Trap)
  useEffect(() => {
    if (lightboxIndex === null) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      lightboxCloseBtnRef.current?.focus({ preventScroll: true });
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepLightbox(1);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepLightbox(-1);
        return;
      }
      if (e.key === 'Tab' && lightboxRef.current) {
        const focusables = Array.from(
          lightboxRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const firstEl = focusables[0];
        const lastEl = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (
            document.activeElement === firstEl ||
            !lightboxRef.current.contains(document.activeElement)
          ) {
            e.preventDefault();
            lastEl.focus();
          }
        } else if (
          document.activeElement === lastEl ||
          !lightboxRef.current.contains(document.activeElement)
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
  }, [lightboxIndex, closeLightbox, stepLightbox]);

  const lightboxSlides = [
    {
      kind: 'interior' as const,
      caption: 'İç mekân · Tezgâhımız',
      alt: 'Gaziantepli Çavuşoğulları Pastaneleri iç mekân pasta ve tatlı tezgâhı',
      src: interiorImgSrc,
      failed: interiorImgFailed,
    },
    {
      kind: 'video' as const,
      caption: 'İçeriden bir bakış',
      alt: 'Gaziantepli Çavuşoğulları Pastaneleri mağaza içi vitrin videosu',
      src: videoSrc,
      poster: interiorImgSrc,
      failed: videoFailed,
    },
    {
      kind: 'exterior' as const,
      caption: 'Dış mekân · Karadut Sokağı No:14',
      alt: 'Gaziantepli Çavuşoğulları Pastaneleri dış cephe, Karadut Sokağı',
      src: storefrontSrc,
      failed: storefrontFailed,
    },
  ];

  const activeSlide =
    lightboxIndex !== null ? lightboxSlides[lightboxIndex] : null;

  return (
    <section
      ref={sectionRef}
      id="atmosfer"
      className="scroll-mt-24 bg-[#F4EDE2] pt-10 sm:pt-14 pb-14 sm:pb-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Bölüm Üst Başlığı */}
        <div id="hakkimizda" className="scroll-mt-24 max-w-2xl mb-7 sm:mb-9">
          <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold tracking-wide text-[#4F6A1A] mb-2">
            <Icon name="store" size={16} className="text-[#4F6A1A]" />
            <span>Halkalı Merkez&apos;deki Sıcak Köşeniz</span>
          </div>
          <h2 className="font-serif-display font-bold text-2xl sm:text-4xl text-[#3E2723] tracking-tight text-balance">
            Sıcak Yuva, Taze Tezgâh
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#5D4037] leading-relaxed">
            Kapımızdan adım attığınızda içinizi ısıtan fırın kokusu ve günlük
            taze tezgâhımızla kendinizi evinizde hissedin. Halkalı Merkez, Karadut
            Sokağı No:14&apos;teki dükkânımızda kapımız size her zaman açık.
          </p>
        </div>

        {/* Pastane Vitrini Yerleşimi:
            - Masaüstü (>=1024px): Geniş merkez video arka planı, sol ve sağ kenarlarına hafifçe taşan dış/iç mekân çerçeveleri
            - Tablet (768–1023px): Üstte tam genişlik video, altta yan yana dış ve iç mekân fotoğrafları
            - Mobil (<768px): Tek sütun (video -> iç mekân -> dış mekân) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[minmax(0,1.05fr)_52px_minmax(0,2.35fr)_52px_minmax(0,1.25fr)] gap-5 md:gap-4 lg:gap-0 items-start">
          {/* 1) Sol Çerçeve: Dış Mekân Fotoğrafı (CSS kaydırmaya bağlı yavaş yakınlaşma 1.00 -> 1.06) */}
          <figure className="order-3 md:order-2 md:col-span-1 lg:order-none lg:col-start-1 lg:col-end-3 lg:row-start-1 lg:self-end lg:z-20 flex flex-col">
            <div
              className={`atmosfer-reveal ${
                hasRevealed ? 'is-revealed' : ''
              } atmosfer-bento-card atmosfer-side-card relative aspect-[4/3] w-full rounded-[20px] overflow-hidden border border-[#FFF8EC]/90 ring-1 ring-[#3E2723]/12 bg-[#F3ECE1]`}
            >
              <CreamScallopTrim variant="side" />
              <CocoaCaramelDrizzle corner="top-left" size="side" />

              <button
                ref={exteriorTriggerRef}
                type="button"
                onClick={() =>
                  openLightbox('exterior', exteriorTriggerRef.current)
                }
                aria-label="Dış mekân fotoğrafını büyük görünümde aç"
                className="block w-full h-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-[-3px]"
              >
                {!storefrontFailed ? (
                  <img
                    src={storefrontSrc}
                    alt="Gaziantepli Çavuşoğulları Pastaneleri dış cephe, Karadut Sokağı"
                    width={640}
                    height={480}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={handleStorefrontError}
                    className="w-full h-full object-cover object-center atmosfer-exterior-scroll-zoom"
                  />
                ) : (
                  <span className="flex w-full h-full items-center justify-center p-4 text-center text-xs text-[#5D4037]">
                    Halkalı Merkez, Karadut Sokağı No:14
                  </span>
                )}
              </button>
            </div>
            <figcaption className="mt-2 text-xs sm:text-sm font-medium text-[#5D4037]">
              Dış mekân · Karadut Sokağı No:14
            </figcaption>
          </figure>

          {/* 2) Merkez Arka Plan Vitrini: İç Mekân Videosu (16:9, >=%60 görünürlükte sessiz otomatik oynatma) */}
          <figure className="order-1 md:order-1 md:col-span-2 lg:order-none lg:col-start-2 lg:col-end-5 lg:row-start-1 lg:self-start lg:pb-11 lg:z-10 flex flex-col">
            <div
              className={`atmosfer-reveal ${
                hasRevealed ? 'is-revealed' : ''
              } atmosfer-bento-card relative aspect-video w-full rounded-[20px] overflow-hidden border border-[#3E2723]/14 bg-[#24130B] shadow-warm-lg`}
            >
              <CreamScallopTrim variant="center" />
              <CocoaCaramelDrizzle corner="top-left" size="center" />
              <CocoaCaramelDrizzle corner="top-right" size="center" />

              {!videoFailed ? (
                <video
                  ref={videoRef}
                  src={videoSrc}
                  poster={interiorImgSrc}
                  muted={isMuted}
                  loop
                  playsInline
                  preload="metadata"
                  onClick={() =>
                    openLightbox('video', videoLightboxTriggerRef.current)
                  }
                  onError={handleVideoError}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  aria-label="Gaziantepli Çavuşoğulları Pastaneleri mağaza içi vitrin videosu"
                  className="w-full h-full object-cover cursor-zoom-in"
                />
              ) : (
                <img
                  src={interiorImgSrc}
                  alt="Gaziantepli Çavuşoğulları Pastaneleri iç mekân tezgâh görünümü"
                  width={960}
                  height={540}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onClick={() =>
                    openLightbox('video', videoLightboxTriggerRef.current)
                  }
                  className="w-full h-full object-cover object-[50%_62%] cursor-zoom-in"
                />
              )}

              {/* Alt merkez kontroller için ölçülü kontrast perdesi */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#24130B]/65 via-[#24130B]/20 to-transparent"
              />

              {/* Reduced-motion veya duraklatılmış durumda küçük oynat düğmesi */}
              {!videoFailed && (!isPlaying || prefersReducedMotion) && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePlay();
                  }}
                  aria-label={isPlaying ? 'Videoyu duraklat' : 'Videoyu oynat'}
                  className="absolute inset-0 m-auto z-20 w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#FFFDF9]/95 text-[#3E2723] shadow-sm flex items-center justify-center hover:bg-white transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 cursor-pointer"
                >
                  <Icon
                    name={isPlaying ? 'pause' : 'play'}
                    size={16}
                    className={isPlaying ? '' : 'ml-0.5'}
                  />
                </button>
              )}

              {/* Alt Orta Kontroller (yan çerçevelerle çakışmayan engelsiz alan): Sesi Aç/Kapat + Işık Kutusu */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
                {!videoFailed && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleMute();
                    }}
                    aria-pressed={!isMuted}
                    aria-label={
                      isMuted ? 'Video sesini aç' : 'Video sesini kapat'
                    }
                    className="inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#24130B]/85 text-[#FFF8EC] border border-[#FFF8EC]/20 hover:bg-[#24130B] transition-colors focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 cursor-pointer"
                  >
                    <Icon
                      name={isMuted ? 'volume-off' : 'volume-on'}
                      size={16}
                    />
                  </button>
                )}

                <button
                  ref={videoLightboxTriggerRef}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openLightbox('video', videoLightboxTriggerRef.current);
                  }}
                  aria-label="Videoyu büyük pencerede aç"
                  className="inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#24130B]/85 text-[#FFF8EC] border border-[#FFF8EC]/20 hover:bg-[#24130B] transition-colors focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 cursor-pointer"
                >
                  <Icon name="maximize" size={16} />
                </button>
              </div>
            </div>
            <figcaption className="mt-2 text-xs sm:text-sm font-medium text-[#5D4037] lg:text-center">
              İçeriden bir bakış
            </figcaption>
          </figure>

          {/* 3) Sağ Çerçeve: İç Mekân Fotoğrafı (4:3, kalibre edilmiş tezgâh noktalarıyla) */}
          <figure className="order-2 md:order-3 md:col-span-1 lg:order-none lg:col-start-4 lg:col-end-6 lg:row-start-1 lg:self-end lg:z-20 flex flex-col">
            <div
              className={`atmosfer-reveal ${
                hasRevealed ? 'is-revealed' : ''
              } atmosfer-bento-card atmosfer-side-card relative aspect-[4/3] w-full rounded-[20px] overflow-hidden border border-[#FFF8EC]/90 ring-1 ring-[#3E2723]/12 bg-[#F3ECE1]`}
            >
              <CreamScallopTrim variant="side" />
              <CocoaCaramelDrizzle corner="top-right" size="side" />

              <button
                ref={interiorTriggerRef}
                type="button"
                onClick={() =>
                  openLightbox('interior', interiorTriggerRef.current)
                }
                aria-label="İç mekân tezgâh fotoğrafını büyük görünümde aç"
                className="block w-full h-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-[-3px]"
              >
                {!interiorImgFailed ? (
                  <img
                    src={interiorImgSrc}
                    alt="Gaziantepli Çavuşoğulları Pastaneleri iç mekân pasta ve sütlü tatlı tezgâhı"
                    width={900}
                    height={675}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={handleInteriorImgError}
                    className="w-full h-full object-cover object-[50%_62%]"
                  />
                ) : (
                  <span className="flex w-full h-full items-center justify-center p-6 text-center text-sm text-[#5D4037]">
                    İç mekân tezgâhımız · Halkalı Merkez
                  </span>
                )}
              </button>

              {/* Tezgâh Noktaları (44x44px tıklanabilir alan, en fazla 2 nabız tekrarı, Türkçe aria-label) */}
              {!interiorImgFailed &&
                HOTSPOTS.map((spot) => {
                  const isActiveTip = activeHotspotId === spot.id;
                  return (
                    <div
                      key={spot.id}
                      style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                      className="absolute z-30 -translate-x-1/2 -translate-y-1/2"
                    >
                      <button
                        type="button"
                        onClick={() => handleHotspotNavigate(spot.kategori)}
                        onPointerEnter={() => setActiveHotspotId(spot.id)}
                        onPointerLeave={() =>
                          setActiveHotspotId((curr) =>
                            curr === spot.id ? null : curr
                          )
                        }
                        onFocus={() => setActiveHotspotId(spot.id)}
                        onBlur={() =>
                          setActiveHotspotId((curr) =>
                            curr === spot.id ? null : curr
                          )
                        }
                        aria-label={spot.ariaLabel}
                        className="group/spot relative flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2"
                      >
                        {hasRevealed && !prefersReducedMotion && (
                          <span
                            aria-hidden="true"
                            className="atmosfer-hotspot-ring pointer-events-none absolute w-5 h-5 rounded-full bg-[#FFF8EC]/85"
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className="relative w-3.5 h-3.5 rounded-full bg-[#FFFDF9] border-2 border-[#3E2723] shadow-[0_2px_8px_rgba(36,19,11,0.45)] transition-transform duration-200 group-hover/spot:scale-125 group-focus-visible/spot:scale-125 motion-reduce:transition-none"
                        />
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute bottom-full mb-1.5 px-2.5 py-1 rounded-lg bg-[#24130B]/92 text-[#FFF8EC] text-xs font-semibold whitespace-nowrap shadow-sm transition-[opacity,transform] duration-200 motion-reduce:transition-none ${
                            isActiveTip
                              ? 'opacity-100 translate-y-0'
                              : 'opacity-0 translate-y-1 group-hover/spot:opacity-100 group-hover/spot:translate-y-0 group-focus-visible/spot:opacity-100 group-focus-visible/spot:translate-y-0'
                          }`}
                        >
                          {spot.label}
                        </span>
                      </button>
                    </div>
                  );
                })}
            </div>
            <figcaption className="mt-2 text-xs sm:text-sm font-medium text-[#5D4037] lg:text-right">
              İç mekân · Tezgâhımız
            </figcaption>
          </figure>
        </div>

        {/* Bölüm Altı Yönlendirme Butonları (mevcut metinler ve hedefler korunur) */}
        <div className="mt-7 sm:mt-8 flex flex-wrap items-center gap-3">
          <a
            href="#lezzetlerimiz"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#4F6A1A] text-white text-xs sm:text-sm font-semibold shadow-xs hover:bg-[#415815] active:scale-[0.97] transition-[background-color,transform] duration-200 focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 whitespace-nowrap shrink-0"
          >
            <Icon
              name="yas-pasta"
              size={16}
              variant="duotone"
              style={{ ['--icon-accent' as string]: 'var(--icon-vanilya)' }}
            />
            <span>Lezzetlere Göz Atın</span>
            <Icon name="arrow-down-right" size={16} />
          </a>

          <a
            href="#iletisim"
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-full bg-[#FFFDF9] border border-[#3E2723]/14 text-[#3B2314] text-xs sm:text-sm font-semibold hover:bg-[#F3ECE1] active:scale-[0.97] transition-[background-color,transform] duration-200 focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 whitespace-nowrap shrink-0"
          >
            <Icon name="pin-kiraz" size={16} variant="duotone" />
            <span>Bize Ulaşın</span>
          </a>
        </div>
      </div>

      {/* Sıfır Dış Bağımlılıklı Erişilebilir Işık Kutusu (Lightbox) */}
      {activeSlide && (
        <div
          className="fixed inset-0 z-[1300] bg-[#24130B]/88 flex items-center justify-center p-4 sm:p-8"
          role="presentation"
          onClick={closeLightbox}
        >
          <div
            ref={lightboxRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mekân galerisi büyük görünüm"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
            }}
            onTouchEnd={(e) => {
              const start = touchStartRef.current;
              const end = e.changedTouches[0];
              touchStartRef.current = null;
              if (!start || !end) return;
              const dx = end.clientX - start.x;
              const dy = end.clientY - start.y;
              if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
                stepLightbox(dx < 0 ? 1 : -1);
              }
            }}
            className="relative w-full max-w-4xl flex flex-col items-center gap-3"
          >
            {/* Üst Bar: Sayaç + Kapat */}
            <div className="w-full flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#FFF8EC]">
                {activeSlide.caption}
              </p>

              <button
                ref={lightboxCloseBtnRef}
                type="button"
                onClick={closeLightbox}
                aria-label="Büyük görünümü kapat"
                className="inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#FFFDF9] text-[#3E2723] hover:bg-[#F3ECE1] transition-colors focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Orta Medya Çerçevesi */}
            <div className="relative w-full max-h-[75vh] aspect-[4/3] sm:aspect-video rounded-[20px] overflow-hidden bg-[#24130B] border border-[#FFF8EC]/18">
              {activeSlide.kind === 'video' && !activeSlide.failed ? (
                <video
                  src={activeSlide.src}
                  poster={activeSlide.poster}
                  controls
                  autoPlay={!prefersReducedMotion}
                  muted={isMuted}
                  loop
                  playsInline
                  aria-label={activeSlide.alt}
                  className="w-full h-full object-contain bg-[#24130B]"
                />
              ) : !activeSlide.failed ? (
                <img
                  src={activeSlide.kind === 'video' ? interiorImgSrc : activeSlide.src}
                  alt={activeSlide.alt}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain bg-[#24130B]"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-6 text-center text-sm text-[#FFF8EC]">
                  {activeSlide.caption}
                </div>
              )}
            </div>

            {/* Alt Önceki / Sonraki Düğmeleri */}
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => stepLightbox(-1)}
                aria-label="Önceki medya"
                className="inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#FFFDF9] text-[#3E2723] hover:bg-[#F3ECE1] transition-colors focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <span className="text-xs font-medium text-[#FFF8EC] tabular-nums px-2">
                {(lightboxIndex ?? 0) + 1} / {lightboxSlides.length}
              </span>

              <button
                type="button"
                onClick={() => stepLightbox(1)}
                aria-label="Sonraki medya"
                className="inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#FFFDF9] text-[#3E2723] hover:bg-[#F3ECE1] transition-colors focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
