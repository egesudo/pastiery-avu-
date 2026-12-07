import React, { useEffect, useRef, useState } from 'react';
import { Logo } from './Logo';
import {
  FooterArrowUpIcon,
  FooterArtisanBackdrop,
  FooterCategoryLineIcon,
  FooterChevronIcon,
  FooterClockIcon,
  FooterFacebookIcon,
  FooterInstagramIcon,
  FooterPinIcon,
} from './FooterArtisanIcons';
import { SHOP_PHONE_DISPLAY, SHOP_PHONE_TEL } from './LocationContact';
import { WhatsAppIcon } from './WhatsAppIcon';
import { Icon } from './ui/IconRegistry';
import { contactConfig } from '../config/contactConfig';
import { buildWhatsAppUrl, siteConfig } from '../config/site';
import { CATEGORIES, ProductCategory } from '../data/products';
import {
  TRUSTED_FACEBOOK_HOSTS,
  TRUSTED_INSTAGRAM_HOSTS,
  sanitizeSafeHref,
} from '../utils/security';

interface FooterProps {
  onSelectCategory?: (category: ProductCategory) => void;
}

type AccordionSection = 'categories' | 'navigation';

const QUICK_NAV_LINKS = [
  { href: '#ana-sayfa', label: 'Ana Sayfa' },
  { href: '#atmosfer', label: 'Sıcak Yuva, Taze Tezgâh' },
  { href: '#hakkimizda', label: 'Hakkımızda' },
  { href: '#lezzetlerimiz', label: 'Lezzetlerimiz' },
  { href: '#iletisim', label: 'İletişim & Konum' },
] as const;

