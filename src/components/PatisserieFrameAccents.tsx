import React from 'react';

export interface CreamScallopTrimProps {
  /** Ana merkez video çerçevesi için daha geniş dalga ölçeği */
  variant?: 'center' | 'side';
  className?: string;
}

/**
 * Pastane çerçevelerinin üst kenarına zarifçe oturan ince sıkma krema (whipped-cream scallop) şeridi.
 * Fotoğraf ve video alanını kapatmadan üst kenarda sıcak pastane dokusu verir.
 */
export const CreamScallopTrim: React.FC<CreamScallopTrimProps> = React.memo(
  ({ variant = 'side', className = '' }) => {
    const viewBoxWidth = variant === 'center' ? 720 : 420;
    const scallopCount = variant === 'center' ? 18 : 11;
    const step = viewBoxWidth / scallopCount;

    let fillPath = `M0,0 H${viewBoxWidth} V5.5 `;
    let strokePath = `M${viewBoxWidth},5.5 `;

    for (let i = scallopCount - 1; i >= 0; i--) {
      const xEnd = i * step;
      const xStart = (i + 1) * step;
      const xMid = (xStart + xEnd) / 2;
      const dipY = i % 2 === 0 ? 14 : 12.2;
      const segment = `C${xStart - step * 0.18},${dipY} ${xMid + step * 0.22},${dipY} ${xMid},${dipY} C${xMid - step * 0.22},${dipY} ${xEnd + step * 0.18},${dipY} ${xEnd},5.5 `;
      fillPath += segment;
      strokePath += segment;
    }
    fillPath += 'Z';

    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute top-0 inset-x-0 z-10 overflow-hidden leading-none ${className}`.trim()}
      >
        <svg
          viewBox={`0 0 ${viewBoxWidth} 18`}
          preserveAspectRatio="none"
          className={`block w-full ${
            variant === 'center' ? 'h-3.5 sm:h-4' : 'h-3 sm:h-3.5'
          }`}
        >
          {/* Hafif vanilya derinlik gölgesi */}
          <path
            d={strokePath}
            fill="none"
            stroke="var(--icon-vanilya)"
            strokeOpacity="0.95"
            strokeWidth="3.2"
            strokeLinecap="round"
            transform="translate(0, 1.4)"
          />
          {/* Sıkma krema dolgusu */}
          <path d={fillPath} fill="var(--icon-krem)" fillOpacity="0.95" />
          {/* İnce kakao-krem kenar hattı */}
          <path
            d={strokePath}
            fill="none"
            stroke="var(--icon-kakao)"
            strokeOpacity="0.16"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }
);
CreamScallopTrim.displayName = 'CreamScallopTrim';

export interface CocoaCaramelDrizzleProps {
  corner: 'top-left' | 'top-right';
  size?: 'center' | 'side';
  className?: string;
}

/**
 * Çerçeve üst köşelerine yerleşen ölçülü kakao ganaj & karamel sos akış (drizzle) süsü.
 */
export const CocoaCaramelDrizzle: React.FC<CocoaCaramelDrizzleProps> = React.memo(
  ({ corner, size = 'side', className = '' }) => {
    const isRight = corner === 'top-right';
    const sizeClass =
      size === 'center' ? 'w-20 sm:w-24' : 'w-16 sm:w-[74px]';

    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute top-0 ${
          isRight ? 'right-0' : 'left-0'
        } z-20 ${className}`.trim()}
      >
        <svg
          viewBox="0 0 96 64"
          fill="none"
          className={`block ${sizeClass} h-auto ${isRight ? '-scale-x-100' : ''}`}
        >
          {/* Koyu kakao ganaj köşe damlaları */}
          <path
            d="M0,0 H78 C72,6 68,12 61,11 C55,10 54,19 48,20 C42,21 41,11 35,13 C29,15 29,34 23,35 C17,36 17,19 11,22 C6,24 6,46 0,48 Z"
            fill="var(--icon-kakao)"
            fillOpacity="0.88"
          />
          {/* Süt çikolatası yumuşak parıltı vurgusu */}
          <path
            d="M7,11 C13,8 21,11 25,18 C27,21 25,27 23,28"
            stroke="var(--icon-sut-cikolatasi)"
            strokeOpacity="0.6"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Altın karamel ince sos şeridi */}
          <path
            d="M3,5 C16,7 22,22 30,20 C37,18 39,9 48,11 C56,13 61,7 71,4"
            stroke="var(--icon-karamel)"
            strokeOpacity="0.92"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          {/* Küçük karamel damlası */}
          <circle
            cx="23"
            cy="42"
            r="2.2"
            fill="var(--icon-karamel)"
            fillOpacity="0.88"
          />
        </svg>
      </div>
    );
  }
);
CocoaCaramelDrizzle.displayName = 'CocoaCaramelDrizzle';
