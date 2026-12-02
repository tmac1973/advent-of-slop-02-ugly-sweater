// The knitting plan: which bands, in what order, in which colours, and how
// badly those colours go together.

import { hashSeed, Roll } from './rng.js';
import { BIG_MOTIFS, SMALL_MOTIFS, SOLID, type Motif } from './motifs.js';
import { PALETTES, blendOf, contrast, tastefulness } from './palette.js';
import { SLOGANS, widthOf, word } from './letters.js';

/** Stitches across the chest. */
export const WIDTH = 44;
/** Rows from cast-on to bind-off. Every sweater is this tall, so the page is steady. */
export const BODY_ROWS = 48;

export type Band = {
  readonly kind: 'solid' | 'motif' | 'text';
  readonly motif: Motif;
  readonly text: string;
  readonly colorIndex: number;
  readonly bgIndex: number;
  /** Repeat across the chest, or once, in the middle. */
  readonly repeat: boolean;
  /** Where the motif starts; for a repeat, the phase. */
  readonly start: number;
  /** The motif is too wide for the chest and gets cut off at the edges. */
  readonly cropped: boolean;
  /** Each row sits a stitch further along than the one below. Nobody meant this. */
  readonly drift: boolean;
  readonly rows: number;
};

export type Garment = {
  readonly seed: string;
  readonly bands: Band[];
  readonly colors: readonly string[];
  readonly names: readonly string[];
  readonly bgIndex: number;
  readonly tinsel: boolean;
  readonly glitter: boolean;
  /** The pattern is mirrored about the centre, and sometimes badly. */
  readonly symmetry: 'none' | 'good' | 'broken';
  readonly ugliness: number;
  readonly label: string;
  readonly faults: readonly string[];
};

const ADJECTIVES = [
  'Astronomical',
  'Baffling',
  'Blinding',
  'Cursed',
  'Daring',
  'Ecstatic',
  'Festive',
  'Glorious',
  'Horrifying',
  'Iridescent',
  'Jeopardous',
  'Luminous',
  'Menacing',
  'Opulent',
  'Pernicious',
  'Quantum',
  'Radioactive',
  'Screaming',
  'Tacky',
  'Unwell',
  'Violent',
  'Whispering',
];

const NOUNS = [
  'Blunder',
  'Cascade',
  'Disaster',
  'Event',
  'Festival',
  'Gossip',
  'Happening',
  'Incident',
  'Jamboree',
  'Knit',
  'Lamentation',
  'Miracle',
  'Outrage',
  'Phenomenon',
  'Reindeer',
  'Scandal',
  'Situation',
  'Tragedy',
  'Uproar',
  'Vision',
];

export const FAULTS: Record<string, string> = {
  clashing: 'colours that never agreed',
  'too many colours': 'a colour nobody asked for',
  'no symmetry': 'no centre, no plan',
  'bad symmetry': 'a mirror off by one stitch',
  'pattern drift': 'bands that never line up',
  'cropped motif': 'a reindeer cut off at the shoulder',
  tinsel: 'an unwise amount of tinsel',
  glitter: 'glitter, still falling out of it',
  slogan: 'a slogan about nothing',
  'solid bands': 'bands of plain nothing',
  unfinished: 'stopped short, and nobody noticed',
};

/** A slogan short enough to fit across the chest. */
function pickSlogan(roll: Roll): string {
  const fits = SLOGANS.filter((s) => widthOf(s) <= WIDTH - 4);
  return roll.pick(fits.length > 0 ? fits : ['JOY']);
}

/** A band with its motif placed, and its flaws decided. */
function place(band: Band, roll: Roll): Band {
  const width = band.motif.rows[0]?.length ?? 1;
  const cropped = band.kind === 'motif' && !band.repeat && width > WIDTH - 6;
  const drift = band.kind === 'motif' && band.repeat && roll.chance(0.22);
  const start = band.repeat ? roll.int(width) : Math.floor((WIDTH - width) / 2) + roll.range(-2, 2);
  return { ...band, cropped, drift, start };
}

/**
 * The lettering of a slogan has to be readable, or it is not a slogan but a
 * smudge. Any two colours will do, as long as they are not the same brightness.
 */
function legiblePair(colors: readonly string[], roll: Roll): [number, number] {
  const pairs: [number, number][] = [];
  for (let a = 0; a < colors.length; a += 1) {
    for (let b = 0; b < colors.length; b += 1) {
      if (a !== b && contrast(colors[a]!, colors[b]!) >= 2.2) pairs.push([a, b]);
    }
  }
  if (pairs.length > 0) return roll.pick(pairs);

  let best: [number, number] = [0, 1];
  let bestRatio = 0;
  colors.forEach((a, i) => {
    colors.forEach((b, j) => {
      const ratio = i === j ? 0 : contrast(a, b);
      if (ratio > bestRatio) {
        bestRatio = ratio;
        best = [i, j];
      }
    });
  });
  return best;
}

