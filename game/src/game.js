// Second Lantern — game state, screens, input and the main loop.
// Two postcards hang side by side; one of them is quietly lying in
// 5 to 12 places. Click either card where they disagree, chain finds
// into a combo, ask the cat for a hint when stuck, and clear all
// sixteen postcards across eight worlds before the lamp burns down.

import { WORLDS, LEVELS, MODES, DIFF_KINDS, worldOf, levelTitle } from './worlds.js';
import { buildScene, diffAt, dailySeed, PANEL_W, PANEL_H } from './scenes.js';
import { paintPostcard, paintProp, paintFoundRing, roundRect } from './painters.js';
import { LanternAudio } from './audio.js';

const W = 1280;
const H = 800;
const LEFT = { x: 36, y: 150 };
const RIGHT = { x: 684, y: 150 };
const SAVE_KEY = 'second-lantern-save-v1';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const audio = new LanternAudio();

const state = {
  screen: 'title',
  mode: 'campaign',
  levelIndex: 0,
  scene: null,
  score: 0,
  combo: 0,
  bestCombo: 0,
  mistakes: 0,
  hintsUsed: 0,
  timeLeft: 0,
  timeTotal: 0,
  paused: false,
  message: '',
  messageUntil: 0,
  hintQuarter: null,
  hintUntil: 0,
  shake: 0,
  particles: [],
  floaters: [],
  buttons: [],
  cursor: { x: PANEL_W / 2, y: PANEL_H / 2, shown: false },
  blitzCleared: 0,
  startedAt: 0,
  frozen: false,
  save: loadSave(),
};

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return { stars: {}, unlocked: 1, best: 0, ...JSON.parse(raw) };
  } catch { /* private mode: play without saving */ }
  return { stars: {}, unlocked: 1, best: 0 };
}

function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state.save)); } catch { /* ignore */ }
}

function currentLevel() {
  return LEVELS[state.levelIndex];
}

function startRound(levelIndex, mode, seedOverride) {
  state.levelIndex = levelIndex;
  state.mode = mode;
  const level = currentLevel();
  const seed = seedOverride ?? (level.seed + (mode === 'campaign' ? 0 : Math.floor(Math.random() * 1e9)));
  state.scene = buildScene(level, seed);
  state.combo = 0;
  state.mistakes = 0;
  state.hintsUsed = 0;
  state.hintQuarter = null;
  state.particles = [];
  state.floaters = [];
  state.paused = false;
  state.screen = 'play';
  state.startedAt = performance.now();
  if (mode === 'zen') {
    state.timeLeft = Infinity;
    state.timeTotal = Infinity;
  } else if (mode === 'blitz') {
    if (state.blitzCleared === 0) state.timeLeft = 60;
    state.timeTotal = 60;
  } else {
    state.timeLeft = level.seconds;
    state.timeTotal = level.seconds;
  }
  say(`${levelTitle(level)} — find ${level.diffs} lies. ${worldOf(level).place}.`, 4200);
}

function startMode(mode) {
  audio.wake();
  state.score = 0;
  state.bestCombo = 0;
  state.blitzCleared = 0;
  if (mode === 'daily') {
    const seed = dailySeed();
    startRound(seed % LEVELS.length, 'daily', seed);
  } else if (mode === 'blitz') {
    startRound(Math.floor(Math.random() * LEVELS.length), 'blitz');
  } else if (mode === 'zen') {
    startRound(state.levelIndex, 'zen');
  } else {
    startRound(Math.min(state.save.unlocked - 1, LEVELS.length - 1), 'campaign');
  }
}

function say(text, ms = 3000) {
  state.message = text;
  state.messageUntil = performance.now() + ms;
}

function remaining() {
  return state.scene.diffs.filter((d) => !d.found).length;
}

function foundCount() {
  return state.scene.diffs.length - remaining();
}

function burst(x, y, colour) {
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 40 + Math.random() * 150;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50,
      life: 0.7 + Math.random() * 0.5, age: 0, colour, r: 2 + Math.random() * 3.5,
    });
  }
}

