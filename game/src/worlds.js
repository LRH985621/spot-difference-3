// Second Lantern — the eight postcard worlds, the sixteen-level ladder,
// and the nine ways one postcard can quietly lie about the other.
// Pure data: no DOM, no canvas, so the self-test can import it in Node.

export const DIFF_KINDS = [
  { id: 'vanished',    label: 'vanished',    tell: 'It was there a moment ago. Now the postcard pretends it never was.' },
  { id: 'appeared',    label: 'appeared',    tell: 'Something new has moved in while nobody was looking.' },
  { id: 'recolored',   label: 'recolored',   tell: 'Same shape, wrong paint. The liar ran out of the right colour.' },
  { id: 'resized',     label: 'resized',     tell: 'It grew, or it shrank. Postcards should not breathe like that.' },
  { id: 'flipped',     label: 'mirrored',    tell: 'Left became right, as if seen in the harbour water.' },
  { id: 'shifted',     label: 'shifted',     tell: 'It shuffled sideways and hoped you would not notice.' },
  { id: 'repatterned', label: 'repatterned', tell: 'Stripes became spots, or spots became stripes.' },
  { id: 'tilted',      label: 'tilted',      tell: 'It leans now, like it is listening to a secret.' },
  { id: 'relit',       label: 'relit',       tell: 'Its lamp changed colour. Somebody rewired the night.' },
];

// Which prop kinds can carry which lie. A flipped balloon looks identical,
// so mirroring is only offered to lopsided things; a relit lamp needs a lamp.
export const ASYMMETRIC = new Set(['boat', 'flag', 'kite', 'bird', 'lighthouse', 'tent', 'sail', 'windmill', 'teapot', 'snail']);
export const LAMPLIT = new Set(['lantern', 'lighthouse', 'window', 'firefly', 'lamp', 'candle']);
export const PATTERNED = new Set(['balloon', 'tent', 'mushroom', 'sail', 'umbrella', 'fish', 'kite', 'house', 'snail', 'pumpkin']);

// zone: where a prop likes to live — 'sky', 'mid' or 'ground'.
// r: base radius in panel pixels before the level scale is applied.
export const PROP_KINDS = {
  sun:        { zone: 'sky',    r: 34 },
  moon:       { zone: 'sky',    r: 30 },
  cloud:      { zone: 'sky',    r: 38 },
  bird:       { zone: 'sky',    r: 24 },
  balloon:    { zone: 'sky',    r: 30 },
  kite:       { zone: 'sky',    r: 28 },
  star:       { zone: 'sky',    r: 20 },
  flag:       { zone: 'mid',    r: 26 },
  lighthouse: { zone: 'mid',    r: 40 },
  windmill:   { zone: 'mid',    r: 42 },
  house:      { zone: 'mid',    r: 40 },
  tree:       { zone: 'mid',    r: 38 },
  pine:       { zone: 'mid',    r: 38 },
  boat:       { zone: 'ground', r: 38 },
  sail:       { zone: 'ground', r: 34 },
  lantern:    { zone: 'mid',    r: 24 },
  lamp:       { zone: 'mid',    r: 24 },
  window:     { zone: 'mid',    r: 26 },
  tent:       { zone: 'ground', r: 38 },
  mushroom:   { zone: 'ground', r: 28 },
  flower:     { zone: 'ground', r: 24 },
  cactus:     { zone: 'ground', r: 32 },
  snowman:    { zone: 'ground', r: 34 },
  pumpkin:    { zone: 'ground', r: 28 },
  fish:       { zone: 'ground', r: 26 },
  umbrella:   { zone: 'ground', r: 34 },
  teapot:     { zone: 'ground', r: 28 },
  snail:      { zone: 'ground', r: 26 },
  firefly:    { zone: 'mid',    r: 18 },
  candle:     { zone: 'ground', r: 22 },
  shell:      { zone: 'ground', r: 24 },
  rock:       { zone: 'ground', r: 28 },
};

