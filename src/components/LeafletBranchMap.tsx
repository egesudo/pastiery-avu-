import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import type { Map as LeafletMap } from 'leaflet';
import type { Coordinates } from '../config/contactConfig';

interface LeafletBranchMapProps {
  coordinates: Coordinates;
  businessName: string;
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
  ariaLabel,
  onFallbackToIframe,
}) => {
  const mapHostRef = useRef<HTMLDivElement | null>(null);
  const onFallbackRef = useRef(onFallbackToIframe);
  onFallbackRef.current = onFallbackToIframe;

  const prefersReducedMotion = useReducedMotion();
  const reducedMotionRef = useRef(Boolean(prefersReducedMotion));
  reducedMotionRef.current = Boolean(prefersReducedMotion);

  useEffect(() => {
    const hostEl = mapHostRef.current;
    if (!hostEl) return;

    let isCancelled = false;
    let mapInstance: LeafletMap | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let tileLoadTimeoutId: number | null = null;
    let fallbackTriggered = false;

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

        // Geçici işaretçi: Aşama 2 öncesi basit kakao renkli nokta (L.divIcon)
        const tempMarkerIcon = L.divIcon({
          className: 'pastry-temp-marker',
          html: false,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        });

        L.marker([lat, lng], {
          icon: tempMarkerIcon,
          interactive: false,
          keyboard: false,
          alt: `${businessName} konumu`,
        }).addTo(map);

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => {
            if (!isCancelled && mapInstance) {
              mapInstance.invalidateSize({ animate: false });
            }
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
      if (tileLoadTimeoutId !== null) {
        window.clearTimeout(tileLoadTimeoutId);
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (mapInstance) {
        mapInstance.remove();
        mapInstance = null;
      }
    };
  }, [coordinates.lat, coordinates.lng, businessName]);

  return (
    <div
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
    </div>
  );
};
