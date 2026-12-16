// Second Lantern — seeded scene building and the nine lies.
// Pure logic, no DOM: buildScene(level, seed) returns the honest postcard,
// the lying twin, and the list of differences between them. Both panels are
// painted from these prop lists by the same painter, so the only things
// that differ on screen are the intended lies. The Node self-test imports
// this file and proves that for thousands of seeds.

import { PROP_KINDS, ASYMMETRIC, LAMPLIT, PATTERNED, DIFF_KINDS, worldOf } from './worlds.js';

export const PANEL_W = 560;
export const PANEL_H = 520;

// Small, fast, seedable RNG (mulberry32). Same seed, same postcard, forever.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function shuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Where each zone lives inside a panel, as [top, bottom] in panel pixels.
const ZONES = {
  sky: [46, 168],
  mid: [178, 338],
  ground: [352, 478],
};

function zoneSpot(rng, zone) {
  const [top, bottom] = ZONES[zone];
  return {
    x: 44 + rng() * (PANEL_W - 88),
    y: top + rng() * (bottom - top),
  };
}

function farEnough(spot, placed, minDist) {
  return placed.every((p) => {
    const dx = p.x - spot.x;
    const dy = p.y - spot.y;
    return dx * dx + dy * dy >= minDist * minDist;
  });
}

function makeProp(rng, world, kind, id, spot, scale) {
  const paints = world.paints;
  const paint = pick(rng, paints);
  let accent = pick(rng, paints);
  if (accent === paint) accent = paints[(paints.indexOf(paint) + 2) % paints.length];
  return {
    id,
    kind,
    x: spot.x,
    y: spot.y,
    r: PROP_KINDS[kind].r * scale * (0.88 + rng() * 0.3),
    paint,
    accent,
    pattern: pick(rng, ['plain', 'stripes', 'dots']),
    flip: rng() < 0.5 ? 1 : -1,
    tilt: 0,
    lamp: pick(rng, ['#ffd166', '#ff9e6d', '#7fd1c0', '#c77dff']),
    phase: rng() * Math.PI * 2,
  };
}

// Lay out the honest postcard: props spread over the three zones, never
// piled on top of each other, every kind on the world's shelf used once
// before any kind repeats.
export function buildHonest(level, seed) {
  const world = worldOf(level);
  const rng = makeRng(seed);
  const shelf = shuffle(rng, world.props);
  const props = [];
  let guard = 0;
  while (props.length < level.props && guard < 4000) {
    guard++;
    const kind = shelf[props.length % shelf.length];
    const spot = zoneSpot(rng, PROP_KINDS[kind].zone);
    const minDist = props.length < 14 ? 86 : 64;
    if (!farEnough(spot, props, minDist)) continue;
    props.push(makeProp(rng, world, kind, props.length, spot, level.propScale));
  }
  // If the panel got crowded, top up with small sky things that fit anywhere.
  while (props.length < level.props) {
    const kind = pick(rng, world.props.filter((k) => PROP_KINDS[k].r <= 26));
    const spot = zoneSpot(rng, PROP_KINDS[kind].zone);
    props.push(makeProp(rng, world, kind, props.length, spot, level.propScale * 0.9));
  }
  return props;
}

// Which lies a given prop can carry without becoming invisible or unfair.
export function liesFor(prop) {
  const lies = ['vanished', 'recolored', 'resized', 'shifted'];
  if (ASYMMETRIC.has(prop.kind)) lies.push('flipped', 'tilted');
  if (PATTERNED.has(prop.kind)) lies.push('repatterned');
  if (LAMPLIT.has(prop.kind)) lies.push('relit');
  return lies;
}

function otherPaint(rng, world, current) {
  const options = world.paints.filter((p) => p !== current);
  return pick(rng, options);
}

// Apply one lie to a copy of a prop. Returns the mutated copy.
export function applyLie(rng, world, prop, lie) {
  const twin = { ...prop };
  switch (lie) {
    case 'recolored':
      twin.paint = otherPaint(rng, world, prop.paint);
      break;
    case 'resized':
      twin.r = prop.r * (rng() < 0.5 ? 0.6 : 1.5);
      break;
    case 'flipped':
      twin.flip = -prop.flip;
      break;
    case 'shifted': {
      const angle = rng() * Math.PI * 2;
      const dist = 48 + rng() * 22;
      twin.x = Math.min(PANEL_W - 40, Math.max(40, prop.x + Math.cos(angle) * dist));
      twin.y = Math.min(PANEL_H - 40, Math.max(40, prop.y + Math.sin(angle) * dist));
      break;
    }
    case 'repatterned':
      twin.pattern = prop.pattern === 'stripes' ? 'dots' : 'stripes';
      break;
    case 'tilted':
      twin.tilt = (rng() < 0.5 ? -1 : 1) * (0.42 + rng() * 0.2);
      break;
    case 'relit': {
      const lamps = ['#ffd166', '#ff9e6d', '#7fd1c0', '#c77dff', '#ef476f'];
      twin.lamp = pick(rng, lamps.filter((l) => l !== prop.lamp));
      break;
    }
    default:
      break;
  }
  return twin;
}

