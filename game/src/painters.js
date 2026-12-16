// Second Lantern — all the painting. Every prop kind is drawn from plain
// Canvas 2D shapes in the world's paints: no images, no fonts to load,
// nothing over the network. The same painter draws both postcards, so a
// difference on screen is always one of the nine intended lies.

import { PANEL_W, PANEL_H } from './scenes.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function tri(ctx, x1, y1, x2, y2, x3, y3, fill) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

// Stripes or spots clipped inside whatever path the caller just built.
function patternFill(ctx, prop, box) {
  if (prop.pattern === 'plain') return;
  ctx.save();
  ctx.clip();
  ctx.fillStyle = prop.accent;
  if (prop.pattern === 'stripes') {
    for (let x = box.x; x < box.x + box.w; x += box.w / 5) {
      ctx.fillRect(x, box.y, box.w / 11, box.h);
    }
  } else {
    const step = box.w / 4;
    for (let x = box.x + step / 2; x < box.x + box.w; x += step) {
      for (let y = box.y + step / 2; y < box.y + box.h; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, box.w / 16, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function glow(ctx, x, y, r, colour, t, phase) {
  const pulse = 0.75 + 0.25 * Math.sin(t * 2.2 + phase);
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r * pulse);
  grad.addColorStop(0, colour);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The postcard itself: gradient sky, a far hill silhouette, a ground band
// with a lit edge, and a scatter of tiny fixed stars or sparkles that are
// identical on both panels (seeded by position, never by panel).
export function paintPostcard(ctx, world, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  sky.addColorStop(0, world.sky[0]);
  sky.addColorStop(1, world.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 42; i++) {
    const x = ((i * 137) % 530) + 15;
    const y = ((i * 89) % 190) + 12;
    const tw = 0.5 + 0.5 * Math.sin(t * 1.7 + i * 1.3);
    ctx.globalAlpha = 0.18 + 0.4 * tw;
    ctx.fillRect(x, y, 2.4, 2.4);
  }
  ctx.globalAlpha = 1;

  // A far ridge, then the near hill, so the postcard has depth even
  // where no prop happens to stand. Both ridges are fixed silhouettes,
  // identical on the honest card and the lying twin.
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = world.hill;
  ctx.beginPath();
  ctx.moveTo(0, 330);
  for (let x = 0; x <= PANEL_W; x += 40) {
    ctx.lineTo(x, 286 + 30 * Math.sin(x / 120 + 4.1) + 10 * Math.sin(x / 53));
  }
  ctx.lineTo(PANEL_W, PANEL_H);
  ctx.lineTo(0, PANEL_H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = world.hill;
  ctx.beginPath();
  ctx.moveTo(0, 348);
  for (let x = 0; x <= PANEL_W; x += 40) {
    ctx.lineTo(x, 318 + 26 * Math.sin(x / 95 + 1.2) + 12 * Math.sin(x / 41));
  }
  ctx.lineTo(PANEL_W, PANEL_H);
  ctx.lineTo(0, PANEL_H);
  ctx.closePath();
  ctx.fill();

  // Tiny fixed silhouettes along the hill line — pines and rooftops with
  // one lit window each — seeded by index so both panels match exactly.
  for (let i = 0; i < 11; i++) {
    const x = 26 + i * 52 + ((i * 37) % 19);
    const y = 322 + 24 * Math.sin(x / 95 + 1.2) + 11 * Math.sin(x / 41);
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = world.ground;
    if (i % 2 === 0) {
      tri(ctx, x - 11, y + 8, x + 11, y + 8, x, y - 24, world.ground);
      tri(ctx, x - 8, y - 4, x + 8, y - 4, x, y - 34, world.ground);
    } else {
      ctx.fillRect(x - 13, y - 12, 26, 20);
      tri(ctx, x - 16, y - 12, x + 16, y - 12, x, y - 28, world.ground);
      ctx.fillStyle = world.accent;
      ctx.globalAlpha = 0.65 + 0.3 * Math.sin(t * 2 + i * 1.7);
      ctx.fillRect(x - 3, y - 6, 6, 7);
    }
    ctx.restore();
  }

  ctx.fillStyle = world.ground;
  ctx.fillRect(0, 404, PANEL_W, PANEL_H - 404);
  ctx.fillStyle = world.groundLine;
  ctx.fillRect(0, 404, PANEL_W, 5);
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = world.groundLine;
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const y = 428 + i * 14;
    ctx.beginPath();
    for (let x = 0; x <= PANEL_W; x += 28) {
      const yy = y + 3 * Math.sin(x / 34 + t * 1.4 + i);
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// One prop, centred on (0,0) after the caller translates. r is its radius;
// flip mirrors it, tilt leans it, phase bobs the floaty kinds. Both panels
// share t and phase, so animation can never fake a difference.
export function paintProp(ctx, prop, t) {
  const r = prop.r;
  const bob = ['boat', 'sail', 'balloon', 'bird', 'firefly', 'fish'].includes(prop.kind)
    ? Math.sin(t * 1.9 + prop.phase) * r * 0.09
    : 0;
  ctx.save();
  ctx.translate(prop.x, prop.y + bob);
  ctx.scale(prop.flip, 1);
  ctx.rotate(prop.tilt || 0);
  const P = prop.paint;
  const A = prop.accent;

  switch (prop.kind) {
    case 'sun': {
      ctx.strokeStyle = P; ctx.lineWidth = r * 0.16; ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t * 0.12;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
        ctx.lineTo(Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12);
        ctx.stroke();
      }
      circle(ctx, 0, 0, r * 0.68, P);
      circle(ctx, -r * 0.2, -r * 0.12, r * 0.09, A);
      circle(ctx, r * 0.2, -r * 0.12, r * 0.09, A);
      ctx.strokeStyle = A; ctx.lineWidth = r * 0.09;
      ctx.beginPath(); ctx.arc(0, r * 0.08, r * 0.3, 0.25, Math.PI - 0.25); ctx.stroke();
      break;
    }
    case 'moon': {
      // A proper crescent: outer arc one way, inner arc back the other.
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, Math.PI * 0.32, Math.PI * 1.68, false);
      ctx.quadraticCurveTo(r * 0.55, 0, Math.cos(Math.PI * 0.32) * r * 0.82, Math.sin(Math.PI * 0.32) * r * 0.82);
      ctx.closePath();
      ctx.fillStyle = P;
      ctx.fill();
      circle(ctx, r * 0.62, r * 0.52, r * 0.15, A);
      circle(ctx, r * 0.38, -r * 0.62, r * 0.1, A);
      break;
    }
    case 'cloud': {
      ctx.fillStyle = P;
      for (const [x, y, rr] of [[-0.55, 0.12, 0.5], [0, -0.14, 0.66], [0.55, 0.12, 0.5], [0, 0.22, 0.58]]) {
        ctx.beginPath(); ctx.arc(x * r, y * r, rr * r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillRect(-r * 0.95, r * 0.05, r * 1.9, r * 0.42);
      break;
    }
    case 'bird': {
      const flap = Math.sin(t * 7 + prop.phase) * r * 0.34;
      ctx.strokeStyle = P; ctx.lineWidth = r * 0.17; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-r * 0.95, flap); ctx.quadraticCurveTo(-r * 0.4, -r * 0.5, 0, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.95, flap); ctx.quadraticCurveTo(r * 0.4, -r * 0.5, 0, 0); ctx.stroke();
      circle(ctx, 0, r * 0.08, r * 0.3, A);
      tri(ctx, r * 0.24, r * 0.02, r * 0.58, r * 0.14, r * 0.24, r * 0.26, P);
      break;
    }
    case 'balloon': {
      ctx.beginPath(); ctx.ellipse(0, -r * 0.28, r * 0.66, r * 0.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = P; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -r * 0.28, r * 0.66, r * 0.8, 0, 0, Math.PI * 2);
      patternFill(ctx, prop, { x: -r * 0.66, y: -r * 1.08, w: r * 1.32, h: r * 1.6 });
      tri(ctx, -r * 0.14, r * 0.52, r * 0.14, r * 0.52, 0, r * 0.78, A);
      ctx.strokeStyle = A; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, r * 0.78); ctx.quadraticCurveTo(r * 0.24, r * 1.0, 0, r * 1.22); ctx.stroke();
      break;
    }
    case 'kite': {
      tri(ctx, 0, -r, r * 0.72, 0, 0, r * 0.2, P);
      tri(ctx, 0, -r, -r * 0.72, 0, 0, r * 0.2, A);
      tri(ctx, -r * 0.72, 0, r * 0.72, 0, 0, r * 0.95, P);
      ctx.strokeStyle = A; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(0, r * 0.95);
      ctx.quadraticCurveTo(r * 0.5, r * 1.3, r * 0.1, r * 1.6); ctx.stroke();
      for (let i = 1; i <= 3; i++) circle(ctx, r * 0.28 * Math.sin(i), r * (0.95 + i * 0.2), r * 0.1, i % 2 ? P : A);
      break;
    }
    case 'star': {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const rr = i % 2 ? r * 0.45 : r;
        const x = Math.cos(a) * rr; const y = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.fillStyle = P; ctx.fill();
      circle(ctx, 0, 0, r * 0.2, A);
      break;
    }
    case 'flag': {
      ctx.fillStyle = A; ctx.fillRect(-r * 0.08, -r, r * 0.16, r * 2);
      const wave = Math.sin(t * 5 + prop.phase) * r * 0.12;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * 0.6, -r * 0.92 + wave, r * 1.15, -r * 0.72 + wave);
      ctx.quadraticCurveTo(r * 0.6, -r * 0.5 + wave, 0, -r * 0.38);
      ctx.closePath(); ctx.fillStyle = P; ctx.fill();
      circle(ctx, r * 0.42, -r * 0.7 + wave * 0.6, r * 0.17, A);
      break;
    }
    case 'lighthouse': {
      glow(ctx, r * 0.1, -r * 0.86, r * 1.7, prop.lamp, t, prop.phase);
      tri(ctx, -r * 0.42, r, -r * 0.24, -r * 0.55, r * 0.24, -r * 0.55, P);
      tri(ctx, r * 0.42, r, r * 0.24, -r * 0.55, -r * 0.24, -r * 0.55, P);
      ctx.fillStyle = A;
      ctx.fillRect(-r * 0.34, -r * 0.05, r * 0.68, r * 0.3);
      ctx.fillRect(-r * 0.4, r * 0.5, r * 0.8, r * 0.3);
      roundRect(ctx, -r * 0.3, -r * 1.05, r * 0.6, r * 0.52, r * 0.1);
      ctx.fillStyle = prop.lamp; ctx.fill();
      tri(ctx, -r * 0.42, -r * 1.02, r * 0.42, -r * 1.02, 0, -r * 1.38, A);
      break;
    }
    case 'windmill': {
      tri(ctx, -r * 0.5, r, -r * 0.2, -r * 0.3, r * 0.2, -r * 0.3, P);
      tri(ctx, r * 0.5, r, r * 0.2, -r * 0.3, -r * 0.2, -r * 0.3, P);
      roundRect(ctx, -r * 0.16, r * 0.35, r * 0.32, r * 0.62, r * 0.14);
      ctx.fillStyle = A; ctx.fill();
      ctx.save();
      ctx.translate(0, -r * 0.42);
      ctx.rotate(t * 0.7 + prop.phase);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        tri(ctx, 0, 0, r * 0.24, -r * 0.28, r * 0.1, -r * 0.95, i % 2 ? P : A);
      }
      ctx.restore();
      circle(ctx, 0, -r * 0.42, r * 0.15, A);
      break;
    }
    case 'house': {
      roundRect(ctx, -r * 0.72, -r * 0.1, r * 1.44, r * 1.05, r * 0.08);
      ctx.fillStyle = P; ctx.fill();
      roundRect(ctx, -r * 0.72, -r * 0.1, r * 1.44, r * 1.05, r * 0.08);
      patternFill(ctx, prop, { x: -r * 0.72, y: -r * 0.1, w: r * 1.44, h: r * 1.05 });
      tri(ctx, -r * 0.9, -r * 0.08, r * 0.9, -r * 0.08, 0, -r * 0.95, A);
      roundRect(ctx, -r * 0.18, r * 0.32, r * 0.36, r * 0.63, r * 0.16);
      ctx.fillStyle = A; ctx.fill();
      roundRect(ctx, r * 0.34, r * 0.14, r * 0.3, r * 0.3, r * 0.05);
      ctx.fillStyle = prop.lamp; ctx.fill();
      roundRect(ctx, -r * 0.64, r * 0.14, r * 0.3, r * 0.3, r * 0.05);
      ctx.fillStyle = prop.lamp; ctx.fill();
      break;
    }
    case 'tree': {
      ctx.fillStyle = A; ctx.fillRect(-r * 0.12, r * 0.1, r * 0.24, r * 0.9);
      circle(ctx, 0, -r * 0.42, r * 0.66, P);
      circle(ctx, -r * 0.48, -r * 0.05, r * 0.46, P);
      circle(ctx, r * 0.48, -r * 0.05, r * 0.46, P);
      for (const [x, y] of [[-0.3, -0.5], [0.28, -0.66], [0.05, -0.18], [-0.52, -0.02], [0.55, -0.1]]) {
        circle(ctx, x * r, y * r, r * 0.13, A);
      }
      break;
    }
    case 'pine': {
      ctx.fillStyle = A; ctx.fillRect(-r * 0.1, r * 0.62, r * 0.2, r * 0.42);
      tri(ctx, -r * 0.78, r * 0.68, r * 0.78, r * 0.68, 0, -r * 0.1, P);
      tri(ctx, -r * 0.62, r * 0.2, r * 0.62, r * 0.2, 0, -r * 0.55, P);
      tri(ctx, -r * 0.44, -r * 0.28, r * 0.44, -r * 0.28, 0, -r * 1.05, P);
      circle(ctx, 0, -r * 1.05, r * 0.14, A);
      break;
    }
    case 'boat': {
      ctx.beginPath();
      ctx.moveTo(-r, r * 0.25); ctx.lineTo(r, r * 0.25);
      ctx.lineTo(r * 0.68, r * 0.78); ctx.lineTo(-r * 0.68, r * 0.78);
      ctx.closePath(); ctx.fillStyle = P; ctx.fill();
      ctx.fillStyle = A; ctx.fillRect(-r * 0.08, -r * 0.95, r * 0.16, r * 1.2);
      tri(ctx, r * 0.1, -r * 0.95, r * 0.1, r * 0.18, r * 0.82, r * 0.18, A);
      tri(ctx, -r * 0.1, -r * 0.7, -r * 0.1, r * 0.18, -r * 0.62, r * 0.18, P);
      circle(ctx, r * 0.1, -r * 1.02, r * 0.14, P);
      break;
    }
    case 'sail': {
      tri(ctx, 0, -r, 0, r * 0.55, r * 0.85, r * 0.55, P);
      tri(ctx, 0, -r, 0, r * 0.55, r * 0.85, r * 0.55, P);
      patternFill(ctx, prop, { x: 0, y: -r, w: r * 0.85, h: r * 1.55 });
      tri(ctx, -r * 0.08, -r * 0.72, -r * 0.08, r * 0.55, -r * 0.66, r * 0.55, A);
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, r * 0.62); ctx.lineTo(r * 0.95, r * 0.62);
      ctx.lineTo(r * 0.66, r * 0.98); ctx.lineTo(-r * 0.56, r * 0.98);
      ctx.closePath(); ctx.fillStyle = A; ctx.fill();
      break;
    }
    case 'lantern': case 'lamp': {
      glow(ctx, 0, 0, r * 2.0, prop.lamp, t, prop.phase);
      ctx.strokeStyle = A; ctx.lineWidth = r * 0.12;
      ctx.beginPath(); ctx.moveTo(0, -r * 1.25); ctx.lineTo(0, -r * 0.72); ctx.stroke();
      roundRect(ctx, -r * 0.52, -r * 0.72, r * 1.04, r * 1.3, r * 0.42);
      ctx.fillStyle = prop.lamp; ctx.fill();
      ctx.strokeStyle = P; ctx.lineWidth = r * 0.13;
      roundRect(ctx, -r * 0.52, -r * 0.72, r * 1.04, r * 1.3, r * 0.42); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.52, -r * 0.08); ctx.lineTo(r * 0.52, -r * 0.08); ctx.stroke();
      circle(ctx, 0, r * 0.78, r * 0.14, P);
      break;
    }
    case 'window': {
      glow(ctx, 0, 0, r * 1.8, prop.lamp, t, prop.phase);
      roundRect(ctx, -r * 0.66, -r * 0.85, r * 1.32, r * 1.7, r * 0.3);
      ctx.fillStyle = prop.lamp; ctx.fill();
      ctx.strokeStyle = P; ctx.lineWidth = r * 0.16;
      roundRect(ctx, -r * 0.66, -r * 0.85, r * 1.32, r * 1.7, r * 0.3); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.85); ctx.lineTo(0, r * 0.85);
      ctx.moveTo(-r * 0.66, 0); ctx.lineTo(r * 0.66, 0);
      ctx.stroke();
      tri(ctx, -r * 0.8, -r * 0.82, r * 0.8, -r * 0.82, 0, -r * 1.3, A);
      break;
    }
    case 'tent': {
      tri(ctx, -r, r * 0.8, r, r * 0.8, 0, -r * 0.85, P);
      tri(ctx, -r, r * 0.8, r, r * 0.8, 0, -r * 0.85, P);
      patternFill(ctx, prop, { x: -r, y: -r * 0.85, w: r * 2, h: r * 1.65 });
      tri(ctx, -r * 0.36, r * 0.8, r * 0.36, r * 0.8, 0, -r * 0.12, A);
      circle(ctx, 0, -r * 0.92, r * 0.14, A);
      break;
    }
    case 'mushroom': {
      roundRect(ctx, -r * 0.3, r * 0.05, r * 0.6, r * 0.85, r * 0.24);
      ctx.fillStyle = A; ctx.fill();
      ctx.beginPath(); ctx.arc(0, r * 0.12, r * 0.92, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = P; ctx.fill();
      ctx.beginPath(); ctx.arc(0, r * 0.12, r * 0.92, Math.PI, 0); ctx.closePath();
      patternFill(ctx, prop, { x: -r * 0.92, y: -r * 0.8, w: r * 1.84, h: r * 0.92 });
      circle(ctx, -r * 0.42, -r * 0.34, r * 0.15, A);
      circle(ctx, r * 0.3, -r * 0.52, r * 0.18, A);
      break;
    }
    case 'flower': {
      ctx.strokeStyle = A; ctx.lineWidth = r * 0.14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, r); ctx.quadraticCurveTo(r * 0.2, r * 0.4, 0, -r * 0.1); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + prop.phase;
        circle(ctx, Math.cos(a) * r * 0.42, -r * 0.42 + Math.sin(a) * r * 0.42, r * 0.34, P);
      }
      circle(ctx, 0, -r * 0.42, r * 0.3, A);
      break;
    }
    case 'cactus': {
      roundRect(ctx, -r * 0.3, -r, r * 0.6, r * 2, r * 0.3);
      ctx.fillStyle = P; ctx.fill();
      roundRect(ctx, -r * 0.92, -r * 0.42, r * 0.42, r * 0.85, r * 0.21); ctx.fill();
      roundRect(ctx, r * 0.5, -r * 0.68, r * 0.42, r * 0.95, r * 0.21); ctx.fill();
      ctx.fillRect(-r * 0.92, r * 0.14, r * 0.66, r * 0.3);
      ctx.fillRect(r * 0.26, -r * 0.02, r * 0.66, r * 0.3);
      circle(ctx, 0, -r * 1.04, r * 0.2, A);
      break;
    }
    case 'snowman': {
      circle(ctx, 0, r * 0.48, r * 0.62, P);
      circle(ctx, 0, -r * 0.42, r * 0.44, P);
      tri(ctx, r * 0.1, -r * 0.42, r * 0.72, -r * 0.3, r * 0.1, -r * 0.24, A);
      circle(ctx, -r * 0.16, -r * 0.56, r * 0.07, A);
      ctx.fillStyle = A;
      ctx.fillRect(-r * 0.42, -r * 0.92, r * 0.84, r * 0.16);
      ctx.fillRect(-r * 0.28, -r * 1.3, r * 0.56, r * 0.42);
      circle(ctx, 0, r * 0.34, r * 0.09, A);
      circle(ctx, 0, r * 0.62, r * 0.09, A);
      break;
    }
    case 'pumpkin': {
      ctx.beginPath(); ctx.ellipse(0, r * 0.18, r * 0.9, r * 0.74, 0, 0, Math.PI * 2);
      ctx.fillStyle = P; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, r * 0.18, r * 0.9, r * 0.74, 0, 0, Math.PI * 2);
      patternFill(ctx, prop, { x: -r * 0.9, y: -r * 0.56, w: r * 1.8, h: r * 1.48 });
      ctx.strokeStyle = A; ctx.lineWidth = r * 0.1;
      for (const sx of [-0.48, 0, 0.48]) {
        ctx.beginPath(); ctx.ellipse(sx * r, r * 0.18, r * 0.3, r * 0.72, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = A; ctx.fillRect(-r * 0.09, -r * 0.86, r * 0.18, r * 0.36);
      break;
    }
    case 'fish': {
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.85, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fillStyle = P; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.85, r * 0.52, 0, 0, Math.PI * 2);
      patternFill(ctx, prop, { x: -r * 0.85, y: -r * 0.52, w: r * 1.7, h: r * 1.04 });
      tri(ctx, -r * 0.78, 0, -r * 1.3, -r * 0.52, -r * 1.3, r * 0.52, A);
      circle(ctx, r * 0.48, -r * 0.14, r * 0.13, A);
      ctx.strokeStyle = A; ctx.lineWidth = r * 0.09;
      ctx.beginPath(); ctx.arc(r * 0.2, 0, r * 0.34, -1.1, 1.1); ctx.stroke();
      break;
    }
    case 'umbrella': {
      ctx.beginPath(); ctx.arc(0, r * 0.18, r * 0.98, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = P; ctx.fill();
      ctx.beginPath(); ctx.arc(0, r * 0.18, r * 0.98, Math.PI, 0); ctx.closePath();
      patternFill(ctx, prop, { x: -r * 0.98, y: -r * 0.8, w: r * 1.96, h: r * 0.98 });
      ctx.strokeStyle = A; ctx.lineWidth = r * 0.13; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -r * 0.8); ctx.lineTo(0, r * 0.85);
      ctx.arc(r * 0.24, r * 0.85, r * 0.24, Math.PI, 0, true); ctx.stroke();
      circle(ctx, 0, -r * 0.88, r * 0.13, A);
      break;
    }
    case 'teapot': {
      ctx.beginPath(); ctx.ellipse(0, r * 0.22, r * 0.78, r * 0.62, 0, 0, Math.PI * 2);
      ctx.fillStyle = P; ctx.fill();
      tri(ctx, r * 0.62, r * 0.05, r * 1.25, -r * 0.42, r * 0.72, r * 0.42, P);
      ctx.strokeStyle = A; ctx.lineWidth = r * 0.16;
      ctx.beginPath(); ctx.arc(-r * 0.82, r * 0.18, r * 0.36, Math.PI * 0.55, Math.PI * 1.5); ctx.stroke();
      ctx.fillStyle = A; ctx.fillRect(-r * 0.34, -r * 0.52, r * 0.68, r * 0.2);
      circle(ctx, 0, -r * 0.64, r * 0.16, A);
      break;
    }
    case 'snail': {
      ctx.beginPath(); ctx.ellipse(r * 0.1, r * 0.52, r * 0.95, r * 0.34, 0, 0, Math.PI * 2);
      ctx.fillStyle = A; ctx.fill();
      circle(ctx, -r * 0.28, -r * 0.08, r * 0.66, P);
      ctx.beginPath(); ctx.arc(-r * 0.28, -r * 0.08, r * 0.66, 0, Math.PI * 2);
      patternFill(ctx, prop, { x: -r * 0.94, y: -r * 0.74, w: r * 1.32, h: r * 1.32 });
      ctx.strokeStyle = P; ctx.lineWidth = r * 0.1;
      ctx.beginPath(); ctx.arc(-r * 0.28, -r * 0.08, r * 0.4, 0, Math.PI * 1.6); ctx.stroke();
      ctx.beginPath(); ctx.arc(-r * 0.28, -r * 0.08, r * 0.18, 0, Math.PI * 1.6); ctx.stroke();
      ctx.strokeStyle = A; ctx.lineWidth = r * 0.11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(r * 0.78, r * 0.3); ctx.lineTo(r * 1.0, -r * 0.42); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.58, r * 0.3); ctx.lineTo(r * 0.68, -r * 0.48); ctx.stroke();
      circle(ctx, r * 1.0, -r * 0.48, r * 0.13, A);
      circle(ctx, r * 0.68, -r * 0.54, r * 0.13, A);
      break;
    }
    case 'firefly': {
      glow(ctx, 0, 0, r * 2.4, prop.lamp, t, prop.phase);
      circle(ctx, 0, 0, r * 0.42, prop.lamp);
      ctx.save(); ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.ellipse(-r * 0.5, -r * 0.42, r * 0.52, r * 0.26, -0.6, 0, Math.PI * 2);
      ctx.fillStyle = P; ctx.fill();
      ctx.beginPath(); ctx.ellipse(r * 0.5, -r * 0.42, r * 0.52, r * 0.26, 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      circle(ctx, 0, r * 0.42, r * 0.2, A);
      break;
    }
    case 'candle': {
      glow(ctx, 0, -r * 0.72, r * 1.9, prop.lamp, t, prop.phase);
      roundRect(ctx, -r * 0.42, -r * 0.3, r * 0.84, r * 1.25, r * 0.16);
      ctx.fillStyle = P; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.15);
      ctx.quadraticCurveTo(r * 0.34, -r * 0.62, 0, -r * 0.38);
      ctx.quadraticCurveTo(-r * 0.34, -r * 0.62, 0, -r * 1.15);
      ctx.fillStyle = prop.lamp; ctx.fill();
      ctx.fillStyle = A; ctx.fillRect(-r * 0.58, r * 0.92, r * 1.16, r * 0.16);
      break;
    }
    case 'shell': {
      ctx.beginPath(); ctx.arc(0, r * 0.42, r * 0.88, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = P; ctx.fill();
      ctx.strokeStyle = A; ctx.lineWidth = r * 0.1;
      for (let i = 0; i <= 4; i++) {
        const a = Math.PI + (i / 4) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(0, r * 0.42);
        ctx.lineTo(Math.cos(a) * r * 0.88, r * 0.42 + Math.sin(a) * r * 0.88);
        ctx.stroke();
      }
      ctx.fillStyle = A; ctx.fillRect(-r * 0.9, r * 0.4, r * 1.8, r * 0.18);
      break;
    }
    case 'rock': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, r * 0.62);
      ctx.lineTo(-r * 0.6, -r * 0.28);
      ctx.lineTo(-r * 0.05, -r * 0.66);
      ctx.lineTo(r * 0.62, -r * 0.3);
      ctx.lineTo(r * 0.95, r * 0.62);
      ctx.closePath(); ctx.fillStyle = P; ctx.fill();
      tri(ctx, -r * 0.05, -r * 0.66, r * 0.62, -r * 0.3, r * 0.1, r * 0.62, A);
      break;
    }
    default: {
      circle(ctx, 0, 0, r * 0.7, P);
      circle(ctx, 0, 0, r * 0.34, A);
    }
  }
  ctx.restore();
}

// A found difference: a wax-seal ring with a pulse, drawn on both panels.
export function paintFoundRing(ctx, x, y, r, t, accent) {
  const pulse = 1 + 0.05 * Math.sin(t * 4);
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, (r - 6) * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export { roundRect };
