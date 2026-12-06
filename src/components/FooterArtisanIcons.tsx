import React, { useId } from 'react';
import type { ProductCategory } from '../data/products';

interface LineIconProps {
  className?: string;
}

const LINE_SVG_PROPS = {
  viewBox: '0 0 24 24',
  width: 18,
  height: 18,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  focusable: false,
  'aria-hidden': true as const,
};

export const FooterPinIcon: React.FC<LineIconProps> = ({ className = '' }) => (
  <svg {...LINE_SVG_PROPS} className={`shrink-0 ${className}`.trim()}>
    <path d="M12 20.5C12 20.5 6.2 15.2 6.2 10.6C6.2 7.3 8.8 4.8 12 4.8C15.2 4.8 17.8 7.3 17.8 10.6C17.8 15.2 12 20.5 12 20.5Z" />
    <circle cx="12" cy="10.5" r="2.1" />
  </svg>
);

export const FooterClockIcon: React.FC<LineIconProps> = ({ className = '' }) => (
  <svg {...LINE_SVG_PROPS} className={`shrink-0 ${className}`.trim()}>
    <circle cx="12" cy="12" r="8.2" />
    <path d="M12 7.6V12L14.9 13.7" />
  </svg>
);

export const FooterInstagramIcon: React.FC<LineIconProps> = ({ className = '' }) => (
  <svg {...LINE_SVG_PROPS} className={`shrink-0 ${className}`.trim()}>
    <rect x="4" y="4" width="16" height="16" rx="4.5" />
    <circle cx="12" cy="12" r="3.4" />
    <circle cx="16.4" cy="7.6" r="0.7" fill="currentColor" stroke="none" />
  </svg>
);

export const FooterFacebookIcon: React.FC<LineIconProps> = ({ className = '' }) => (
  <svg {...LINE_SVG_PROPS} className={`shrink-0 ${className}`.trim()}>
    <path d="M15.2 4.2H13C11.1 4.2 9.8 5.5 9.8 7.4V10.2H7.4V13.4H9.8V20.2H13V13.4H15.4L16 10.2H13V7.6C13 6.9 13.5 6.5 14.2 6.5H15.2V4.2Z" />
  </svg>
);

export const FooterChevronIcon: React.FC<LineIconProps> = ({ className = '' }) => (
  <svg {...LINE_SVG_PROPS} className={`shrink-0 ${className}`.trim()}>
    <path d="M6.5 9.5L12 15L17.5 9.5" />
  </svg>
);

export const FooterArrowUpIcon: React.FC<LineIconProps> = ({ className = '' }) => (
  <svg {...LINE_SVG_PROPS} className={`shrink-0 ${className}`.trim()}>
    <path d="M12 18.8V5.4" />
    <path d="M6.8 10.4L12 5.2L17.2 10.4" />
  </svg>
);

