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

// Maskot Topi SIPBD Beraksi untuk overlay animasi proses login (loading -> sukses)
export function loginMascotSvg(done = false) {
  return `<svg viewBox="0 0 210 196" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle cx="105" cy="100" r="78" fill="#F2E6D6" opacity="${done ? '0.68' : '0.45'}"/>
    ${!done ? `<circle cx="105" cy="100" r="76" stroke="#C8A99D" stroke-width="2" class="lg-sonar"/>` : ''}
    <g class="lg-orbit-svg">
      <circle cx="105" cy="100" r="87" stroke="#C8A99D" stroke-width="2" stroke-dasharray="7 9" opacity="0.72"/>
      <circle cx="105" cy="13" r="4.5" fill="#5C6B66"/>
      <circle cx="192" cy="100" r="3.5" fill="#1E293B"/>
    </g>
    <g class="lg-spark"><path d="M32 48 L35 55 L42 58 L35 61 L32 68 L29 61 L22 58 L29 55 Z" fill="#C8A99D"/></g>
    <g class="lg-spark d2"><path d="M174 42 L176 47 L181 49 L176 51 L174 56 L172 51 L167 49 L172 47 Z" fill="#5C6B66"/></g>
    ${!done ? `
    <g class="lg-pkt-l">
      <rect x="92" y="102" width="24" height="17" rx="4" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.8"/>
      <path d="M93 104 L104 112 L115 104" stroke="#C8A99D" stroke-width="2" stroke-linecap="round"/>
    </g>
    <g class="lg-pkt-r">
      <rect x="93" y="100" width="22" height="20" rx="4" fill="#5C6B66"/>
      <rect x="97" y="106" width="14" height="3" rx="1.5" fill="#F2E6D6"/>
      <rect x="97" y="112" width="9" height="3" rx="1.5" fill="#C8A99D"/>
    </g>` : ''}
    <g class="${done ? 'lg-pop-head' : 'lg-bob'}">
      <path d="M77 104 C77 91 133 91 133 104 L137 148 L73 148 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="2"/>
      <path d="M94 102 L105 115 L116 102" stroke="#C8A99D" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="105" cy="75" r="24" fill="#F6CEBA" stroke="#1E293B" stroke-width="2"/>
      <ellipse cx="91" cy="81" rx="4.5" ry="2.6" fill="#C8A99D" opacity="0.75"/>
      <ellipse cx="119" cy="81" rx="4.5" ry="2.6" fill="#C8A99D" opacity="0.75"/>
      ${done ? `
        <path d="M92 73 Q96 67 100 73" stroke="#1E293B" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M110 73 Q114 67 118 73" stroke="#1E293B" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M97 82 Q105 90 113 82 Z" fill="#C8A99D" stroke="#1E293B" stroke-width="1.8"/>
      ` : `
        <g class="lg-blink">
          <circle cx="96" cy="73" r="3.1" fill="#1E293B"/>
          <circle cx="97" cy="71.8" r="1" fill="#FFFFFF"/>
          <circle cx="114" cy="73" r="3.1" fill="#1E293B"/>
          <circle cx="115" cy="71.8" r="1" fill="#FFFFFF"/>
        </g>
        <path d="M99 83 Q105 88 111 83" stroke="#8A5C52" stroke-width="2.3" stroke-linecap="round"/>
      `}
      <g class="lg-hat">
        <ellipse cx="105" cy="56" rx="35" ry="8" fill="#C8A99D" stroke="#1E293B" stroke-width="2"/>
        <path d="M84 56 C86 37 124 37 126 56 Z" fill="#B18B7D" stroke="#1E293B" stroke-width="2"/>
        <path d="M86 52 H124" stroke="#5C6B66" stroke-width="3.5" stroke-linecap="round"/>
      </g>
      ${done ? `
        <path d="M77 109 C63 98 56 80 61 68" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round"/>
        <path d="M77 109 C63 98 56 80 61 68" stroke="#1E293B" stroke-width="2" stroke-linecap="round" fill="none"/>
        <circle cx="61" cy="67" r="6.5" fill="#F6CEBA" stroke="#1E293B" stroke-width="2"/>
        <path d="M133 109 C147 98 154 80 149 68" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round"/>
        <path d="M133 109 C147 98 154 80 149 68" stroke="#1E293B" stroke-width="2" stroke-linecap="round" fill="none"/>
        <circle cx="149" cy="67" r="6.5" fill="#F6CEBA" stroke="#1E293B" stroke-width="2"/>
      ` : `
        <g class="lg-tap-l">
          <path d="M78 112 L69 128 L87 132" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="88" cy="132" r="5.5" fill="#F6CEBA" stroke="#1E293B" stroke-width="1.8"/>
        </g>
        <g class="lg-tap-r">
          <path d="M132 112 L141 128 L123 132" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="122" cy="132" r="5.5" fill="#F6CEBA" stroke="#1E293B" stroke-width="1.8"/>
        </g>
      `}
    </g>
    <rect x="44" y="144" width="122" height="10" rx="5" fill="#E8D9C5" stroke="#1E293B" stroke-width="2"/>
    <path d="M81 117 H129 L124 144 H86 Z" fill="#1E293B"/>
    <path d="M86 121 H124 L120 140 H90 Z" fill="#334155"/>
    <circle cx="105" cy="131" r="3.5" fill="${done ? '#5C6B66' : '#F2E6D6'}" class="${done ? '' : 'lg-glow'}"/>
    ${done ? `
      <g class="lg-pop-badge">
        <circle cx="152" cy="44" r="18" fill="#5C6B66" stroke="#FFFFFF" stroke-width="3"/>
        <path d="M144 44 L150 50 L161 38" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      </g>` : ''}
  </svg>`;
}