// Eight worlds. Each paints its own sky, far hills, ground band and water,
// and stocks its postcard from its own shelf of props and paints.
export const WORLDS = [
  {
    id: 'harbor', name: 'Lantern Harbor', place: 'where the boats come home lit',
    sky: ['#1d2b53', '#3a4a7a'], hill: '#2c3a63', ground: '#173a4d', groundLine: '#2e6b7a',
    accent: '#ffb454', ink: '#f4ead5',
    paints: ['#ffcf5c', '#ff7a59', '#7fd1c0', '#f4ead5', '#e4572e', '#8ecae6'],
    props: ['moon', 'star', 'cloud', 'bird', 'lighthouse', 'boat', 'sail', 'lantern', 'house', 'flag', 'fish', 'shell'],
  },
  {
    id: 'garden', name: 'Moth Garden', place: 'where the flowers open at dusk',
    sky: ['#2b1e4f', '#5b3a7a'], hill: '#3d2a63', ground: '#274435', groundLine: '#3f7a55',
    accent: '#ffd166', ink: '#f7ecd7',
    paints: ['#ef476f', '#ffd166', '#06d6a0', '#c77dff', '#f7ecd7', '#ff9e6d'],
    props: ['moon', 'star', 'firefly', 'tree', 'mushroom', 'flower', 'snail', 'lantern', 'bird', 'cloud', 'tent', 'candle'],
  },
  {
    id: 'market', name: 'Saffron Market', place: 'where every stall argues in colour',
    sky: ['#f7b267', '#f4845f'], hill: '#c65d3b', ground: '#8a4b2a', groundLine: '#b06a35',
    accent: '#ffe8b3', ink: '#fff3dd',
    paints: ['#d90429', '#ffb703', '#2a9d8f', '#f4f1de', '#e76f51', '#4361ee'],
    props: ['sun', 'cloud', 'bird', 'flag', 'umbrella', 'teapot', 'house', 'lantern', 'pumpkin', 'kite', 'balloon', 'window'],
  },
  {
    id: 'alps', name: 'Pineglass Alps', place: 'where the snow keeps the light',
    sky: ['#8ecae6', '#dff3fb'], hill: '#b8d8e8', ground: '#eef7fb', groundLine: '#bcd9ea',
    accent: '#e4572e', ink: '#173a4d',
    paints: ['#e4572e', '#2a9d8f', '#ffb703', '#4361ee', '#ef476f', '#ffffff'],
    props: ['sun', 'cloud', 'bird', 'pine', 'snowman', 'house', 'tent', 'flag', 'kite', 'lantern', 'rock', 'tree'],
  },
  {
    id: 'oasis', name: 'Amber Oasis', place: 'where the desert keeps one blue secret',
    sky: ['#ffd9a0', '#ff9e6d'], hill: '#e08a4c', ground: '#c96f35', groundLine: '#2a9d8f',
    accent: '#2a9d8f', ink: '#4a2a12',
    paints: ['#2a9d8f', '#d90429', '#ffb703', '#f4f1de', '#4361ee', '#06d6a0'],
    props: ['sun', 'cloud', 'bird', 'cactus', 'tent', 'tree', 'rock', 'lantern', 'flag', 'balloon', 'teapot', 'shell'],
  },
  {
    id: 'festival', name: 'Firefly Festival', place: 'where the whole town glows back',
    sky: ['#141b3d', '#2c2a5e'], hill: '#23204d', ground: '#1c2b3a', groundLine: '#31536b',
    accent: '#ffe66d', ink: '#fdf6d8',
    paints: ['#ffe66d', '#ff7a59', '#7fd1c0', '#c77dff', '#f4ead5', '#ef476f'],
    props: ['moon', 'star', 'firefly', 'lantern', 'flag', 'house', 'window', 'tree', 'balloon', 'candle', 'bird', 'umbrella'],
  },
  {
    id: 'reef', name: 'Coral Post Office', place: 'where the mail arrives by fish',
    sky: ['#0b4f6c', '#1282a2'], hill: '#0e6b8a', ground: '#083b52', groundLine: '#1b9aaa',
    accent: '#ffd166', ink: '#eafaf1',
    paints: ['#ff7a59', '#ffd166', '#06d6a0', '#ef476f', '#f4f1de', '#c77dff'],
    props: ['fish', 'shell', 'star', 'boat', 'sail', 'lantern', 'mushroom', 'flower', 'snail', 'rock', 'bird', 'cloud'],
  },
  {
    id: 'mill', name: 'Windmill Downs', place: 'where the hills take turns breathing',
    sky: ['#a8dadc', '#f1faee'], hill: '#7fb069', ground: '#588157', groundLine: '#7fb069',
    accent: '#e4572e', ink: '#1d3557',
    paints: ['#e4572e', '#ffb703', '#4361ee', '#ef476f', '#ffffff', '#2a9d8f'],
    props: ['sun', 'cloud', 'bird', 'windmill', 'house', 'tree', 'kite', 'balloon', 'flower', 'mushroom', 'flag', 'tent'],
  },
];

// Sixteen levels: two visits to every world. The second visit is meaner —
// more lies, a shorter lamp, and smaller props to hide them in.
export const LEVELS = WORLDS.flatMap((world, wi) => [
  { world: wi, visit: 1, diffs: 5 + Math.floor(wi / 2), seconds: 150 - wi * 4, propScale: 1.02, props: 27 + wi },
  { world: wi, visit: 2, diffs: 8 + Math.floor(wi / 2), seconds: 125 - wi * 4, propScale: 0.92, props: 31 + wi },
]).map((level, i) => ({ ...level, n: i + 1, seed: 7919 * (i + 1) + 104729 }));

export const MODES = [
  { id: 'campaign', name: 'Campaign', blurb: '16 postcards, 8 worlds, one lying twin each' },
  { id: 'daily',    name: 'Daily Postcard', blurb: 'today\u2019s seed, same for every lantern keeper' },
  { id: 'zen',      name: 'Zen', blurb: 'no lamp, no clock, just looking' },
  { id: 'blitz',    name: 'Blitz', blurb: '60 seconds, clear a card, the next one lands' },
];

export function worldOf(level) {
  return WORLDS[level.world];
}

export function levelTitle(level) {
  const w = worldOf(level);
  return `Level ${level.n} · ${w.name}${level.visit === 2 ? ' — second visit' : ''}`;
}