export const FooterCategoryLineIcon: React.FC<{
  category: ProductCategory;
  className?: string;
}> = ({ category, className = '' }) => {
  const cls = `shrink-0 ${className}`.trim();

  if (category === 'yas-pasta') {
    return (
      <svg {...LINE_SVG_PROPS} className={cls}>
        <circle cx="12" cy="5.6" r="1.7" />
        <path d="M12 3.9C12.3 3 13 2.5 13.8 2.4" />
        <path d="M4.6 19.2V11.8C4.6 10.6 5.6 9.6 6.8 9.6H17.2C18.4 9.6 19.4 10.6 19.4 11.8V19.2H4.6Z" />
        <path d="M4.6 13.4C6.2 14.1 7.3 12.8 8.7 12.8C10.1 12.8 10.6 14.4 12 14.4C13.4 14.4 13.9 12.8 15.3 12.8C16.7 12.8 17.8 14.1 19.4 13.4" />
        <path d="M4.6 16.6H19.4" />
      </svg>
    );
  }

  if (category === 'ekler-ibiza') {
    return (
      <svg {...LINE_SVG_PROPS} className={cls}>
        <rect x="3.8" y="7.4" width="16.4" height="9.2" rx="4.6" />
        <path d="M4 11.6C6.1 12.5 8.5 12.6 10.8 12C12 11.7 12.6 12.2 12.6 13.2C12.6 14.3 13.2 15 14 15C14.8 15 15.4 14.3 15.4 13.2C15.4 12.1 16 11.5 16.9 11.8C18 12.1 19 12 20 11.5" />
        <path d="M7.6 9.6H11.4" />
      </svg>
    );
  }

  if (category === 'kuru-pasta') {
    return (
      <svg {...LINE_SVG_PROPS} className={cls}>
        <path d="M12 4.6C13.1 4.6 13.9 5.3 14.9 5.5C15.9 5.7 17 5.4 17.7 6.2C18.4 6.9 18.1 8 18.4 9C18.7 10 19.4 10.8 19.4 12C19.4 13.1 18.7 13.9 18.4 14.9C18.1 15.9 18.4 17 17.7 17.7C17 18.4 15.9 18.1 14.9 18.4C13.9 18.7 13.1 19.4 12 19.4C10.9 19.4 10.1 18.7 9.1 18.4C8.1 18.1 7 18.4 6.3 17.7C5.6 17 5.9 15.9 5.6 14.9C5.3 13.9 4.6 13.1 4.6 12C4.6 10.9 5.3 10.1 5.6 9.1C5.9 8.1 5.6 7 6.3 6.3C7 5.6 8.1 5.9 9.1 5.6C10.1 5.3 10.9 4.6 12 4.6Z" />
        <circle cx="12" cy="12" r="2.4" />
      </svg>
    );
  }

  return (
    <svg {...LINE_SVG_PROPS} className={cls}>
      <ellipse cx="12" cy="10" rx="6.4" ry="2.2" />
      <path d="M5.6 10.2C5.6 14.1 8.3 16.8 12 16.8C15.7 16.8 18.4 14.1 18.4 10.2" />
      <path d="M12 16.8V19.6" />
      <path d="M9.2 19.6H14.8" />
      <path d="M10 9.8C11.1 9.2 12.9 9.2 14 9.8" />
    </svg>
  );
};

interface FooterArtisanBackdropProps {
  isRevealed?: boolean;
}

/**
 * Footer arka planı için sıcak tarif defteri dokusu + çok tonlu
 * (kakao kahve #3E2723, muted terracotta #A4523A, yumuşak karamel #B8742E)
 * el çizimi Fransız & Türk artizan pastane illüstrasyonları.
 */