function withText(band: Band, roll: Roll, colors: readonly string[]): Band {
  const text = pickSlogan(roll);
  const pixels = word(text);
  const motif: Motif = { name: `text:${text}`, rows: pixels };
  const [colorIndex, bgIndex] = legiblePair(colors.slice(0, 4), roll);
  return {
    ...band,
    kind: 'text',
    text,
    motif,
    colorIndex,
    bgIndex,
    rows: pixels.length,
    repeat: false,
    cropped: false,
    drift: false,
    start: Math.floor((WIDTH - widthOf(text)) / 2),
  };
}

/** A band still being worked, with its row count still to be settled. */
type Draft = { -readonly [K in keyof Band]: Band[K] };

/**
 * Bring the work to exactly BODY_ROWS rows, so a sweater is always the same
 * size on the page. A band that runs out of pattern tiles what it has, which
 * is what a chart does anyway; plain knitting stretches to fill; and if there
 * is too much pattern the last band simply stops short, which is its own kind
 * of ugly.
 */
function fitRows(bands: Band[], ground: number): { bands: Band[]; short: boolean } {
  const out: Draft[] = bands.map((b) => ({ ...b }));
  const total = (): number => out.reduce((n, b) => n + b.rows, 0);
  let short = false;

  if (total() > BODY_ROWS) {
    // Drop bands from the hem end until the last one can absorb the excess and
    // still leave a proper remainder, rather than a stray row of stitches.
    while (out.length > 1 && total() - BODY_ROWS > (out[out.length - 1]?.rows ?? 0) - 3) out.pop();
    const last = out[out.length - 1];
    if (last !== undefined && total() > BODY_ROWS) {
      const natural = last.motif.rows.length;
      const keep = last.rows - (total() - BODY_ROWS);
      last.rows = keep;
      last.motif = { ...last.motif, rows: last.motif.rows.slice(0, keep) };
      // Only a fault when a motif is visibly chopped: a band that simply ends
      // where its chart ends is nobody's mistake.
      short = keep < natural;
    }
  }

  if (total() < BODY_ROWS) {
    const plain = out.filter((b) => b.kind === 'solid');
    if (plain.length === 0) {
      const filler: Draft = {
        kind: 'solid',
        motif: SOLID,
        text: '',
        colorIndex: ground,
        bgIndex: ground,
        repeat: true,
        start: 0,
        cropped: false,
        drift: false,
        rows: 0,
      };
      out.push(filler);
      plain.push(filler);
    }
    let slack = BODY_ROWS - total();
    while (slack > 0) {
      const band = plain[slack % plain.length]!;
      band.rows += 1;
      slack -= 1;
    }
  }
  return { bands: out, short };
}

export function knit(seed: string): Garment {
  const roll = new Roll(hashSeed(seed));

  const palette = roll.sample(PALETTES, 1)[0]!;
  const colors = palette.map((c) => c.hex);
  const names = palette.map((c) => c.name);
  const bgIndex = roll.int(palette.length);

  const bandCount = roll.range(6, 9);
  const bigOnes = roll.sample(BIG_MOTIFS, 3);
  const smallOnes = roll.sample(SMALL_MOTIFS, 5);
  const bands: Band[] = [];
  let sloganAt = -1;
  if (roll.chance(0.6)) sloganAt = roll.range(2, bandCount - 2);

  for (let i = 0; i < bandCount; i += 1) {
    const edge = i === 0 || i === bandCount - 1;
    let band: Band;

    if (i === sloganAt) {
      band = withText(
        {
          kind: 'text',
          motif: SOLID,
          text: '',
          colorIndex: roll.int(4),
          bgIndex: bgIndex,
          repeat: false,
          start: 0,
          cropped: false,
          drift: false,
          rows: 7,
        },
        roll,
        colors,
      );
    } else if (edge && roll.chance(0.6)) {
      band = {
        kind: 'solid',
        motif: SOLID,
        text: '',
        colorIndex: roll.int(4),
        bgIndex: roll.int(4),
        repeat: true,
        start: 0,
        cropped: false,
        drift: false,
        rows: roll.range(2, 4),
      };
    } else if (roll.chance(0.42)) {
      const motif = roll.pick(bigOnes);
      band = {
        kind: 'motif',
        motif,
        text: '',
        colorIndex: roll.int(4),
        bgIndex: roll.int(4),
        repeat: roll.chance(0.35),
        start: 0,
        cropped: false,
        drift: false,
        rows: motif.rows.length,
      };
    } else {
      const motif = roll.pick(smallOnes);
      band = {
        kind: 'motif',
        motif,
        text: '',
        colorIndex: roll.int(4),
        bgIndex: roll.int(4),
        repeat: true,
        start: 0,
        cropped: false,
        drift: false,
        rows: motif.rows.length,
      };
    }

    // A colour cannot be knitted onto itself.
    if (band.colorIndex === band.bgIndex) {
      band = { ...band, bgIndex: (band.bgIndex + 1 + roll.int(3)) % 4 };
    }
    bands.push(place(band, roll));
  }

  // Real colourwork keeps one ground colour and changes only the motif.
  const coloured = bands.map((b) => {
    if (b.kind !== 'motif' || b.colorIndex === bgIndex || !roll.chance(0.62)) return b;
    return { ...b, bgIndex };
  });

  const fitted = fitRows(coloured, bgIndex);
  const grounded = fitted.bands;

  const tinsel = roll.chance(0.3);
  const glitter = roll.chance(0.38);
  const mirrorRoll = roll.next();
  const symmetry: Garment['symmetry'] = mirrorRoll < 0.52 ? 'none' : mirrorRoll < 0.82 ? 'good' : 'broken';

  // A fifth colour, only sometimes, and never for a good reason.
  const wild = roll.chance(0.16);
  if (wild) {
    colors.push('#' + roll.int(0xffffff).toString(16).padStart(6, '0'));
    names.push('Mystery');
  }
  colors.push(blendOf(palette));
  names.push('Undyed');

  const faults: string[] = [];
  const used = [...new Set(grounded.flatMap((b) => [colors[b.colorIndex]!, colors[b.bgIndex]!]))];
  const taste = tastefulness(used);
  if (taste < 0.6) faults.push('clashing');
  if (colors.length > 5) faults.push('too many colours');
  if (symmetry === 'none') faults.push('no symmetry');
  if (symmetry === 'broken') faults.push('bad symmetry');
  if (grounded.some((b) => b.drift)) faults.push('pattern drift');
  if (grounded.some((b) => b.cropped)) faults.push('cropped motif');
  if (tinsel) faults.push('tinsel');
  if (glitter) faults.push('glitter');
  if (grounded.some((b) => b.kind === 'text')) faults.push('slogan');
  if (grounded.filter((b) => b.kind === 'solid').length >= 3) faults.push('solid bands');
  if (fitted.short) faults.push('unfinished');

  // Busy-ness: how much is going on between the armpits.
  const variety = new Set(grounded.map((b) => b.motif.name)).size;
  const busy = Math.min(1, (grounded.length - 5) / 5 + (variety - 3) / 5);

  const ugliness = Math.min(
    99,
    Math.round(
      Math.max(
        18,
        (1 - taste) * 78 +
          faults.length * 3 +
          busy * 9 +
          (glitter ? 5 : 0) +
          (tinsel ? 4 : 0) +
          roll.range(0, 5),
      ),
    ),
  );

  return {
    seed,
    bands: grounded,
    colors,
    names,
    bgIndex,
    tinsel,
    glitter,
    symmetry,
    ugliness,
    label: `${roll.pick(ADJECTIVES)} ${roll.pick(NOUNS)}`,
    faults,
  };
}