// Roket Besar Interaktif & Lucu untuk animasi Keluar -> menuju Halaman Login
export function logoutRocketSvg() {
  return `<svg viewBox="0 0 280 280" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <radialGradient id="rkSky" cx="50%" cy="45%" r="55%">
        <stop offset="0%" stop-color="#334155"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </radialGradient>
      <linearGradient id="rkBody" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="100%" stop-color="#F2E6D6"/>
      </linearGradient>
    </defs>
    <!-- Lingkaran Angkasa Besar -->
    <circle cx="140" cy="140" r="120" fill="url(#rkSky)" stroke="rgba(242,230,214,0.35)" stroke-width="2.5"/>
    <circle cx="140" cy="140" r="128" stroke="#C8A99D" stroke-width="1.8" stroke-dasharray="8 11" opacity="0.5"/>

    <!-- Planet & Bulan Imut Mengambang -->
    <g class="rk-planet">
      <circle cx="52" cy="72" r="14" fill="#C8A99D"/>
      <ellipse cx="52" cy="72" rx="23" ry="6" transform="rotate(-18 52 72)" stroke="#F2E6D6" stroke-width="2.5"/>
      <circle cx="48" cy="69" r="3" fill="#F2E6D6" opacity="0.6"/>
    </g>
    <path d="M226 54 C216 58 216 74 226 78 C213 80 207 69 211 59 C214 52 221 51 226 54 Z" fill="#F2E6D6" opacity="0.9"/>

    <!-- Bintang Berkelip -->
    <g class="rk-star"><path d="M68 188 L71 195 L78 198 L71 201 L68 208 L65 201 L58 198 L65 195 Z" fill="#F2E6D6"/></g>
    <g class="rk-star s2"><path d="M222 146 L225 152 L231 155 L225 158 L222 164 L219 158 L213 155 L219 152 Z" fill="#C8A99D"/></g>
    <circle cx="44" cy="134" r="3" fill="#FFFFFF" class="rk-star s3"/>
    <circle cx="232" cy="196" r="3.5" fill="#F2E6D6" class="rk-star s4"/>
    <circle cx="96" cy="42" r="2.8" fill="#C8A99D" class="rk-star s2"/>

    <!-- Awan Peluncuran di Dasar -->
    <g opacity="0.95">
      <g class="rk-puff-l">
        <circle cx="102" cy="228" r="14" fill="#F2E6D6" opacity="0.85"/>
        <circle cx="84" cy="232" r="10" fill="#FBF9F6" opacity="0.75"/>
      </g>
      <g class="rk-puff-r">
        <circle cx="178" cy="228" r="14" fill="#F2E6D6" opacity="0.85"/>
        <circle cx="196" cy="232" r="10" fill="#FBF9F6" opacity="0.75"/>
      </g>
      <ellipse cx="140" cy="236" rx="54" ry="12" fill="#FBF9F6" opacity="0.22"/>
    </g>

    <!-- Roket Besar Interaktif -->
    <g class="rk-tilt" id="rkTilt">
      <g class="rk-ship-pose">
        <!-- Api Roket 3 Lapis -->
        <g class="rk-flame">
          <path d="M120 198 C118 228 134 252 140 264 C146 252 162 228 160 198 Z" fill="#C8A99D"/>
          <path d="M126 198 C126 220 135 238 140 247 C145 238 154 220 154 198 Z" fill="#F2E6D6"/>
          <path d="M133 198 C133 212 137 222 140 228 C143 222 147 212 147 198 Z" fill="#FFFFFF"/>
        </g>

        <!-- Sayap Kiri, Kanan & Tengah -->
        <path d="M104 148 C80 158 72 186 92 198 L108 184 Z" fill="#C8A99D" stroke="#1E293B" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M176 148 C200 158 208 186 188 198 L172 184 Z" fill="#C8A99D" stroke="#1E293B" stroke-width="2.6" stroke-linejoin="round"/>
        <!-- Nosel Knalpot -->
        <path d="M122 188 H158 L164 200 H116 Z" fill="#334155" stroke="#1E293B" stroke-width="2.4" stroke-linejoin="round"/>

        <!-- Badan Roket Besar -->
        <path d="M140 36 C178 68 184 134 166 188 H114 C96 134 102 68 140 36 Z" fill="url(#rkBody)" stroke="#1E293B" stroke-width="2.8" stroke-linejoin="round"/>
        <!-- Kilau Sisi Kanan Badan -->
        <path d="M156 76 C168 106 168 146 158 182" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.75"/>
        <!-- Kerucut Atas + Pita Emas -->
        <path d="M140 36 C158 51 168 70 173 84 H107 C112 70 122 51 140 36 Z" fill="#C8A99D" stroke="#1E293B" stroke-width="2.6" stroke-linejoin="round"/>
        <rect x="108" y="83" width="64" height="8" rx="4" fill="#5C6B66" stroke="#1E293B" stroke-width="2"/>
        <!-- Sayap Depan Mini -->
        <path d="M140 162 L133 196 H147 Z" fill="#5C6B66" stroke="#1E293B" stroke-width="2.2" stroke-linejoin="round"/>

        <!-- Tangan Kecil Melambai "Dadah!" -->
        <g class="rk-hand">
          <path d="M175 144 C191 138 202 124 204 110" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round"/>
          <path d="M175 144 C191 138 202 124 204 110" stroke="#1E293B" stroke-width="2.2" stroke-linecap="round" fill="none"/>
          <circle cx="204" cy="108" r="7" fill="#F6CEBA" stroke="#1E293B" stroke-width="2"/>
        </g>

        <!-- Balon Kata Lucu "Dadah!" -->
        <g class="rk-bubble">
          <rect x="188" y="64" width="64" height="26" rx="13" fill="#F2E6D6" stroke="#1E293B" stroke-width="2"/>
          <polygon points="196,88 188,96 205,90" fill="#F2E6D6" stroke="#1E293B" stroke-width="1.8" stroke-linejoin="round"/>
          <text x="220" y="81" text-anchor="middle" fill="#1E293B" font-size="11.5" font-weight="800" font-family="system-ui,sans-serif">Dadah!</text>
        </g>

        <!-- Jendela Besar + Wajah Pilot Maskot Imut -->
        <circle cx="140" cy="128" r="27" fill="#5C6B66" stroke="#1E293B" stroke-width="3"/>
        <circle cx="140" cy="128" r="22" fill="#E8D9C5" opacity="0.22"/>
        <!-- Kepala Pilot Imut -->
        <circle cx="140" cy="131" r="16" fill="#F6CEBA"/>
        <!-- Topi Mini Pilot -->
        <ellipse cx="140" cy="117" rx="18" ry="4.5" fill="#C8A99D" stroke="#1E293B" stroke-width="1.6"/>
        <path d="M128 117 C130 107 150 107 152 117 Z" fill="#B18B7D" stroke="#1E293B" stroke-width="1.6"/>
        <!-- Mata Berkedip + Pipi Merona -->
        <g class="rk-blink">
          <circle cx="134" cy="129" r="2.6" fill="#1E293B"/>
          <circle cx="134.8" cy="128" r="0.9" fill="#FFFFFF"/>
          <circle cx="146" cy="129" r="2.6" fill="#1E293B"/>
          <circle cx="146.8" cy="128" r="0.9" fill="#FFFFFF"/>
        </g>
        <ellipse cx="129.5" cy="134" rx="3" ry="1.8" fill="#C8A99D" opacity="0.78"/>
        <ellipse cx="150.5" cy="134" rx="3" ry="1.8" fill="#C8A99D" opacity="0.78"/>
        <path d="M135 136 Q140 141 145 136" stroke="#8A5C52" stroke-width="2" stroke-linecap="round"/>
      </g>
    </g>
  </svg>`;
}