export const FooterArtisanBackdrop: React.FC<FooterArtisanBackdropProps> = React.memo(
  ({ isRevealed = true }) => {
    const patternId = useId().replace(/:/g, '');

    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute inset-0 overflow-hidden footer-backdrop-layer ${
          isRevealed ? 'is-revealed' : ''
        }`}
      >
        {/* 1. Geleneksel pastane tarif defteri kâğıt dokusu + ince satır çizgileri */}
        <svg className="absolute inset-0 w-full h-full">
          <defs>
            <pattern
              id={`recipe-paper-${patternId}`}
              width="128"
              height="128"
              patternUnits="userSpaceOnUse"
            >
              {/* İnce tarif defteri yatay satır çizgileri */}
              <path
                d="M0 32H128M0 64H128M0 96H128M0 128H128"
                stroke="#5D4037"
                strokeOpacity="0.052"
                strokeWidth="0.75"
                strokeDasharray="4 2"
              />
              {/* Un zerrecikleri & el yapımı kâğıt lifleri */}
              <circle cx="18" cy="16" r="0.95" fill="#B8742E" fillOpacity="0.14" />
              <circle cx="66" cy="48" r="0.75" fill="#3E2723" fillOpacity="0.1" />
              <circle cx="108" cy="20" r="0.85" fill="#A4523A" fillOpacity="0.12" />
              <circle cx="42" cy="112" r="0.8" fill="#3E2723" fillOpacity="0.09" />
              <circle cx="116" cy="84" r="1.0" fill="#B8742E" fillOpacity="0.13" />
              <path
                d="M12 84C17 82.5 21 85 25 83"
                stroke="#3E2723"
                strokeOpacity="0.065"
                strokeWidth="0.8"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M84 46C89 48 93 45.5 98 47.5"
                stroke="#A4523A"
                strokeOpacity="0.06"
                strokeWidth="0.8"
                strokeLinecap="round"
                fill="none"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#recipe-paper-${patternId})`} />
        </svg>

        {/* Tarif defteri sol kenar çizgisi */}
        <div className="hidden sm:block absolute inset-y-0 left-5 lg:left-9 w-px bg-[#A4523A]/[0.14]" />

        {/* 2. ÜST KENAR GENİŞ YATAY SÜSLEME ŞERİDİ (Üç sütunun üstünde zarif bağlantı çizgisi, yıldızlar & un) */}
        <svg
          viewBox="0 0 1440 76"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          preserveAspectRatio="xMidYMin slice"
          className="hidden md:block absolute top-1.5 inset-x-0 w-full h-14 lg:h-16"
        >
          {/* Sol & sağ köşeleri bağlayan çok hafif el çizimi noktalı kurdele */}
          <path
            d="M44 48C140 24 230 52 330 30"
            stroke="#B8742E"
            strokeOpacity="0.22"
            strokeWidth="1.2"
            strokeDasharray="3 6"
          />
          <path
            d="M1110 30C1210 52 1300 24 1396 48"
            stroke="#B8742E"
            strokeOpacity="0.22"
            strokeWidth="1.2"
            strokeDasharray="3 6"
          />
          {/* Üst-sol küçük kurabiye & un taneleri */}
          <g className="footer-float-a">
            <path
              d="M362 24C366 22.5 370 25 372 28.5C375 31 374 35.5 370.5 37.5C369 41.5 364 43 360.5 41C356 42.5 352 40 351 36C348 33.5 349 29 352.5 27C353.5 23 358.5 21.5 362 24Z"
              fill="#B8742E"
              fillOpacity="0.07"
              stroke="#A4523A"
              strokeOpacity="0.28"
              strokeWidth="1.25"
            />
            <circle cx="361.5" cy="32" r="2.6" stroke="#B8742E" strokeOpacity="0.3" strokeWidth="1.1" />
          </g>
          {/* Üst-sağ küçük buğday başağı & yıldızlar */}
          <g className="footer-float-c">
            <path
              d="M1078 22L1080 27L1085 29L1080 31L1078 36L1076 31L1071 29L1076 27Z"
              stroke="#A4523A"
              strokeOpacity="0.3"
              strokeWidth="1.2"
            />
            <circle cx="1052" cy="24" r="1.7" fill="#B8742E" fillOpacity="0.28" />
            <circle cx="1096" cy="40" r="1.4" fill="#3E2723" fillOpacity="0.2" />
            <circle cx="394" cy="22" r="1.6" fill="#B8742E" fillOpacity="0.28" />
            <circle cx="332" cy="44" r="1.4" fill="#A4523A" fillOpacity="0.24" />
          </g>
        </svg>

        {/* 3. MASAÜSTÜ & TABLET — SOL KENAR VİNYETİ: Doğum günü pastası, baklava, sütlü tatlı, çırpıcı, kurabiye & buğday */}
        <svg
          viewBox="0 0 340 330"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="hidden md:block absolute left-1 lg:left-3 bottom-1 w-[175px] lg:w-[235px] xl:w-[275px] h-auto"
        >
          {/* Çift katlı ayaklı doğum günü pastası */}
          <g strokeWidth="1.45">
            {/* Pasta standı */}
            <path
              d="M24 276C50 281 102 281 128 275.5"
              stroke="#3E2723"
              strokeOpacity="0.28"
            />
            <path
              d="M74 279C74.5 291 73 301 69.5 307M78 279C78 291 80 301 83 307"
              stroke="#3E2723"
              strokeOpacity="0.26"
            />
            <ellipse
              cx="76"
              cy="308.5"
              rx="25"
              ry="4.2"
              fill="#B8742E"
              fillOpacity="0.06"
              stroke="#3E2723"
              strokeOpacity="0.26"
            />
            {/* Alt pasta katı */}
            <path
              d="M34 275.5L35.5 236C36 231.5 40 229 44.5 229H107.5C112 229 116 232 116.5 236.5L118 275"
              fill="#B8742E"
              fillOpacity="0.055"
              stroke="#3E2723"
              strokeOpacity="0.28"
            />
            {/* Krema akışı */}
            <path
              d="M35.5 240C42 246.5 48.5 239 55 241.5C61.5 244 65 252.5 71 249.5C77 246.5 81.5 239 88 242C94.5 245 99 251.5 105 247.5C109.5 244.5 113.5 241 116 242"
              stroke="#B8742E"
              strokeOpacity="0.34"
            />
            {/* Üst pasta katı */}
            <path
              d="M48 228.5L49.5 202.5C50 199 53 197 57 197H95C99 197 102 199.5 102.5 203L104 228.5"
              fill="#A4523A"
              fillOpacity="0.05"
              stroke="#3E2723"
              strokeOpacity="0.28"
            />
            <path
              d="M49 208C56 213.5 61.5 206.5 68.5 209.5C75 212 81 216 87 210.5C92.5 206 97.5 210.5 103 208.5"
              stroke="#A4523A"
              strokeOpacity="0.32"
            />
            {/* Meyveler & doğum günü mumu */}
            <circle cx="61" cy="193.5" r="3.2" fill="#A4523A" fillOpacity="0.1" stroke="#A4523A" strokeOpacity="0.34" />
            <circle cx="92" cy="193.5" r="3.2" fill="#A4523A" fillOpacity="0.1" stroke="#A4523A" strokeOpacity="0.34" />
            <path
              d="M74 196.5V180.5C74 179.2 78.2 179.2 78.2 180.5V196.5"
              stroke="#3E2723"
              strokeOpacity="0.28"
            />
            <path
              d="M76 176.5C73.2 173 74.2 167.8 76.2 165.2C78.5 168 79.3 173 76 176.5Z"
              fill="#B8742E"
              fillOpacity="0.14"
              stroke="#B8742E"
              strokeOpacity="0.38"
            />
          </g>

          {/* Geleneksel Türk Baklava Dilimleri & Sütlü Tatlı Kâsesi */}
          <g strokeWidth="1.35">
            <path
              d="M142 300C166 305.5 200 305.5 224 300"
              stroke="#3E2723"
              strokeOpacity="0.24"
            />
            <path
              d="M150 293L169 277L200 278L183 295Z"
              fill="#B8742E"
              fillOpacity="0.08"
              stroke="#B8742E"
              strokeOpacity="0.34"
            />
            <path
              d="M150 293V298.5L183 300L200 283.5V278"
              stroke="#3E2723"
              strokeOpacity="0.26"
            />
            <path
              d="M158 286.5L190 287.5M155 290L187 291"
              stroke="#B8742E"
              strokeOpacity="0.26"
            />
            {/* Fıstık & meyve detayları */}
            <circle cx="175" cy="283.5" r="1.6" fill="#A4523A" fillOpacity="0.32" />
            <circle cx="180" cy="285.5" r="1.2" fill="#B8742E" fillOpacity="0.34" />

            {/* Sütlü tatlı kâsesi */}
            <path
              d="M192 230C206 226 224 226 236 230C235 246.5 225 256.5 214 256.5C203 256.5 193 246.5 192 230Z"
              fill="#B8742E"
              fillOpacity="0.05"
              stroke="#3E2723"
              strokeOpacity="0.26"
            />
            <path
              d="M194 235.5C202 239 210 234 218 236.5C225 239 230 236 234.5 235"
              stroke="#B8742E"
              strokeOpacity="0.32"
            />
            <path
              d="M214 256.5V270M204 270.5C210 269.5 218 269.5 224 270.5"
              stroke="#3E2723"
              strokeOpacity="0.25"
            />
            <circle cx="214" cy="225.5" r="2.7" fill="#A4523A" fillOpacity="0.12" stroke="#A4523A" strokeOpacity="0.32" />
          </g>

          {/* Pastacı Çırpıcısı (Whisk) & Narin Buğday Başağı */}
          <g strokeWidth="1.35">
            <path
              d="M36 144L54 108"
              stroke="#3E2723"
              strokeOpacity="0.28"
              strokeWidth="2.3"
            />
            <path
              d="M54 108C58 92 70 72 82 76.5C91 80.5 72 99 54 108Z"
              stroke="#3E2723"
              strokeOpacity="0.26"
            />
            <path
              d="M54 108C55 88 66 69 77 74.5C85 78.5 70 97 54 108"
              stroke="#B8742E"
              strokeOpacity="0.3"
            />

            {/* Buğday başağı */}
            <g className="footer-float-b">
              <path
                d="M112 164C120 132 135 102 156 70"
                stroke="#B8742E"
                strokeOpacity="0.34"
              />
              <path
                d="M156 70C156 60 162 53 169 49C168 58 163 65 156 70Z"
                fill="#B8742E"
                fillOpacity="0.08"
                stroke="#B8742E"
                strokeOpacity="0.34"
              />
              <path
                d="M142 92C134 85 133 76 137 68C144 75 146 83 142 92Z"
                fill="#B8742E"
                fillOpacity="0.07"
                stroke="#B8742E"
                strokeOpacity="0.32"
              />
              <path
                d="M147 90C156 86 164 79 165 70C156 73 149 81 147 90Z"
                fill="#B8742E"
                fillOpacity="0.07"
                stroke="#B8742E"
                strokeOpacity="0.32"
              />
              <path
                d="M130 114C122 107 121 98 125 90C132 97 134 106 130 114Z"
                fill="#B8742E"
                fillOpacity="0.06"
                stroke="#B8742E"
                strokeOpacity="0.3"
              />
              <path
                d="M135 112C144 108 152 101 153 92C144 95 137 103 135 112Z"
                fill="#B8742E"
                fillOpacity="0.06"
                stroke="#B8742E"
                strokeOpacity="0.3"
              />
            </g>
          </g>

          {/* Organik Kurabiye + Bağlayıcı Kıvrım + Yıldız & Un */}
          <g className="footer-float-a">
            <path
              d="M128 206C134 204 139 208 142 213C146 216 145 223 140 226C138 232 131 234 126 231C120 234 114 230 113 224C108 221 109 214 114 211C115 205 122 202 128 206Z"
              fill="#A4523A"
              fillOpacity="0.06"
              stroke="#A4523A"
              strokeOpacity="0.3"
              strokeWidth="1.3"
            />
            <circle cx="127.5" cy="218.5" r="4.2" stroke="#B8742E" strokeOpacity="0.32" strokeWidth="1.25" />
          </g>

          <path
            d="M84 156C97 146 110 160 121 174C130 185 143 189 158 182"
            stroke="#3E2723"
            strokeOpacity="0.2"
            strokeWidth="1.2"
            strokeDasharray="3 5.5"
          />
          <g className="footer-float-c" stroke="#A4523A" strokeOpacity="0.32" strokeWidth="1.25">
            <path d="M92 130V138M88 134H96" />
            <path d="M188 150L190.5 155.5L196 158L190.5 160.5L188 166L185.5 160.5L180 158L185.5 155.5Z" />
            <circle cx="216" cy="186" r="1.7" fill="#B8742E" fillOpacity="0.34" stroke="none" />
            <circle cx="48" cy="172" r="1.6" fill="#B8742E" fillOpacity="0.32" stroke="none" />
          </g>
        </svg>

        {/* 4. MASAÜSTÜ & TABLET — SAĞ KENAR VİNYETİ: Kruvasan, Ekler, Pasta Dilimi, Sıkma Torbası, Merdane & Buğday */}
        <svg
          viewBox="0 0 360 340"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="hidden md:block absolute right-1 lg:right-3 top-2 w-[185px] lg:w-[245px] xl:w-[290px] h-auto"
        >
          {/* Kruvasan (sağ üst) */}
          <g strokeWidth="1.45">
            <path
              d="M214 54C228 36 258 30 284 40C305 48 318 66 317 85C307 89 296 84 290 77C278 68 255 64 238 70C228 74 219 68 214 54Z"
              fill="#B8742E"
              fillOpacity="0.07"
              stroke="#3E2723"
              strokeOpacity="0.28"
            />
            <path
              d="M236 43C244 51 247 60 245 68M260 36C266 47 267 58 264 67M285 42C288 53 287 64 283 74"
              stroke="#B8742E"
              strokeOpacity="0.34"
            />
          </g>

          {/* Çikolata Soslu Ekler */}
          <g strokeWidth="1.45">
            <rect
              x="216"
              y="114"
              width="82"
              height="34"
              rx="17"
              transform="rotate(-8 257 131)"
              fill="#3E2723"
              fillOpacity="0.045"
              stroke="#3E2723"
              strokeOpacity="0.28"
            />
            <path
              d="M218 132C230 137 244 129.5 256 132.5C268 135.5 278 126.5 294 124.5"
              stroke="#A4523A"
              strokeOpacity="0.32"
            />
            <path
              d="M232 122L251 118M261 116L276 114"
              stroke="#B8742E"
              strokeOpacity="0.32"
            />
          </g>

          {/* Katmanlı Pasta Dilimi */}
          <g strokeWidth="1.4">
            <path
              d="M172 266C192 272.5 226 272.5 245 266"
              stroke="#3E2723"
              strokeOpacity="0.25"
            />
            <path
              d="M178 259L229 240L237 261L182 263Z"
              fill="#B8742E"
              fillOpacity="0.06"
              stroke="#3E2723"
              strokeOpacity="0.28"
            />
            <path
              d="M179 259L181 244L229 227L236 242"
              stroke="#3E2723"
              strokeOpacity="0.28"
            />
            <path
              d="M180 250.5L232 233.5M181 255.5L234 238"
              stroke="#B8742E"
              strokeOpacity="0.32"
            />
            {/* Çilek */}
            <path
              d="M203 232C201 225 205 218.5 210.5 218.5C216 218.5 219 225 216 232C213 235 206 235 203 232Z"
              fill="#A4523A"
              fillOpacity="0.11"
              stroke="#A4523A"
              strokeOpacity="0.34"
            />
          </g>

          {/* Sıkma Torbası (Piping Bag) & Krema İpi */}
          <g strokeWidth="1.35">
            <path
              d="M274 176L320 229L303 240L265 184Z"
              fill="#B8742E"
              fillOpacity="0.055"
              stroke="#3E2723"
              strokeOpacity="0.27"
            />
            <path
              d="M265 184L256 174.5L271 174"
              stroke="#B8742E"
              strokeOpacity="0.34"
            />
            <path
              d="M253 171C241 163 227 170 223 181C219 191 230 198 238 191"
              stroke="#A4523A"
              strokeOpacity="0.3"
              strokeDasharray="3 4.5"
            />
          </g>

          {/* Merdane (Rolling Pin) */}
          <g strokeWidth="1.35">
            <g transform="rotate(-22 284 290)">
              <rect
                x="244"
                y="282"
                width="78"
                height="16"
                rx="5"
                fill="#B8742E"
                fillOpacity="0.065"
                stroke="#3E2723"
                strokeOpacity="0.28"
              />
              <path
                d="M227 290H244M322 290H339"
                stroke="#B8742E"
                strokeOpacity="0.34"
                strokeWidth="2.2"
              />
              <circle cx="225" cy="290" r="2.7" stroke="#3E2723" strokeOpacity="0.26" />
              <circle cx="341" cy="290" r="2.7" stroke="#3E2723" strokeOpacity="0.26" />
            </g>

            {/* Küçük buğday başağı */}
            <g className="footer-float-d">
              <path
                d="M174 114C166 94 156 76 142 62"
                stroke="#B8742E"
                strokeOpacity="0.3"
              />
              <path
                d="M142 62C136 56 135 48 140 42C145 48 146 56 142 62Z"
                fill="#B8742E"
                fillOpacity="0.07"
                stroke="#B8742E"
                strokeOpacity="0.3"
              />
              <path
                d="M155 82C148 79 144 73 145 66C152 69 156 75 155 82Z"
                stroke="#B8742E"
                strokeOpacity="0.28"
              />
              <path
                d="M158 78C165 73 169 66 167 59C160 64 157 71 158 78Z"
                stroke="#B8742E"
                strokeOpacity="0.28"
              />
            </g>
          </g>

          {/* Yüzen küçük yıldızlar & un zerreleri */}
          <g className="footer-float-c">
            <path
              d="M196 152L198.5 157.5L204 160L198.5 162.5L196 168L193.5 162.5L188 160L193.5 157.5Z"
              stroke="#B8742E"
              strokeOpacity="0.34"
              strokeWidth="1.25"
            />
            <path
              d="M148 182V190M144 186H152"
              stroke="#A4523A"
              strokeOpacity="0.32"
              strokeWidth="1.25"
            />
            <circle cx="170" cy="146" r="1.8" fill="#B8742E" fillOpacity="0.32" />
            <circle cx="296" cy="160" r="1.6" fill="#A4523A" fillOpacity="0.28" />
            <circle cx="204" cy="96" r="1.5" fill="#3E2723" fillOpacity="0.24" />
          </g>
        </svg>

        {/* 5. MOBİL KÖŞE VİNYETLERİ (< md): Temiz okunabilirliği koruyan sağ-üst kruvasan & sol-alt pasta + baklava */}
        <svg
          viewBox="0 0 150 130"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="md:hidden absolute right-0 top-2 w-32 h-auto"
        >
          <path
            d="M48 42C58 28 81 24 100 32C116 38 126 52 124 66C116 69 108 65 103 60C94 54 77 50 64 55C56 58 50 53 48 42Z"
            fill="#B8742E"
            fillOpacity="0.07"
            stroke="#3E2723"
            strokeOpacity="0.26"
            strokeWidth="1.35"
          />
          <path
            d="M66 34C71 40 73 46 72 52M85 28C89 36 90 44 87 52M103 33C105 41 104 49 101 57"
            stroke="#B8742E"
            strokeOpacity="0.32"
            strokeWidth="1.3"
          />
          <g className="footer-float-c">
            <path
              d="M36 68L38 72.5L42.5 74.5L38 76.5L36 81L34 76.5L29.5 74.5L34 72.5Z"
              stroke="#A4523A"
              strokeOpacity="0.3"
              strokeWidth="1.2"
            />
            <circle cx="56" cy="78" r="1.6" fill="#B8742E" fillOpacity="0.3" />
            <circle cx="114" cy="84" r="1.4" fill="#3E2723" fillOpacity="0.22" />
          </g>
        </svg>

        <svg
          viewBox="0 0 160 120"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="md:hidden absolute left-0 bottom-16 w-32 h-auto"
        >
          <path
            d="M16 90L62 72L68 92L20 94Z"
            fill="#B8742E"
            fillOpacity="0.065"
            stroke="#3E2723"
            strokeOpacity="0.26"
            strokeWidth="1.35"
          />
          <path
            d="M17 90L19 76L62 60L67 74"
            stroke="#3E2723"
            strokeOpacity="0.26"
            strokeWidth="1.35"
          />
          <path
            d="M18 83L64 66.5"
            stroke="#B8742E"
            strokeOpacity="0.32"
            strokeWidth="1.25"
          />
          <circle
            cx="43"
            cy="59"
            r="3.2"
            fill="#A4523A"
            fillOpacity="0.1"
            stroke="#A4523A"
            strokeOpacity="0.32"
            strokeWidth="1.25"
          />
          {/* Baklava küçük elmas */}
          <path
            d="M84 94L98 83L120 84L107 95Z"
            fill="#B8742E"
            fillOpacity="0.08"
            stroke="#B8742E"
            strokeOpacity="0.3"
            strokeWidth="1.2"
          />
          <g className="footer-float-b">
            <path
              d="M90 68C95 55 103 44 114 34"
              stroke="#B8742E"
              strokeOpacity="0.28"
              strokeWidth="1.2"
            />
            <path
              d="M114 34C114 28 118 23 123 21C122 27 119 31 114 34Z"
              stroke="#B8742E"
              strokeOpacity="0.28"
              strokeWidth="1.2"
            />
          </g>
        </svg>
      </div>
    );
  }
);
FooterArtisanBackdrop.displayName = 'FooterArtisanBackdrop';
