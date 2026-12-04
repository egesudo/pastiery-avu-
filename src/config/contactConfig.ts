import { siteConfig } from './site';

export type DayOfWeek =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface DaySchedule {
  /** İlgili günde şubenin açık olup olmadığı (false ise kapalı gün) */
  isOpen: boolean;
  /** 24 saat biçiminde açılış saati (ör. "07:00") */
  open?: string;
  /** 24 saat biçiminde kapanış saati (gece yarısını aşıyorsa ertesi günü gösterir, ör. "01:00") */
  close?: string;
  /** Gece yarısını aşan çalışma saatleri için açık vardiya bayrağı */
  crossesMidnight?: boolean;
}

export type WeeklyOpeningHours = Record<DayOfWeek, DaySchedule>;

export interface OpeningHoursConfig {
  /** Ekranda ve JSON-LD içinde gösterilecek özet saat metni */
  display: string;
  /** Gün bazlı haftalık program (Pazartesi–Pazar, kapalı gün & gece yarısı aşımı destekli) */
  schedule: WeeklyOpeningHours;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export type MapProvider = 'leaflet-osm' | 'iframe';

export interface ContactConfig {
  businessName: string;
  branchName: string;
  addressLine: string;
  shortAddressLine: string;
  phone: string | null;
  whatsappNumber: string;
  whatsappDefaultMessage: string;
  coordinates: Coordinates | null;
  openingHours: OpeningHoursConfig | null;
  timezone: 'Europe/Istanbul';
  storefrontImage: string | null;
  googleMapsUrl: string;
  googleMapsEmbedUrl: string;
  mapProvider: MapProvider;
}

/**
 * Google Maps embed/paylaşım adreslerinde kodlanmış @lat,lng veya !2d/!3d koordinatlarını ayıklar.
 * Yalnızca metin sorgusu (?q=...) içeren URL'lerde tahmin yürütmez, null döner.
 */
export function extractCoordinatesFromEmbedUrl(
  embedUrl?: string
): Coordinates | null {
  if (!embedUrl) return null;

  const atMatch = embedUrl.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng };
    }
  }

  const pbLngMatch = embedUrl.match(/!2d(-?\d+(?:\.\d+)?)/);
  const pbLatMatch = embedUrl.match(/!3d(-?\d+(?:\.\d+)?)/);
  if (pbLatMatch && pbLngMatch) {
    const lat = Number(pbLatMatch[1]);
    const lng = Number(pbLngMatch[1]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng };
    }
  }

  const queryCoordMatch = embedUrl.match(
    /[?&](?:q|ll|center)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:&|$)/
  );
  if (queryCoordMatch) {
    const lat = Number(queryCoordMatch[1]);
    const lng = Number(queryCoordMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng };
    }
  }

  return null;
}

export const contactConfig: ContactConfig = {
  businessName: siteConfig.name,
  branchName: siteConfig.branchName,
  addressLine: siteConfig.address,
  shortAddressLine: 'Karadut Sokağı No:14, Halkalı Merkez / Küçükçekmece',
  phone: null,
  whatsappNumber: siteConfig.whatsappNumber,
  whatsappDefaultMessage:
    'Merhaba, Gaziantepli Çavuşoğulları Pastaneleri konum ve sipariş hakkında bilgi almak istiyorum.',
  coordinates: extractCoordinatesFromEmbedUrl(siteConfig.mapsEmbedUrl),
  openingHours: null,
  timezone: 'Europe/Istanbul',
  storefrontImage: siteConfig.assets.storefront ?? null,
  googleMapsUrl: siteConfig.mapsDirectionsUrl,
  googleMapsEmbedUrl: siteConfig.mapsEmbedUrl,
  mapProvider: 'leaflet-osm',
};
