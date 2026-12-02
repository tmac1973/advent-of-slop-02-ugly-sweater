// Drawing: a pullover silhouette, knitted stitch by stitch inside it.

import { type Garment, WIDTH, sparkles, stitchRows } from './pattern.js';
import { luminance, mix } from './palette.js';

const INK = '#171310';

/** Cells of sleeve on each side of the body, which is also where the body starts. */
const SLEEVE = 18;
export const OFFSET = SLEEVE;

const SHOULDER_Y = 2.6;
/** The sleeve runs out of the shoulder at this angle below horizontal. */
const SLEEVE_ANGLE = (26 * Math.PI) / 180;
const SLEEVE_LEN = 19.5;
/** The sleeve narrows, so its underside travels a little less than its top. */
const SLEEVE_TAPER = 0.82;
/** How far the shoulder point sits in from the widest part of the chest. */
const SHOULDER_IN = 2.2;

export type Shape = {
  readonly rows: number;
  readonly cell: number;
  readonly cols: number;
  readonly width: number;
  readonly height: number;
  readonly cx: number;
  readonly left: number;
  readonly right: number;
  readonly hem: number;
  readonly underarm: number;
  readonly shoulderX: number;
  readonly cuffOuterY: number;
  readonly cuffInnerY: number;
  readonly cuffX: number;
  readonly neckIn: number;
  readonly neckDrop: number;
};

/** Everything is measured in stitch cells; the chest is WIDTH of them. */
export function shape(rows: number, cell: number): Shape {
  const cols = WIDTH + 2 * SLEEVE;
  const left = SLEEVE;
  const shoulderX = left + SHOULDER_IN;
  const underarm = Math.min(16, Math.max(11, Math.round(rows * 0.28)));
  const reach = SLEEVE_LEN * Math.cos(SLEEVE_ANGLE);
  const cuffX = shoulderX - reach;
  return {
    rows,
    cell,
    cols,
    width: cols * cell,
    height: (rows + 4) * cell,
    cx: cols / 2,
    left,
    right: cols - left,
    hem: rows + 3,
    underarm,
    shoulderX,
    cuffX,
    cuffOuterY: SHOULDER_Y + SLEEVE_LEN * Math.sin(SLEEVE_ANGLE),
    cuffInnerY: underarm + SLEEVE_LEN * SLEEVE_TAPER * Math.sin(SLEEVE_ANGLE),
    neckIn: 6.5,
    neckDrop: 4.2,
  };
}

function u(n: number, s: Shape): number {
  return n * s.cell;
}

/** The pullover laid flat, sleeves angled down, drawn in cell units. */
export function silhouette(s: Shape): Path2D {
  const p = new Path2D();
  const cuffW = 3.4;
  const hemIn = 1.1;

  p.moveTo(u(s.cx - s.neckIn, s), u(0.8, s));
  // Neck to shoulder seam, out along the sleeve, across the cuff, back in to the armpit.
  p.bezierCurveTo(
    u(s.cx - s.neckIn - 1.5, s),
    u(1.1, s),
    u(s.shoulderX + 5, s),
    u(SHOULDER_Y - 1, s),
    u(s.shoulderX, s),
    u(SHOULDER_Y, s),
  );
  p.lineTo(u(s.cuffX, s), u(s.cuffOuterY, s));
  p.lineTo(u(s.cuffX + cuffW, s), u(s.cuffInnerY, s));
  p.quadraticCurveTo(u(s.left - 4, s), u(s.underarm - 2, s), u(s.left, s), u(s.underarm, s));
  // Side seam: a little fullness over the ribs, taken back in at the hip.
  p.bezierCurveTo(
    u(s.left - 1.1, s),
    u(s.underarm + (s.hem - s.underarm) * 0.4, s),
    u(s.left - 0.4, s),
    u(s.hem - (s.hem - s.underarm) * 0.3, s),
    u(s.left + hemIn, s),
    u(s.hem, s),
  );
  // Hem, then the same way up the right side.
  p.lineTo(u(s.right - hemIn, s), u(s.hem, s));
  p.bezierCurveTo(
    u(s.right + 0.4, s),
    u(s.hem - (s.hem - s.underarm) * 0.3, s),
    u(s.right + 1.1, s),
    u(s.underarm + (s.hem - s.underarm) * 0.4, s),
    u(s.right, s),
    u(s.underarm, s),
  );
  p.quadraticCurveTo(u(s.right + 4, s), u(s.underarm - 2, s), u(s.cols - s.cuffX - cuffW, s), u(s.cuffInnerY, s));
  p.lineTo(u(s.cols - s.cuffX, s), u(s.cuffOuterY, s));
  p.lineTo(u(s.cols - s.shoulderX, s), u(SHOULDER_Y, s));
  p.bezierCurveTo(
    u(s.cols - s.shoulderX - 5, s),
    u(SHOULDER_Y - 1, s),
    u(s.cx + s.neckIn + 1.5, s),
    u(1.1, s),
    u(s.cx + s.neckIn, s),
    u(0.8, s),
  );
  // The neck scoop, back to where we started.
  p.bezierCurveTo(
    u(s.cx + s.neckIn - 2.5, s),
    u(1 + s.neckDrop, s),
    u(s.cx - s.neckIn + 2.5, s),
    u(1 + s.neckDrop, s),
    u(s.cx - s.neckIn, s),
    u(0.8, s),
  );
  p.closePath();
  return p;
}