export const Footer: React.FC<FooterProps> = ({ onSelectCategory }) => {
  const currentYear = new Date().getFullYear();
  const footerRef = useRef<HTMLElement>(null);

  const [hasRevealed, setHasRevealed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  // Mobil akordeon bölümleri kompakt görünüm için ilk yüklemede kapalı başlar
  const [openSections, setOpenSections] = useState<Record<AccordionSection, boolean>>({
    categories: false,
    navigation: false,
  });

  useEffect(() => {
    if (hasRevealed) return;
    const node = footerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setHasRevealed(true);
      return;
    }

    const rect = node.getBoundingClientRect();
    if (rect.top <= window.innerHeight + 140) {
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
      { threshold: 0.01, rootMargin: '120px 0px' }
    );

    observer.observe(node);
    const fallbackTimer = window.setTimeout(() => {
      setHasRevealed(true);
      observer.disconnect();
    }, 600);

    return () => {
      observer.disconnect();
      window.clearTimeout(fallbackTimer);
    };
  }, [hasRevealed]);

  const toggleSection = (section: AccordionSection) => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleCategoryClick = (categoryId: ProductCategory) => {
    if (onSelectCategory) {
      onSelectCategory(categoryId);
    }
    window.dispatchEvent(
      new CustomEvent<ProductCategory>('select-catalog-category', {
        detail: categoryId,
      })
    );
  };

  const handleBackToTop = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  const safeInstagramUrl = sanitizeSafeHref(
    siteConfig.instagram,
    TRUSTED_INSTAGRAM_HOSTS,
    ''
  );
  const safeFacebookUrl = sanitizeSafeHref(
    siteConfig.facebook,
    TRUSTED_FACEBOOK_HOSTS,
    ''
  );
  const quickWhatsAppUrl = buildWhatsAppUrl(contactConfig.whatsappDefaultMessage);

  return (
    <footer
      ref={footerRef}
      className="font-footer-sans footer-pistachio-canvas text-[#E9F0E6] relative overflow-hidden pt-16 sm:pt-20 pb-24 sm:pb-14 px-4 sm:px-6 lg:px-8"
    >
      {/* Vişne kırmızısı ve zarif beyaz üst pastane şeridi */}
      <div
        aria-hidden="true"
        className="absolute top-0 inset-x-0 h-1.5 bg-[#B82538] border-b border-white/35 z-20"
      />

      <FooterArtisanBackdrop isRevealed={hasRevealed} />

      <div
        className={`max-w-5xl xl:max-w-6xl mx-auto md:px-4 lg:px-8 relative z-10 footer-reveal ${
          hasRevealed ? 'is-revealed' : ''
        }`}
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 pb-8 md:pb-10">
          {/* Sol: Logo (krem-beyaz çerçeve içinde), Marka Adı, Editoryal Motto, Adres & Sosyal */}
          <div className="md:col-span-5 flex flex-col items-start">
            <div className="flex items-center gap-3.5 mb-3.5 min-w-0 max-w-full">
              <div className="shrink-0 rounded-2xl bg-[#FFF9EF] p-1.5 shadow-sm border border-white/25">
                <Logo size={64} />
              </div>
              <div className="min-w-0">
                <h2 className="inline-block rounded-[10px] bg-[#FFF9EF] text-[#A81E30] border border-[#E8BFC6] px-3 py-1 shadow-[0_2px_8px_rgba(0,0,0,0.14)] font-footer-serif font-bold text-lg sm:text-[21px] leading-snug tracking-[-0.01em]">
                  {siteConfig.name}
                </h2>
                <p className="text-xs font-medium tracking-[0.04em] text-[#E9F0E6] mt-1.5">
                  {siteConfig.branchName}
                </p>
              </div>
            </div>

            <p className="font-footer-serif italic font-medium text-[17px] sm:text-lg text-white/95 mb-4">
              Her dilimde, biraz mutluluk.
            </p>

            <address className="not-italic flex items-start gap-2.5 text-sm text-[#E9F0E6] leading-relaxed max-w-sm">
              <FooterPinIcon className="text-[#F28492] mt-0.5" />
              <span>{siteConfig.address}</span>
            </address>

            {siteConfig.hours && (
              <p className="mt-3 flex items-center gap-2.5 text-sm font-medium text-white">
                <FooterClockIcon className="text-[#F28492]" />
                <span>Çalışma Saatleri: {siteConfig.hours.display}</span>
              </p>
            )}

            {(safeInstagramUrl || safeFacebookUrl) && (
              <div className="mt-5 flex flex-wrap items-center gap-3">
                {safeInstagramUrl && (
                  <a
                    href={safeInstagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram sayfamız"
                    className="group/social inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full bg-white/10 text-xs font-medium tracking-[0.01em] text-white border border-white/20 hover:bg-white/20 hover:border-white/35 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1F3D1B]"
                  >
                    <FooterInstagramIcon className="text-white transition-transform duration-200 group-hover/social:-translate-y-0.5" />
                    <span>Instagram</span>
                  </a>
                )}
                {safeFacebookUrl && (
                  <a
                    href={safeFacebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook sayfamız"
                    className="group/social inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full bg-white/10 text-xs font-medium tracking-[0.01em] text-white border border-white/20 hover:bg-white/20 hover:border-white/35 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1F3D1B]"
                  >
                    <FooterFacebookIcon className="text-white transition-transform duration-200 group-hover/social:-translate-y-0.5" />
                    <span>Facebook</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Orta: Lezzet Kategorileri (Mobilde kapalı akordeon, masaüstünde açık sütun) */}
          <div className="md:col-span-4 border-t md:border-t-0 border-white/15 pt-3 md:pt-0">
            <button
              type="button"
              onClick={() => toggleSection('categories')}
              aria-expanded={openSections.categories}
              aria-controls="footer-categories-panel"
              className="md:hidden w-full min-h-[44px] py-2 flex items-center justify-between text-left text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1F3D1B] rounded-lg cursor-pointer"
            >
              <span className="inline-block rounded-[10px] bg-[#FFF9EF] text-[#A81E30] border border-[#E8BFC6] px-3 py-1 shadow-[0_2px_8px_rgba(0,0,0,0.14)] font-footer-serif font-bold text-lg leading-snug">
                Lezzet Kategorileri
              </span>
              <FooterChevronIcon
                className={`text-[#F28492] transition-transform duration-200 ${
                  openSections.categories ? 'rotate-180' : ''
                }`}
              />
            </button>

            <h3 className="hidden md:inline-block rounded-[10px] bg-[#FFF9EF] text-[#A81E30] border border-[#E8BFC6] px-3 py-1 shadow-[0_2px_8px_rgba(0,0,0,0.14)] font-footer-serif font-bold text-[19px] leading-snug mb-3.5">
              Lezzet Kategorileri
            </h3>

            <ul
              id="footer-categories-panel"
              className={`${
                openSections.categories ? 'block pt-1.5 pb-1' : 'hidden'
              } md:block space-y-1.5 md:space-y-2 text-sm text-[#E9F0E6]`}
            >
              {CATEGORIES.map((category) => (
                <li key={category.id}>
                  <a
                    href="#lezzetlerimiz"
                    onClick={() => handleCategoryClick(category.id)}
                    className="group/footerlink inline-flex items-center gap-2.5 min-h-[44px] md:min-h-0 py-2 md:py-1 text-[#E9F0E6] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1F3D1B] rounded"
                  >
                    <FooterCategoryLineIcon
                      category={category.id}
                      className="text-white/90 group-hover/footerlink:text-white transition-transform duration-200 group-hover/footerlink:-translate-y-0.5 group-hover/footerlink:-rotate-6"
                    />
                    <span className="footer-link-underline">{category.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Sağ: Hızlı Gezinme (Mobilde kapalı akordeon, masaüstünde açık sütun) */}
          <div className="md:col-span-3 border-t md:border-t-0 border-white/15 pt-3 md:pt-0">
            <button
              type="button"
              onClick={() => toggleSection('navigation')}
              aria-expanded={openSections.navigation}
              aria-controls="footer-navigation-panel"
              className="md:hidden w-full min-h-[44px] py-2 flex items-center justify-between text-left text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1F3D1B] rounded-lg cursor-pointer"
            >
              <span className="inline-block rounded-[10px] bg-[#FFF9EF] text-[#A81E30] border border-[#E8BFC6] px-3 py-1 shadow-[0_2px_8px_rgba(0,0,0,0.14)] font-footer-serif font-bold text-lg leading-snug">
                Hızlı Gezinme
              </span>
              <FooterChevronIcon
                className={`text-[#F28492] transition-transform duration-200 ${
                  openSections.navigation ? 'rotate-180' : ''
                }`}
              />
            </button>

            <h3 className="hidden md:inline-block rounded-[10px] bg-[#FFF9EF] text-[#A81E30] border border-[#E8BFC6] px-3 py-1 shadow-[0_2px_8px_rgba(0,0,0,0.14)] font-footer-serif font-bold text-[19px] leading-snug mb-3.5">
              Hızlı Gezinme
            </h3>

            <ul
              id="footer-navigation-panel"
              className={`${
                openSections.navigation ? 'block pt-1.5 pb-1' : 'hidden'
              } md:block space-y-1.5 md:space-y-2 text-sm text-[#E9F0E6]`}
            >
              {QUICK_NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="group/footerlink inline-flex items-center min-h-[44px] md:min-h-0 py-2 md:py-1 text-[#E9F0E6] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1F3D1B] rounded"
                  >
                    <span className="footer-link-underline">{link.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Hızlı WhatsApp ve Telefon İletişim Çubuğu */}
        <div className="py-6 border-t border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-footer-serif text-lg sm:text-xl font-semibold text-white">
              Sipariş veya sorularınız için hemen ulaşın
            </p>
            <p className="text-xs sm:text-sm text-[#E9F0E6]/85 mt-0.5">
              Günlük taze tezgâh ve özel gün pastaları için hızlı iletişim
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <a
              href={quickWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2.5 min-h-[44px] px-5 py-2.5 rounded-[12px] bg-white hover:bg-[#F3F7EF] text-[#1F3D1B] text-sm font-bold whitespace-nowrap shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1F3D1B]"
            >
              <WhatsAppIcon variant="monochrome" className="w-5 h-5 text-[#1F3D1B] shrink-0" />
              <span>WhatsApp ile Yazın</span>
            </a>

            <a
              href={`tel:${SHOP_PHONE_TEL}`}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[12px] bg-[#B82538] hover:bg-[#9C1D2E] text-white text-sm font-bold whitespace-nowrap tabular-nums shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1F3D1B]"
            >
              <Icon name="phone" size={16} className="shrink-0" />
              <span>Ara: {SHOP_PHONE_DISPLAY}</span>
            </a>
          </div>
        </div>

        {/* Alt Bar: Telif Hakkı, Konum ve Entegre Yukarı Çık Düğmesi */}
        <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E9F0E6]/90">
          <p className="text-center sm:text-left">
            &copy; {currentYear} {siteConfig.name}. Tüm hakları saklıdır.
          </p>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 sm:gap-5">
            <p>Halkalı Merkez, Küçükçekmece / İstanbul</p>

            <button
              type="button"
              onClick={handleBackToTop}
              aria-label="Sayfanın en üstüne dön"
              className="group/top inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full border border-white/25 bg-white/10 text-xs font-medium text-white hover:bg-white/20 hover:border-white/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1F3D1B] cursor-pointer"
            >
              <span>Yukarı Çık</span>
              <FooterArrowUpIcon className="text-white transition-transform duration-200 group-hover/top:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
