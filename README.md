# Ugly sweater machine

Day 2 of [Advent of AI Slop](https://advent-of-slop.quesma.com/day/2/): an ugly Christmas sweater generator.

A seed picks a garish palette, lays out bands of fair-isle colourwork from the yoke to the hem, threads reindeer,
snowflakes, bells and slogans in 5x7 pixel letters through them, and judges the result. The same seed always knits
the same sweater, so the address is the whole garment — nothing is uploaded and there is no server.

- `src/pattern.ts` — the knitting plan: bands, motifs, colours, and the ugliness rating.
- `src/render.ts` — a pullover silhouette on canvas, stitch by stitch, plus a countable knitting chart.
- `src/motifs.ts`, `src/letters.ts`, `src/palette.ts` — the colourwork, the pixel alphabet, the yarn.

## Commands

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build    # typecheck and build to dist/
```

Every push to `main` publishes at <https://tmac1973.github.io/advent-of-slop-02-ugly-sweater/>.