function floater(x, y, text, colour) {
  state.floaters.push({ x, y, text, colour, age: 0 });
}

function markAt(panelX, panelY, screenX, screenY) {
  if (state.screen !== 'play' || state.paused) return;
  audio.wake();
  const diff = diffAt(state.scene.diffs, panelX, panelY);
  const world = worldOf(currentLevel());
  if (!diff) {
    state.mistakes++;
    state.combo = 0;
    state.shake = 9;
    if (state.mode !== 'zen') state.timeLeft = Math.max(0, state.timeLeft - 5);
    audio.wrong();
    floater(screenX, screenY - 14, state.mode === 'zen' ? 'not a lie' : '-5s', '#ff8a75');
    say('The cards agree there. A wrong guess costs 5 seconds of lamp oil.', 2400);
    return;
  }
  diff.found = true;
  state.combo++;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  const points = 100 + Math.min(state.combo - 1, 8) * 25;
  state.score += points;
  audio.found(state.combo);
  burst(LEFT.x + diff.x, LEFT.y + diff.y, world.accent);
  burst(RIGHT.x + diff.x, RIGHT.y + diff.y, world.accent);
  floater(screenX, screenY - 18, `+${points}`, world.accent);
  const kind = DIFF_KINDS.find((d) => d.id === diff.kind);
  say(`Found: the ${diff.propKind} ${kind.label}. ${kind.tell}`, 3400);
  if (remaining() === 0) finishRound(true);
}

function finishRound(cleared) {
  const level = currentLevel();
  if (state.mode === 'blitz') {
    if (cleared) {
      state.blitzCleared++;
      state.score += 250;
      say(`Card cleared! +250. ${state.blitzCleared} down, the lamp still burns.`, 2600);
      startRound(Math.floor(Math.random() * LEVELS.length), 'blitz');
      return;
    }
    state.screen = 'over';
    return;
  }
  if (!cleared) {
    state.screen = 'over';
    return;
  }
  const timeBonus = state.mode === 'zen' ? 0 : Math.round(state.timeLeft) * 4;
  state.score += timeBonus;
  const clean = state.mistakes === 0 && state.hintsUsed === 0;
  const stars = clean ? 3 : (state.mistakes <= 2 ? 2 : 1);
  state.lastStars = stars;
  state.lastTimeBonus = timeBonus;
  if (state.mode === 'campaign') {
    const key = String(level.n);
    state.save.stars[key] = Math.max(state.save.stars[key] || 0, stars);
    state.save.unlocked = Math.min(LEVELS.length, Math.max(state.save.unlocked, level.n + 1));
    state.save.best = Math.max(state.save.best, state.score);
    persist();
  }
  audio.clear(stars);
  state.screen = 'clear';
}

function askCat() {
  if (state.screen !== 'play' || state.paused) return;
  const left = state.scene.diffs.filter((d) => !d.found);
  if (!left.length) return;
  const target = left[Math.floor(Math.random() * left.length)];
  state.hintQuarter = {
    x: target.x < PANEL_W / 2 ? 0 : PANEL_W / 2,
    y: target.y < PANEL_H / 2 ? 0 : PANEL_H / 2,
  };
  state.hintUntil = performance.now() + 2600;
  state.hintsUsed++;
  state.score = Math.max(0, state.score - 40);
  audio.hint();
  say('The atelier cat stares at one quarter of the card. It never points exactly. (-40)', 2800);
}

// ---------- drawing ----------

function text(str, x, y, size, colour, align = 'left', weight = '600') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function button(x, y, w, h, label, action, opts = {}) {
  const { fill = '#2c3a63', ink = '#f4ead5', size = 19 } = opts;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(244,234,213,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, size, ink, 'center', '700');
  state.buttons.push({ x, y, w, h, action });
}

