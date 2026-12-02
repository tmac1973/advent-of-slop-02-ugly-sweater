// The page starts here: knit a sweater from a seed, show it, judge it.

import './style.css';
import { FAULTS, bandSummary, knit, stitchRows } from './pattern.js';
import { randomSeed } from './rng.js';
import { drawChart, drawSweater } from './render.js';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

app.innerHTML = `
  <h1>Ugly sweater <em>machine</em></h1>
  <p class="lede">
    A pullover knit from a seed: fair-isle bands, a reindeer that runs off the shoulder,
    colours that have never agreed. Same seed, same sweater. Share the link.
  </p>

  <div class="nameplate">
    <h2 id="label">&mdash;</h2>
    <span class="seed">seed <b id="seed-out"></b></span>
  </div>

  <div class="layout">
    <section class="stage">
      <canvas id="sweater" aria-label="The generated sweater"></canvas>
      <div class="score">
        <small>Ugliness</small>
        <div class="meter" id="meter" role="img" aria-label="Ugliness rating"></div>
        <b id="score">0</b>
        <span class="verdict" id="verdict"></span>
      </div>
      <ul class="faults" id="faults"></ul>
      <div class="controls">
        <button id="knit" type="button">Knit a new one</button>
        <button id="watch" class="ghost" type="button" aria-pressed="false">Watch it knit</button>
        <button id="chart" class="ghost" type="button" aria-pressed="false">Chart</button>
        <button id="save" class="ghost" type="button">Save PNG</button>
        <button id="copy" class="ghost" type="button">Copy link</button>
        <form class="seed-form" id="seed-form">
          <label for="seed">Seed</label>
          <input id="seed" name="seed" autocomplete="off" spellcheck="false" placeholder="seed" />
          <button class="ghost" type="submit">Knit</button>
        </form>
      </div>
    </section>

    <aside>
      <div class="panel">
        <h3>Yarn</h3>
        <dl class="yarn" id="yarn"></dl>
      </div>
      <div class="panel">
        <h3>Bands, yoke to hem</h3>
        <ol class="bands" id="bands"></ol>
      </div>
    </aside>
  </div>

  <section class="chart" id="chart-panel">
    <canvas id="chart-canvas" aria-label="Knitting chart"></canvas>
    <p>44 stitches across, one square per stitch, worked from the bottom up. Every tenth line is dark.</p>
  </section>

  <footer>
    Day 2 of <a href="https://advent-of-slop.quesma.com/day/2/">Advent of AI Slop</a>.
    Nothing is uploaded: the seed in the address is the whole sweater.
  </footer>

  <p class="toast" id="toast" role="status"></p>
`;

const canvas = must<HTMLCanvasElement>('#sweater');
const chartCanvas = must<HTMLCanvasElement>('#chart-canvas');
const labelEl = must<HTMLElement>('#label');
const seedOut = must<HTMLElement>('#seed-out');
const seedInput = must<HTMLInputElement>('#seed');
const meter = must<HTMLElement>('#meter');
const scoreEl = must<HTMLElement>('#score');
const verdictEl = must<HTMLElement>('#verdict');
const faultsEl = must<HTMLElement>('#faults');
const yarnEl = must<HTMLElement>('#yarn');
const bandsEl = must<HTMLElement>('#bands');
const chartPanel = must<HTMLElement>('#chart-panel');
const watchButton = must<HTMLButtonElement>('#watch');
const chartButton = must<HTMLButtonElement>('#chart');
const toast = must<HTMLElement>('#toast');

function must<T extends HTMLElement>(selector: string): T {
  const el = app!.querySelector<T>(selector);
  if (el === null) throw new Error(`Missing ${selector}`);
  return el;
}

function cellSize(): number {
  return Number.parseInt(getComputedStyle(document.documentElement).getPropertyValue('--cell'), 10) || 11;
}

/** What the rating means, in as few words as decency allows. */
function verdict(score: number): string {
  if (score < 30) return 'a timid sweater';
  if (score < 45) return 'festive, regretably';
  if (score < 60) return 'a genuine hazard';
  if (score < 75) return 'do not wear indoors';
  if (score < 88) return 'photograph it before it spreads';
  return 'someone has to be stopped';
}

