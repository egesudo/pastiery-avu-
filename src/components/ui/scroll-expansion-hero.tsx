import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { Icon } from './IconRegistry';

export type ScrollExpandMediaMode = 'video' | 'image';

export interface ScrollExpandMediaProps {
  mediaType: ScrollExpandMediaMode;
  mediaSrc: string;
  posterSrc?: string;
  imageSrc: string;
  imageAlt: string;
  videoAriaLabel: string;
  bgImageSrc: string;
  bgImageAlt: string;
  firstTitle: string;
  secondTitle: string;
  locationBadge?: string;
  scrollHint?: string;
  onModeChange?: (mode: ScrollExpandMediaMode) => void;
  onVideoError?: () => void;
  onImageError?: () => void;
  onBgImageError?: () => void;
  children?: React.ReactNode;
}

/**
 * 21st.dev ScrollExpandMedia deseninden esinlenen; sayfayı kilitlemeden native kaydırmayla
 * dış cephe arka planından iç mekân video/fotoğraf sahnesine açılan sticky vitrin bileşeni.
 */
export const ScrollExpandMedia: React.FC<ScrollExpandMediaProps> = ({
  mediaType,
  mediaSrc,
  posterSrc,
  imageSrc,
  imageAlt,
  videoAriaLabel,
  bgImageSrc,
  bgImageAlt,
  firstTitle,
  secondTitle,
  locationBadge = 'Halkalı Merkez',
  scrollHint = 'İçeriye adım atmak için kaydırın',
  onModeChange,
  onVideoError,
  onImageError,
  onBgImageError,
  children,
}) => {
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const videoContainerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const prefersReducedMotion = Boolean(useReducedMotion());
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [imgFailed, setImgFailed] = useState<boolean>(false);
  const [bgFailed, setBgFailed] = useState<boolean>(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageSrc]);

  useEffect(() => {
    setBgFailed(false);
  }, [bgImageSrc]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const update = () => setIsMobileViewport(window.innerWidth < 768);
    update();
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, []);

  // Native page scroll ilerlemesi (0 -> 1); sayfa kaydırmasını asla engellemez
  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ['start 0.12', 'end 0.92'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.55,
  });

  const activeProgress = useTransform(smoothProgress, (v) =>
    prefersReducedMotion ? 1 : v
  );

  // Boyut & açılma dönüşümleri (mobil ve masaüstü için güvenli sınırlar)
  const portalWidth = useTransform(
    activeProgress,
    [0, 1],
    isMobileViewport ? ['86%', '100%'] : ['360px', '1040px']
  );
  const portalHeight = useTransform(
    activeProgress,
    [0, 1],
    isMobileViewport ? ['250px', '330px'] : ['410px', '540px']
  );
  const portalRadius = useTransform(
    activeProgress,
    [0, 1],
    prefersReducedMotion ? ['24px', '24px'] : ['28px', '24px']
  );

  const bgOpacity = useTransform(
    activeProgress,
    [0, 0.85, 1],
    prefersReducedMotion ? [0.22, 0.22, 0.22] : [1, 0.28, 0.16]
  );
  const bgScale = useTransform(
    activeProgress,
    [0, 1],
    prefersReducedMotion ? [1, 1] : [1.06, 1]
  );

  const leftTitleX = useTransform(
    activeProgress,
    [0, 1],
    prefersReducedMotion
      ? ['0px', '0px']
      : isMobileViewport
        ? ['0px', '-28px']
        : ['0px', '-110px']
  );
  const rightTitleX = useTransform(
    activeProgress,
    [0, 1],
    prefersReducedMotion
      ? ['0px', '0px']
      : isMobileViewport
        ? ['0px', '28px']
        : ['0px', '110px']
  );
  const hintOpacity = useTransform(
    activeProgress,
    [0, 0.4],
    prefersReducedMotion ? [0, 0] : [1, 0]
  );

  // Görünürlük bazlı video oynatma/duraklatma
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || mediaType !== 'video' || prefersReducedMotion) {
      if (videoEl && !videoEl.paused) {
        videoEl.pause();
        setIsPlaying(false);
      }
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          videoEl
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        } else {
          videoEl.pause();
          setIsPlaying(false);
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(videoEl);
    return () => observer.disconnect();
  }, [mediaType, prefersReducedMotion, mediaSrc]);

  const togglePlay = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    if (videoEl.paused) {
      videoEl
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      videoEl.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    const nextMuted = !isMuted;
    videoEl.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleFullscreen = () => {
    const videoEl = videoRef.current;
    const containerEl = videoContainerRef.current;
    if (!videoEl) return;

    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (videoEl.requestFullscreen) {
      videoEl.requestFullscreen().catch(() => {});
    } else if (containerEl?.requestFullscreen) {
      containerEl.requestFullscreen().catch(() => {});
    }
  };

  return (
    <div className="w-full">
      {/* Sticky Scroll-Expansion Vitrin Sahnesi */}
      <div
        ref={runwayRef}
        className={`relative w-full ${
          prefersReducedMotion
            ? 'min-h-0 py-6'
            : 'min-h-[128vh] md:min-h-[150vh]'
        }`}
      >
        <div
          className={`${
            prefersReducedMotion
              ? 'relative py-6'
              : 'sticky top-16 md:top-20 min-h-[calc(100svh-4.5rem)] md:min-h-[calc(100vh-5.5rem)] flex items-center justify-center'
          } w-full overflow-x-clip overflow-y-hidden rounded-[28px] md:rounded-[36px] bg-[#2C1810] border border-[#C8A24A]/35 shadow-warm-lg`}
        >
          {/* Katman 1: Dış Cephe (Storefront) Arka Plan Fotoğrafı -> Kaydırdıkça Yumuşar */}
          <motion.div
            style={{ opacity: bgOpacity, scale: bgScale }}
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            {!bgFailed && (
              <img
                src={bgImageSrc}
                alt={bgImageAlt}
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => {
                  if (onBgImageError) {
                    onBgImageError();
                  } else {
                    setBgFailed(true);
                  }
                }}
                className="w-full h-full object-cover object-center"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-[#24130B]/70 via-[#2C1810]/45 to-[#24130B]/78" />
          </motion.div>

          {/* Katman 2: Ortadaki Genişleyen İç Mekân Video / Fotoğraf Penceresi + Başlıklar */}
          <div className="relative z-10 w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 flex flex-col items-center justify-center gap-3.5 sm:gap-4">
            {/* Üst Bilgi & Mod Geçiş Şeridi (Video / Fotoğraf) */}
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#24130B]/75 border border-[#E6C76F]/35 text-xs font-semibold text-[#FFF8EC] tracking-wide">
                <Icon name="pin-kiraz" size={16} className="text-[#E6C76F]" />
                <span>{locationBadge}</span>
              </span>

              {onModeChange && (
                <div
                  role="group"
                  aria-label="Görünüm modu seçimi"
                  className="inline-flex items-center p-1 rounded-full bg-[#24130B]/80 border border-[#FFF8EC]/20"
                >
                  <button
                    type="button"
                    onClick={() => onModeChange('video')}
                    aria-pressed={mediaType === 'video'}
                    className={`min-h-[44px] min-w-[44px] px-4 rounded-full text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 ${
                      mediaType === 'video'
                        ? 'bg-[#FFF8EC] text-[#3B2218]'
                        : 'text-[#FFF8EC] hover:text-[#E6C76F]'
                    }`}
                  >
                    İç Mekân Videosu
                  </button>
                  <button
                    type="button"
                    onClick={() => onModeChange('image')}
                    aria-pressed={mediaType === 'image'}
                    className={`min-h-[44px] min-w-[44px] px-4 rounded-full text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 ${
                      mediaType === 'image'
                        ? 'bg-[#FFF8EC] text-[#3B2218]'
                        : 'text-[#FFF8EC] hover:text-[#E6C76F]'
                    }`}
                  >
                    Tezgâh Fotoğrafı
                  </button>
                </div>
              )}
            </div>

            {/* Genişleyen Medya Portalı */}
            <motion.div
              ref={videoContainerRef}
              style={{
                width: prefersReducedMotion ? '100%' : portalWidth,
                height: prefersReducedMotion
                  ? isMobileViewport
                    ? '300px'
                    : '500px'
                  : portalHeight,
                borderRadius: portalRadius,
              }}
              className="relative max-w-full mx-auto overflow-hidden bg-[#24130B] border-2 border-[#E6C76F]/60 shadow-[0_28px_68px_-14px_rgba(24,11,6,0.68)]"
            >
              {mediaType === 'video' ? (
                <div className="relative w-full h-full">
                  <video
                    ref={videoRef}
                    src={mediaSrc}
                    poster={posterSrc}
                    muted={isMuted}
                    loop
                    playsInline
                    preload="metadata"
                    onError={onVideoError}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    aria-label={videoAriaLabel}
                    className="w-full h-full object-cover object-center"
                  />

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#24130B]/70 via-transparent to-[#24130B]/20"
                  />

                  {!isPlaying && (
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label="Mağaza videosunu oynat"
                      className="absolute inset-0 m-auto w-16 h-16 min-w-[44px] min-h-[44px] rounded-full bg-[#FFFDF9]/95 text-[#3B2314] shadow-warm-lg flex items-center justify-center hover:bg-white active:scale-95 transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2"
                    >
                      <Icon
                        name="play-dilim"
                        size={32}
                        variant="solid"
                        className="ml-0.5"
                      />
                    </button>
                  )}

                  {/* Alt Video Kontrolleri (>=44px dokunma hedefleri) */}
                  <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={togglePlay}
                        aria-label={isPlaying ? 'Videoyu duraklat' : 'Videoyu oynat'}
                        className="inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#FFFDF9]/95 text-[#3E2723] hover:bg-white active:scale-95 transition-transform cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2"
                      >
                        {isPlaying ? (
                          <Icon name="pause" size={16} />
                        ) : (
                          <Icon name="play" size={16} className="ml-0.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={toggleMute}
                        aria-pressed={!isMuted}
                        aria-label={isMuted ? 'Video sesini aç' : 'Video sesini kapat'}
                        className="inline-flex items-center gap-2 min-h-[44px] min-w-[44px] px-4 py-2 rounded-full bg-[#FFFDF9]/95 text-[#3E2723] text-xs font-semibold hover:bg-white active:scale-95 transition-transform cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2"
                      >
                        {isMuted ? (
                          <>
                            <Icon
                              name="volume-off"
                              size={16}
                              className="text-[#B23A48]"
                            />
                            <span>Sesi Aç</span>
                          </>
                        ) : (
                          <>
                            <Icon
                              name="volume-on"
                              size={16}
                              className="text-[#4F6A1A]"
                            />
                            <span>Ses Açık</span>
                          </>
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleFullscreen}
                      aria-label="Videoyu tam ekran görüntüle"
                      className="inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#FFFDF9]/95 text-[#3E2723] hover:bg-white active:scale-95 transition-transform cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2"
                    >
                      <Icon name="maximize" size={16} />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="relative w-full h-full bg-[#3E2723]">
                  {!imgFailed ? (
                    <img
                      src={imageSrc}
                      alt={imageAlt}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => {
                        if (onImageError) {
                          onImageError();
                        } else {
                          setImgFailed(true);
                        }
                      }}
                      className="w-full h-full object-cover object-center"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-6 text-center text-sm text-[#FFF8EC]">
                      {imageAlt}
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#24130B]/80 via-[#24130B]/25 to-transparent"
                  />
                  <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex items-center justify-between gap-3">
                    <span className="text-xs sm:text-sm font-semibold text-[#FFF8EC]">
                      Günlük Taze Pasta &amp; Baklava Vitrini
                    </span>
                    <span className="text-xs text-[#E6C76F] font-medium">
                      {locationBadge}
                    </span>
                  </div>
                </div>
              )}
            </motion.div>

            {/* İki Yana Açılan Serif Display Başlıklar */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center">
              <motion.span
                style={{ x: leftTitleX }}
                className="font-serif-display font-bold text-2xl sm:text-4xl lg:text-[44px] text-[#FFF8EC] tracking-tight drop-shadow-[0_2px_12px_rgba(24,11,6,0.7)]"
              >
                {firstTitle}
              </motion.span>
              <motion.span
                style={{ x: rightTitleX }}
                className="font-serif-display font-bold text-2xl sm:text-4xl lg:text-[44px] text-[#F3DFB5] tracking-tight drop-shadow-[0_2px_12px_rgba(24,11,6,0.7)]"
              >
                {secondTitle}
              </motion.span>
            </div>

            {!prefersReducedMotion && (
              <motion.span
                style={{ opacity: hintOpacity }}
                className="text-xs font-medium text-[#FFF8EC]/90 tracking-wide"
              >
                {scrollHint}
              </motion.span>
            )}
          </div>
        </div>
      </div>

      {/* Genişleyen Sahnenin Altında Açılan Hikâye & Dış/İç Mekân Galerisi */}
      {children && <div className="mt-10 sm:mt-12">{children}</div>}
    </div>
  );
};
