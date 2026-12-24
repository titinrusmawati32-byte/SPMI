// Ilustrasi vektor modern bergaya 3D-soft-clay selaras referensi UI (tanpa dependensi eksternal)
export function heroDeskSvg(variant = 'light') {
  const isBlue = variant === 'blue';
  const desk = isBlue ? '#2F3FA8' : '#3E50A3';
  const deskTop = isBlue ? '#DCE3FF' : '#D5DDF9';
  const screenBg = isBlue ? '#263063' : '#2C3768';
  const skin = '#FFD1BA';
  const cheek = '#F7A896';
  const hat = '#E67E66';
  const shirt = '#FFFFFF';
  const pants = '#4C62DC';
  const leaf = '#46B37E';
  const pot = '#78C7A0';
  return `<svg class="hero-art" viewBox="0 0 320 220" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="hdGrad_${variant}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${isBlue ? '#FFFFFF' : '#586BE8'}" stop-opacity="${isBlue ? '0.18' : '0.14'}"/>
        <stop offset="100%" stop-color="${isBlue ? '#9FB1FF' : '#8A9BF5'}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <!-- Soft backdrop blob -->
    <ellipse cx="170" cy="196" rx="126" ry="12" fill="${isBlue ? '#2A39A6' : '#CBD3EE'}" opacity="${isBlue ? '0.42' : '0.55'}"/>
    <circle cx="176" cy="108" r="78" fill="url(#hdGrad_${variant})"/>
    <!-- Decorative sparkle dots -->
    <circle cx="62" cy="64" r="5" fill="${isBlue ? '#C7D2FF' : '#D0D8F9'}"/>
    <circle cx="272" cy="54" r="7" fill="${isBlue ? '#B6C3FF' : '#C6D1F7'}"/>
    <rect x="256" y="88" width="12" height="12" rx="4" transform="rotate(24 256 88)" fill="${isBlue ? '#8EA3FF' : '#B7C5F5'}" opacity="0.7"/>
    <!-- Desk legs -->
    <rect x="78" y="138" width="9" height="58" rx="4.5" fill="${desk}"/>
    <rect x="242" y="138" width="9" height="58" rx="4.5" fill="${desk}"/>
    <!-- Character legs -->
    <path d="M150 132 L134 176 L124 172" stroke="${pants}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M180 132 L198 176 L208 172" stroke="${pants}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="123" cy="176" rx="10" ry="5" fill="#2A335C"/>
    <ellipse cx="209" cy="176" rx="10" ry="5" fill="#2A335C"/>
    <!-- Chair back -->
    <rect x="148" y="132" width="38" height="14" rx="7" fill="${isBlue ? '#394CB8' : '#7D8FE8'}"/>
    <!-- Character torso -->
    <path d="M144 98 C144 88 188 88 188 98 L192 134 L140 134 Z" fill="${shirt}"/>
    <path d="M156 96 L166 108 L176 96" stroke="#D7DDF5" stroke-width="2.5" stroke-linecap="round"/>
    <!-- Left arm reaching monitor -->
    <path d="M147 104 L126 118 L138 130" stroke="${shirt}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="139" cy="130" r="6" fill="${skin}"/>
    <!-- Right waving arm -->
    <path d="M186 104 L212 86 L220 58" stroke="${shirt}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="220" cy="56" r="7" fill="${skin}"/>
    <path d="M216 52 L214 44 M220 50 L220 42 M224 52 L227 45" stroke="${skin}" stroke-width="3" stroke-linecap="round"/>
    <!-- Head & Hat -->
    <circle cx="166" cy="74" r="19" fill="${skin}"/>
    <circle cx="158" cy="77" r="3" fill="${cheek}" opacity="0.65"/>
    <circle cx="174" cy="77" r="3" fill="${cheek}" opacity="0.65"/>
    <circle cx="160" cy="71" r="2.2" fill="#2A335C"/>
    <circle cx="172" cy="71" r="2.2" fill="#2A335C"/>
    <path d="M162 80 Q166 84 170 80" stroke="#A65C4E" stroke-width="2" stroke-linecap="round" fill="none"/>
    <!-- Hat brim & crown -->
    <ellipse cx="166" cy="60" rx="30" ry="7" fill="${hat}"/>
    <path d="M149 60 C150 45 182 45 183 60 Z" fill="#D56C54"/>
    <!-- Desk surface -->
    <rect x="64" y="130" width="204" height="11" rx="5.5" fill="${deskTop}"/>
    <rect x="64" y="136" width="204" height="5" rx="2.5" fill="${isBlue ? '#B9C7FB' : '#BBC6EE'}"/>
    <!-- Desktop Monitor -->
    <rect x="76" y="84" width="58" height="39" rx="6" fill="${screenBg}"/>
    <rect x="81" y="89" width="48" height="29" rx="3" fill="#4152A8"/>
    <rect x="86" y="95" width="16" height="16" rx="2.5" fill="#7D91F8"/>
    <rect x="106" y="96" width="18" height="4" rx="2" fill="#DDE4FF"/>
    <rect x="106" y="103" width="13" height="4" rx="2" fill="#A6B6FF"/>
    <rect x="101" y="123" width="8" height="7" fill="${screenBg}"/>
    <rect x="93" y="128" width="24" height="3.5" rx="1.75" fill="${screenBg}"/>
    <!-- Laptop -->
    <path d="M196 102 L238 96 L246 128 L200 130 Z" fill="#E05B6A"/>
    <path d="M202 106 L234 102 L239 124 L205 126 Z" fill="#F9C1C8" opacity="0.45"/>
    <rect x="184" y="127" width="60" height="4" rx="2" fill="${screenBg}"/>
    <!-- Plant -->
    <rect x="44" y="170" width="24" height="22" rx="6" fill="${pot}"/>
    <rect x="41" y="167" width="30" height="6" rx="3" fill="#59AE83"/>
    <path d="M56 167 C56 150 42 146 39 136 C49 136 56 144 56 155" fill="${leaf}"/>
    <path d="M56 167 C56 148 70 144 74 134 C64 134 57 142 56 154" fill="#329967"/>
    <path d="M56 167 C56 152 54 136 56 128 C62 135 61 151 56 167" fill="#5BD196"/>
    <!-- Floating chart card -->
    <g transform="translate(226, 40)">
      <rect width="50" height="36" rx="8" fill="#FFFFFF" opacity="0.96"/>
      <rect x="9" y="20" width="6" height="9" rx="3" fill="#C4CFF8"/>
      <rect x="19" y="14" width="6" height="15" rx="3" fill="#5567E8"/>
      <rect x="29" y="10" width="6" height="19" rx="3" fill="#3E50A3"/>
      <rect x="39" y="16" width="5" height="13" rx="2.5" fill="#7C90F6"/>
    </g>
  </svg>`;
}