/** The pattern column for any column on the canvas: the tube continues into the sleeves. */
function patternCol(col: number): number {
  if (col < OFFSET) return WIDTH - (OFFSET - col);
  if (col >= OFFSET + WIDTH) return (col - OFFSET - WIDTH) % WIDTH;
  return col - OFFSET;
}

function drawStitch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cell: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, cell, cell);
  // The V of a knit stitch, lighter than the yarn it is pulled from.
  ctx.strokeStyle = mix(color, luminance(color) > 0.5 ? '#ffffff' : mix(color, '#ffffff', 0.6), 0.45);
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = Math.max(1, cell * 0.15);
  ctx.beginPath();
  ctx.moveTo(x + cell * 0.15, y + cell * 0.14);
  ctx.lineTo(x + cell * 0.5, y + cell * 0.84);
  ctx.lineTo(x + cell * 0.85, y + cell * 0.14);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** A band of ribbing along a line, its stitches across it. */
function ribBand(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thick: number,
  cell: number,
  color: string,
): void {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const len = Math.hypot(x1 - x0, y1 - y0) + cell * 2;
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(Math.atan2(y1 - y0, x1 - x0));
  ctx.beginPath();
  ctx.rect(-len / 2, -thick / 2, len, thick);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.fillRect(-len / 2, -thick / 2, len, thick);
  ctx.strokeStyle = mix(color, INK, 0.4);
  ctx.lineWidth = Math.max(1, cell * 0.24);
  ctx.globalAlpha = 0.6;
  for (let x = -len / 2; x < len / 2; x += cell) {
    ctx.beginPath();
    ctx.moveTo(x, -thick / 2);
    ctx.lineTo(x, thick / 2);
    ctx.stroke();
  }
  ctx.restore();
}

export type DrawOptions = {
  readonly cell: number;
  /** How much of the sweater is on the needles, 0 to 1, worked from the hem up. */
  readonly reveal?: number;
};