/** The whole sweater as rows of colour indices, yoke first. */
export function stitchRows(garment: Garment): number[][] {
  const out: number[][] = [];
  // Rows of lettering are never mirrored: a sweater's slogan reads forwards.
  const lettering: boolean[] = [];

  for (const band of garment.bands) {
    const pattern = band.motif.rows;
    const width = pattern[0]?.length ?? 1;

    for (let r = 0; r < band.rows; r += 1) {
      // A chart repeats both ways, so a band stretched to fill the body tiles
      // its motif rather than trailing a smear of the last row.
      const line = pattern[r % pattern.length]!;
      const row: number[] = new Array<number>(WIDTH).fill(band.bgIndex);
      if (band.repeat) {
        const step = band.drift ? r : 0;
        for (let col = 0; col < WIDTH; col += 1) {
          if (line[(band.start + step + col) % width] === '#') row[col] = band.colorIndex;
        }
      } else {
        const start = band.start + (band.drift ? r : 0);
        for (let col = 0; col < WIDTH; col += 1) {
          const c = col - start;
          if (c >= 0 && c < width && line[c] === '#') row[col] = band.colorIndex;
        }
      }
      lettering.push(band.kind === 'text');
      out.push(row);
    }
  }

  if (garment.symmetry !== 'none') {
    const centre = Math.floor(WIDTH / 2);
    out.forEach((row, r) => {
      if (lettering[r]) return;
      for (let col = 0; col < centre; col += 1) {
        // A good mirror copies; a broken one misses by a stitch now and then.
        const from =
          garment.symmetry === 'good' || col % 3 === 0 ? col : Math.min(col + 1, WIDTH - 1);
        row[WIDTH - 1 - col] = row[from]!;
      }
    });
  }

  return out;
}

/** Where the sequins land, as [row, col] pairs. */
export function sparkles(garment: Garment, rows: number[][]): [number, number][] {
  if (!garment.glitter) return [];
  const roll = new Roll(hashSeed(garment.seed + 'glitter'));
  const out: [number, number][] = [];
  for (let r = 0; r < rows.length; r += 1) {
    for (let c = 0; c < WIDTH; c += 1) {
      if (roll.chance(0.03)) out.push([r, c]);
    }
  }
  return out;
}

/** Motifs that repeat across the chest, for the legend. */
export function bandSummary(garment: Garment): string[] {
  return garment.bands.map((b) => {
    if (b.kind === 'text') return `"${b.text}"`;
    if (b.kind === 'solid') return 'plain';
    return b.repeat ? `${b.motif.name} x` : b.motif.name;
  });
}
