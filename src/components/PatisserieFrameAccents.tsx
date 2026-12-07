import React from 'react';

export interface CreamScallopTrimProps {
  /** Ana merkez video çerçevesi için daha geniş dalga ölçeği */
  variant?: 'center' | 'side';
  tone?: 'cream' | 'editorial';
  className?: string;
}

/**
 * Geleneksel pastane tentesinden esinlenen ölçülü, zarif fırfır kenar detayı.
 * Fotoğraf ve video alanını kapatmadan üst kenarda sade bir mimari doku sunar.
 */
export const CreamScallopTrim: React.FC<CreamScallopTrimProps> = React.memo(
  ({ variant = 'side', tone = 'editorial', className = '' }) => {
    const viewBoxWidth = variant === 'center' ? 720 : 420;
    const scallopCount = variant === 'center' ? 16 : 10;
    const step = viewBoxWidth / scallopCount;

    let fillPath = `M0,0 H${viewBoxWidth} V5 `;
    let strokePath = `M${viewBoxWidth},5 `;

    for (let i = scallopCount - 1; i >= 0; i--) {
      const xEnd = i * step;
      const xStart = (i + 1) * step;
      const xMid = (xStart + xEnd) / 2;
      const dipY = 12.6;
      const segment = `C${xStart - step * 0.16},${dipY} ${xMid + step * 0.2},${dipY} ${xMid},${dipY} C${xMid - step * 0.2},${dipY} ${xEnd + step * 0.16},${dipY} ${xEnd},5 `;
      fillPath += segment;
      strokePath += segment;
    }
    fillPath += 'Z';

    const isEditorial = tone === 'editorial';

    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute top-0 inset-x-0 z-10 overflow-hidden leading-none ${className}`.trim()}
      >
        <svg
          viewBox={`0 0 ${viewBoxWidth} 16`}
          preserveAspectRatio="none"
          className={`block w-full ${
            variant === 'center' ? 'h-3 sm:h-3.5' : 'h-2.5 sm:h-3'
          }`}
        >
          {isEditorial ? (
            <>
              {/* Ölçülü terracotta üst tente şeridi */}
              <rect x="0" y="0" width={viewBoxWidth} height="2.4" fill="#B87553" fillOpacity="0.45" />
              {/* Vanilya krem fırfır dolgusu */}
              <path d={fillPath} fill="#FFF9EF" fillOpacity="0.96" />
              {/* İnce karamel bej dikiş hattı */}
              <path
                d={strokePath}
                fill="none"
                stroke="#D9C5A5"
                strokeOpacity="0.9"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <path
                d={strokePath}
                fill="none"
                stroke="var(--icon-vanilya)"
                strokeOpacity="0.95"
                strokeWidth="3.2"
                strokeLinecap="round"
                transform="translate(0, 1.4)"
              />
              <path d={fillPath} fill="var(--icon-krem)" fillOpacity="0.95" />
              <path
                d={strokePath}
                fill="none"
                stroke="var(--icon-kakao)"
                strokeOpacity="0.16"
                strokeWidth="1.15"
                strokeLinecap="round"
              />
            </>
          )}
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

export interface ChocolateDripTrimProps {
  variant?: 'center' | 'side';
  isRevealed?: boolean;
  delayMs?: number;
  className?: string;
}

/**
 * Pastane ruhunu yansıtan zarif üst kenar çikolata ganaj & karamel damlası çerçevesi.
 * Görünüm alanına ilk girişte yukarıdan aşağıya doğru akışkan biçimde süzülür.
 */
export const ChocolateDripTrim: React.FC<ChocolateDripTrimProps> = React.memo(
  ({ variant = 'side', isRevealed = true, delayMs = 0, className = '' }) => {
    const isCenter = variant === 'center';
    const dripPath = isCenter
      ? 'M0,0 H480 V7.5 C466,7.5 462,19 452,19 C442,19 439,8.5 426,8.5 C411,8.5 406,24.5 395,24.5 C384,24.5 381,9 366,9 C352,9 348,16.5 338,16.5 C328,16.5 324,7.5 308,7.5 C292,7.5 288,22 276,22 C264,22 261,8 244,8 C228,8 223,17 212,17 C201,17 198,7.5 182,7.5 C166,7.5 161,25 149,25 C137,25 134,8.5 118,8.5 C104,8.5 99,18 88,18 C77,18 74,7.5 58,7.5 C43,7.5 38,21 27,21 C16,21 13,8 0,8 Z'
      : 'M0,0 H420 V7 C406,7 401,18.5 391,18.5 C381,18.5 378,8 364,8 C348,8 343,22 332,22 C321,22 318,8.5 302,8.5 C286,8.5 281,16 270,16 C259,16 256,7.5 240,7.5 C224,7.5 219,23.5 208,23.5 C197,23.5 193,8 176,8 C160,8 155,17.5 144,17.5 C133,17.5 129,7.5 113,7.5 C97,7.5 92,20.5 81,20.5 C70,20.5 66,8 50,8 C36,8 31,16.5 21,16.5 C11,16.5 8,7.5 0,7.5 Z';

    const sheenPath = isCenter
      ? 'M18,4.2 C72,4.8 118,3.6 184,4.4 C248,5.2 312,3.5 382,4.3 C418,4.7 446,4 466,4.2'
      : 'M16,4 C68,4.6 122,3.4 188,4.2 C252,5 316,3.4 404,4.1';

    const viewWidth = isCenter ? 480 : 420;

    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute top-0 inset-x-0 z-20 overflow-hidden pb-1 leading-none ${className}`.trim()}
      >
        <svg
          viewBox={`0 0 ${viewWidth} 27`}
          preserveAspectRatio="none"
          style={{ ['--drip-delay' as string]: `${delayMs}ms` }}
          className={`chocolate-drip-trim ${
            isRevealed ? 'is-dripping' : ''
          } block w-full drop-shadow-[0_3px_5px_rgba(59,35,20,0.28)] ${
            isCenter ? 'h-5 sm:h-6' : 'h-[18px] sm:h-5'
          }`}
        >
          {/* Koyu kakao ganaj akışı */}
          <path d={dripPath} fill="#3B2314" />
          {/* Üst kenarda süt çikolatası derinliği */}
          <rect x="0" y="0" width={viewWidth} height="5" fill="#4D2D1A" />
          {/* İnce karamel & parlak ganaj ışık yansıması */}
          <path
            d={sheenPath}
            fill="none"
            stroke="#C98A3E"
            strokeOpacity="0.62"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          {isCenter ? (
            <>
              <circle cx="149" cy="19.5" r="1.4" fill="#7A4A2B" fillOpacity="0.68" />
              <circle cx="395" cy="19" r="1.4" fill="#7A4A2B" fillOpacity="0.68" />
              <circle cx="276" cy="17" r="1.2" fill="#7A4A2B" fillOpacity="0.62" />
            </>
          ) : (
            <>
              <circle cx="208" cy="18" r="1.35" fill="#7A4A2B" fillOpacity="0.65" />
              <circle cx="332" cy="17" r="1.25" fill="#7A4A2B" fillOpacity="0.62" />
            </>
          )}
        </svg>
      </div>
    );
  }
);
ChocolateDripTrim.displayName = 'ChocolateDripTrim';

