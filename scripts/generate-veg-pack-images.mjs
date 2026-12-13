// Generates original NutraGen Agro Tech branded pouch artwork for the vegetable powder range.
// Run: node scripts/generate-veg-pack-images.mjs   (writes frontend/public/images/products/*.svg)
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../frontend/public/images/products');
mkdirSync(out, { recursive: true });

// slug, label, background tint, band colour, powder colour, accent
const items = [
  ['tomato-powder', 'TOMATO', '#FBE4E1', '#8E1B1B', '#C0392B', '#E74C3C'],
  ['green-chilli-powder', 'GREEN CHILLI', '#E3EEDC', '#1F4D22', '#6B8E23', '#2E8B3A'],
  ['okra-powder', 'OKRA', '#E6EFDD', '#2F5A25', '#7A9A3A', '#4C8C2B'],
  ['carrot-powder', 'CARROT', '#FDEBD8', '#B45309', '#E67E22', '#F39C12'],
  ['capsicum-powder', 'CAPSICUM', '#E2F0E0', '#17623B', '#5E9E3C', '#2E9E55'],
  ['bottle-gourd-powder', 'BOTTLE GOURD', '#E9F1E4', '#1E6B45', '#A3B56A', '#3C9A6B'],
  ['bitter-gourd-powder', 'BITTER GOURD', '#E4ECDC', '#2B4A24', '#6F8F3A', '#3E7B2C'],
  ['raw-banana-powder', 'RAW BANANA', '#EEF0DA', '#4A5D1F', '#B7B77A', '#7C9A2E'],
  ['cucumber-powder', 'CUCUMBER', '#E7F2E6', '#1E5B3C', '#7FAE6E', '#3E9E63'],
];

const svg = ([, label, bg, band, powder, accent]) => {
  const size = label.length > 9 ? 40 : 52;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" role="img" aria-label="NutraGen Agro Tech ${label} Powder pouch">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="#FFF8EC"/></linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3DD93"/><stop offset=".5" stop-color="#D4AF37"/><stop offset="1" stop-color="#B8891F"/></linearGradient>
    <radialGradient id="mound" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="${accent}"/><stop offset="1" stop-color="${powder}"/></radialGradient>
    <filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#000" flood-opacity=".28"/></filter>
  </defs>
  <rect width="800" height="800" fill="url(#bg)"/>
  <ellipse cx="400" cy="735" rx="190" ry="20" fill="#000" opacity=".12"/>
  <g filter="url(#sh)">
    <path d="M225 120 H575 L590 150 V690 Q590 712 568 712 H232 Q210 712 210 690 V150 Z" fill="#FFFFFF"/>
    <path d="M210 150 Q400 128 590 150 V168 Q400 146 210 168 Z" fill="#EDEDED"/>
    <path d="M210 520 Q400 480 590 520 V690 Q590 712 568 712 H232 Q210 712 210 690 Z" fill="${band}"/>
  </g>
  <circle cx="400" cy="222" r="38" fill="${band}"/>
  <path d="M400 196 Q424 214 400 244 Q376 214 400 196Z" fill="url(#gold)"/>
  <text x="400" y="290" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="26" letter-spacing="3" fill="${band}">NUTRAGEN</text>
  <text x="400" y="312" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="600" font-size="14" letter-spacing="4" fill="#B8891F">AGRO TECH</text>
  <text x="400" y="372" text-anchor="middle" font-family="Arial Narrow, Arial, Helvetica, sans-serif" font-weight="800" font-size="${size}" fill="${band}">${label}</text>
  <text x="400" y="400" text-anchor="middle" font-family="Georgia, serif" font-size="16" fill="#B8891F" letter-spacing="2">PREMIUM ${label} POWDER</text>
  <line x1="300" y1="414" x2="500" y2="414" stroke="#B8891F" stroke-width="1.5"/>
  <ellipse cx="400" cy="478" rx="105" ry="46" fill="url(#mound)"/>
  <ellipse cx="400" cy="462" rx="62" ry="22" fill="${accent}" opacity=".55"/>
  <g font-family="Arial, Helvetica, sans-serif" font-weight="600" font-size="12" fill="#FFF8EC" text-anchor="middle">
    <text x="290" y="618">100% PURE</text><text x="290" y="634">INGREDIENTS</text>
    <text x="400" y="618">NO ADDED</text><text x="400" y="634">PRESERVATIVES</text>
    <text x="510" y="618">NATURALLY RICH</text><text x="510" y="634">COLOUR &amp; AROMA</text>
  </g>
  <text x="400" y="682" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="12" fill="#FFF8EC" opacity=".85">NET WT. 150 g</text>
</svg>
`;
};

for (const it of items) writeFileSync(path.join(out, `${it[0]}.svg`), svg(it));
console.log(`Wrote ${items.length} pouch images to ${out}`);
