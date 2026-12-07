import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Icon } from './ui/IconRegistry';
import {
  AtmosphereDiagonalSketches,
  ChocolateDripTrim,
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
 * İç mekân tezgâh fotoğrafı (object-[50%_62%], 4:3 kesim) üzerinde vitrin bölüm koordinatları.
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

type LightboxItemKind = 'exterior' | 'artisan' | 'interior';
type CenterStage = 'video-idle' | 'video-playing' | 'photo-focused';

export const Atmosphere: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const triptychRef = useRef<HTMLDivElement>(null);
  const inlineVideoRef = useRef<HTMLVideoElement>(null);
  const hasAutoPlayedOnceRef = useRef<boolean>(false);

  const lightboxRef = useRef<HTMLDivElement>(null);
  const lightboxCloseBtnRef = useRef<HTMLButtonElement>(null);
  const exteriorTriggerRef = useRef<HTMLButtonElement>(null);
  const artisanTriggerRef = useRef<HTMLButtonElement>(null);
  const interiorTriggerRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [hasRevealed, setHasRevealed] = useState<boolean>(prefersReducedMotion);
  const [centerStage, setCenterStage] = useState<CenterStage>(
    prefersReducedMotion ? 'photo-focused' : 'video-idle'
  );
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);

  const [videoSrc, setVideoSrc] = useState<string>(
    siteConfig.assets.interiorVideo
  );
  const [videoFailed, setVideoFailed] = useState<boolean>(false);

  const [storefrontSrc, setStorefrontSrc] = useState<string>(
    siteConfig.assets.storefront
  );
  const [storefrontFailed, setStorefrontFailed] = useState<boolean>(false);
  const [artisanFailed, setArtisanFailed] = useState<boolean>(false);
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
        setCenterStage('photo-focused');
        inlineVideoRef.current?.pause();
      }
    };
    sync(mq.matches);
    const onChange = (e: MediaQueryListEvent) => sync(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Bölüm görünürlüğünde giriş animasyonu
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
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasRevealed, prefersReducedMotion]);

  // Bölüm görünüme girince merkez videoyu tam 1 kez otomatik oynat, biter bitmez 3'lü fotoğrafa geç
  useEffect(() => {
    if (prefersReducedMotion || videoFailed) {
      setCenterStage('photo-focused');
      return;
    }

    const galleryEl = triptychRef.current;
    if (!galleryEl || typeof IntersectionObserver === 'undefined') {
      setCenterStage('photo-focused');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.some((entry) => entry.isIntersecting);
        if (!isVisible || hasAutoPlayedOnceRef.current) return;

        hasAutoPlayedOnceRef.current = true;
        observer.disconnect();

        const videoEl = inlineVideoRef.current;
        if (!videoEl) {
          setCenterStage('photo-focused');
          return;
        }

        videoEl.muted = true;
        videoEl.defaultMuted = true;
        const playPromise = videoEl.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              setCenterStage('video-playing');
            })
            .catch(() => {
              setCenterStage('photo-focused');
            });
        } else {
          setCenterStage('video-playing');
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(galleryEl);
    return () => observer.disconnect();
  }, [prefersReducedMotion, videoFailed]);

  const handleVideoError = useCallback(() => {
    if (
      videoSrc === siteConfig.assets.interiorVideo &&
      siteConfig.assets.interiorVideoFallback
    ) {
      setVideoSrc(siteConfig.assets.interiorVideoFallback);
    } else {
      setVideoFailed(true);
      setCenterStage('photo-focused');
    }
  }, [videoSrc]);

  const handleVideoEnded = useCallback(() => {
    setCenterStage('photo-focused');
  }, []);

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

  // 3 Fotoğraflı Sade Işık Kutusu (Lightbox)
  const openLightbox = useCallback(
    (kind: LightboxItemKind, triggerEl: HTMLElement | null) => {
      lastTriggerRef.current = triggerEl;
      const idx = kind === 'exterior' ? 0 : kind === 'artisan' ? 1 : 2;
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

  // Lightbox açıkken sayfa kaydırma kilidi, Escape, Ok tuşları ve Odak Tuzağı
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

  const isPhotoFocused = centerStage === 'photo-focused';

  const lightboxSlides = [
    {
      kind: 'exterior' as const,
      alt: 'Gaziantepli Çavuşoğulları Pastaneleri dış cephe görünümü, Halkalı Merkez',
      src: storefrontSrc,
      failed: storefrontFailed,
    },
    {
      kind: 'artisan' as const,
      alt: 'Gaziantepli Mehmet Mustafa Çavuşoğulları ustası ve özenle hazırlanan baklava kutuları',
      src: siteConfig.assets.artisanShowcase,
      failed: artisanFailed,
    },
    {
      kind: 'interior' as const,
      alt: 'Gaziantepli Çavuşoğulları Pastaneleri pasta ve sütlü tatlı tezgâhı',
      src: interiorImgSrc,
      failed: interiorImgFailed,
    },
  ];

  const activeSlide =
    lightboxIndex !== null ? lightboxSlides[lightboxIndex] : null;

  return (
    <section
      ref={sectionRef}
      id="atmosfer"
      className="font-editorial-sans atmosfer-pistachio-canvas relative overflow-hidden scroll-mt-24 pt-12 sm:pt-16 pb-20 sm:pb-24"
    >
      <AtmosphereDiagonalSketches isRevealed={hasRevealed} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Bölüm Üst Başlığı */}
        <div
          id="hakkimizda"
          className="scroll-mt-24 max-w-2xl mb-8 sm:mb-12"
        >
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold tracking-wide text-[#493126] mb-2">
            <Icon name="store" size={16} className="text-[#556B2F] shrink-0" />
            <span>Halkalı Merkez&apos;deki Sıcak Köşeniz</span>
            <span
              aria-hidden="true"
              className="w-5 h-[1.5px] rounded-full bg-[#B87553]"
            />
          </div>
          <h2 className="font-editorial-serif font-bold text-3xl sm:text-[42px] leading-[1.12] text-[#493126] tracking-tight text-balance">
            Sıcak Yuva, Taze Tezgâh
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#5A4B3E] leading-relaxed">
            Kapımızdan adım attığınızda içinizi ısıtan fırın kokusu, özenli
            ikram kutularımız ve günlük taze tezgâhımızla kendinizi evinizde
            hissedin.
          </p>
        </div>

        {/* Simetrik Basamaklı 3'lü Vitrin Kompozisyonu (Gereksiz Metinsiz · Çikolata Damlalı Çerçeve):
            - Sol (4:3, dikey ortalı): Dış cephe
            - Orta (3:4 odak): Tek seferlik otomatik video -> çapraz geçişle yeni dikey fotoğraf
            - Sağ (4:3, dikey ortalı): Tezgâh (+ tıklanabilir kategori noktaları) */}
        <div
          ref={triptychRef}
          className={`atmosfer-triptych grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.16fr)_minmax(0,1fr)] gap-5 sm:gap-6 lg:gap-8 items-center ${
            isPhotoFocused ? 'is-gallery-focused' : 'is-gallery-resting'
          }`}
        >
          {/* 1) Sol Paralel Kart (4:3): Dış Cephe */}
          <div
            className={`order-2 md:order-2 lg:order-none bg-[#FFF9EF] border border-[#D9C5A5] rounded-[20px] p-2.5 sm:p-3 shadow-[0_12px_28px_-14px_rgba(59,35,20,0.16)] atmosfer-reveal ${
              hasRevealed ? 'is-revealed' : ''
            } atmosfer-editorial-card ${
              isPhotoFocused ? 'opacity-100' : 'opacity-80'
            } transition-opacity duration-500`}
          >
            <div className="relative aspect-[4/3] w-full rounded-[14px] overflow-hidden border border-[#D9C5A5]/70 bg-[#EFE4D2]">
              <ChocolateDripTrim
                variant="side"
                isRevealed={hasRevealed}
                delayMs={140}
              />

              <button
                ref={exteriorTriggerRef}
                type="button"
                onClick={() =>
                  openLightbox('exterior', exteriorTriggerRef.current)
                }
                aria-label="Halkalı Merkez mağaza dış cephe fotoğrafını büyüt"
                className="block w-full h-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-[#627638] focus-visible:outline-offset-[-3px]"
              >
                {!storefrontFailed ? (
                  <img
                    src={storefrontSrc}
                    alt="Gaziantepli Çavuşoğulları Pastaneleri dış cephe, Halkalı Merkez"
                    width={640}
                    height={480}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={handleStorefrontError}
                    className="w-full h-full object-cover object-center atmosfer-editorial-media"
                  />
                ) : (
                  <span className="flex w-full h-full items-center justify-center p-4 text-center text-xs text-[#78685B]">
                    Gaziantepli Çavuşoğulları Pastaneleri
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* 2) Orta Odak Kartı (3:4): Otomatik 1x Video -> Çapraz Geçişle Dikey Mağaza Fotoğrafı */}
          <div
            className={`order-1 md:order-1 md:col-span-2 md:max-w-md md:mx-auto md:w-full lg:order-none lg:col-span-1 lg:max-w-none bg-[#FFF9EF] border rounded-[20px] p-2.5 sm:p-3 transition-[border-color,box-shadow,transform] duration-500 ${
              isPhotoFocused
                ? 'border-[#C7AD84] shadow-[0_20px_42px_-16px_rgba(59,35,20,0.22)]'
                : 'border-[#D9C5A5] shadow-[0_14px_32px_-16px_rgba(59,35,20,0.18)]'
            } atmosfer-reveal ${
              hasRevealed ? 'is-revealed' : ''
            } atmosfer-editorial-card`}
          >
            <div className="relative aspect-[3/4] w-full rounded-[14px] overflow-hidden border border-[#D9C5A5]/75 bg-[#3B2314]">
              <ChocolateDripTrim
                variant="center"
                isRevealed={hasRevealed}
                delayMs={0}
              />

              {/* Katman A: Tek seferlik otomatik oynayan iç mekân videosu */}
              {!videoFailed && !prefersReducedMotion && (
                <video
                  ref={inlineVideoRef}
                  src={videoSrc}
                  muted
                  playsInline
                  preload="metadata"
                  onEnded={handleVideoEnded}
                  onError={handleVideoError}
                  aria-hidden={isPhotoFocused}
                  className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-500 ease-out ${
                    isPhotoFocused
                      ? 'opacity-0 scale-[1.015] pointer-events-none'
                      : 'opacity-100 scale-100'
                  }`}
                />
              )}

              {/* Katman B: Yeni eklenen dikey mağaza & usta fotoğrafı (video bittiğinde çapraz geçişle odaklanır) */}
              <button
                ref={artisanTriggerRef}
                type="button"
                onClick={() =>
                  openLightbox('artisan', artisanTriggerRef.current)
                }
                aria-label="Gaziantepli Mehmet Mustafa Çavuşoğulları mağaza fotoğrafını büyüt"
                tabIndex={isPhotoFocused ? 0 : -1}
                className={`block w-full h-full cursor-zoom-in transition-all duration-500 ease-out focus-visible:outline-2 focus-visible:outline-[#627638] focus-visible:outline-offset-[-3px] ${
                  isPhotoFocused
                    ? 'opacity-100 scale-100 pointer-events-auto'
                    : 'opacity-0 scale-[1.02] pointer-events-none'
                }`}
              >
                {!artisanFailed ? (
                  <img
                    src={siteConfig.assets.artisanShowcase}
                    alt="Gaziantepli Mehmet Mustafa Çavuşoğulları ustası ve özenle hazırlanan baklava kutuları"
                    width={900}
                    height={1200}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setArtisanFailed(true)}
                    className="w-full h-full object-cover object-[50%_14%] atmosfer-editorial-media"
                  />
                ) : (
                  <span className="flex w-full h-full items-center justify-center p-6 text-center text-sm text-[#FFF9EF]">
                    Gaziantepli Çavuşoğulları Pastaneleri
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* 3) Sağ Paralel Kart (4:3): Tezgâh (+ Tıklanabilir Kategori Noktaları) */}
          <div
            className={`order-3 md:order-3 lg:order-none bg-[#FFF9EF] border border-[#D9C5A5] rounded-[20px] p-2.5 sm:p-3 shadow-[0_12px_28px_-14px_rgba(59,35,20,0.16)] atmosfer-reveal ${
              hasRevealed ? 'is-revealed' : ''
            } atmosfer-editorial-card ${
              isPhotoFocused ? 'opacity-100' : 'opacity-80'
            } transition-opacity duration-500`}
          >
            <div className="relative aspect-[4/3] w-full rounded-[14px] overflow-hidden border border-[#D9C5A5]/70 bg-[#EFE4D2]">
              <ChocolateDripTrim
                variant="side"
                isRevealed={hasRevealed}
                delayMs={220}
              />

              <button
                ref={interiorTriggerRef}
                type="button"
                onClick={() =>
                  openLightbox('interior', interiorTriggerRef.current)
                }
                aria-label="Pastane içi tatlı ve pasta tezgâhı fotoğrafını büyüt"
                className="block w-full h-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-[#627638] focus-visible:outline-offset-[-3px]"
              >
                {!interiorImgFailed ? (
                  <img
                    src={interiorImgSrc}
                    alt="Gaziantepli Çavuşoğulları Pastaneleri pasta ve sütlü tatlı tezgâhı"
                    width={900}
                    height={675}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={handleInteriorImgError}
                    className="w-full h-full object-cover object-[50%_62%] atmosfer-editorial-media"
                  />
                ) : (
                  <span className="flex w-full h-full items-center justify-center p-6 text-center text-sm text-[#78685B]">
                    Gaziantepli Çavuşoğulları Pastaneleri
                  </span>
                )}
              </button>

              {/* Etkileşimli Tezgâh Kategori Noktaları */}
              {!interiorImgFailed &&
                HOTSPOTS.map((spot) => {
                  const isActiveTip = activeHotspotId === spot.id;
                  return (
                    <div
                      key={spot.id}
                      style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                      className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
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
                        className="group/spot relative flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[#627638] focus-visible:outline-offset-2"
                      >
                        {hasRevealed && !prefersReducedMotion && (
                          <span
                            aria-hidden="true"
                            className="atmosfer-hotspot-ring pointer-events-none absolute w-5 h-5 rounded-full bg-[#FFF9EF]/85"
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className="relative w-3.5 h-3.5 rounded-full bg-[#FFF9EF] border-2 border-[#627638] shadow-[0_2px_8px_rgba(73,49,38,0.45)] transition-transform duration-300 group-hover/spot:scale-125 group-hover/spot:border-[#B87553] group-focus-visible/spot:scale-125 motion-reduce:transition-none"
                        />
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute bottom-full mb-1.5 px-2.5 py-1 rounded-lg bg-[#493126]/95 text-[#FFF9EF] text-xs font-bold whitespace-nowrap shadow-sm transition-[opacity,transform] duration-300 motion-reduce:transition-none ${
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
          </div>
        </div>

        {/* Bölüm Altı Yönlendirme Butonları */}
        <div className="mt-9 sm:mt-11 flex flex-wrap items-center justify-center lg:justify-start gap-3.5">
          <a
            href="#lezzetlerimiz"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-[12px] bg-[#627638] text-[#FFF9EF] text-xs sm:text-sm font-bold shadow-[0_6px_16px_-6px_rgba(73,49,38,0.28)] hover:bg-[#52642D] active:scale-[0.97] transition-[background-color,transform] duration-300 focus-visible:outline-2 focus-visible:outline-[#627638] focus-visible:outline-offset-2 whitespace-nowrap shrink-0"
          >
            <Icon
              name="yas-pasta"
              size={16}
              variant="duotone"
              style={{ ['--icon-accent' as string]: '#FFF9EF' }}
            />
            <span>Lezzetlere Göz Atın</span>
            <Icon name="arrow-down-right" size={16} />
          </a>

          <a
            href="#iletisim"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-[12px] bg-[#FFF9EF] border border-[#D9C5A5] text-[#493126] text-xs sm:text-sm font-bold hover:bg-[#DCE2D0]/65 hover:border-[#627638]/40 active:scale-[0.97] transition-[background-color,border-color,transform] duration-300 focus-visible:outline-2 focus-visible:outline-[#627638] focus-visible:outline-offset-2 whitespace-nowrap shrink-0"
          >
            <Icon name="map-pin" size={16} className="text-[#627638]" />
            <span>Bize Ulaşın</span>
          </a>
        </div>
      </div>

      {/* Erişilebilir 3 Fotoğraflı Sade Işık Kutusu (Modal / Lightbox) */}
      {activeSlide && (
        <div
          className="font-editorial-sans fixed inset-0 z-[1300] bg-[#493126]/88 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-8"
          role="presentation"
          onClick={closeLightbox}
        >
          <div
            ref={lightboxRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mağaza görseli büyük görünüm"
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
            className="relative w-full max-w-4xl flex flex-col items-center gap-3.5"
          >
            {/* Üst Sağ Kapat Düğmesi */}
            <div className="w-full flex items-center justify-end">
              <button
                ref={lightboxCloseBtnRef}
                type="button"
                onClick={closeLightbox}
                aria-label="Büyük görünümü kapat"
                className="inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#FFF9EF] border border-[#D9C5A5] text-[#493126] hover:bg-[#DCE2D0] transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-[#627638] focus-visible:outline-offset-2 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Orta Medya Çerçevesi */}
            <div className="relative w-full max-h-[75vh] aspect-[4/3] sm:aspect-video rounded-[16px] overflow-hidden bg-[#2C1C14] border border-[#D9C5A5]/40">
              {!activeSlide.failed ? (
                <img
                  src={activeSlide.src}
                  alt={activeSlide.alt}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain bg-[#2C1C14]"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-6 text-center text-sm text-[#FFF9EF]">
                  Gaziantepli Çavuşoğulları Pastaneleri
                </div>
              )}
            </div>

            {/* Alt Önceki / Sonraki Gezinme */}
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => stepLightbox(-1)}
                aria-label="Önceki görsel"
                className="inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#FFF9EF] border border-[#D9C5A5] text-[#493126] hover:bg-[#DCE2D0] transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-[#627638] focus-visible:outline-offset-2 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <span className="text-xs font-bold text-[#FFF9EF] tabular-nums px-2">
                {(lightboxIndex ?? 0) + 1} / {lightboxSlides.length}
              </span>

              <button
                type="button"
                onClick={() => stepLightbox(1)}
                aria-label="Sonraki görsel"
                className="inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#FFF9EF] border border-[#D9C5A5] text-[#493126] hover:bg-[#DCE2D0] transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-[#627638] focus-visible:outline-offset-2 cursor-pointer"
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
