import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import {
  CATEGORIES,
  PRODUCTS,
  Product,
  ProductCategory,
} from '../data/products';
import { siteConfig } from '../config/site';
import { CategoryTabs } from './catalog/CategoryTabs';
import { ConveyorBeltStage } from './catalog/ConveyorBeltStage';
import { ProductDetailModal } from './catalog/ProductDetailModal';
import { CONVEYOR_TIERS } from './catalog/conveyorTiers';
import { CATEGORY_TAB_LABELS } from './catalog/theme';
import {
  REVEAL_STAGGER_DELAY,
  SECTION_VIEWPORT,
  getSectionContainerVariants,
  getRevealItemVariants,
} from '../utils/motion';
import { isValidProductCategory } from '../utils/security';

const SHOW_PRICES = false;

export const Catalog: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ProductCategory>('yas-pasta');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [dialogSourceRect, setDialogSourceRect] = useState<DOMRect | null>(null);
  const [focusRequest, setFocusRequest] = useState<{
    productId: string;
    nonce: number;
  } | null>(null);
  const [pendingTargetProduct, setPendingTargetProduct] = useState<{
    productId: string;
    category: ProductCategory;
  } | null>(null);

  const prefersReducedMotion = Boolean(useReducedMotion());
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  const handleSelectTab = useCallback((nextCategory: ProductCategory) => {
    setSelectedProduct(null);
    setDialogSourceRect(null);
    setActiveTab((prev) => (prev === nextCategory ? prev : nextCategory));
  }, []);

  // Footer kategori bağlantıları ve Hero kart ürün odaklanması için doğrulanmış event dinleyicileri
  useEffect(() => {
    const handleSelectCategory = (e: Event) => {
      const customEvent = e as CustomEvent<unknown>;
      if (isValidProductCategory(customEvent.detail)) {
        setPendingTargetProduct(null);
        handleSelectTab(customEvent.detail);
      }
    };

    const handleSelectProduct = (e: Event) => {
      const customEvent = e as CustomEvent<unknown>;
      const payload = customEvent.detail as {
        productId?: unknown;
        category?: unknown;
      } | null;
      if (
        payload &&
        typeof payload.productId === 'string' &&
        isValidProductCategory(payload.category)
      ) {
        setPendingTargetProduct({
          productId: payload.productId,
          category: payload.category,
        });
        setActiveTab(payload.category);
      }
    };

    window.addEventListener('select-catalog-category', handleSelectCategory);
    window.addEventListener('select-catalog-product', handleSelectProduct);
    return () => {
      window.removeEventListener('select-catalog-category', handleSelectCategory);
      window.removeEventListener('select-catalog-product', handleSelectProduct);
    };
  }, [handleSelectTab]);

  const showUnverified = siteConfig.SHOW_UNVERIFIED;

  const filteredProducts = useMemo(() => {
    return PRODUCTS.filter(
      (p) => p.category === activeTab && (p.verified || showUnverified)
    );
  }, [activeTab, showUnverified]);

  // Hero'dan gelen ürün seçimini bantta ortala ve detay modalını aç
  useEffect(() => {
    if (!pendingTargetProduct || activeTab !== pendingTargetProduct.category) {
      return;
    }

    const target = filteredProducts.find(
      (p) => p.id === pendingTargetProduct.productId
    );

    const rafId = window.requestAnimationFrame(() => {
      if (target) {
        setFocusRequest({ productId: target.id, nonce: Date.now() });
        setDialogSourceRect(null);
        setSelectedProduct(target);
      }
      setPendingTargetProduct(null);
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [pendingTargetProduct, activeTab, filteredProducts]);

  const activeCategoryMeta = useMemo(
    () => CATEGORIES.find((c) => c.id === activeTab) ?? CATEGORIES[0],
    [activeTab]
  );

  const handleOpenProductModal = useCallback(
    (
      product: Product,
      triggerEl?: HTMLButtonElement | null,
      sourceRect?: DOMRect | null
    ) => {
      if (triggerEl) {
        lastTriggerRef.current = triggerEl;
      }
      setDialogSourceRect(sourceRect ?? null);
      setSelectedProduct(product);
    },
    []
  );

  const handleCloseModal = useCallback(() => {
    setSelectedProduct(null);
    setDialogSourceRect(null);
    window.setTimeout(() => {
      lastTriggerRef.current?.focus({ preventScroll: true });
    }, 20);
  }, []);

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
  const itemVariants = useMemo(
    () => getRevealItemVariants(prefersReducedMotion),
    [prefersReducedMotion]
  );

  return (
    <motion.section
      id="lezzetlerimiz"
      initial="hidden"
      whileInView="visible"
      viewport={SECTION_VIEWPORT}
      variants={sectionVariants}
      className="scroll-mt-24 py-4 lg:py-5 bg-[#FBF7F0]"
    >
      <div className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        {/* Kompakt Bölüm Başlığı (<=700px toplam yükseklik için) */}
        <motion.div
          variants={headerBlockVariants}
          className="text-center max-w-2xl mx-auto mb-2"
        >
          <motion.div
            variants={itemVariants}
            className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold tracking-wide text-[#4F6A1A] mb-0.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#4F6A1A]" />
            <span>Gönül Rahatlığıyla Seçin</span>
          </motion.div>
          <motion.h2
            variants={itemVariants}
            className="font-serif-display font-bold text-2xl sm:text-3xl text-[#2C1810] tracking-tight text-balance"
          >
            Lezzetlerimiz
          </motion.h2>
          <motion.p
            variants={itemVariants}
            className="mt-1 text-xs sm:text-sm text-[#5D4037]"
          >
            {activeCategoryMeta.subtitle}
          </motion.p>
        </motion.div>

        {/* Kategori Sekmeleri */}
        <CategoryTabs
          categories={CATEGORIES}
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          prefersReducedMotion={prefersReducedMotion}
        />

        {/* Tabak Halka Seviyesi Göstergesi (Mobilde 2x2 Izgara, Tablet/Masaüstünde Tek Satır, >= 4.5:1 Kontrast) */}
        <div
          aria-label="Tabak halkası fiyat grubu göstergesi"
          className="-mt-4 md:-mt-5 mb-3 md:mb-2.5 flex flex-col md:flex-row md:flex-wrap lg:flex-nowrap items-center justify-center gap-y-1.5 md:gap-x-5 text-[14px] leading-snug text-[#5D4037]"
        >
          <span className="font-semibold text-[#3B2218] whitespace-nowrap">
            Halka rengi = fiyat grubu:
          </span>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 md:flex md:flex-wrap lg:flex-nowrap md:items-center md:justify-center md:gap-x-5">
            {CONVEYOR_TIERS.map((tier) => (
              <span
                key={tier.id}
                className="inline-flex items-center gap-2 whitespace-nowrap"
              >
                <span
                  aria-hidden="true"
                  className={`w-[14px] h-[14px] rounded-full shrink-0 ${tier.dotClassName}`}
                />
                <span>
                  <strong className="font-semibold text-[#3B2218]">
                    {tier.label}
                  </strong>{' '}
                  {SHOW_PRICES ? (
                    <>
                      · <span className="tabular-nums">{tier.rangeLabel}</span>
                    </>
                  ) : (
                    <span className="font-medium text-[#5D4037]">
                      ({tier.tryMarks})
                    </span>
                  )}
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* Fizik Tabanlı Mermer Pastane Vitrini (Kontroller merkez panelin / mobil alt kartın altında) */}
        <div
          id={`tabpanel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
          tabIndex={0}
          className="focus:outline-none focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-2 rounded-[36px]"
        >
          <ConveyorBeltStage
            categoryLabel={CATEGORY_TAB_LABELS[activeTab] ?? activeCategoryMeta.label}
            products={filteredProducts}
            selectedProductId={selectedProduct?.id ?? null}
            focusRequest={focusRequest}
            prefersReducedMotion={prefersReducedMotion}
            showPrices={SHOW_PRICES}
            onSelectProduct={handleOpenProductModal}
          />
        </div>
      </div>

      {/* FLIP Animasyonlu Ürün Detay Penceresi */}
      <ProductDetailModal
        product={selectedProduct}
        sourceRect={dialogSourceRect}
        showPrices={SHOW_PRICES}
        onClose={handleCloseModal}
        prefersReducedMotion={prefersReducedMotion}
      />
    </motion.section>
  );
};