// Build a full round: honest panel, lying panel, and the difference list.
// Targets are chosen far apart so no two lies hide behind each other, and
// the lie kinds are dealt round-robin from a shuffled deck so a round
// shows off as many of the nine kinds as it has differences.
export function buildScene(level, seed) {
  const world = worldOf(level);
  const rng = makeRng(seed ^ 0x9e3779b9);
  const honest = buildHonest(level, seed);
  const twin = honest.map((p) => ({ ...p }));
  const diffs = [];

  // Farthest-point sampling: each next target is the prop farthest from
  // every target already chosen, so lies spread over the whole postcard
  // instead of clustering wherever the shuffle happened to start.
  const wantAppeared = level.diffs >= 6;
  const targetCount = wantAppeared ? level.diffs - 1 : level.diffs;
  const pool = shuffle(rng, honest.slice());
  const targets = [pool[0]];
  while (targets.length < targetCount) {
    let best = null;
    let bestScore = -1;
    for (const prop of pool) {
      if (targets.includes(prop)) continue;
      const nearest = Math.min(...targets.map((t) => Math.hypot(t.x - prop.x, t.y - prop.y)));
      if (nearest > bestScore) {
        bestScore = nearest;
        best = prop;
      }
    }
    targets.push(best);
  }

  const deck = shuffle(rng, DIFF_KINDS.map((d) => d.id));
  targets.forEach((prop, i) => {
    let lie = deck[i % deck.length];
    if (lie === 'appeared') lie = pick(rng, liesFor(prop)); // appeared is dealt separately below
    if (!liesFor(prop).includes(lie)) lie = pick(rng, liesFor(prop));
    const at = twin.findIndex((p) => p.id === prop.id);
    if (lie === 'vanished') {
      twin.splice(at, 1);
      diffs.push({ id: diffs.length, kind: lie, x: prop.x, y: prop.y, r: prop.r + 14, propKind: prop.kind, found: false });
    } else {
      const mutated = applyLie(rng, world, prop, lie);
      twin[at] = mutated;
      diffs.push({
        id: diffs.length, kind: lie,
        x: (prop.x + mutated.x) / 2, y: (prop.y + mutated.y) / 2,
        r: Math.max(prop.r, mutated.r) + 16, propKind: prop.kind, found: false,
      });
    }
  });

  // One difference is always an arrival, when the round is big enough:
  // a prop that exists only on the lying postcard, in a genuinely empty
  // spot, far from every other lie. The slot was reserved above, so no
  // other lie is ever undone to make room for it.
  if (wantAppeared) {
    let spot = null;
    for (const [honestGap, diffGap] of [[92, 118], [80, 104], [68, 92], [56, 80]]) {
      for (let tries = 0; tries < 400 && !spot; tries++) {
        const kind = pick(rng, world.props);
        const candidate = zoneSpot(rng, PROP_KINDS[kind].zone);
        if (farEnough(candidate, honest, honestGap) && farEnough(candidate, diffs, diffGap)) {
          spot = { kind, ...candidate };
        }
      }
      if (spot) break;
    }
    if (spot) {
      const arrived = makeProp(rng, world, spot.kind, 1000 + diffs.length, spot, level.propScale);
      twin.push(arrived);
      diffs.push({ id: diffs.length, kind: 'appeared', x: arrived.x, y: arrived.y, r: arrived.r + 14, propKind: arrived.kind, found: false });
    } else {
      // No empty corner anywhere: spend the slot on one more ordinary lie
      // on the prop farthest from the existing rings.
      const rest = honest.filter((p) => !targets.includes(p));
      rest.sort((a, b) => {
        const da = Math.min(...diffs.map((d) => Math.hypot(d.x - a.x, d.y - a.y)));
        const db = Math.min(...diffs.map((d) => Math.hypot(d.x - b.x, d.y - b.y)));
        return db - da;
      });
      const prop = rest[0];
      const lie = pick(rng, liesFor(prop));
      const at = twin.findIndex((p) => p.id === prop.id);
      if (lie === 'vanished') {
        twin.splice(at, 1);
        diffs.push({ id: diffs.length, kind: lie, x: prop.x, y: prop.y, r: prop.r + 14, propKind: prop.kind, found: false });
      } else {
        const mutated = applyLie(rng, world, prop, lie);
        twin[at] = mutated;
        diffs.push({
          id: diffs.length, kind: lie,
          x: (prop.x + mutated.x) / 2, y: (prop.y + mutated.y) / 2,
          r: Math.max(prop.r, mutated.r) + 16, propKind: prop.kind, found: false,
        });
      }
    }
  }

  diffs.forEach((d, i) => { d.id = i; });
  return { honest, twin, diffs, world };
}

// A click lands on a difference when it falls inside that difference's
// ring on either panel. Returns the diff, or null for a wrong guess.
export function diffAt(diffs, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const d of diffs) {
    if (d.found) continue;
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= d.r && dist < bestDist) {
      best = d;
      bestDist = dist;
    }
  }
  return best;
}

export function dailySeed(date = new Date()) {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  return hashSeed(`second-lantern-${key}`);
}
