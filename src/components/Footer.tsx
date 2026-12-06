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
import { siteConfig } from '../config/site';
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

  return (
    <footer
      ref={footerRef}
      className="font-footer-sans footer-notebook-paper relative overflow-hidden border-t border-[#3E2723]/14 pt-16 sm:pt-20 pb-24 sm:pb-14 px-4 sm:px-6 lg:px-8"
    >
      <FooterArtisanBackdrop isRevealed={hasRevealed} />

      <div
        className={`max-w-5xl xl:max-w-6xl mx-auto md:px-4 lg:px-8 relative z-10 footer-reveal ${
          hasRevealed ? 'is-revealed' : ''
        }`}
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 pb-8 md:pb-10 border-b border-[#3E2723]/12">
          {/* Sol: Logo (≤64px), Marka Adı, Editoryal Motto, Adres & Sosyal */}
          <div className="md:col-span-5 flex flex-col items-start">
            <div className="flex items-center gap-3.5 mb-3">
              <Logo size={64} />
              <div>
                <h2 className="font-footer-serif font-bold text-xl sm:text-[22px] leading-tight tracking-[-0.01em] text-[#3E2723]">
                  {siteConfig.name}
                </h2>
                <p className="text-xs font-medium tracking-[0.04em] text-[#5D4037] mt-0.5">
                  {siteConfig.branchName}
                </p>
              </div>
            </div>

            <p className="font-footer-serif italic font-medium text-[17px] sm:text-lg text-[#5D4037] mb-4">
              Her dilimde, biraz mutluluk.
            </p>

            <address className="not-italic flex items-start gap-2.5 text-sm text-[#5D4037] leading-relaxed max-w-sm">
              <FooterPinIcon className="text-[#3E2723] mt-0.5" />
              <span>{siteConfig.address}</span>
            </address>

            {siteConfig.hours && (
              <p className="mt-3 flex items-center gap-2.5 text-sm font-medium text-[#3E2723]">
                <FooterClockIcon className="text-[#4F6A1A]" />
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
                    className="group/social inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full bg-[#FAF6F0] text-xs font-medium tracking-[0.01em] text-[#3E2723] border border-[#3E2723]/14 hover:bg-[#FFFDF9] hover:border-[#3E2723]/28 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8742E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3ECE1]"
                  >
                    <FooterInstagramIcon className="text-[#3E2723] transition-transform duration-200 group-hover/social:-translate-y-0.5" />
                    <span>Instagram</span>
                  </a>
                )}
                {safeFacebookUrl && (
                  <a
                    href={safeFacebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook sayfamız"
                    className="group/social inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full bg-[#FAF6F0] text-xs font-medium tracking-[0.01em] text-[#3E2723] border border-[#3E2723]/14 hover:bg-[#FFFDF9] hover:border-[#3E2723]/28 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8742E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3ECE1]"
                  >
                    <FooterFacebookIcon className="text-[#3E2723] transition-transform duration-200 group-hover/social:-translate-y-0.5" />
                    <span>Facebook</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Orta: Lezzet Kategorileri (Mobilde kapalı akordeon, masaüstünde açık sütun) */}
          <div className="md:col-span-4 border-t md:border-t-0 border-[#3E2723]/10 pt-3 md:pt-0">
            <button
              type="button"
              onClick={() => toggleSection('categories')}
              aria-expanded={openSections.categories}
              aria-controls="footer-categories-panel"
              className="md:hidden w-full min-h-[44px] py-2 flex items-center justify-between text-left text-[#3E2723] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8742E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3ECE1] rounded-lg"
            >
              <span className="font-footer-serif font-semibold text-xl leading-snug">
                Lezzet Kategorileri
              </span>
              <FooterChevronIcon
                className={`text-[#5D4037] transition-transform duration-200 ${
                  openSections.categories ? 'rotate-180' : ''
                }`}
              />
            </button>

            <h3 className="hidden md:block font-footer-serif font-semibold text-xl leading-snug text-[#3E2723] mb-3.5">
              Lezzet Kategorileri
            </h3>

            <ul
              id="footer-categories-panel"
              className={`${
                openSections.categories ? 'block pt-1.5 pb-1' : 'hidden'
              } md:block space-y-1.5 md:space-y-2 text-sm text-[#5D4037]`}
            >
              {CATEGORIES.map((category) => (
                <li key={category.id}>
                  <a
                    href="#lezzetlerimiz"
                    onClick={() => handleCategoryClick(category.id)}
                    className="group/footerlink inline-flex items-center gap-2.5 min-h-[44px] md:min-h-0 py-2 md:py-1 text-[#5D4037] hover:text-[#3E2723] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8742E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3ECE1] rounded"
                  >
                    <FooterCategoryLineIcon
                      category={category.id}
                      className="text-[#3E2723]/80 group-hover/footerlink:text-[#4F6A1A] transition-transform duration-200 group-hover/footerlink:-translate-y-0.5 group-hover/footerlink:-rotate-6"
                    />
                    <span className="footer-link-underline">{category.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Sağ: Hızlı Gezinme (Mobilde kapalı akordeon, masaüstünde açık sütun) */}
          <div className="md:col-span-3 border-t md:border-t-0 border-[#3E2723]/10 pt-3 md:pt-0">
            <button
              type="button"
              onClick={() => toggleSection('navigation')}
              aria-expanded={openSections.navigation}
              aria-controls="footer-navigation-panel"
              className="md:hidden w-full min-h-[44px] py-2 flex items-center justify-between text-left text-[#3E2723] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8742E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3ECE1] rounded-lg"
            >
              <span className="font-footer-serif font-semibold text-xl leading-snug">
                Hızlı Gezinme
              </span>
              <FooterChevronIcon
                className={`text-[#5D4037] transition-transform duration-200 ${
                  openSections.navigation ? 'rotate-180' : ''
                }`}
              />
            </button>

            <h3 className="hidden md:block font-footer-serif font-semibold text-xl leading-snug text-[#3E2723] mb-3.5">
              Hızlı Gezinme
            </h3>

            <ul
              id="footer-navigation-panel"
              className={`${
                openSections.navigation ? 'block pt-1.5 pb-1' : 'hidden'
              } md:block space-y-1.5 md:space-y-2 text-sm text-[#5D4037]`}
            >
              {QUICK_NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="group/footerlink inline-flex items-center min-h-[44px] md:min-h-0 py-2 md:py-1 text-[#5D4037] hover:text-[#3E2723] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8742E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3ECE1] rounded"
                  >
                    <span className="footer-link-underline">{link.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Alt Bar: Telif Hakkı, Konum ve Entegre Yukarı Çık Düğmesi */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5D4037]">
          <p className="text-center sm:text-left">
            &copy; {currentYear} {siteConfig.name}. Tüm hakları saklıdır.
          </p>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 sm:gap-5">
            <p>Halkalı Merkez, Küçükçekmece / İstanbul</p>

            <button
              type="button"
              onClick={handleBackToTop}
              aria-label="Sayfanın en üstüne dön"
              className="group/top inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-full border border-[#3E2723]/14 bg-[#FAF6F0] text-xs font-medium text-[#3E2723] hover:bg-[#FFFDF9] hover:border-[#3E2723]/28 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8742E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3ECE1] cursor-pointer"
            >
              <span>Yukarı Çık</span>
              <FooterArrowUpIcon className="text-[#3E2723] transition-transform duration-200 group-hover/top:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
