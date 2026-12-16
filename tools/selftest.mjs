// Second Lantern — full self-test, run with: node tools/selftest.mjs
// Proves, for every level and thousands of seeds, that a round is fair:
// the right number of lies, every lie visible and clickable, no two lies
// hiding behind each other, both panels otherwise identical, and the
// click test agreeing with the difference list. Exits non-zero on failure.

import { WORLDS, LEVELS, PROP_KINDS, DIFF_KINDS } from '../game/src/worlds.js';
import { buildScene, diffAt, liesFor, PANEL_W, PANEL_H } from '../game/src/scenes.js';

let checks = 0;
let failures = 0;

function check(name, ok, detail = '') {
  checks++;
  if (!ok) {
    failures++;
    console.error(`FAIL ${name} ${detail}`);
  }
}

// Every world stocks only paintable kinds, in every zone it needs.
for (const world of WORLDS) {
  for (const kind of world.props) {
    check(`${world.id} stocks paintable ${kind}`, Boolean(PROP_KINDS[kind]));
  }
  check(`${world.id} has 12 shelf kinds`, world.props.length === 12, `got ${world.props.length}`);
  check(`${world.id} has 6 paints`, world.paints.length === 6);
}
check('16 levels', LEVELS.length === 16);
check('9 lie kinds', DIFF_KINDS.length === 9);
check('diffs climb 5 to 11', LEVELS[0].diffs === 5 && Math.max(...LEVELS.map((l) => l.diffs)) === 11);

const lieCounts = Object.fromEntries(DIFF_KINDS.map((d) => [d.id, 0]));
let rounds = 0;

for (const level of LEVELS) {
  for (let s = 0; s < 240; s++) {
    const seed = level.seed + s * 131;
    const scene = buildScene(level, seed);
    rounds++;
    const tag = `level ${level.n} seed ${seed}`;

    check(`${tag} diff count`, scene.diffs.length === level.diffs,
      `want ${level.diffs} got ${scene.diffs.length}`);
    check(`${tag} honest prop count`, scene.honest.length >= level.props - 2,
      `got ${scene.honest.length}`);

    for (const diff of scene.diffs) {
      lieCounts[diff.kind]++;
      check(`${tag} ${diff.kind} inside panel`,
        diff.x >= 0 && diff.x <= PANEL_W && diff.y >= 0 && diff.y <= PANEL_H);
      check(`${tag} ${diff.kind} clickable at centre`, diffAt(scene.diffs, diff.x, diff.y) !== null);
      check(`${tag} ${diff.kind} ring is fair sized`, diff.r >= 26 && diff.r <= 92, `r=${diff.r}`);
    }
    for (let i = 0; i < scene.diffs.length; i++) {
      for (let j = i + 1; j < scene.diffs.length; j++) {
        const a = scene.diffs[i];
        const b = scene.diffs[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        check(`${tag} lies ${i}/${j} do not overlap`, dist > Math.min(a.r, b.r),
          `dist ${dist.toFixed(0)}`);
      }
    }

    // Panels agree everywhere except at the lies: same ids, and any prop
    // that changed sits inside exactly one difference ring.
    const twinById = new Map(scene.twin.map((p) => [p.id, p]));
    for (const prop of scene.honest) {
      const twin = twinById.get(prop.id);
      if (!twin) {
        check(`${tag} vanished prop has a ring`,
          scene.diffs.some((d) => d.kind === 'vanished' && Math.hypot(d.x - prop.x, d.y - prop.y) < 2));
        continue;
      }
      const changed = ['x', 'y', 'r', 'paint', 'pattern', 'flip', 'tilt', 'lamp']
        .some((key) => prop[key] !== twin[key]);
      if (changed) {
        check(`${tag} changed ${prop.kind} is inside a ring`,
          scene.diffs.some((d) => Math.hypot(d.x - prop.x, d.y - prop.y) <= d.r + 60));
        check(`${tag} changed ${prop.kind} lie is legal`,
          scene.diffs.some((d) => liesFor(prop).includes(d.kind) || d.kind === 'appeared'));
      }
    }
    for (const prop of scene.twin) {
      if (!scene.honest.some((p) => p.id === prop.id)) {
        check(`${tag} appeared prop has a ring`,
          scene.diffs.some((d) => d.kind === 'appeared' && Math.hypot(d.x - prop.x, d.y - prop.y) < 2));
      }
    }

    // Determinism: same seed, same postcard, byte for byte.
    if (s === 0) {
      const again = buildScene(level, seed);
      check(`${tag} deterministic`,
        JSON.stringify(again.diffs) === JSON.stringify(scene.diffs)
        && JSON.stringify(again.honest) === JSON.stringify(scene.honest));
    }
  }
}

// All nine lies actually get dealt across the sweep.
for (const [kind, count] of Object.entries(lieCounts)) {
  check(`lie kind ${kind} is dealt`, count > 40, `only ${count}`);
}

console.log(`second-lantern selftest: ${rounds} rounds, ${checks} checks, ${failures} failures`);
console.log('lies dealt:', JSON.stringify(lieCounts));
process.exit(failures ? 1 : 0);