function seedFromUrl(): string {
  const fromHash = new URLSearchParams(location.hash.replace(/^#/, '')).get('s');
  if (fromHash !== null && /^[a-z0-9-]{1,40}$/i.test(fromHash)) return fromHash.toLowerCase();
  return randomSeed();
}

let seed = seedFromUrl();
let reveal = 1;
let watching = false;
let timer: number | null = null;

function toastSay(text: string): void {
  toast.textContent = text;
  toast.dataset['show'] = 'true';
  window.setTimeout(() => {
    toast.dataset['show'] = 'false';
  }, 1600);
}

function paint(): void {
  const garment = knit(seed);
  drawSweater(canvas, garment, { cell: cellSize(), reveal });

  labelEl.textContent = `“${garment.label}”`;
  seedOut.textContent = seed;
  scoreEl.textContent = String(garment.ugliness);
  meter.style.setProperty('--pct', `${garment.ugliness}%`);
  meter.setAttribute('aria-label', `Ugliness ${garment.ugliness} out of 100`);
  verdictEl.textContent = verdict(garment.ugliness);

  const on = new Set(garment.faults);
  faultsEl.replaceChildren(
    ...Object.entries(FAULTS).map(([key, text]) => {
      const li = document.createElement('li');
      li.textContent = text;
      li.dataset['on'] = String(on.has(key));
      return li;
    }),
  );

  const swatches: HTMLElement[] = [];
  garment.colors.forEach((hex, i) => {
    const dt = document.createElement('dt');
    dt.textContent = i.toString(36).toUpperCase();
    dt.style.setProperty('--sw', hex);
    const name = document.createElement('dd');
    name.className = 'name';
    name.textContent = garment.names[i] ?? 'Unknown';
    const code = document.createElement('dd');
    code.textContent = hex;
    swatches.push(dt, name, code);
  });
  yarnEl.replaceChildren(...swatches);

  bandsEl.replaceChildren(
    ...bandSummary(garment).map((summary) => {
      const li = document.createElement('li');
      const span = document.createElement('span');
      span.textContent = summary;
      li.append(span);
      return li;
    }),
  );

  if (chartPanel.dataset['open'] === 'true') drawChart(chartCanvas, garment, 10);
}

function setSeed(next: string, push: boolean): void {
  seed = next;
  const url = `${location.pathname}${location.search}#s=${encodeURIComponent(next)}`;
  if (push) history.pushState(null, '', url);
  else history.replaceState(null, '', url);
  paint();
}

function stopWatching(): void {
  watching = false;
  if (timer !== null) window.clearInterval(timer);
  timer = null;
  reveal = 1;
  watchButton.setAttribute('aria-pressed', 'false');
  watchButton.textContent = 'Watch it knit';
}

function startWatching(): void {
  watching = true;
  watchButton.setAttribute('aria-pressed', 'true');
  watchButton.textContent = 'Stop';
  reveal = 0;
  // One row per tick, whatever this sweater happens to be.
  const rows = stitchRows(knit(seed)).length;
  const step = 1 / rows;
  timer = window.setInterval(() => {
    reveal += step;
    if (reveal >= 1) {
      stopWatching();
    }
    paint();
  }, 55);
}

must<HTMLButtonElement>('#knit').addEventListener('click', () => {
  stopWatching();
  setSeed(randomSeed(), true);
});

watchButton.addEventListener('click', () => {
  if (watching) stopWatching();
  else startWatching();
  paint();
});

chartButton.addEventListener('click', () => {
  const open = chartPanel.dataset['open'] !== 'true';
  chartPanel.dataset['open'] = String(open);
  chartButton.setAttribute('aria-pressed', String(open));
  paint();
  if (open) chartPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

must<HTMLButtonElement>('#save').addEventListener('click', () => {
  canvas.toBlob((blob) => {
    if (blob === null) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ugly-sweater-${seed}.png`;
    a.click();
    URL.revokeObjectURL(a.href);
    toastSay('Saved');
  }, 'image/png');
});

must<HTMLButtonElement>('#copy').addEventListener('click', async () => {
  const url = `${location.origin}${location.pathname}#s=${encodeURIComponent(seed)}`;
  try {
    await navigator.clipboard.writeText(url);
    toastSay('Link copied');
  } catch {
    toastSay(url);
  }
});

must<HTMLFormElement>('#seed-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const value = seedInput.value.trim().toLowerCase();
  if (value === '') return;
  stopWatching();
  setSeed(value.slice(0, 40), true);
  seedInput.value = '';
});

window.addEventListener('hashchange', () => {
  setSeed(seedFromUrl(), false);
});

window.addEventListener('resize', () => paint());

seedInput.value = '';
// Put the seed in the address even when it was rolled at random, so the page
// you are looking at is the page someone else can open.
history.replaceState(null, '', `${location.pathname}${location.search}#s=${encodeURIComponent(seed)}`);
paint();
