const fs = require("fs");
const path = require("path");
const dir = path.join("c:/Digital Heroes/public/gallery");

function svg({ w=800, h=600, bg, content }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg[0]}"/>
      <stop offset="100%" stop-color="${bg[1]}"/>
    </linearGradient>
    <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.2" fill="rgba(255,255,255,0.18)"/>
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <rect width="100%" height="100%" fill="url(#dots)"/>
  ${content}
</svg>`;
}

const files = {
  "labels-1.svg": svg({
    bg: ["#1a1208", "#3d2314"],
    content: `
      <rect x="90" y="120" width="280" height="180" rx="18" fill="#FF5A1F"/>
      <rect x="110" y="145" width="240" height="50" rx="8" fill="#fff"/>
      <text x="230" y="178" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" font-weight="700" fill="#1a1208">DIGITAL HEROES</text>
      <text x="230" y="245" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" fill="#fff">VINYL · DIE-CUT</text>
      <circle cx="520" cy="210" r="110" fill="#fff"/>
      <circle cx="520" cy="210" r="88" fill="#FF5A1F"/>
      <text x="520" y="218" text-anchor="middle" font-family="Arial,sans-serif" font-size="28" font-weight="700" fill="#fff">DH</text>
      <rect x="430" y="360" width="220" height="90" rx="12" fill="#f4ebe3"/>
      <text x="540" y="415" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" font-weight="600" fill="#1a1208">SAMPLE ROLL</text>
    `
  }),
  "labels-2.svg": svg({
    bg: ["#0f172a", "#1e293b"],
    content: `
      <g transform="translate(120,90)">
        <rect x="0" y="40" width="560" height="70" rx="8" fill="#FF5A1F"/>
        <rect x="20" y="55" width="140" height="40" rx="6" fill="#fff" opacity="0.95"/>
        <rect x="180" y="55" width="140" height="40" rx="6" fill="#fff" opacity="0.85"/>
        <rect x="340" y="55" width="140" height="40" rx="6" fill="#fff" opacity="0.75"/>
        <rect x="40" y="160" width="200" height="200" rx="24" fill="#38bdf8"/>
        <rect x="60" y="185" width="160" height="36" rx="6" fill="#0f172a"/>
        <text x="140" y="210" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" fill="#fff">CLEAR VINYL</text>
        <rect x="280" y="160" width="200" height="200" rx="24" fill="#fbbf24"/>
        <rect x="300" y="185" width="160" height="36" rx="6" fill="#0f172a"/>
        <text x="380" y="210" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" fill="#fff">GLOSS FINISH</text>
      </g>
    `
  }),
  "race-1.svg": svg({
    bg: ["#0b1220", "#1F6FEB"],
    content: `
      <rect x="180" y="70" width="440" height="460" rx="16" fill="#f8fafc"/>
      <rect x="210" y="100" width="380" height="50" rx="6" fill="#1F6FEB"/>
      <text x="400" y="134" text-anchor="middle" font-family="Arial,sans-serif" font-size="24" font-weight="700" fill="#fff">TRAIL SERIES</text>
      <text x="400" y="320" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="180" font-weight="900" fill="#0b1220">247</text>
      <text x="400" y="470" text-anchor="middle" font-family="Arial,sans-serif" font-size="20" fill="#475569">WATERPROOF · TYVEK</text>
    `
  }),
  "race-2.svg": svg({
    bg: ["#111827", "#0f172a"],
    content: `
      <g font-family="Arial Black,Arial,sans-serif" fill="#fff">
        <rect x="60" y="80" width="200" height="200" rx="12" fill="#1F6FEB"/>
        <text x="160" y="210" text-anchor="middle" font-size="72">12</text>
        <rect x="300" y="80" width="200" height="200" rx="12" fill="#FF5A1F"/>
        <text x="400" y="210" text-anchor="middle" font-size="72">88</text>
        <rect x="540" y="80" width="200" height="200" rx="12" fill="#0F7B4B"/>
        <text x="640" y="210" text-anchor="middle" font-size="72">301</text>
        <rect x="60" y="320" width="680" height="160" rx="12" fill="#e2e8f0"/>
        <text x="400" y="420" text-anchor="middle" font-size="48" fill="#0b1220">CSV MERGE READY</text>
      </g>
    `
  }),
  "mtb-1.svg": svg({
    bg: ["#052e1c", "#0F7B4B"],
    content: `
      <polygon points="80,480 400,80 720,480" fill="none" stroke="#a7f3d0" stroke-width="10"/>
      <rect x="150" y="160" width="500" height="280" rx="10" fill="#ecfdf5"/>
      <text x="400" y="250" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="54" fill="#052e1c">STAGE 3</text>
      <text x="400" y="320" text-anchor="middle" font-family="Arial,sans-serif" font-size="28" fill="#0F7B4B">KEEP RIGHT · ROCK GARDEN</text>
      <text x="400" y="380" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" fill="#065f46">WEATHERBOARD · IMPACT EDGE</text>
    `
  }),
  "mtb-2.svg": svg({
    bg: ["#14532d", "#166534"],
    content: `
      <rect x="70" y="90" width="660" height="420" rx="14" fill="#052e1c"/>
      <rect x="100" y="120" width="600" height="360" rx="8" fill="#bbf7d0"/>
      <path d="M140 400 C220 280, 320 420, 400 300 S580 220, 660 360" fill="none" stroke="#0F7B4B" stroke-width="18" stroke-linecap="round"/>
      <circle cx="220" cy="220" r="28" fill="#FF5A1F"/>
      <circle cx="520" cy="250" r="28" fill="#1F6FEB"/>
      <text x="400" y="170" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="36" fill="#052e1c">COURSE BOARD</text>
      <text x="400" y="450" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" fill="#14532d">CONSTRAINED DESIGN ZONE</text>
    `
  }),
  "stamps-1.svg": svg({
    bg: ["#2e1065", "#7C3AED"],
    content: `
      <ellipse cx="400" cy="430" rx="180" ry="28" fill="rgba(0,0,0,0.25)"/>
      <rect x="250" y="120" width="300" height="280" rx="20" fill="#ddd6fe"/>
      <rect x="280" y="160" width="240" height="160" rx="12" fill="#4c1d95"/>
      <text x="400" y="230" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" fill="#ede9fe">APPROVED</text>
      <text x="400" y="270" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" fill="#c4b5fd">DIGITAL HEROES</text>
      <rect x="310" y="360" width="180" height="24" rx="6" fill="#5b21b6"/>
    `
  }),
  "trophies-1.svg": svg({
    bg: ["#451a03", "#B45309"],
    content: `
      <path d="M300 140 H500 V220 C500 280 450 320 400 320 C350 320 300 280 300 220 Z" fill="#fde68a"/>
      <rect x="370" y="320" width="60" height="70" fill="#fbbf24"/>
      <rect x="320" y="390" width="160" height="40" rx="6" fill="#78350f"/>
      <rect x="250" y="450" width="300" height="50" rx="8" fill="#fef3c7"/>
      <text x="400" y="482" text-anchor="middle" font-family="Arial,sans-serif" font-size="20" font-weight="700" fill="#78350f">1ST PLACE · 2026</text>
    `
  }),
  "laser-1.svg": svg({
    bg: ["#083344", "#0E7490"],
    content: `
      <rect x="160" y="100" width="480" height="400" rx="8" fill="#cffafe" opacity="0.9"/>
      <path d="M220 180 H580 V420 H220 Z" fill="none" stroke="#0E7490" stroke-width="4" stroke-dasharray="10 8"/>
      <circle cx="400" cy="300" r="70" fill="none" stroke="#155e75" stroke-width="6"/>
      <text x="400" y="310" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="28" fill="#155e75">CUT</text>
      <text x="400" y="480" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" fill="#ecfeff">ACRYLIC · WOOD · CARD</text>
    `
  }),
  "laser-2.svg": svg({
    bg: ["#164e63", "#0891b2"],
    content: `
      <g fill="none" stroke="#ecfeff" stroke-width="3">
        <path d="M140 300 L260 160 L380 300 L260 440 Z"/>
        <path d="M420 180 H660 V420 H420 Z"/>
        <circle cx="540" cy="300" r="55"/>
        <path d="M200 500 H600"/>
      </g>
      <text x="400" y="90" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" font-weight="700" fill="#fff">VECTOR PATH PREVIEW</text>
      <text x="400" y="540" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" fill="#a5f3fc">SAFE MARGIN · 300 DPI MASTER</text>
    `
  }),
  "hero-race.svg": svg({
    w: 1200, h: 900,
    bg: ["#020617", "#1F6FEB"],
    content: `
      <rect x="260" y="120" width="680" height="660" rx="24" fill="#f8fafc"/>
      <rect x="310" y="170" width="580" height="70" rx="8" fill="#1F6FEB"/>
      <text x="600" y="218" text-anchor="middle" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="#fff">ENDURO OPEN</text>
      <text x="600" y="520" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="260" fill="#020617">42</text>
      <text x="600" y="700" text-anchor="middle" font-family="Arial,sans-serif" font-size="24" fill="#475569">VARIABLE DATA · SHRINK-TO-FIT</text>
    `
  }),
};

for (const [name, body] of Object.entries(files)) {
  fs.writeFileSync(path.join(dir, name), body);
  console.log("wrote", name);
}
console.log("done", Object.keys(files).length);
