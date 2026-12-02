// The colourwork motifs, as stitch charts: '#' is the motif colour, '.' empty.
// Several are written as the left half and mirrored, which is how a real chart
// stays symmetrical down the centre of the sweater.

export type Motif = {
  readonly name: string;
  readonly rows: readonly string[];
  /** Reads as tinsel or a sequin: the renderer adds a sparkle to it. */
  readonly glitter?: boolean;
};

/** Expand left halves (centre column last) into full, mirrored rows. */
function mirror(rows: readonly string[]): string[] {
  return rows.map((half) => half + [...half.slice(0, -1)].reverse().join(''));
}

/** Fill a square grid with a predicate. */
function field(size: number, test: (dr: number, dc: number) => boolean): string[] {
  const c = (size - 1) / 2;
  const rows: string[] = [];
  for (let r = 0; r < size; r += 1) {
    let row = '';
    for (let col = 0; col < size; col += 1) {
      row += test(r - c, col - c) ? '#' : '.';
    }
    rows.push(row);
  }
  return rows;
}

/** A row that repeats a short run of stitches, for borders and tinsel lines. */
function stripe(width: number, run: string): string[] {
  const row = Array.from({ length: width }, (_, i) => run[i % run.length] ?? '.').join('');
  return [row, row];
}

const snowflake = field(11, (dr, dc) => {
  const r = Math.abs(dr);
  const c = Math.abs(dc);
  if (Math.max(r, c) > 5) return false;
  if (r === 0 || c === 0) return true; // six arms
  if (r === c && r <= 4) return true; // diagonals
  return (r === 2 && c === 3) || (r === 3 && c === 2); // barbs
});

const diamond = field(11, (dr, dc) => {
  const d = Math.abs(dr) + Math.abs(dc);
  return d === 5 || d <= 1;
});

const sparkle = field(11, (dr, dc) => {
  const r = Math.abs(dr);
  const c = Math.abs(dc);
  return (r === 0 || c === 0) && Math.max(r, c) <= 5 || (r === c && r <= 2);
});

const dot = field(7, (dr, dc) => Math.max(Math.abs(dr), Math.abs(dc)) <= 2 || Math.abs(dr) + Math.abs(dc) <= 3);

const zigzag = Array.from({ length: 4 }, (_, r) =>
  Array.from({ length: 12 }, (_, c) => {
    const t = c % 6;
    const tri = t < 3 ? t : 6 - t;
    return tri === r ? '#' : '.';
  }).join(''),
);

const candy = field(11, (dr, dc) => {
  if (dr * dr + dc * dc > 27) return false;
  const band = (((dc - dr * 2) % 6) + 6) % 6;
  return band < 3;
});

export const MOTIFS: readonly Motif[] = [
  { name: 'snowflake', rows: snowflake, glitter: true },
  {
    name: 'stag',
    rows: [
      '#..#.....#..#',
      '#..#.....#..#',
      '#..#.....#..#',
      '.#..#...#..#.',
      '..#..###..#..',
      '....#####....',
      '....#.#.#....',
      '....#####....',
      '.....###.....',
      '......#......',
    ],
  },
  {
    name: 'tree',
    rows: mirror([
      '.....#',
      '....##',
      '...###',
      '..####',
      '....##',
      '...###',
      '..####',
      '..####',
      '.#####',
      '.#####',
      '.....#',
      '.....#',
    ]),
  },
  {
    name: 'heart',
    rows: mirror(['..##..', '.####.', '######', '######', '#####.', '.####.', '..###.', '...##.', '....##', '.....#']),
  },
  { name: 'diamond', rows: diamond },
  { name: 'sparkle', rows: sparkle, glitter: true },
  { name: 'dot', rows: dot },
  { name: 'zigzag', rows: zigzag },
  { name: 'candy', rows: candy, glitter: true },
  {
    name: 'bell',
    rows: [
      '.....#.....',
      '....###....',
      '.....#.....',
      '....###....',
      '...#...#...',
      '..#.....#..',
      '.#.......#.',
      '###########',
      '###########',
      '...........',
      '.....#.....',
    ],
  },
  {
    name: 'snowman',
    rows: [
      '....#####....',
      '....#####....',
      '..#########..',
      '....#####....',
      '....#.#.#....',
      '....##.##....',
      '.....###.....',
      '...#######...',
      '#.#########.#',
      '..#########..',
      '..#########..',
      '..###...###..',
      '.###.....###.',
    ],
  },
  {
    name: 'gingerbread',
    rows: [
      '...#####...',
      '...#####...',
      '..#######..',
      '###########',
      '####.#.####',
      '..#######..',
      '..#######..',
      '..##...##..',
      '.###...###.',
      '.###...###.',
      '..#.....#..',
    ],
  },
  { name: 'rib', rows: stripe(12, '##..') },
  { name: 'seed', rows: stripe(12, '#...') },
];

export const BIG_MOTIFS = MOTIFS.filter((m) => m.rows.length >= 9 && m.rows[0]!.length >= 9);
export const SMALL_MOTIFS = MOTIFS.filter((m) => m.rows.length < 9 || m.rows[0]!.length < 9);

/** A band of plain knit in one colour. */
export const SOLID: Motif = { name: 'solid', rows: ['##'] };
