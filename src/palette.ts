// Colour: the palettes a real ugly sweater was bought with, and the maths to
// tell tasteful from awful.

export type Swatch = { readonly name: string; readonly hex: string };

const INK = '#1c1a17';

export const PALETTES: readonly Swatch[][] = [
  [
    { name: 'Cherry', hex: '#c8102e' },
    { name: 'Forest', hex: '#0d5c33' },
    { name: 'Cream', hex: '#f7f1de' },
    { name: 'Gold', hex: '#ffc40d' },
  ],
  [
    { name: 'Bottle', hex: '#0f3b2d' },
    { name: 'Snow', hex: '#f4f8ff' },
    { name: 'Candy', hex: '#ff2d6f' },
    { name: 'Tin', hex: '#9aa7b1' },
  ],
  [
    { name: 'Fuchsia', hex: '#d81b8c' },
    { name: 'Aqua', hex: '#00c2c7' },
    { name: 'Butter', hex: '#ffd93b' },
    { name: 'Plum', hex: '#4b1f4f' },
  ],
  [
    { name: 'Tangerine', hex: '#ff6b00' },
    { name: 'Pine', hex: '#1e6b3a' },
    { name: 'Silver', hex: '#d9dde2' },
    { name: 'Berry', hex: '#8e1c4a' },
  ],
  [
    { name: 'Kelly', hex: '#2ecc40' },
    { name: 'Ruby', hex: '#d0006f' },
    { name: 'Ice', hex: '#7fd8ff' },
    { name: 'Charcoal', hex: '#2b2f36' },
  ],
  [
    { name: 'Royal', hex: '#1f3fd6' },
    { name: 'Snow', hex: '#f2f4f7' },
    { name: 'Vermin', hex: '#c9b458' },
    { name: 'Flare', hex: '#ff4d1f' },
  ],
  [
    { name: 'Hot pink', hex: '#ff1493' },
    { name: 'Lime', hex: '#c6ff00' },
    { name: 'Midnight', hex: '#141a3c' },
    { name: 'Frost', hex: '#b8fff4' },
  ],
  [
    { name: 'Brick', hex: '#a8321f' },
    { name: 'Egg', hex: '#fff8e7' },
    { name: 'Moss', hex: '#6b8f2e' },
    { name: 'Bronze', hex: '#b87333' },
  ],
  [
    { name: 'Tinsel', hex: '#e8e8e8' },
    { name: 'Scarlet', hex: '#e2001a' },
    { name: 'Spruce', hex: '#084c40' },
    { name: 'Lemon', hex: '#f2e53a' },
  ],
  [
    { name: 'Grape', hex: '#6c2bd9' },
    { name: 'Mint', hex: '#8ef7c1' },
    { name: 'Tomato', hex: '#ff5733' },
    { name: 'Bone', hex: '#efe6d3' },
  ],
  [
    { name: 'Teal', hex: '#00808a' },
    { name: 'Rose', hex: '#ff8fb1' },
    { name: 'Sand', hex: '#e3c584' },
    { name: 'Ink', hex: '#12233d' },
  ],
  [
    { name: 'Burgundy', hex: '#6e1030' },
    { name: 'Champagne', hex: '#f0dfae' },
    { name: 'Emerald', hex: '#0fa16a' },
    { name: 'Copper', hex: '#cf7b3c' },
  ],
];

export function hexToRgb(hex: string): [number, number, number] {
  const v = Number.parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const ch = (x: number, y: number): number => Math.round(x + (y - x) * t);
  return (
    '#' +
    [ch(r1, r2), ch(g1, g2), ch(b1, b2)].map((c) => c.toString(16).padStart(2, '0')).join('')
  );
}

/** Perceived darkness, 0 (black) to 1 (white). */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** How far apart two colours are in brightness, 1 (identical) to 21 (black on white). */
export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** How far two colours sit apart in hue, 0 to 1. */
export function hueDistance(a: string, b: string): number {
  const d = Math.abs(hue(a) - hue(b));
  return Math.min(d, 360 - d) / 360;
}

function hue(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => c / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const d = max - min;
  const h =
    max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h / 6) * 360;
}

function saturation(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => c / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}

/** How much a colour shouts: bright, saturated and mid-light. */
function loudness(hex: string): number {
  return saturation(hex) * (1 - Math.abs(luminance(hex) - 0.5));
}

/**
 * Taste, 0 to 1. A pair of loud colours that sit opposite each other on the
 * wheel is the worst thing; a quiet cream next to anything is fine. More
 * colours in play makes the whole thing worse again.
 */
export function tastefulness(colors: readonly string[]): number {
  const loud = colors.map(loudness);
  const pairs: number[] = [];
  for (let i = 0; i < loud.length; i += 1) {
    for (let j = i + 1; j < loud.length; j += 1) {
      const opposite = 0.55 + 0.45 * hueDistance(colors[i]!, colors[j]!);
      pairs.push(loud[i]! * loud[j]! * opposite);
    }
  }
  if (pairs.length === 0) return 1;

  const clash = pairs.reduce((s, p) => s + p, 0) / pairs.length;
  const crowd = 1 + 0.1 * Math.max(0, colors.length - 3);
  const neon = loud.filter((l) => l > 0.8).length / loud.length;
  return Math.min(1, Math.max(0, 1 - 1.9 * clash * crowd - 0.22 * neon));
}

/** The neutral the yarn came in on: a fifth, quieter colour. */
export function blendOf(palette: readonly Swatch[]): string {
  return mix(INK, mix(palette[0]!.hex, palette[1]!.hex, 0.5), 0.35);
}
