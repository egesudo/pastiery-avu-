import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useReducedMotion } from 'motion/react';
import type { Map as LeafletMap } from 'leaflet';
import type { Coordinates } from '../config/contactConfig';
import { ShopPin } from './ShopPin';
import { MapInfoCard, type DirectionProviderLink, type MapPinPoint } from './MapInfoCard';

interface LeafletBranchMapProps {
  coordinates: Coordinates;
  businessName: string;
  shortAddress: string;
  storefrontImage: string | null;
  storefrontFallback?: string | null;
  isOpenNow: boolean;
  directionProviders: readonly DirectionProviderLink[];
  isSectionVisible: boolean;
  ariaLabel: string;
  onFallbackToIframe: () => void;
}

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_LOAD_TIMEOUT_MS = 4500;
const MAX_TILE_ERRORS_BEFORE_FALLBACK = 3;
const MAP_BOUND_RADIUS_KM = 1.5;

export const LeafletBranchMap: React.FC<LeafletBranchMapProps> = ({
  coordinates,
  businessName,
  shortAddress,
  storefrontImage,
  storefrontFallback = null,
  isOpenNow,
  directionProviders,
  isSectionVisible,
  ariaLabel,
  onFallbackToIframe,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const mapHostRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const pinRootRef = useRef<Root | null>(null);
  const pinButtonRef = useRef<HTMLButtonElement | null>(null);

  const onFallbackRef = useRef(onFallbackToIframe);
  onFallbackRef.current = onFallbackToIframe;

  const prefersReducedMotion = Boolean(useReducedMotion());
  const reducedMotionRef = useRef(prefersReducedMotion);
  reducedMotionRef.current = prefersReducedMotion;

  const [hasFirstTileLoaded, setHasFirstTileLoaded] = useState(false);
  const [isMapActive, setIsMapActive] = useState(false);
  const [isCardOpen, setIsCardOpen] = useState(false);
  const [pinPoint, setPinPoint] = useState<MapPinPoint | null>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  const isCardOpenRef = useRef(isCardOpen);
  isCardOpenRef.current = isCardOpen;

  const latestPinPropsRef = useRef({
    storefrontImage,
    storefrontFallback,
    businessName,
    hasFirstTileLoaded,
    isSectionVisible,
    isCardOpen,
  });
  latestPinPropsRef.current = {
    storefrontImage,
    storefrontFallback,
    businessName,
    hasFirstTileLoaded,
    isSectionVisible,
    isCardOpen,
  };

  const updateOverlayMetrics = useCallback(
    (map: LeafletMap | null) => {
      const wrapEl = wrapperRef.current;
      if (wrapEl) {
        setContainerSize({
          width: wrapEl.clientWidth,
          height: wrapEl.clientHeight,
        });
      }
      if (map) {
        const pt = map.latLngToContainerPoint([
          coordinates.lat,
          coordinates.lng,
        ]);
        setPinPoint({ x: pt.x, y: pt.y });
      }
    },
    [coordinates.lat, coordinates.lng]
  );

  const handleToggleCard = useCallback(() => {
    const next = !isCardOpenRef.current;
    isCardOpenRef.current = next;
    setIsCardOpen(next);

    const map = mapInstanceRef.current;
    if (next && map) {
      const width = wrapperRef.current?.clientWidth ?? 0;
      if (width >= 640) {
        map.panBy([0, -100], {
          animate: !reducedMotionRef.current,
          duration: 0.35,
        });
      }
      updateOverlayMetrics(map);
    }
  }, [updateOverlayMetrics]);

  const handleToggleCardRef = useRef(handleToggleCard);
  handleToggleCardRef.current = handleToggleCard;

  const handleCloseCard = useCallback(() => {
    setIsCardOpen(false);
  }, []);

  // Harita etkileşim kilidi: etkinleştirilmedikçe sayfa kaydırmasını yakalamaz
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (isMapActive) {
      map.dragging.enable();
      map.scrollWheelZoom.enable();
      map.touchZoom.enable();
    } else {
      map.dragging.disable();
      map.scrollWheelZoom.disable();
      map.touchZoom.disable();
    }
  }, [isMapActive]);

  // Harita dışına dokunulduğunda (mobil/dokunmatik veya dış tık) tekrar kilitle
  useEffect(() => {
    if (!isMapActive) return;

    const handleOutsidePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (wrapperRef.current && target && !wrapperRef.current.contains(target)) {
        setIsMapActive(false);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [isMapActive]);

  useEffect(() => {
    const hostEl = mapHostRef.current;
    if (!hostEl) return;

    let isCancelled = false;
    let mapInstance: LeafletMap | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let resizeRafId: number | null = null;
    let tileLoadTimeoutId: number | null = null;
    let fallbackTriggered = false;
    let localPinRoot: Root | null = null;

    setHasFirstTileLoaded(false);

    const triggerFallback = (reason: string, err?: unknown) => {
      if (isCancelled || fallbackTriggered) return;
      fallbackTriggered = true;
      if (tileLoadTimeoutId !== null) {
        window.clearTimeout(tileLoadTimeoutId);
        tileLoadTimeoutId = null;
      }
      if (err !== undefined) {
        console.warn(`[Konum Haritası] ${reason}`, err);
      } else {
        console.warn(`[Konum Haritası] ${reason}`);
      }
      onFallbackRef.current();
    };

    const initMap = async () => {
      try {
        const [leafletModule] = await Promise.all([
          import('leaflet'),
          import('leaflet/dist/leaflet.css'),
        ]);
        if (isCancelled) return;

        const L = leafletModule.default ?? leafletModule;
        const { lat, lng } = coordinates;

        const latRadiusDeg = MAP_BOUND_RADIUS_KM / 111.32;
        const lngRadiusDeg =
          MAP_BOUND_RADIUS_KM /
          (111.32 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
        const maxBounds = L.latLngBounds(
          [lat - latRadiusDeg, lng - lngRadiusDeg],
          [lat + latRadiusDeg, lng + lngRadiusDeg]
        );

        const reduceMotion = reducedMotionRef.current;

        const map = L.map(hostEl, {
          center: [lat, lng],
          zoom: 17,
          minZoom: 14,
          maxZoom: 19,
          maxBounds,
          maxBoundsViscosity: 0.85,
          scrollWheelZoom: false,
          dragging: false,
          touchZoom: false,
          doubleClickZoom: true,
          boxZoom: true,
          keyboard: true,
          zoomControl: false,
          attributionControl: false,
          zoomAnimation: !reduceMotion,
          fadeAnimation: !reduceMotion,
          markerZoomAnimation: !reduceMotion,
          inertia: !reduceMotion,
        });
        mapInstance = map;
        mapInstanceRef.current = map;

        L.control
          .attribution({
            position: 'bottomleft',
            prefix: false,
          })
          .addTo(map);

        L.control
          .zoom({
            position: 'bottomright',
            zoomInTitle: 'Haritayı yakınlaştır',
            zoomOutTitle: 'Haritayı uzaklaştır',
          })
          .addTo(map);

        let loadedTilesCount = 0;
        let tileErrorCount = 0;

        tileLoadTimeoutId = window.setTimeout(() => {
          if (loadedTilesCount === 0) {
            triggerFallback(
              'OpenStreetMap karoları zamanında yüklenemedi; yedek gömme harita moduna geçiliyor.'
            );
          }
        }, TILE_LOAD_TIMEOUT_MS);

        const tileLayer = L.tileLayer(OSM_TILE_URL, {
          minZoom: 14,
          maxZoom: 19,
          referrerPolicy: 'strict-origin-when-cross-origin',
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
        });

        tileLayer.on('tileload', () => {
          loadedTilesCount += 1;
          if (!isCancelled && loadedTilesCount === 1) {
            setHasFirstTileLoaded(true);
          }
          if (tileLoadTimeoutId !== null) {
            window.clearTimeout(tileLoadTimeoutId);
            tileLoadTimeoutId = null;
          }
        });

        tileLayer.on('tileerror', () => {
          tileErrorCount += 1;
          if (
            tileErrorCount >= MAX_TILE_ERRORS_BEFORE_FALLBACK &&
            loadedTilesCount === 0
          ) {
            triggerFallback(
              `OpenStreetMap karo hataları (${tileErrorCount}) oluştu; yedek gömme harita moduna geçiliyor.`
            );
          }
        });

        tileLayer.addTo(map);

        const pinMountEl = document.createElement('div');
        localPinRoot = createRoot(pinMountEl);
        pinRootRef.current = localPinRoot;

        const shopMarkerIcon = L.divIcon({
          className: 'pastry-shop-pin-outer',
          html: pinMountEl,
          iconSize: [64, 74],
          iconAnchor: [32, 66],
        });

        L.marker([lat, lng], {
          icon: shopMarkerIcon,
          interactive: false,
          keyboard: false,
          zIndexOffset: 250,
          alt: `${businessName} konumu`,
        }).addTo(map);

        const initialPinProps = latestPinPropsRef.current;
        localPinRoot.render(
          <ShopPin
            mode="interactive"
            storefrontImage={initialPinProps.storefrontImage}
            storefrontFallback={initialPinProps.storefrontFallback}
            businessName={initialPinProps.businessName}
            isReady={loadedTilesCount > 0 || initialPinProps.hasFirstTileLoaded}
            isVisible={initialPinProps.isSectionVisible}
            isCardOpen={initialPinProps.isCardOpen}
            onActivate={() => handleToggleCardRef.current()}
            buttonRef={pinButtonRef}
          />
        );

        const handleMapViewportEvent = () => {
          if (!isCancelled) {
            updateOverlayMetrics(map);
          }
        };

        map.on('move', handleMapViewportEvent);
        map.on('zoom', handleMapViewportEvent);
        map.on('resize', handleMapViewportEvent);

        updateOverlayMetrics(map);

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => {
            if (isCancelled || !mapInstance) return;
            if (resizeRafId !== null) {
              window.cancelAnimationFrame(resizeRafId);
            }
            resizeRafId = window.requestAnimationFrame(() => {
              resizeRafId = null;
              if (!isCancelled && mapInstance) {
                mapInstance.invalidateSize({ animate: false });
                updateOverlayMetrics(mapInstance);
              }
            });
          });
          resizeObserver.observe(hostEl);
        }
      } catch (err) {
        triggerFallback(
          'Leaflet kütüphanesi başlatılamadığı için yedek gömme harita moduna geçiliyor.',
          err
        );
      }
    };

    void initMap();

    return () => {
      isCancelled = true;
      mapInstanceRef.current = null;
      if (tileLoadTimeoutId !== null) {
        window.clearTimeout(tileLoadTimeoutId);
      }
      if (resizeRafId !== null) {
        window.cancelAnimationFrame(resizeRafId);
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (localPinRoot) {
        const rootToUnmount = localPinRoot;
        pinRootRef.current = null;
        window.setTimeout(() => {
          rootToUnmount.unmount();
        }, 0);
      }
      if (mapInstance) {
        mapInstance.remove();
        mapInstance = null;
      }
    };
  }, [coordinates.lat, coordinates.lng, businessName, updateOverlayMetrics]);

  // Harita içi ShopPin durumunu React durumlarıyla senkronize tut
  useEffect(() => {
    if (!pinRootRef.current) return;
    pinRootRef.current.render(
      <ShopPin
        mode="interactive"
        storefrontImage={storefrontImage}
        storefrontFallback={storefrontFallback}
        businessName={businessName}
        isReady={hasFirstTileLoaded}
        isVisible={isSectionVisible}
        isCardOpen={isCardOpen}
        onActivate={() => handleToggleCardRef.current()}
        buttonRef={pinButtonRef}
      />
    );
  }, [
    storefrontImage,
    storefrontFallback,
    businessName,
    hasFirstTileLoaded,
    isSectionVisible,
    isCardOpen,
  ]);

  return (
    <div
      ref={wrapperRef}
      onMouseLeave={() => setIsMapActive(false)}
      className="pastry-leaflet-map relative w-full h-full flex-1"
    >
      <div
        ref={mapHostRef}
        aria-label={ariaLabel}
        className="w-full h-full min-h-[320px]"
      />

      {/* Tap-to-activate sayfa kaydırma koruma katmanı */}
      {!isMapActive && (
        <div
          onClick={() => setIsMapActive(true)}
          className="absolute inset-0 z-[550] flex items-end sm:items-center justify-center p-4 cursor-pointer"
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsMapActive(true);
            }}
            className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-[12px] bg-[#FFF9EF]/95 backdrop-blur-sm border border-[#D9C5A5] text-[#493126] text-sm font-bold shadow-[0_8px_22px_-8px_rgba(73,49,38,0.28)] hover:bg-[#DCE2D0] active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#627638]"
          >
            Haritayı kullanmak için dokunun
          </button>
        </div>
      )}

      {/* Leaflet varsayılan popup'ı yerine özel vanilya/pirinç React bilgi kartımız */}
      <MapInfoCard
        isOpen={isCardOpen}
        onClose={handleCloseCard}
        pinPoint={pinPoint}
        containerSize={containerSize}
        businessName={businessName}
        shortAddress={shortAddress}
        isOpenNow={isOpenNow}
        directionProviders={directionProviders}
        triggerButtonRef={pinButtonRef}
      />
    </div>
  );
};