function drawWall(t) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#171d33');
  grad.addColorStop(1, '#0e1226');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 60; i++) {
    const x = (i * 211) % W;
    const y = (i * 97) % H;
    ctx.fillStyle = i % 3 ? '#f4ead5' : '#ffb454';
    ctx.globalAlpha = 0.05 + 0.06 * (0.5 + 0.5 * Math.sin(t * 1.3 + i));
    ctx.beginPath();
    ctx.arc(x, y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPanel(origin, props, world, t, label) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, origin.x - 10, origin.y - 10, PANEL_W + 20, PANEL_H + 20, 16);
  ctx.fillStyle = '#3a2c1c';
  ctx.fill();
  ctx.restore();
  roundRect(ctx, origin.x - 10, origin.y - 10, PANEL_W + 20, PANEL_H + 20, 16);
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.save();
  roundRect(ctx, origin.x, origin.y, PANEL_W, PANEL_H, 8);
  ctx.clip();
  ctx.translate(origin.x, origin.y);
  paintPostcard(ctx, world, t);
  const sorted = props.slice().sort((a, b) => a.y - b.y);
  for (const prop of sorted) paintProp(ctx, prop, t);
  ctx.restore();

  text(label, origin.x + PANEL_W / 2, origin.y - 26, 17, '#c9a45c', 'center', '700');
}

