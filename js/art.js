// Ilustrasi vektor modern bergaya 3D-soft-clay selaras palet Holst (tanpa dependensi eksternal)
export function heroDeskSvg(variant = 'light') {
  const isDark = variant === 'blue' || variant === 'dark';
  const desk = isDark ? '#182230' : '#334155';
  const deskTop = isDark ? '#F2E6D6' : '#E8D9C5';
  const deskEdge = isDark ? '#C8A99D' : '#D5BAAC';
  const screenBg = isDark ? '#151E2B' : '#1E293B';
  const skin = '#F6CEBA';
  const cheek = '#C8A99D';
  const hat = '#C8A99D';
  const hatCrown = '#B18B7D';
  const shirt = '#FFFFFF';
  const pants = isDark ? '#5C6B66' : '#334155';
  const shoe = '#1E293B';
  const leaf = '#5C6B66';
  const pot = '#C8A99D';
  return `<svg class="hero-art" viewBox="0 0 320 220" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="hdGrad_${variant}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${isDark ? '#F2E6D6' : '#C8A99D'}" stop-opacity="${isDark ? '0.22' : '0.26'}"/>
        <stop offset="100%" stop-color="${isDark ? '#C8A99D' : '#5C6B66'}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <!-- Soft backdrop blob -->
    <ellipse cx="170" cy="196" rx="126" ry="12" fill="${isDark ? '#0F1722' : '#D7C6B3'}" opacity="${isDark ? '0.45' : '0.52'}"/>
    <circle cx="176" cy="108" r="78" fill="url(#hdGrad_${variant})"/>
    <!-- Decorative sparkle dots -->
    <circle cx="62" cy="64" r="5" fill="${isDark ? '#F2E6D6' : '#C8A99D'}" opacity="0.85"/>
    <circle cx="272" cy="54" r="7" fill="${isDark ? '#C8A99D' : '#8A7D7B'}" opacity="0.65"/>
    <rect x="256" y="88" width="12" height="12" rx="4" transform="rotate(24 256 88)" fill="${isDark ? '#8A7D7B' : '#5C6B66'}" opacity="0.5"/>
    <!-- Desk legs -->
    <rect x="78" y="138" width="9" height="58" rx="4.5" fill="${desk}"/>
    <rect x="242" y="138" width="9" height="58" rx="4.5" fill="${desk}"/>
    <!-- Character legs -->
    <path d="M150 132 L134 176 L124 172" stroke="${pants}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M180 132 L198 176 L208 172" stroke="${pants}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="123" cy="176" rx="10" ry="5" fill="${shoe}"/>
    <ellipse cx="209" cy="176" rx="10" ry="5" fill="${shoe}"/>
    <!-- Chair back -->
    <rect x="148" y="132" width="38" height="14" rx="7" fill="${isDark ? '#5C6B66' : '#8A7D7B'}"/>
    <!-- Character torso -->
    <path d="M144 98 C144 88 188 88 188 98 L192 134 L140 134 Z" fill="${shirt}"/>
    <path d="M156 96 L166 108 L176 96" stroke="#D9CFC3" stroke-width="2.5" stroke-linecap="round"/>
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
    <circle cx="160" cy="71" r="2.2" fill="#1E293B"/>
    <circle cx="172" cy="71" r="2.2" fill="#1E293B"/>
    <path d="M162 80 Q166 84 170 80" stroke="#8A5C52" stroke-width="2" stroke-linecap="round" fill="none"/>
    <!-- Hat brim & crown -->
    <ellipse cx="166" cy="60" rx="30" ry="7" fill="${hat}"/>
    <path d="M149 60 C150 45 182 45 183 60 Z" fill="${hatCrown}"/>
    <!-- Desk surface -->
    <rect x="64" y="130" width="204" height="11" rx="5.5" fill="${deskTop}"/>
    <rect x="64" y="136" width="204" height="5" rx="2.5" fill="${deskEdge}"/>
    <!-- Desktop Monitor -->
    <rect x="76" y="84" width="58" height="39" rx="6" fill="${screenBg}"/>
    <rect x="81" y="89" width="48" height="29" rx="3" fill="#334155"/>
    <rect x="86" y="95" width="16" height="16" rx="2.5" fill="#C8A99D"/>
    <rect x="106" y="96" width="18" height="4" rx="2" fill="#F2E6D6"/>
    <rect x="106" y="103" width="13" height="4" rx="2" fill="#8A7D7B"/>
    <rect x="101" y="123" width="8" height="7" fill="${screenBg}"/>
    <rect x="93" y="128" width="24" height="3.5" rx="1.75" fill="${screenBg}"/>
    <!-- Laptop -->
    <path d="M196 102 L238 96 L246 128 L200 130 Z" fill="#C8A99D"/>
    <path d="M202 106 L234 102 L239 124 L205 126 Z" fill="#F2E6D6" opacity="0.6"/>
    <rect x="184" y="127" width="60" height="4" rx="2" fill="${screenBg}"/>
    <!-- Plant -->
    <rect x="44" y="170" width="24" height="22" rx="6" fill="${pot}"/>
    <rect x="41" y="167" width="30" height="6" rx="3" fill="#8A7D7B"/>
    <path d="M56 167 C56 150 42 146 39 136 C49 136 56 144 56 155" fill="${leaf}"/>
    <path d="M56 167 C56 148 70 144 74 134 C64 134 57 142 56 154" fill="#46544F"/>
    <path d="M56 167 C56 152 54 136 56 128 C62 135 61 151 56 167" fill="#778782"/>
    <!-- Floating chart card -->
    <g transform="translate(226, 40)">
      <rect width="50" height="36" rx="8" fill="#FFFFFF" opacity="0.96"/>
      <rect x="9" y="20" width="6" height="9" rx="3" fill="#F2E6D6"/>
      <rect x="19" y="14" width="6" height="15" rx="3" fill="#C8A99D"/>
      <rect x="29" y="10" width="6" height="19" rx="3" fill="#334155"/>
      <rect x="39" y="16" width="5" height="13" rx="2.5" fill="#5C6B66"/>
    </g>
  </svg>`;
}
