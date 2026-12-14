// Generates public/icons/whatsapp-sig.png (Usage, repository root: node scripts/make-whatsapp-icon.mjs).
// 56x56 opaque RGB, Paper (#f5f2eb) background, unframed Resolve Black (#0a1628) glyph
// sized like linkedin-sig.png (about 30x28 px, centred). Uses the installed sharp only.
import sharp from "sharp";

const PAPER = "#f5f2eb";
const INK = "#0a1628";

// Speech bubble (ring with a short lower-left tail) holding a phone handset.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56">
  <rect width="56" height="56" fill="${PAPER}"/>
  <circle cx="28" cy="27.5" r="12.75" fill="none" stroke="${INK}" stroke-width="2.5"/>
  <polygon points="14,43 14.5,33.5 22.5,39.5" fill="${INK}"/>
  <path d="M22 21.5c-1.2 3.6 2 8.6 6 10.6 2.1 1 4.4 1.3 6.2.3l-2.6-3.7-2 1.2c-1.6-.8-3-2.200-3.800-3.800l1.300-1.900-3.500-2.700c-.9.600-1.400 1.400-1.600 2z" fill="${INK}"/>
</svg>`;

await sharp(Buffer.from(svg))
  .flatten({ background: PAPER })
  .removeAlpha()
  .png({ compressionLevel: 9 })
  .toFile("public/icons/whatsapp-sig.png");