function drawHud(t) {
  const level = currentLevel();
  const world = worldOf(level);
  text('SECOND LANTERN', 36, 34, 30, '#ffb454', 'left', '800');
  text(levelTitle(level), 36, 70, 20, '#f4ead5');
  text(`${MODES.find((m) => m.id === state.mode).name} · ${world.place}`, 36, 98, 16, '#a8b2d1');

  const left = remaining();
  const total = state.scene.diffs.length;
  roundRect(ctx, 470, 18, 340, 64, 16);
  ctx.fillStyle = 'rgba(44,58,99,0.9)';
  ctx.fill();
  ctx.strokeStyle = world.accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(`${left} left to find`, 640, 42, 30, '#ffffff', 'center', '800');
  text(`found ${foundCount()} of ${total} lies`, 640, 68, 16, '#c9d4f2', 'center');
  for (let i = 0; i < total; i++) {
    const x = 640 + (i - (total - 1) / 2) * 26;
    ctx.beginPath();
    ctx.arc(x, 100, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < foundCount() ? world.accent : 'rgba(244,234,213,0.25)';
    ctx.fill();
  }

  text(`Score ${state.score}`, 1244, 34, 26, '#f4ead5', 'right', '800');
  const attempts = foundCount() + state.mistakes;
  const accuracy = attempts ? Math.round((foundCount() / attempts) * 100) : 100;
  text(state.combo > 1 ? `Combo x${state.combo}  (+${Math.min(state.combo - 1, 8) * 25} a find) · accuracy ${accuracy}%`
    : `Chain finds for combo bonus · accuracy ${accuracy}%`,
    1244, 66, 16, state.combo > 1 ? '#ffb454' : '#a8b2d1', 'right');
  // Campaign progress in words: which postcard, and stars banked so far.
  const banked = Object.values(state.save.stars).reduce((a, b) => a + b, 0);
  text(`postcard ${level.n}/${LEVELS.length} · ★ ${banked}/${LEVELS.length * 3}`,
    36, 124, 15, '#7e8ab0');

  // The lamp-oil timer bar.
  const barX = 880; const barY = 88; const barW = 364;
  roundRect(ctx, barX, barY, barW, 16, 8);
  ctx.fillStyle = 'rgba(244,234,213,0.15)';
  ctx.fill();
  if (state.mode === 'zen') {
    text('Zen — the lamp never burns down', barX + barW, barY + 30, 15, '#a8b2d1', 'right');
  } else {
    const frac = Math.max(0, Math.min(1, state.timeLeft / state.timeTotal));
    const urgent = state.timeLeft < 20;
    roundRect(ctx, barX, barY, barW * frac, 16, 8);
    ctx.fillStyle = urgent ? (Math.sin(t * 8) > 0 ? '#ff5a3c' : '#ff8a5c') : '#ffb454';
    ctx.fill();
    text(`${Math.ceil(state.timeLeft)}s of lamp oil`, barX + barW, barY + 30, 15, urgent ? '#ff8a75' : '#a8b2d1', 'right');
  }
}

function drawPlay(t) {
  const level = currentLevel();
  const world = worldOf(level);
  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
  const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawHud(t);
  drawPanel(LEFT, state.scene.honest, world, t, 'THE HONEST POSTCARD');
  drawPanel(RIGHT, state.scene.twin, world, t, 'THE LYING TWIN');

  for (const diff of state.scene.diffs) {
    if (!diff.found) continue;
    paintFoundRing(ctx, LEFT.x + diff.x, LEFT.y + diff.y, diff.r, t, world.accent);
    paintFoundRing(ctx, RIGHT.x + diff.x, RIGHT.y + diff.y, diff.r, t, world.accent);
  }

  if (state.hintQuarter && performance.now() < state.hintUntil) {
    ctx.save();
    ctx.globalAlpha = 0.22 + 0.12 * Math.sin(t * 6);
    ctx.fillStyle = '#ffe66d';
    for (const origin of [LEFT, RIGHT]) {
      roundRect(ctx, origin.x + state.hintQuarter.x, origin.y + state.hintQuarter.y, PANEL_W / 2, PANEL_H / 2, 10);
      ctx.fill();
    }
    ctx.restore();
  }

  if (state.cursor.shown) {
    for (const origin of [LEFT, RIGHT]) {
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(origin.x + state.cursor.x, origin.y + state.cursor.y, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(origin.x + state.cursor.x - 42, origin.y + state.cursor.y);
      ctx.lineTo(origin.x + state.cursor.x - 14, origin.y + state.cursor.y);
      ctx.moveTo(origin.x + state.cursor.x + 14, origin.y + state.cursor.y);
      ctx.lineTo(origin.x + state.cursor.x + 42, origin.y + state.cursor.y);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();

  // Bottom strip: the cat's verdict, then the controls.
  const msg = performance.now() < state.messageUntil ? state.message : '';
  text(msg, W / 2, 706, 19, '#f4ead5', 'center');
  button(36, 732, 190, 46, 'Ask the cat (H)', askCat, { fill: '#3d2a63' });
  button(242, 732, 170, 46, state.paused ? 'Resume (P)' : 'Pause (P)', togglePause);
  button(428, 732, 190, 46, 'Restart (R)', () => startRound(state.levelIndex, state.mode));
  button(634, 732, 210, 46, 'Gallery (Q)', () => { state.screen = 'title'; });
  text('Click either card · arrows + Space mark · M mute', 1244, 756, 16, '#a8b2d1', 'right');

  if (state.paused) {
    ctx.fillStyle = 'rgba(10,12,28,0.72)';
    ctx.fillRect(0, 0, W, H);
    text('The lamp is covered. Paused.', W / 2, H / 2 - 30, 40, '#f4ead5', 'center', '800');
    text('Press P or tap Resume when your eyes are ready.', W / 2, H / 2 + 24, 20, '#a8b2d1', 'center');
  }
}

function drawTitle(t) {
  text('SECOND LANTERN', W / 2, 74, 64, '#ffb454', 'center', '800');
  text('Two postcards hang in the lamplight. One of them is lying — in 5 to 12 places.', W / 2, 126, 22, '#f4ead5', 'center');
  text('8 worlds · 16 postcards · 9 kinds of lie · combo chains · a hint cat · synthesized music-box sound', W / 2, 158, 18, '#a8b2d1', 'center');

  // World cards: a real miniature of each world's first postcard.
  WORLDS.forEach((world, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 52 + col * 302;
    const y = 196 + row * 196;
    const level = LEVELS[i * 2];
    if (!state.minis) state.minis = WORLDS.map((w, wi) => buildScene(LEVELS[wi * 2], LEVELS[wi * 2].seed));
    const mini = state.minis[i];
    ctx.save();
    roundRect(ctx, x, y, 278, 148, 14);
    ctx.clip();
    // Uniform scale, centred crop: the miniature keeps the postcard's
    // proportions instead of squashing every prop flat.
    const miniScale = 278 / PANEL_W;
    ctx.translate(x, y - (PANEL_H * miniScale - 148) / 2);
    ctx.scale(miniScale, miniScale);
    paintPostcard(ctx, world, t);
    for (const prop of mini.honest.slice().sort((a, b) => a.y - b.y)) paintProp(ctx, prop, t);
    ctx.restore();
    roundRect(ctx, x, y, 278, 148, 14);
    ctx.strokeStyle = world.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    const stars = (state.save.stars[String(level.n)] || 0) + (state.save.stars[String(level.n + 1)] || 0);
    text(`${world.name}`, x + 6, y + 168, 19, '#f4ead5', 'left', '700');
    text(stars ? `${'★'.repeat(stars)}${'☆'.repeat(6 - stars)}` : 'not yet cleared', x + 272, y + 168, 16, world.accent, 'right');
    state.buttons.push({
      x, y, w: 278, h: 148,
      action: () => { state.score = 0; state.blitzCleared = 0; startRound(i * 2, 'campaign'); },
    });
  });

  MODES.forEach((mode, i) => {
    const x = 52 + i * 302;
    button(x, 624, 278, 58, mode.name, () => startMode(mode.id),
      { fill: i === 0 ? '#8a4b2a' : '#2c3a63', size: 22 });
    text(mode.blurb, x + 139, 706, 15, '#a8b2d1', 'center');
  });
  text('Click a postcard to start there · H hint cat · P pause · R restart · Q gallery · M mute · arrows + Space for keyboard play',
    W / 2, 756, 16, '#7e8ab0', 'center');
}

function drawClear(t) {
  drawPlayBackdrop(t);
  const level = currentLevel();
  const world = worldOf(level);
  roundRect(ctx, 340, 150, 600, 482, 24);
  ctx.fillStyle = 'rgba(23,29,51,0.96)';
  ctx.fill();
  ctx.strokeStyle = world.accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  text('Every lie found.', W / 2, 218, 46, '#ffb454', 'center', '800');
  text(levelTitle(level), W / 2, 268, 22, '#f4ead5', 'center');
  const stars = state.lastStars || 1;
  text(`${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`, W / 2, 344, 58, world.accent, 'center');
  const lines = [
    `Score ${state.score}${state.lastTimeBonus ? `  (includes +${state.lastTimeBonus} lamp-oil bonus)` : ''}`,
    `Best combo x${state.bestCombo} · mistakes ${state.mistakes} · hints ${state.hintsUsed}`,
    stars === 3 ? 'Flawless. The cat is impressed, and cats are never impressed.'
      : stars === 2 ? 'Sharp eyes. One clean run earns the third star.'
        : 'Cleared. The twin confesses to all of it.',
  ];
  lines.forEach((line, i) => text(line, W / 2, 396 + i * 34, 20, i === 2 ? '#a8b2d1' : '#f4ead5', 'center'));
  // The lie journal: every kind of lie this card told, named in a row —
  // a collector's record across the sixteen postcards.
  const kinds = [...new Set(state.scene.diffs.map((d) => d.kind))];
  text('lie journal — this card told:', W / 2, 508, 15, '#7e8ab0', 'center');
  const chipW = Math.min(118, 560 / kinds.length);
  kinds.forEach((kind, i) => {
    const x = W / 2 + (i - (kinds.length - 1) / 2) * chipW;
    roundRect(ctx, x - chipW / 2 + 4, 522, chipW - 8, 30, 15);
    ctx.fillStyle = 'rgba(255,180,84,0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,180,84,0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(DIFF_KINDS.find((d) => d.id === kind).label, x, 538, 14, '#ffd9a0', 'center', '700');
  });
  const hasNext = state.levelIndex + 1 < LEVELS.length;
  if (hasNext) {
    button(440, 568, 190, 46, 'Next postcard', () => startRound(state.levelIndex + 1, state.mode),
      { fill: '#8a4b2a', size: 20 });
  }
  button(hasNext ? 656 : 545, 568, 190, 46, 'Gallery', () => { state.screen = 'title'; }, { size: 20 });
}

function drawOver(t) {
  drawPlayBackdrop(t);
  roundRect(ctx, 340, 190, 600, 400, 24);
  ctx.fillStyle = 'rgba(23,29,51,0.96)';
  ctx.fill();
  ctx.strokeStyle = '#ff8a75';
  ctx.lineWidth = 3;
  ctx.stroke();
  if (state.mode === 'blitz') {
    text('The lamp went out.', W / 2, 262, 44, '#ff8a75', 'center', '800');
    text(`Blitz: ${state.blitzCleared} postcards cleared · score ${state.score}`, W / 2, 324, 24, '#f4ead5', 'center');
    text(`Best combo x${state.bestCombo}. Sixty seconds is shorter than it looks.`, W / 2, 368, 19, '#a8b2d1', 'center');
  } else {
    text('The lamp burned down.', W / 2, 262, 44, '#ff8a75', 'center', '800');
    text(`${remaining()} ${remaining() === 1 ? 'lie' : 'lies'} still hiding on ${worldOf(currentLevel()).name}.`,
      W / 2, 324, 24, '#f4ead5', 'center');
    text('The twin keeps its secrets — this time. Same card, fresh lamp?', W / 2, 368, 19, '#a8b2d1', 'center');
  }
  button(440, 452, 190, 54, 'Try again', () => startMode(state.mode), { fill: '#8a4b2a', size: 20 });
  button(656, 452, 190, 54, 'Gallery', () => { state.screen = 'title'; }, { size: 20 });
}

function drawPlayBackdrop(t) {
  if (!state.scene) return;
  const world = worldOf(currentLevel());
  drawPanel(LEFT, state.scene.honest, world, t, 'THE HONEST POSTCARD');
  drawPanel(RIGHT, state.scene.twin, world, t, 'THE LYING TWIN');
  for (const diff of state.scene.diffs) {
    if (!diff.found) continue;
    paintFoundRing(ctx, LEFT.x + diff.x, LEFT.y + diff.y, diff.r, t, world.accent);
    paintFoundRing(ctx, RIGHT.x + diff.x, RIGHT.y + diff.y, diff.r, t, world.accent);
  }
  ctx.fillStyle = 'rgba(10,12,28,0.45)';
  ctx.fillRect(0, 0, W, H);
}

function drawParticles(dt) {
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.colour;
    ctx.fill();
    ctx.restore();
  }
  state.floaters = state.floaters.filter((f) => f.age < 1.1);
  for (const f of state.floaters) {
    f.age += dt;
    text(f.text, f.x, f.y - f.age * 46, 24, f.colour, 'center', '800');
  }
}

function togglePause() {
  if (state.screen !== 'play') return;
  state.paused = !state.paused;
}

// ---------- input ----------

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = W / rect.width;
  const scaleY = H / rect.height;
  const src = event.touches ? event.touches[0] : event;
  return { x: (src.clientX - rect.left) * scaleX, y: (src.clientY - rect.top) * scaleY };
}

// The brass magnifier follows the mouse over either postcard and mirrors
// onto the twin, so your eyes can compare the same spot on both cards.
canvas.addEventListener('pointermove', (event) => {
  if (state.screen !== 'play') return;
  const p = canvasPoint(event);
  for (const origin of [LEFT, RIGHT]) {
    if (p.x >= origin.x && p.x <= origin.x + PANEL_W && p.y >= origin.y && p.y <= origin.y + PANEL_H) {
      state.cursor.x = p.x - origin.x;
      state.cursor.y = p.y - origin.y;
      state.cursor.shown = true;
      return;
    }
  }
});

canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPoint(event);
  audio.wake();
  for (const b of state.buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      b.action();
      return;
    }
  }
  if (state.screen !== 'play') return;
  for (const origin of [LEFT, RIGHT]) {
    if (p.x >= origin.x && p.x <= origin.x + PANEL_W && p.y >= origin.y && p.y <= origin.y + PANEL_H) {
      markAt(p.x - origin.x, p.y - origin.y, p.x, p.y);
      return;
    }
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { audio.wake(); say(audio.toggleMute() ? 'Music box muted.' : 'Music box playing.', 1600); }
  if (key === 'h') askCat();
  if (key === 'p') togglePause();
  if (key === 'q') state.screen = 'title';
  if (key === 'r' && state.scene) startRound(state.levelIndex, state.mode);
  if (state.screen !== 'play') return;
  const step = event.shiftKey ? 42 : 18;
  if (key.startsWith('arrow')) {
    event.preventDefault();
    state.cursor.shown = true;
    if (key === 'arrowleft') state.cursor.x = Math.max(10, state.cursor.x - step);
    if (key === 'arrowright') state.cursor.x = Math.min(PANEL_W - 10, state.cursor.x + step);
    if (key === 'arrowup') state.cursor.y = Math.max(10, state.cursor.y - step);
    if (key === 'arrowdown') state.cursor.y = Math.min(PANEL_H - 10, state.cursor.y + step);
  }
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    state.cursor.shown = true;
    markAt(state.cursor.x, state.cursor.y, LEFT.x + state.cursor.x, LEFT.y + state.cursor.y);
  }
});

