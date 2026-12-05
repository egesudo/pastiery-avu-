import React, { useState, useMemo, useCallback } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Icon } from './ui/IconRegistry';
import { ScallopDivider } from './icons/BakeryDividers';
import {
  ScrollExpandMedia,
  ScrollExpandMediaMode,
} from './ui/scroll-expansion-hero';
import { siteConfig } from '../config/site';
import storefrontVectorImg from '../assets/images/storefront_flat_vector_1795875109263.jpg';
import interiorVectorImg from '../assets/images/interior_vitrine_flat_vector_1795875110322.jpg';
import {
  REVEAL_STAGGER_DELAY,
  SECTION_VIEWPORT,
  getSectionContainerVariants,
  getRevealItemVariants,
} from '../utils/motion';

export const Atmosphere: React.FC = () => {
  const prefersReducedMotion = Boolean(useReducedMotion());

  const [mediaMode, setMediaMode] = useState<ScrollExpandMediaMode>('video');
  const [videoSrc, setVideoSrc] = useState<string>(
    siteConfig.assets.interiorVideo
  );
  const [posterSrc, setPosterSrc] = useState<string>(
    siteConfig.assets.interiorPoster
  );
  const [storefrontSrc, setStorefrontSrc] = useState<string>(
    siteConfig.assets.storefront
  );
  const [storefrontFailed, setStorefrontFailed] = useState<boolean>(false);
  const [interiorImgSrc, setInteriorImgSrc] = useState<string>(
    siteConfig.assets.interiorImage
  );
  const [interiorImgFailed, setInteriorImgFailed] = useState<boolean>(false);

  const sectionVariants = useMemo(
    () =>
      getSectionContainerVariants(prefersReducedMotion, REVEAL_STAGGER_DELAY, 0.02),
    [prefersReducedMotion]
  );
  const headerBlockVariants = useMemo(
    () =>
      getSectionContainerVariants(prefersReducedMotion, REVEAL_STAGGER_DELAY, 0.01),
    [prefersReducedMotion]
  );
  const storyVariants = useMemo(
    () =>
      getSectionContainerVariants(prefersReducedMotion, REVEAL_STAGGER_DELAY, 0.02),
    [prefersReducedMotion]
  );
  const itemVariants = useMemo(
    () => getRevealItemVariants(prefersReducedMotion),
    [prefersReducedMotion]
  );

  const handleVideoError = useCallback(() => {
    if (
      videoSrc === siteConfig.assets.interiorVideo &&
      siteConfig.assets.interiorVideoFallback
    ) {
      setVideoSrc(siteConfig.assets.interiorVideoFallback);
      setPosterSrc(siteConfig.assets.interiorPosterFallback);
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

  return (
    <motion.section
      id="atmosfer"
      initial="hidden"
      whileInView="visible"
      viewport={SECTION_VIEWPORT}
      variants={sectionVariants}
      className="scroll-mt-24 bg-[#F4EDE2] pt-10 sm:pt-14 pb-16 sm:pb-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Bölüm Başlığı */}
        <motion.div variants={headerBlockVariants} className="max-w-2xl mb-8 sm:mb-10">
          <motion.div
            variants={itemVariants}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold tracking-wide text-[#4F6A1A] mb-2"
          >
            <Icon name="store" size={16} className="text-[#4F6A1A]" />
            <span>Halkalı Merkez&apos;deki Sıcak Köşeniz</span>
          </motion.div>
          <motion.h2
            variants={itemVariants}
            className="font-serif-display font-bold text-2xl sm:text-4xl text-[#3E2723] tracking-tight text-balance"
          >
            Sıcak Yuva, Taze Tezgâh
          </motion.h2>
          <motion.p
            variants={itemVariants}
            className="mt-3 text-sm sm:text-base text-[#5D4037] leading-relaxed"
          >
            Kapımızdan adım attığınızda içinizi ısıtan fırın kokusu, güleryüzlü
            karşılama ve günlük taze tezgâhımızla kendinizi evinizde hissedin.
          </motion.p>
        </motion.div>

        {/* Scroll-Expansion Sahnesi: Dış Cephe -> İç Mekân Video/Fotoğraf & Altında Hikâye + Galeri */}
        <ScrollExpandMedia
          mediaType={mediaMode}
          mediaSrc={videoSrc}
          posterSrc={posterSrc}
          imageSrc={interiorImgSrc}
          imageAlt="Pasta ve baklava tezgâhlarıyla aydınlık mağaza içi"
          videoAriaLabel="Gaziantepli Çavuşoğulları Pastaneleri mağaza içi vitrin videosu"
          bgImageSrc={storefrontSrc}
          bgImageAlt="Gaziantepli Çavuşoğulları Pastaneleri Halkalı Merkez dış cephesi"
          firstTitle="Sıcak Yuva,"
          secondTitle="Taze Tezgâh"
          locationBadge="Halkalı Merkez · Karadut Sokağı"
          scrollHint="İçeriye adım atmak için kaydırın"
          onModeChange={setMediaMode}
          onVideoError={handleVideoError}
          onImageError={handleInteriorImgError}
          onBgImageError={handleStorefrontError}
        >
          <div
            id="hakkimizda"
            className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch"
          >
            {/* Sol Panel (5/12): Ev Sıcaklığında Hikâyemiz & CTA'lar */}
            <motion.div
              variants={storyVariants}
              className="lg:col-span-5 rounded-[24px] overflow-hidden bg-[#FFFDF9] border border-[#3E2723]/12 shadow-warm flex flex-col justify-between"
            >
              <div>
                <div className="bg-[#F3ECE1] px-6 pt-4 pb-1.5 flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#3B2314]">
                    <Icon
                      name="usta-eli"
                      size={16}
                      variant="duotone"
                      className="text-[#4F6A1A]"
                    />
                    <span>Ailemizden Sofranıza</span>
                  </div>
                  <span className="text-[11px] font-medium text-[#5D4037]">
                    Halkalı Merkez
                  </span>
                </div>
                <ScallopDivider
                  fillColor="#F3ECE1"
                  strokeColor="rgba(59, 35, 20, 0.14)"
                  className="-mt-0.5 mb-5"
                />

                <div className="px-6 sm:px-7 text-left w-full">
                  <motion.h3
                    variants={itemVariants}
                    className="font-serif-display font-bold text-xl sm:text-2xl text-[#3E2723] leading-snug mb-3 text-balance"
                  >
                    Evinizdeki Kadar Rahat, Fırından Yeni Çıkmış Gibi
                  </motion.h3>
                  <motion.p
                    variants={itemVariants}
                    className="text-sm sm:text-base text-[#5D4037] leading-relaxed mb-3"
                  >
                    Gaziantepli Çavuşoğulları Pastaneleri olarak Halkalı
                    Merkez&apos;deki mahalle yuvamızda, tezgâhımızı her sabah özenle
                    ve ilk günkü heyecanla hazırlıyoruz.
                  </motion.p>
                  <motion.p
                    variants={itemVariants}
                    className="text-sm sm:text-base text-[#5D4037] leading-relaxed"
                  >
                    İster sokak masalarımızda sıcacık bir çay eşliğinde soluklanın,
                    ister sevdiklerinize taze yaş pasta, ekler ve sütlü tatlılardan
                    götürün — kapımız size her zaman samimiyetle açık.
                  </motion.p>
                </div>
              </div>

              <div className="px-6 sm:px-7 pt-5 pb-6 mt-6 border-t border-[#3E2723]/10 flex flex-wrap items-center gap-3">
                <a
                  href="#lezzetlerimiz"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#4F6A1A] text-white text-xs sm:text-sm font-semibold shadow-xs hover:bg-[#415815] active:scale-[0.96] transition-all focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 whitespace-nowrap shrink-0"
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
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-full bg-[#F3ECE1] text-[#3B2314] text-xs sm:text-sm font-semibold hover:bg-[#E7DDD0] active:scale-[0.96] transition-all focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 whitespace-nowrap shrink-0"
                >
                  <Icon name="pin-kiraz" size={16} variant="duotone" />
                  <span>Bize Ulaşın</span>
                </a>
              </div>
            </motion.div>

            {/* Sağ Panel (7/12): Dış Mekân (Mağaza Cephesi) & İç Mekân (Tezgâh) Eşli Galeri */}
            <motion.div
              variants={sectionVariants}
              className="lg:col-span-7 flex flex-col gap-6"
            >
              {/* Dış Mekân Kartı */}
              <motion.div
                variants={itemVariants}
                className="rounded-[24px] overflow-hidden bg-[#FFFDF9] border border-[#3E2723]/12 shadow-warm p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#3B2314]">
                    <Icon
                      name="pin-kiraz"
                      size={16}
                      variant="duotone"
                      className="text-[#3B2314]"
                    />
                    <span>Karadut Sokağı&apos;ndaki Sıcak Kapımız</span>
                  </div>
                  <span className="text-xs font-medium text-[#5D4037]">
                    Dış Mekân &amp; Sokak Masaları
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="aspect-video rounded-[16px] overflow-hidden bg-[#F3ECE1] border border-[#3E2723]/10">
                    <img
                      src={storefrontVectorImg}
                      alt="Gaziantepli Çavuşoğulları Pastaneleri dış cephe çizimi"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="aspect-video rounded-[16px] overflow-hidden bg-[#F3ECE1] border border-[#3E2723]/10">
                    {!storefrontFailed ? (
                      <img
                        src={storefrontSrc}
                        alt="Gaziantepli Çavuşoğulları Pastaneleri Halkalı Merkez mağaza dış görünümü"
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={handleStorefrontError}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-4 text-center text-xs text-[#5D4037]">
                        Karadut Sokağı No:14, Halkalı Merkez
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* İç Mekân Kartı */}
              <motion.div
                variants={itemVariants}
                className="rounded-[24px] overflow-hidden bg-[#FFFDF9] border border-[#3E2723]/12 shadow-warm p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#3B2314]">
                    <Icon
                      name="taze-gunluk"
                      size={16}
                      variant="duotone"
                      className="text-[#4F6A1A]"
                    />
                    <span>Pastanemizden Kareler</span>
                  </div>
                  <span className="text-xs font-medium text-[#5D4037]">
                    İç Mekân · Her Gün Taze
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="aspect-[4/3] rounded-[16px] overflow-hidden bg-[#F3ECE1] border border-[#3E2723]/10">
                    <img
                      src={interiorVectorImg}
                      alt="Gaziantepli Çavuşoğulları Pastaneleri iç mekân tezgâh çizimi"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="aspect-[4/3] rounded-[16px] overflow-hidden bg-[#F3ECE1] border border-[#3E2723]/10">
                    {!interiorImgFailed ? (
                      <img
                        src={interiorImgSrc}
                        alt="Pasta ve baklava tezgâhlarıyla aydınlık mağaza içi"
                        width={480}
                        height={360}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={handleInteriorImgError}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-4 text-center text-xs text-[#5D4037]">
                        Pasta ve baklava tezgâhlarımız
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </ScrollExpandMedia>
      </div>
    </motion.section>
  );
};
