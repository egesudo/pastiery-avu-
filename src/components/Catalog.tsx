import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  CATEGORIES,
  PRODUCTS,
  Product,
  ProductCategory,
} from '../data/products';
import { siteConfig } from '../config/site';
import { CategoryTabs } from './catalog/CategoryTabs';
import { VitrinShowcase } from './catalog/VitrinShowcase';
import { ProductDetailModal } from './catalog/ProductDetailModal';
import { isValidProductCategory } from '../utils/security';

export const Catalog: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ProductCategory>('yas-pasta');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null
  );
  const [dialogSourceRect, setDialogSourceRect] = useState<DOMRect | null>(null);
  const [tabAnnouncement, setTabAnnouncement] = useState<string>('');
  const [pendingTargetProduct, setPendingTargetProduct] = useState<{
    productId: string;
    category: ProductCategory;
  } | null>(null);

  const prefersReducedMotion = Boolean(useReducedMotion());
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const hasMountedRef = useRef<boolean>(false);
  const triggerMapRef = useRef<
    Map<
      string,
      { buttonEl: HTMLButtonElement | null; plateEl: HTMLDivElement | null }
    >
  >(new Map());

  const showUnverified = siteConfig.SHOW_UNVERIFIED;

  const filteredProducts = useMemo(() => {
    return PRODUCTS.filter(
      (p) => p.category === activeTab && (p.verified || showUnverified)
    );
  }, [activeTab, showUnverified]);

  const selectedProduct = useMemo(() => {
    if (!selectedProductId) return null;
    return filteredProducts.find((p) => p.id === selectedProductId) ?? null;
  }, [filteredProducts, selectedProductId]);

  const handleSelectTab = useCallback((nextCategory: ProductCategory) => {
    setSelectedProductId(null);
    setDialogSourceRect(null);
    setActiveTab((prev) => (prev === nextCategory ? prev : nextCategory));
  }, []);

  // Sekme değişince ekran okuyucu için gizli "{n} ürün listelendi" duyurusu
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    setTabAnnouncement(`${filteredProducts.length} ürün listelendi`);
  }, [activeTab, filteredProducts.length]);

  // Footer, Atmosfer ve Hero bağlantıları için doğrulanmış kategori/ürün olay dinleyicileri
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

  // Hero'dan gelen ürün seçimini yeni vitrinde hızlı bakış olarak aç
  useEffect(() => {
    if (!pendingTargetProduct || activeTab !== pendingTargetProduct.category) {
      return;
    }

    const target = filteredProducts.find(
      (p) => p.id === pendingTargetProduct.productId
    );

    const timer = window.setTimeout(() => {
      if (target) {
        const entry = triggerMapRef.current.get(target.id);
        if (entry?.buttonEl) {
          lastTriggerRef.current = entry.buttonEl;
        }
        const rect =
          (entry?.plateEl ?? entry?.buttonEl)?.getBoundingClientRect() ?? null;
        setDialogSourceRect(rect);
        setSelectedProductId(target.id);
      }
      setPendingTargetProduct(null);
    }, 180);

    return () => window.clearTimeout(timer);
  }, [pendingTargetProduct, activeTab, filteredProducts]);

  const registerProductTrigger = useCallback(
    (
      productId: string,
      buttonEl: HTMLButtonElement | null,
      plateEl: HTMLDivElement | null
    ) => {
      if (!buttonEl && !plateEl) {
        triggerMapRef.current.delete(productId);
        return;
      }
      triggerMapRef.current.set(productId, { buttonEl, plateEl });
    },
    []
  );

  const handleOpenProductModal = useCallback(
    (
      product: Product,
      triggerEl: HTMLButtonElement | null,
      sourceRect: DOMRect | null
    ) => {
      if (triggerEl) {
        lastTriggerRef.current = triggerEl;
      }
      setDialogSourceRect(sourceRect);
      setSelectedProductId(product.id);
    },
    []
  );

  const getReturnRect = useCallback((productId: string): DOMRect | null => {
    const entry = triggerMapRef.current.get(productId);
    const target = entry?.plateEl ?? entry?.buttonEl;
    return target ? target.getBoundingClientRect() : null;
  }, []);

  const handleStepProduct = useCallback(
    (direction: -1 | 1) => {
      if (filteredProducts.length <= 1 || !selectedProductId) return;
      const currentIdx = filteredProducts.findIndex(
        (p) => p.id === selectedProductId
      );
      const safeIdx = currentIdx < 0 ? 0 : currentIdx;
      const nextIdx =
        (safeIdx + direction + filteredProducts.length) %
        filteredProducts.length;
      const nextProduct = filteredProducts[nextIdx];
      if (nextProduct) {
        setSelectedProductId(nextProduct.id);
      }
    },
    [filteredProducts, selectedProductId]
  );

  const handleCloseModal = useCallback((finalProductId?: string) => {
    setSelectedProductId(null);
    setDialogSourceRect(null);
    const returnBtn = finalProductId
      ? triggerMapRef.current.get(finalProductId)?.buttonEl ??
        lastTriggerRef.current
      : lastTriggerRef.current;
    window.requestAnimationFrame(() => {
      returnBtn?.focus({ preventScroll: true });
    });
  }, []);

  return (
    <section
      id="lezzetlerimiz"
      className="scroll-mt-24 py-8 sm:py-12 lg:py-14 bg-[#FBF7F0]"
    >
      <div className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        {/* Sade Bölüm Başlığı (yalnızca başlık görünür) */}
        <h2 className="text-center font-serif-display font-bold text-2xl sm:text-4xl text-[#2C1810] tracking-tight text-balance mb-5 sm:mb-7">
          Lezzetlerimiz
        </h2>

        {/* Yapışkan Kategori Sekmeleri */}
        <CategoryTabs
          categories={CATEGORIES}
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          prefersReducedMotion={prefersReducedMotion}
        />

        {/* Ekran okuyucular için sekme değişim duyurusu */}
        <div role="status" aria-live="polite" className="sr-only">
          {tabAnnouncement}
        </div>

        {/* Gerçek Cam Pastane Vitrini */}
        <div
          id={`tabpanel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
          tabIndex={0}
          className="focus:outline-none focus-visible:outline-2 focus-visible:outline-[#B8742E] focus-visible:outline-offset-4 rounded-[24px]"
        >
          <VitrinShowcase
            category={activeTab}
            products={filteredProducts}
            prefersReducedMotion={prefersReducedMotion}
            registerProductTrigger={registerProductTrigger}
            onSelectProduct={handleOpenProductModal}
          />
        </div>
      </div>

      {/* Yerinden Büyüyen Sade Hızlı Bakış Penceresi */}
      <ProductDetailModal
        product={selectedProduct}
        sourceRect={dialogSourceRect}
        getReturnRect={getReturnRect}
        hasMultipleProducts={filteredProducts.length > 1}
        onPrevProduct={() => handleStepProduct(-1)}
        onNextProduct={() => handleStepProduct(1)}
        onClose={handleCloseModal}
        prefersReducedMotion={prefersReducedMotion}
      />
    </section>
  );
};