// ---------- demo states for screenshots (real renders, fixed seeds) ----------

function applyShotParam() {
  const shot = new URLSearchParams(location.search).get('shot');
  if (!shot) return;
  state.frozen = true;
  if (shot === 'gallery') {
    state.screen = 'title';
    state.save.stars = { 1: 3, 2: 2, 3: 3, 5: 2 };
  } else if (shot === 'cover') {
    startRound(5, 'campaign');
    state.score = 475; state.combo = 3; state.bestCombo = 3;
    state.timeLeft = 96;
    state.save.stars = { 1: 3, 2: 2, 3: 3, 4: 2, 5: 3 };
    state.scene.diffs.slice(0, 3).forEach((d) => { d.found = true; });
    const last = state.scene.diffs[2];
    const kind = DIFF_KINDS.find((d) => d.id === last.kind);
    const next = state.scene.diffs[3];
    state.cursor = { x: next.x, y: next.y, shown: true };
    say(`Found: the ${last.propKind} ${kind.label}. ${kind.tell}`, 60000);
  } else if (shot === 'hard') {
    startRound(11, 'campaign');
    state.score = 1250; state.combo = 5; state.bestCombo = 5;
    state.timeLeft = 58;
    state.scene.diffs.slice(0, 4).forEach((d) => { d.found = true; });
    say('Firefly Festival, second visit: 10 lies, 6 still hiding. Chain finds to feed the combo.', 60000);
  } else if (shot === 'clear') {
    startRound(4, 'campaign');
    state.score = 1640; state.bestCombo = 7; state.mistakes = 0; state.hintsUsed = 0;
    state.scene.diffs.forEach((d) => { d.found = true; });
    state.lastStars = 3; state.lastTimeBonus = 356;
    state.screen = 'clear';
  }
  state.messageUntil = performance.now() + 60000;
}

// ---------- main loop ----------

let lastFrame = performance.now();
let lastWholeSecond = -1;

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const t = state.frozen ? 1.35 : now / 1000;
  state.buttons = [];
  drawWall(t);

  if (state.screen === 'title') drawTitle(t);
  else if (state.screen === 'play') drawPlay(t);
  else if (state.screen === 'clear') drawClear(t);
  else if (state.screen === 'over') drawOver(t);

  drawParticles(state.frozen ? 0 : dt);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);

  if (state.screen === 'play' && !state.paused && !state.frozen && state.mode !== 'zen') {
    state.timeLeft -= dt;
    const whole = Math.ceil(state.timeLeft);
    if (whole !== lastWholeSecond) {
      lastWholeSecond = whole;
      if (whole <= 10 && whole > 0) audio.tick();
    }
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      finishRound(false);
    }
  }
  requestAnimationFrame(frame);
}

applyShotParam();
requestAnimationFrame(frame);