export function drawSweater(canvas: HTMLCanvasElement, garment: Garment, options: DrawOptions): void {
  const reveal = options.reveal ?? 1;
  const rows = stitchRows(garment);
  const firstRow = Math.floor(rows.length * (1 - reveal));
  const s = shape(rows.length, options.cell);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(s.width * dpr);
  canvas.height = Math.round(s.height * dpr);
  canvas.style.width = `${s.width}px`;
  // Height follows the width, so the sweater is never squashed by a narrow column.
  canvas.style.height = 'auto';

  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('no 2d context');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, s.width, s.height);

  const body = garment.colors[garment.bgIndex]!;
  const outline = silhouette(s);
  const c = s.cell;

  // It lies on the table, so it has a shadow.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = c * 2.5;
  ctx.shadowOffsetY = c * 1.2;
  ctx.fillStyle = 'rgba(0,0,0,0.9)';
  ctx.fill(outline);
  ctx.restore();

  ctx.save();
  ctx.clip(outline);

  ctx.fillStyle = body;
  ctx.fillRect(0, 0, s.width, s.height);
  for (let r = firstRow; r < rows.length; r += 1) {
    const row = rows[r]!;
    for (let col = 0; col < s.cols; col += 1) {
      const color = garment.colors[row[patternCol(col)]!]!;
      if (color !== body) drawStitch(ctx, col * c, r * c, c, color);
    }
  }

  // Ribbing at the hem and both cuffs, in a quieter shade of the ground.
  const rib = mix(body, INK, 0.16);
  ribbingHem(ctx, s, c, rib);
  ribBand(ctx, u(s.cuffX, s), u(s.cuffOuterY, s), u(s.cuffX + 3.4, s), u(s.cuffInnerY, s), c * 3.4, c, rib);
  ribBand(
    ctx,
    u(s.cols - s.cuffX - 3.4, s),
    u(s.cuffInnerY, s),
    u(s.cols - s.cuffX, s),
    u(s.cuffOuterY, s),
    c * 3.4,
    c,
    rib,
  );

  if (garment.glitter) {
    ctx.fillStyle = '#fffbe8';
    for (const [r, col] of sparkles(garment, rows)) {
      if (r < firstRow) continue;
      for (const x of [(OFFSET + col) * c + c / 2, (OFFSET + col - WIDTH) * c + c / 2, (OFFSET + WIDTH + col) * c + c / 2]) {
        if (x < 0 || x > s.width) continue;
        const y = r * c + c / 2;
        ctx.beginPath();
        ctx.moveTo(x, y - c * 0.45);
        ctx.lineTo(x + c * 0.18, y);
        ctx.lineTo(x, y + c * 0.45);
        ctx.lineTo(x - c * 0.18, y);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  if (garment.tinsel) {
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = Math.max(1, c * 0.28);
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 4; i += 1) {
      const y = (s.rows - 2 - i * 1.2) * c;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(s.width / 2, y + c * (2 + i * 0.4), s.width, y - c * 0.4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Light from the top left, so it reads as a garment and not a swatch.
  const shade = ctx.createLinearGradient(0, 0, s.width, s.height);
  shade.addColorStop(0, 'rgba(255,255,255,0.14)');
  shade.addColorStop(0.42, 'rgba(255,255,255,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, s.width, s.height);
  ctx.restore();

  // A collar around the neck, and the outline of the whole thing.
  ctx.strokeStyle = rib;
  ctx.lineWidth = c * 1.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(u(s.cx - s.neckIn, s), u(0.8, s));
  ctx.bezierCurveTo(
    u(s.cx - s.neckIn + 2.5, s),
    u(1 + s.neckDrop, s),
    u(s.cx + s.neckIn - 2.5, s),
    u(1 + s.neckDrop, s),
    u(s.cx + s.neckIn, s),
    u(0.8, s),
  );
  ctx.stroke();

  ctx.strokeStyle = mix(body, INK, 0.62);
  ctx.lineWidth = Math.max(1, c * 0.32);
  ctx.stroke(outline);

  // The needle still working, while it is on the needles.
  if (reveal < 1) {
    const y = (firstRow - 0.5) * c;
    ctx.strokeStyle = 'rgba(246,236,214,0.55)';
    ctx.lineWidth = Math.max(1, c * 0.16);
    ctx.setLineDash([c * 0.5, c * 0.5]);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(s.width, y);
    ctx.stroke();
    ctx.setLineDash([]);

    const nx = (s.cx + (WIDTH / 2) * Math.sin(reveal * 7)) * c;
    ctx.strokeStyle = '#dfe7ec';
    ctx.lineWidth = Math.max(1.5, c * 0.3);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(nx - c * 6, y - c * 5);
    ctx.lineTo(nx + c * 1, y + c);
    ctx.stroke();
    ctx.fillStyle = garment.colors[garment.bands.at(-1)?.colorIndex ?? garment.bgIndex]!;
    ctx.beginPath();
    ctx.arc(nx, y, c * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineCap = 'butt';
  }
}

function ribbingHem(ctx: CanvasRenderingContext2D, s: Shape, cell: number, color: string): void {
  const y0 = u(s.rows, s);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y0, s.width, s.height - y0);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.fillRect(0, y0, s.width, s.height - y0);
  ctx.strokeStyle = mix(color, INK, 0.4);
  ctx.lineWidth = Math.max(1, cell * 0.24);
  ctx.globalAlpha = 0.6;
  for (let x = cell * 0.5; x < s.width; x += cell) {
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, s.height);
    ctx.stroke();
  }
  ctx.restore();
}

/** The same pattern as a knitting chart: squares, with a grid to count by. */
export function drawChart(canvas: HTMLCanvasElement, garment: Garment, cell: number): void {
  const rows = stitchRows(garment);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(WIDTH * cell * dpr);
  canvas.height = Math.round(rows.length * cell * dpr);
  canvas.style.width = `${WIDTH * cell}px`;
  canvas.style.height = `${rows.length * cell}px`;
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('no 2d context');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  rows.forEach((row, r) => {
    row.forEach((ci, col) => {
      ctx.fillStyle = garment.colors[ci]!;
      ctx.fillRect(col * cell, r * cell, cell, cell);
    });
  });

  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  for (let col = 0; col <= WIDTH; col += 1) {
    ctx.beginPath();
    ctx.moveTo(col * cell + 0.5, 0);
    ctx.lineTo(col * cell + 0.5, rows.length * cell);
    ctx.stroke();
  }
  for (let r = 0; r <= rows.length; r += 1) {
    ctx.beginPath();
    ctx.moveTo(0, r * cell + 0.5);
    ctx.lineTo(WIDTH * cell, r * cell + 0.5);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  for (let col = 0; col <= WIDTH; col += 10) {
    ctx.beginPath();
    ctx.moveTo(col * cell + 0.5, 0);
    ctx.lineTo(col * cell + 0.5, rows.length * cell);
    ctx.stroke();
  }
  for (let r = 0; r <= rows.length; r += 10) {
    ctx.beginPath();
    ctx.moveTo(0, r * cell + 0.5);
    ctx.lineTo(WIDTH * cell, r * cell + 0.5);
    ctx.stroke();
  }
}