export interface AtmosphereDiagonalSketchesProps {
  isRevealed?: boolean;
}

/**
 * "Sıcak Yuva, Taze Tezgâh" bölümünün sağ üst ve sol alt köşelerini çaprazlama süsleyen
 * Gaziantep baklavası, Antep fıstığı ve ince belli çay fincanı/bardağı el çizimi eskizleri.
 */
export const AtmosphereDiagonalSketches: React.FC<AtmosphereDiagonalSketchesProps> =
  React.memo(({ isRevealed = true }) => {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute inset-0 overflow-hidden z-0 transition-opacity duration-700 motion-reduce:transition-none ${
          isRevealed ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* SAĞ ÜST ÇAPRAZ VİNYET: Katmanlı Gaziantep Baklava Dilimleri + Antep Fıstığı Dalı */}
        <svg
          viewBox="0 0 320 260"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="absolute -top-2 -right-4 sm:top-2 sm:right-3 lg:top-4 lg:right-8 xl:right-12 w-36 sm:w-52 lg:w-64 xl:w-72 h-auto opacity-65 sm:opacity-90"
        >
          {/* Noktalı zarif zanaat yayı */}
          <path
            d="M36 46C102 24 156 58 214 34"
            stroke="#566E31"
            strokeOpacity="0.28"
            strokeWidth="1.25"
            strokeDasharray="3 6"
          />

          {/* Gaziantep Fıstığı Dalı ve Açık Fıstıklar */}
          <g strokeWidth="1.4">
            <path
              d="M94 94C118 76 146 66 176 58"
              stroke="#4D632B"
              strokeOpacity="0.34"
            />
            {/* Yapraklar */}
            <path
              d="M118 79C112 67 118 55 130 52C132 64 127 74 118 79Z"
              fill="#627638"
              fillOpacity="0.1"
              stroke="#4D632B"
              strokeOpacity="0.32"
            />
            <path
              d="M148 66C152 54 164 47 175 50C171 61 160 67 148 66Z"
              fill="#627638"
              fillOpacity="0.1"
              stroke="#4D632B"
              strokeOpacity="0.32"
            />
            {/* Kabuklu açık Antep fıstığı (üst) */}
            <g transform="translate(88 94) rotate(-18)">
              <ellipse
                cx="0"
                cy="0"
                rx="13"
                ry="8.5"
                fill="#FFF9EF"
                fillOpacity="0.55"
                stroke="#493126"
                strokeOpacity="0.3"
              />
              <path
                d="M-11 -1C-3 -4 6 -3 12 0"
                stroke="#493126"
                strokeOpacity="0.28"
              />
              <ellipse
                cx="1"
                cy="1.5"
                rx="6.2"
                ry="3.6"
                fill="#627638"
                fillOpacity="0.26"
                stroke="#4D632B"
                strokeOpacity="0.38"
              />
            </g>
            {/* İkinci açık fıstık (sağda) */}
            <g transform="translate(184 54) rotate(22)">
              <ellipse
                cx="0"
                cy="0"
                rx="11"
                ry="7.5"
                fill="#FFF9EF"
                fillOpacity="0.5"
                stroke="#493126"
                strokeOpacity="0.28"
              />
              <ellipse
                cx="0.8"
                cy="1"
                rx="5"
                ry="3"
                fill="#627638"
                fillOpacity="0.24"
                stroke="#4D632B"
                strokeOpacity="0.35"
              />
            </g>
          </g>

          {/* Gaziantep Baklava Dilimleri (2'li elmas tabak kompozisyonu) */}
          <g strokeWidth="1.45">
            {/* Zarif sunum tabağı çizgisi */}
            <ellipse
              cx="222"
              cy="178"
              rx="66"
              ry="16"
              fill="#FFF9EF"
              fillOpacity="0.4"
              stroke="#493126"
              strokeOpacity="0.24"
            />
            <path
              d="M168 182C196 191 248 191 276 182"
              stroke="#493126"
              strokeOpacity="0.18"
            />

            {/* Arka Baklava Dilimi */}
            <path
              d="M180 156L212 135L247 141L216 164Z"
              fill="#B87553"
              fillOpacity="0.13"
              stroke="#493126"
              strokeOpacity="0.32"
            />
            <path
              d="M180 156V169L216 177L247 154V141"
              fill="#D9A66C"
              fillOpacity="0.1"
              stroke="#493126"
              strokeOpacity="0.3"
            />
            {/* Katmanlı yufka çizgileri */}
            <path
              d="M183 161.5L216 169L244 147M183 165.5L216 173L244 151"
              stroke="#8C593A"
              strokeOpacity="0.28"
            />

            {/* Ön Baklava Dilimi */}
            <path
              d="M212 169L244 148L278 154L247 177Z"
              fill="#C98A3E"
              fillOpacity="0.16"
              stroke="#493126"
              strokeOpacity="0.34"
            />
            <path
              d="M212 169V181L247 189L278 166V154"
              fill="#D9A66C"
              fillOpacity="0.12"
              stroke="#493126"
              strokeOpacity="0.32"
            />
            <path
              d="M215 174.5L247 182L275 160M215 178L247 185.5L275 163.5"
              stroke="#8C593A"
              strokeOpacity="0.3"
            />

            {/* Tepe Antep fıstığı tozu serpmesi */}
            <circle cx="215" cy="149" r="2.2" fill="#627638" fillOpacity="0.45" />
            <circle cx="220" cy="151" r="1.4" fill="#4D632B" fillOpacity="0.4" />
            <circle cx="246" cy="162" r="2.3" fill="#627638" fillOpacity="0.48" />
            <circle cx="251" cy="160" r="1.5" fill="#4D632B" fillOpacity="0.42" />
            <circle cx="242" cy="164" r="1.3" fill="#627638" fillOpacity="0.36" />
          </g>

          {/* Küçük yıldız & un zerrecikleri */}
          <path
            d="M276 92L278 97L283 99L278 101L276 106L274 101L269 99L274 97Z"
            stroke="#566E31"
            strokeOpacity="0.34"
            strokeWidth="1.2"
          />
          <circle cx="256" cy="78" r="1.8" fill="#627638" fillOpacity="0.32" />
          <circle cx="292" cy="126" r="1.6" fill="#B87553" fillOpacity="0.34" />
        </svg>

        {/* SOL ALT ÇAPRAZ VİNYET: İnce Belli Çay Bardağı, Buhar & Antep Fıstıklı İkram */}
        <svg
          viewBox="0 0 310 230"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="hidden sm:block absolute bottom-1 left-2 lg:bottom-2 lg:left-8 xl:left-12 w-44 sm:w-52 lg:w-64 h-auto opacity-75 sm:opacity-90"
        >
          {/* Çay Buharı Kıvrımları */}
          <g stroke="#566E31" strokeOpacity="0.28" strokeWidth="1.3">
            <path d="M84 58C79 47 89 37 83 25" />
            <path d="M98 54C94 42 104 33 98 20" />
            <path d="M111 60C108 50 116 42 111 32" />
          </g>

          {/* İnce Belli Türk Çayı Bardağı & Çay Tabağı */}
          <g strokeWidth="1.45">
            {/* Çay tabağı */}
            <ellipse
              cx="96"
              cy="176"
              rx="48"
              ry="11"
              fill="#FFF9EF"
              fillOpacity="0.48"
              stroke="#493126"
              strokeOpacity="0.3"
            />
            <ellipse
              cx="96"
              cy="176"
              rx="25"
              ry="5.2"
              stroke="#493126"
              strokeOpacity="0.2"
            />

            {/* Bardak silueti (ince belli) */}
            <path
              d="M68 78C71 96 76 112 73 128C69 148 73 168 82 174H110C119 168 123 148 119 128C116 112 121 96 124 78Z"
              fill="#FFF9EF"
              fillOpacity="0.42"
              stroke="#493126"
              strokeOpacity="0.34"
            />
            {/* Çay demi yüzeyi & sıcak amber rengi */}
            <path
              d="M73.5 104C77 116 77 124 75 133C72 150 75 166 83 171H109C117 166 120 150 117 133C115 124 115 116 118.5 104C109 107.5 83 107.5 73.5 104Z"
              fill="#B87553"
              fillOpacity="0.16"
            />
            <ellipse
              cx="96"
              cy="78"
              rx="28"
              ry="5.5"
              stroke="#493126"
              strokeOpacity="0.34"
            />
            <path
              d="M74 103C84 107.5 108 107.5 118 103"
              stroke="#B87553"
              strokeOpacity="0.42"
            />
            {/* Çay kaşığı sapı */}
            <path
              d="M118 172L134 148"
              stroke="#493126"
              strokeOpacity="0.28"
              strokeWidth="1.7"
            />
            <circle
              cx="135.5"
              cy="146"
              r="2.4"
              fill="#FFF9EF"
              stroke="#493126"
              strokeOpacity="0.28"
            />
          </g>

          {/* Eşlikçi Baklava Dilimi & Antep Fıstıkları */}
          <g strokeWidth="1.35">
            <path
              d="M158 176L183 160L210 165L186 182Z"
              fill="#C98A3E"
              fillOpacity="0.14"
              stroke="#493126"
              strokeOpacity="0.3"
            />
            <path
              d="M158 176V185L186 191L210 174V165"
              stroke="#493126"
              strokeOpacity="0.26"
            />
            <circle cx="185" cy="170.5" r="2" fill="#627638" fillOpacity="0.44" />

            {/* Saçılmış fıstıklar & yaprak */}
            <g transform="translate(40 144) rotate(-25)">
              <ellipse
                cx="0"
                cy="0"
                rx="10"
                ry="6.8"
                fill="#FFF9EF"
                fillOpacity="0.52"
                stroke="#493126"
                strokeOpacity="0.28"
              />
              <ellipse
                cx="0.5"
                cy="1"
                rx="4.8"
                ry="2.8"
                fill="#627638"
                fillOpacity="0.26"
                stroke="#4D632B"
                strokeOpacity="0.36"
              />
            </g>
            <g transform="translate(226 184) rotate(14)">
              <ellipse
                cx="0"
                cy="0"
                rx="9.5"
                ry="6.5"
                fill="#FFF9EF"
                fillOpacity="0.5"
                stroke="#493126"
                strokeOpacity="0.26"
              />
              <ellipse
                cx="-0.5"
                cy="0.8"
                rx="4.4"
                ry="2.6"
                fill="#627638"
                fillOpacity="0.24"
                stroke="#4D632B"
                strokeOpacity="0.34"
              />
            </g>

            {/* Bağlayıcı noktalı çay-fıstık yayı */}
            <path
              d="M138 188C164 202 198 198 228 194"
              stroke="#566E31"
              strokeOpacity="0.24"
              strokeDasharray="3 5.5"
            />
            <circle cx="54" cy="118" r="1.7" fill="#627638" fillOpacity="0.32" />
            <circle cx="150" cy="134" r="1.6" fill="#B87553" fillOpacity="0.32" />
          </g>
        </svg>
      </div>
    );
  });
AtmosphereDiagonalSketches.displayName = 'AtmosphereDiagonalSketches';

