/**
 * Studio-style portrait placeholders for the demo: a lit backdrop and a
 * head-and-shoulders silhouette in a jersey. Made up, no real person, and
 * neutral enough not to fight any theme. A data: URL, so it works offline.
 */
const SKIN = ["#8d5524", "#c68642", "#a0663f", "#e0ac69", "#7a4a2a", "#b5774b"];

export const portrait = (seed: number, jersey: string, backdrop: string) => {
  const skin = SKIN[seed % SKIN.length];
  const hair = seed % 3 === 0 ? "#1b1b1b" : seed % 3 === 1 ? "#2b1d14" : "#0f0f12";
  const num = 7 + ((seed * 13) % 90);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
<defs>
<radialGradient id="bg" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="${backdrop}" stop-opacity="1"/><stop offset="1" stop-color="#0b0d14"/></radialGradient>
<linearGradient id="j" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${jersey}"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
<radialGradient id="f" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient>
</defs>
<rect width="400" height="500" fill="url(#bg)"/>
<path d="M40 500 C50 390 110 350 200 345 C290 350 350 390 360 500 Z" fill="url(#j)"/>
<path d="M165 350 L200 395 L235 350" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="7"/>
<text x="200" y="470" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="64" font-weight="900" fill="#fff" fill-opacity=".85">${num}</text>
<rect x="176" y="290" width="48" height="62" rx="18" fill="${skin}"/>
<ellipse cx="200" cy="215" rx="72" ry="88" fill="${skin}"/>
<ellipse cx="200" cy="215" rx="72" ry="88" fill="url(#f)"/>
<path d="M128 200 C126 130 160 112 200 112 C244 112 276 132 272 200 C262 160 236 150 200 150 C166 150 140 160 128 200 Z" fill="${hair}"/>
<path d="M122 168 C130 120 170 100 204 102 C246 104 276 126 280 168 L300 176 L122 176 Z" fill="${jersey}"/>
<rect x="118" y="168" width="186" height="14" rx="7" fill="#000" fill-opacity=".35"/>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};
