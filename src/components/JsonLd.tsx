import React from 'react';
import { siteConfig } from '../config/site';
import {
  SHOP_LAT,
  SHOP_LNG,
  SHOP_PHONE_TEL,
} from './LocationContact';
import {
  TRUSTED_FACEBOOK_HOSTS,
  TRUSTED_INSTAGRAM_HOSTS,
  sanitizeOriginUrl,
  sanitizeSafeHref,
  serializeJsonLdSafe,
} from '../utils/security';

/**
 * Schema.org LocalBusiness (Bakery) JSON-LD yapılandırılmış verisi.
 * Tüm köken ve dış URL'ler doğrulanır; HTML kırılım karakterleri güvenli serileştirilir.
 */
export const JsonLd: React.FC = () => {
  const origin = sanitizeOriginUrl(
    typeof window !== 'undefined' ? window.location.origin : undefined,
    'https://cavusogullaripastaneleri.com'
  );

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Bakery',
    name: siteConfig.name,
    alternateName: siteConfig.alternateName,
    url: origin,
    telephone: SHOP_PHONE_TEL,
    logo: `${origin}${siteConfig.assets.logoFallback}`,
    image: `${origin}${siteConfig.assets.storefrontFallback}`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Karadut Sokağı No:14',
      addressLocality: 'Halkalı Merkez, Küçükçekmece',
      addressRegion: 'İstanbul',
      postalCode: '34303',
      addressCountry: 'TR',
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ],
        opens: '09:00',
        closes: '23:59',
      },
    ],
  };

  if (
    typeof SHOP_LAT === 'number' &&
    Number.isFinite(SHOP_LAT) &&
    typeof SHOP_LNG === 'number' &&
    Number.isFinite(SHOP_LNG)
  ) {
    schema.geo = {
      '@type': 'GeoCoordinates',
      latitude: SHOP_LAT,
      longitude: SHOP_LNG,
    };
  }

  const sameAs: string[] = [];
  const safeInstagram = sanitizeSafeHref(
    siteConfig.instagram,
    TRUSTED_INSTAGRAM_HOSTS,
    ''
  );
  const safeFacebook = sanitizeSafeHref(
    siteConfig.facebook,
    TRUSTED_FACEBOOK_HOSTS,
    ''
  );
  if (safeInstagram) sameAs.push(safeInstagram);
  if (safeFacebook) sameAs.push(safeFacebook);
  if (sameAs.length > 0) {
    schema.sameAs = sameAs;
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(schema) }}
    />
  );
};
