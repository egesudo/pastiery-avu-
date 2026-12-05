import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useReducedMotion } from 'motion/react';
import type { Map as LeafletMap } from 'leaflet';
import type { Coordinates } from '../config/contactConfig';
import { ShopPin } from './ShopPin';
import { MapInfoCard, type MapPinPoint } from './MapInfoCard';

interface LeafletBranchMapProps {
  coordinates: Coordinates;
  businessName: string;
  branchName: string;
  addressLine: string;
  storefrontImage: string | null;
  whatsappUrl: string;
  directionsUrl: string;
  isSectionVisible: boolean;
  ariaLabel: string;
  onFallbackToIframe: () => void;
}

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_LOAD_TIMEOUT_MS = 4000;
const MAX_TILE_ERRORS_BEFORE_FALLBACK = 3;
const MAP_BOUND_RADIUS_KM = 1.5;

export const LeafletBranchMap: React.FC<LeafletBranchMapProps> = ({
  coordinates,
  businessName,
  branchName,
  addressLine,
  storefrontImage,
  whatsappUrl,
  directionsUrl,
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
  const [isCardOpen, setIsCardOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [pinPoint, setPinPoint] = useState<MapPinPoint | null>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  const isCardOpenRef = useRef(isCardOpen);
  isCardOpenRef.current = isCardOpen;

  const latestPinPropsRef = useRef({
    storefrontImage,
    businessName,
    hasFirstTileLoaded,
    isSectionVisible,
    isCardOpen,
    isDragging,
  });
  latestPinPropsRef.current = {
    storefrontImage,
    businessName,
    hasFirstTileLoaded,
    isSectionVisible,
    isCardOpen,
    isDragging,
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

        // Dükkan çevresinde yaklaşık 1.5 km yarıçaplı sınır kutusu
        const latRadiusDeg = MAP_BOUND_RADIUS_KM / 111.32;
        const lngRadiusDeg =
          MAP_BOUND_RADIUS_KM /
          (111.32 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
        const maxBounds = L.latLngBounds(
          [lat - latRadiusDeg, lng - lngRadiusDeg],
          [lat + latRadiusDeg, lng + lngRadiusDeg]
        );

        // Masaüstünde sürükleme açık; dokunmatik/mobil cihazlarda tek parmak sayfa kaydırması korunur
        const isMobileTouch =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(pointer: coarse) and (hover: none)').matches;
        const reduceMotion = reducedMotionRef.current;

        const map = L.map(hostEl, {
          center: [lat, lng],
          zoom: 16,
          minZoom: 14,
          maxZoom: 18,
          maxBounds,
          maxBoundsViscosity: 0.85,
          scrollWheelZoom: false,
          dragging: !isMobileTouch,
          touchZoom: true,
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
              '4 saniye içinde hiçbir OpenStreetMap karosu yüklenemedi; otomatik olarak yedek Google Haritalar iframe moduna geçiliyor.'
            );
          }
        }, TILE_LOAD_TIMEOUT_MS);

        const tileLayer = L.tileLayer(OSM_TILE_URL, {
          minZoom: 14,
          maxZoom: 18,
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
              `OpenStreetMap karo hataları (${tileErrorCount} kez) oluştu ve hiç karo yüklenemedi; otomatik olarak yedek Google Haritalar iframe moduna geçiliyor.`
            );
          }
        });

        tileLayer.addTo(map);

        // Dış marker sarmalayıcısı Leaflet'in translate konumlandırmasını alır;
        // ShopPin iç sarmalayıcısı yalnızca kendi animasyon transform'larını kullanır.
        const pinMountEl = document.createElement('div');
        localPinRoot = createRoot(pinMountEl);
        pinRootRef.current = localPinRoot;

        const shopMarkerIcon = L.divIcon({
          className: 'pastry-shop-pin-outer',
          html: pinMountEl,
          iconSize: [64, 78],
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
            businessName={initialPinProps.businessName}
            isReady={loadedTilesCount > 0 || initialPinProps.hasFirstTileLoaded}
            isVisible={initialPinProps.isSectionVisible}
            isCardOpen={initialPinProps.isCardOpen}
            isPaused={initialPinProps.isDragging}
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
        map.on('dragstart', () => {
          if (!isCancelled) setIsDragging(true);
        });
        map.on('dragend', () => {
          if (!isCancelled) setIsDragging(false);
        });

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
          'Leaflet harita kütüphanesi yüklenemediği için otomatik olarak yedek Google Haritalar iframe moduna geçiliyor.',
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
        businessName={businessName}
        isReady={hasFirstTileLoaded}
        isVisible={isSectionVisible}
        isCardOpen={isCardOpen}
        isPaused={isDragging}
        onActivate={() => handleToggleCardRef.current()}
        buttonRef={pinButtonRef}
      />
    );
  }, [
    storefrontImage,
    businessName,
    hasFirstTileLoaded,
    isSectionVisible,
    isCardOpen,
    isDragging,
  ]);

  return (
    <div
      ref={wrapperRef}
      className="pastry-leaflet-map relative w-full h-full min-h-[320px] sm:min-h-[400px] flex-1"
    >
      <div
        ref={mapHostRef}
        aria-label={ariaLabel}
        className="w-full h-full min-h-[320px] sm:min-h-[400px]"
      />
      {/* Harita üzerinde okunaklılığı koruyan krem (#F6EEDC) sıcak ton katmanı */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[450] bg-[#F6EEDC]/30 mix-blend-multiply"
      />

      {/* Leaflet varsayılan popup'ı yerine kendi özel React bilgi kartımız */}
      <MapInfoCard
        isOpen={isCardOpen}
        onClose={handleCloseCard}
        pinPoint={pinPoint}
        containerSize={containerSize}
        businessName={businessName}
        branchName={branchName}
        addressLine={addressLine}
        storefrontImage={storefrontImage}
        whatsappUrl={whatsappUrl}
        directionsUrl={directionsUrl}
        triggerButtonRef={pinButtonRef}
      />
    </div>
  );
};
