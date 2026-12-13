// Rendering: dawn sky, layered mangroves, rippling swamp water, the jetty,
// the angler with a bending rod, HUD, meters and the logbook/shop panels.
// Everything is vector shapes on one 1280x720 canvas — no image assets.

import { W, H, WATER_Y, DOCK_Y, ANGLER, ROD_BASE, PALETTE, RARITY, BUTTONS, clamp, lerp, formatHour, phaseName } from './config.js';
import { SPECIES, drawFish } from './species.js';
import { skyAt, sunPosition, isNight } from './world.js';
import { WEATHERS, drawWeather, drawWeatherIcon } from './weather.js';
import { SHOP_ITEMS, BAIT_PACK } from './shop.js';
import { collectionStats, HABITAT_HINT } from './logbook.js';
import { questProgress, questStatusText } from './quests.js';

const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function textShadow(ctx, str, x, y, size, color, align = 'left') {
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(8,20,28,0.75)';
  ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// Rod tip bends toward the fish as tension rises; exported for line math.
export function rodTip(state) {
  const f = state.fishing;
  const bend = f.phase === 'fighting' ? f.tension : f.phase === 'waiting' || f.phase === 'bite' ? 0.18 : 0.05;
  return {
    x: ROD_BASE.x + 150 - bend * 46,
    y: ROD_BASE.y - 168 + bend * 74,
    bend,
  };
}

function drawSky(ctx, state) {
  const { world } = state;
  const grey = WEATHERS[world.weather].grey;
  const sky = skyAt(world.hour, grey);
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, sky.top);
  g.addColorStop(0.72, sky.horizon);
  g.addColorStop(1, sky.glow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Stars fade in at night
  if (world.hour > 18.6) {
    const a = clamp((world.hour - 18.6) / 1.2, 0, 1);
    ctx.fillStyle = `rgba(255,255,240,${0.85 * a})`;
    for (let i = 0; i < 90; i++) {
      const x = (i * 149.3) % W, y = (i * 67.7) % 300;
      ctx.fillRect(x, y, i % 5 === 0 ? 2.6 : 1.6, i % 5 === 0 ? 2.6 : 1.6);
    }
  }

  const sun = sunPosition(world.hour);
  if (sun.up && grey < 0.8) {
    const glow = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 230);
    glow.addColorStop(0, 'rgba(255,214,140,0.95)');
    glow.addColorStop(0.25, 'rgba(255,178,102,0.45)');
    glow.addColorStop(1, 'rgba(255,160,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sun.x - 240, sun.y - 240, 480, 480);
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff7d6';
    ctx.beginPath(); ctx.arc(sun.x, sun.y, 26, 0, Math.PI * 2); ctx.fill();
  }
  if (isNight(world.hour)) {
    ctx.fillStyle = '#f2ecd8';
    ctx.beginPath(); ctx.arc(1060, 118, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(1074, 108, 24, 0, Math.PI * 2); ctx.fill();
  }

  // Clouds drift slowly; frozen in shot mode for a composed cover.
  // Puffy overlapping circles with a flat-ish base, dawn-lit from below.
  const drift = state.frozen ? 0 : state.t * 7;
  const clouds = [[250, 150, 1], [590, 104, 0.72], [930, 168, 1.05], [1170, 96, 0.62], [420, 206, 0.5]];
  for (const [cx, cy, s] of clouds) {
    const x = ((cx + drift) % (W + 320)) - 160;
    const puffs = [[-62, 8, 34], [-30, -8, 44], [8, -16, 52], [46, -6, 42], [76, 10, 30]];
    ctx.fillStyle = grey > 0.4 ? 'rgba(125,140,150,0.8)' : 'rgba(255,238,222,0.88)';
    ctx.beginPath();
    for (const [dx, dy, r] of puffs) {
      ctx.moveTo(x + (dx + r) * s, cy + dy * s);
      ctx.arc(x + dx * s, cy + dy * s, r * s, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.fillStyle = grey > 0.4 ? 'rgba(100,115,128,0.55)' : 'rgba(244,190,150,0.5)';
    ctx.beginPath();
    ctx.ellipse(x + 6 * s, cy + 20 * s, 92 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dawn birds: little "m" silhouettes crossing the glow
  if (world.hour < 9 || world.hour > 17) {
    ctx.strokeStyle = 'rgba(30,40,55,0.8)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    const birds = [[688, 238], [748, 216], [808, 244], [640, 268], [862, 210]];
    for (let i = 0; i < birds.length; i++) {
      const [bx, by] = birds[i];
      const flap = state.frozen ? 4 : Math.sin(state.t * 6 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
      ctx.stroke();
    }
  }
}

function drawHillsAndTrees(ctx, state) {
  const night = isNight(state.world.hour);
  // Far mountain ridge
  ctx.fillStyle = night ? '#1d2a44' : '#5d7d96';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.lineTo(0, 392); ctx.lineTo(190, 300); ctx.lineTo(360, 372);
  ctx.lineTo(560, 282); ctx.lineTo(760, 368); ctx.lineTo(960, 306);
  ctx.lineTo(1140, 378); ctx.lineTo(W, 340); ctx.lineTo(W, WATER_Y);
  ctx.closePath(); ctx.fill();
  // Mid treeline
  ctx.fillStyle = night ? '#152a2c' : '#2f5d4c';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 64) {
    const y = 428 - Math.abs(Math.sin(x * 0.011)) * 44 - (x % 128 === 0 ? 16 : 0);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath(); ctx.fill();

  // Mangrove clusters left + right framing the scene
  const tree = (x, baseY, s, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 9 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, baseY); ctx.quadraticCurveTo(x + 6 * s, baseY - 70 * s, x - 4 * s, baseY - 128 * s); ctx.stroke();
    ctx.lineWidth = 5 * s;
    for (const [dx, dy] of [[-58, -168], [52, -178], [-8, -196], [78, -140], [-84, -132]]) {
      ctx.beginPath();
      ctx.moveTo(x - 4 * s, baseY - 122 * s);
      ctx.quadraticCurveTo(x + dx * 0.5 * s, baseY + (dy + 40) * s, x + dx * s, baseY + dy * s);
      ctx.stroke();
    }
    ctx.fillStyle = color;
    for (const [dx, dy, r] of [[-58, -176, 52], [52, -186, 58], [-6, -208, 62], [86, -146, 42], [-92, -140, 44]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * s, baseY + dy * s, r * s, r * 0.62 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Prop roots into the water
    ctx.lineWidth = 4 * s;
    for (const dx of [-34, -14, 16, 36]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * 0.3 * s, baseY - 44 * s);
      ctx.quadraticCurveTo(x + dx * s, baseY - 14 * s, x + dx * 1.25 * s, baseY + 22 * s);
      ctx.stroke();
    }
  };
  const dark = night ? '#0f2422' : '#1d4636';
  tree(66, WATER_Y + 34, 1.12, dark);
  tree(1216, WATER_Y + 40, 1.28, dark);
  tree(1098, WATER_Y + 22, 0.78, night ? '#14302c' : '#27573f');
}

function drawWater(ctx, state) {
  const { world } = state;
  const night = isNight(world.hour);
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  if (night) { g.addColorStop(0, '#1c3a4a'); g.addColorStop(1, '#0d2231'); }
  else if (world.hour < 8) { g.addColorStop(0, '#d99a68'); g.addColorStop(0.16, '#7d8b7d'); g.addColorStop(0.42, '#4d7d84'); g.addColorStop(1, '#17454f'); }
  else if (world.hour > 17.4) { g.addColorStop(0, '#c47a58'); g.addColorStop(0.18, '#6d7a72'); g.addColorStop(0.45, '#3d6a74'); g.addColorStop(1, '#143c46'); }
  else { g.addColorStop(0, '#6db3b8'); g.addColorStop(0.4, '#35808e'); g.addColorStop(1, '#174f5c'); }
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sun glitter path
  const sun = sunPosition(world.hour);
  if (sun.up) {
    for (let i = 0; i < 46; i++) {
      const y = WATER_Y + 8 + i * 5.2;
      const spread = 26 + i * 3.4;
      const wob = state.frozen ? Math.sin(i * 2.7) * spread * 0.5 : Math.sin(state.t * 2.4 + i * 2.7) * spread * 0.5;
      const len = 16 + ((i * 37) % 44);
      ctx.fillStyle = `rgba(255,205,130,${0.5 - i * 0.008})`;
      rr(ctx, sun.x + wob - len / 2, y, len, 3.2, 1.6); ctx.fill();
    }
  }
  // Gentle ripple strokes everywhere
  ctx.strokeStyle = 'rgba(230,245,240,0.28)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const x = (i * 197.3 + (state.frozen ? 0 : state.t * 14)) % W;
    const y = WATER_Y + 18 + ((i * 61.7) % 205);
    const len = 26 + ((i * 29) % 52);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  // Lily pads with one pink lotus
  const pads = [[520, 640, 34], [612, 668, 26], [1010, 652, 38], [1120, 616, 27], [430, 676, 24]];
  for (const [x, y, r] of pads) {
    ctx.fillStyle = night ? '#1e4a38' : '#2e7d5b';
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.34, 0, 0.35, Math.PI * 2 - 0.35); ctx.lineTo(x, y); ctx.fill();
    ctx.strokeStyle = 'rgba(15,45,35,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  ctx.fillStyle = '#f2a7c3';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(1010 + i * 9, 640 - Math.abs(i) * -2, 7, 13, i * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd873';
  ctx.beginPath(); ctx.arc(1010, 642, 5, 0, Math.PI * 2); ctx.fill();

  // Reeds along the near bank
  ctx.strokeStyle = night ? '#17382c' : '#2a6647';
  ctx.lineWidth = 4;
  for (let i = 0; i < 26; i++) {
    const x = 356 + i * 15 + ((i * 41) % 9);
    if (x > 470 && x < 760) continue;
    const hgt = 52 + ((i * 53) % 46);
    const sway = state.frozen ? 3 : Math.sin(state.t * 1.6 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(x, H - 26);
    ctx.quadraticCurveTo(x + sway, H - 26 - hgt * 0.6, x + sway * 1.6, H - 26 - hgt);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = '#7a4a2b';
      rr(ctx, x + sway * 1.6 - 4, H - 40 - hgt, 8, 26, 4); ctx.fill();
    }
  }
}

function drawDockAndAngler(ctx, state) {
  const f = state.fishing;
  // Jetty planks in slight perspective
  ctx.fillStyle = '#6d4a2f';
  ctx.beginPath();
  ctx.moveTo(0, DOCK_Y); ctx.lineTo(430, DOCK_Y - 14); ctx.lineTo(452, DOCK_Y + 34); ctx.lineTo(0, DOCK_Y + 62);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,24,12,0.65)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const x = 26 + i * 62;
    ctx.beginPath(); ctx.moveTo(x, DOCK_Y + 2 - i * 1.6); ctx.lineTo(x + 8, DOCK_Y + 54 - i * 3.4); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,220,170,0.28)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, DOCK_Y + 3); ctx.lineTo(432, DOCK_Y - 11); ctx.stroke();
  // Posts + rope
  ctx.fillStyle = '#503620';
  for (const [x, y] of [[52, DOCK_Y + 40], [238, DOCK_Y + 30], [416, DOCK_Y + 16]]) {
    rr(ctx, x - 9, y - 66, 18, 118, 5); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(220,195,150,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(52, DOCK_Y - 20);
  ctx.quadraticCurveTo(145, DOCK_Y + 6, 238, DOCK_Y - 30);
  ctx.quadraticCurveTo(330, DOCK_Y - 2, 416, DOCK_Y - 44);
  ctx.stroke();
  // Lantern on the end post (glows at dawn/night)
  const glowA = state.world.hour < 7.4 || state.world.hour > 17.8 ? 0.85 : 0.25;
  const lg = ctx.createRadialGradient(416, DOCK_Y - 78, 4, 416, DOCK_Y - 78, 74);
  lg.addColorStop(0, `rgba(255,196,92,${glowA})`);
  lg.addColorStop(1, 'rgba(255,196,92,0)');
  ctx.fillStyle = lg; ctx.fillRect(336, DOCK_Y - 158, 160, 160);
  ctx.strokeStyle = '#2c2c34'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(416, DOCK_Y - 50); ctx.lineTo(416, DOCK_Y - 86); ctx.stroke();
  ctx.fillStyle = '#2c2c34'; rr(ctx, 402, DOCK_Y - 88, 28, 38, 5); ctx.fill();
  ctx.fillStyle = '#ffd873'; rr(ctx, 407, DOCK_Y - 82, 18, 26, 3); ctx.fill();
  ctx.fillStyle = '#2c2c34'; rr(ctx, 398, DOCK_Y - 94, 36, 8, 4); ctx.fill();

  // Bucket with today's catch tails poking out
  ctx.fillStyle = '#b0483e';
  ctx.beginPath();
  ctx.moveTo(118, DOCK_Y - 6); ctx.lineTo(176, DOCK_Y - 6); ctx.lineTo(168, DOCK_Y + 42); ctx.lineTo(126, DOCK_Y + 42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8c352d'; rr(ctx, 114, DOCK_Y - 14, 66, 12, 5); ctx.fill();
  if (state.world.catchesToday > 0) {
    drawFish(ctx, 140, DOCK_Y - 22, 56, SPECIES[8], { flip: true, bend: -0.7 });
    if (state.world.catchesToday > 2) drawFish(ctx, 162, DOCK_Y - 18, 46, SPECIES[3], { bend: -1.0 });
  }

  // --- The angler: straw hat, teal shirt, sarong, bare feet on the planks
  const ax = ANGLER.x, ay = ANGLER.y;
  const lean = f.phase === 'fighting' ? -f.tension * 10 : 0;
  ctx.lineCap = 'round';
  // Legs
  ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 62); ctx.lineTo(ax - 16, ay - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 10, ay - 62); ctx.lineTo(ax + 26, ay - 4); ctx.stroke();
  // Sarong
  ctx.fillStyle = '#c95f38';
  ctx.beginPath();
  ctx.moveTo(ax - 22, ay - 108); ctx.lineTo(ax + 26, ay - 108);
  ctx.lineTo(ax + 30, ay - 52); ctx.lineTo(ax - 26, ay - 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,160,0.55)';
  for (let i = 0; i < 4; i++) ctx.fillRect(ax - 24, ay - 100 + i * 13, 52, 4);
  // Torso (shirt), leaning against the fight
  ctx.fillStyle = '#1f7a72';
  ctx.beginPath();
  ctx.moveTo(ax - 24, ay - 104);
  ctx.quadraticCurveTo(ax - 28 + lean, ay - 150, ax - 12 + lean, ay - 168);
  ctx.lineTo(ax + 22 + lean, ay - 168);
  ctx.quadraticCurveTo(ax + 30, ay - 140, ax + 26, ay - 104);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(ax - 2 + lean, ay - 166, 6, 60);
  // Head + straw hat (caping)
  ctx.fillStyle = '#a06a42';
  ctx.beginPath(); ctx.arc(ax + 5 + lean, ay - 184, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e3b959';
  ctx.beginPath(); ctx.ellipse(ax + 5 + lean, ay - 201, 38, 9, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + 5 + lean, ay - 205, 20, 13, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b98a34'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(ax + 5 + lean, ay - 201, 38, 9, -0.06, 0, Math.PI * 2); ctx.stroke();
  // Eye + smile under the brim
  ctx.fillStyle = '#2a1c10';
  ctx.beginPath(); ctx.arc(ax + 14 + lean, ay - 185, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ax + 12 + lean, ay - 176, 6, 0.15, Math.PI * 0.75); ctx.stroke();
  // Arms to the rod grip
  ctx.strokeStyle = '#a06a42'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ax + 16 + lean, ay - 156); ctx.quadraticCurveTo(ax + 42, ay - 140, ROD_BASE.x, ROD_BASE.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 8 + lean, ay - 148); ctx.quadraticCurveTo(ax + 30, ay - 122, ROD_BASE.x - 16, ROD_BASE.y + 14); ctx.stroke();
  // Shirt sleeves
  ctx.strokeStyle = '#1f7a72'; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(ax + 16 + lean, ay - 156); ctx.lineTo(ax + 32, ay - 146); ctx.stroke();

  // Rod: butt to bending tip, with guides
  const tip = rodTip(state);
  ctx.strokeStyle = '#3d2c1c'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(ROD_BASE.x - 34, ROD_BASE.y + 30); ctx.lineTo(ROD_BASE.x, ROD_BASE.y); ctx.stroke();
  const grad = ctx.createLinearGradient(ROD_BASE.x, ROD_BASE.y, tip.x, tip.y);
  grad.addColorStop(0, '#7a4a26'); grad.addColorStop(1, '#c98d4b');
  ctx.strokeStyle = grad; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ROD_BASE.x, ROD_BASE.y);
  ctx.quadraticCurveTo(ROD_BASE.x + 96, ROD_BASE.y - 118, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,240,240,0.85)'; ctx.lineWidth = 2;
  for (const t of [0.45, 0.68, 0.88]) {
    const gx = lerp(lerp(ROD_BASE.x, ROD_BASE.x + 96, t), lerp(ROD_BASE.x + 96, tip.x, t), t);
    const gy = lerp(lerp(ROD_BASE.y, ROD_BASE.y - 118, t), lerp(ROD_BASE.y - 118, tip.y, t), t);
    ctx.beginPath(); ctx.arc(gx, gy + 5, 4.5, 0, Math.PI * 2); ctx.stroke();
  }
  // Reel spool
  ctx.fillStyle = '#2c3540';
  ctx.beginPath(); ctx.arc(ROD_BASE.x + 6, ROD_BASE.y + 16, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8d2d8';
  ctx.beginPath(); ctx.arc(ROD_BASE.x + 6, ROD_BASE.y + 16, 7, 0, Math.PI * 2); ctx.fill();
  return tip;
}

function drawLineAndBobber(ctx, state, tip) {
  const f = state.fishing;
  let target = null;
  if (f.phase === 'flying' || f.phase === 'waiting' || f.phase === 'bite') target = f.bobber;
  if (f.phase === 'fighting' && state.fightFishPos) target = state.fightFishPos;
  if (!target) return;

  // Sagging line (taut + vibrating when fighting)
  const sag = f.phase === 'fighting' ? 14 - f.tension * 10 : 64;
  ctx.strokeStyle = 'rgba(245,250,250,0.92)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(20,40,50,0.35)';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y + 1.6);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag + 1.6, target.x, target.y + 1.6);
  ctx.stroke();

  if (f.phase !== 'fighting') {
    // Ripples around the bobber
    const bob = f.phase === 'bite' ? 7 : state.frozen ? 2 : Math.sin(state.t * 3) * 2.5;
    for (let i = 0; i < 3; i++) {
      const r = 16 + i * 15 + (state.frozen ? 0 : (state.t * 16 + i * 9) % 14);
      ctx.strokeStyle = `rgba(240,250,248,${0.55 - i * 0.15})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(target.x, target.y + 6, r, r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Bobber: red top, white belly, stem
    ctx.fillStyle = '#f4f4f0';
    ctx.beginPath(); ctx.ellipse(target.x, target.y + bob * 0.4, 10, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e5484d';
    ctx.beginPath(); ctx.ellipse(target.x, target.y + bob * 0.4 - 4, 10, 8, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#333'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(target.x, target.y + bob * 0.4 - 10); ctx.lineTo(target.x, target.y + bob * 0.4 - 24); ctx.stroke();
    ctx.fillStyle = '#ffc94d';
    ctx.beginPath(); ctx.arc(target.x, target.y + bob * 0.4 - 26, 4, 0, Math.PI * 2); ctx.fill();
    if (f.phase === 'bite') {
      textShadow(ctx, 'BITE!  PRESS SPACE!', target.x, target.y - 66, 34, '#ffd873', 'center');
    } else if (f.nibbles > 0) {
      textShadow(ctx, '… nibble …', target.x, target.y - 52, 22, '#eaf6f2', 'center');
    }
  }
}

function drawFightFish(ctx, state) {
  const f = state.fishing;
  if (f.phase !== 'fighting' || !f.fish) { state.fightFishPos = null; return; }
  const sp = f.fish.sp;
  // Fish position: closer + higher as distance shrinks; leaps when surging.
  const leap = state.frozen ? 0.82 : clamp(f.surge, 0, 1);
  const x = lerp(520, 1010, f.distance);
  const baseY = WATER_Y + 60 + f.distance * 70;
  const y = baseY - leap * 118 - (state.frozen ? 26 : Math.abs(Math.sin(state.t * 5)) * 18);
  state.fightFishPos = { x: x - sp.len * 52, y: y - 6 };
  // Splash crown under the leap
  ctx.fillStyle = 'rgba(240,250,250,0.9)';
  for (let i = 0; i < 14; i++) {
    const dx = (i - 6.5) * 13;
    const dy = -Math.abs(Math.sin(i * 2.3)) * (26 + leap * 34);
    ctx.beginPath();
    ctx.ellipse(x + dx, baseY + 8 + dy * 0.4, 5.5, 9 + leap * 7, dx * 0.02, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(240,250,250,0.65)'; ctx.lineWidth = 3;
  for (const r of [46, 78, 112]) {
    ctx.beginPath(); ctx.ellipse(x, baseY + 12, r, r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
  }
  drawFish(ctx, x, y, 118 * sp.len, sp, { flip: true, bend: -0.32, mouthOpen: true });
  textShadow(ctx, `${sp.idn} · ${f.fish.kg.toFixed(2)} kg`, x, y - 92, 26, '#ffffff', 'center');
}

function drawHUD(ctx, state) {
  const { world } = state;
  // Top bar
  ctx.fillStyle = PALETTE.hud;
  rr(ctx, 14, 12, W - 28, 64, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,201,77,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'RAWA FAJAR', 36, 36, 27, PALETTE.gold);
  text(ctx, 'Dawn Swamp Fishing', 36, 60, 16, '#cfe3da', 'left', 'normal');
  const stats = [
    [`Day ${world.day}`, phaseName(world.hour)],
    [formatHour(world.hour), WEATHERS[world.weather].label],
    [`${world.coins} coins`, `bait x${world.bait}`],
    [`Caught today: ${world.catchesToday}`, `${world.weightToday.toFixed(1)} kg · ${world.valueToday} coins`],
  ];
  let x = 330;
  for (const [big, small] of stats) {
    text(ctx, big, x, 36, 25, '#ffffff');
    text(ctx, small, x, 60, 16, '#bcd6cc', 'left', 'normal');
    x += big.length > 14 ? 268 : 196;
  }
  drawWeatherIcon(ctx, world.weather, 1216, 42, 21);

  // Quest ribbon under the bar
  const done = world.questDone;
  ctx.fillStyle = done ? 'rgba(38,92,54,0.92)' : 'rgba(16,34,44,0.88)';
  rr(ctx, 14, 86, 560, 40, 10); ctx.fill();
  ctx.strokeStyle = done ? '#6fd08c' : 'rgba(255,201,77,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, done ? `QUEST DONE  +${world.quest.reward} coins` : `QUEST: ${world.quest.text}`,
    32, 106, 20, done ? '#c9f2d4' : '#ffe9b0');
  const prog = questProgress(world.quest, world, state.caughtToday);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, 400, 97, 150, 18, 9); ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  if (prog > 0) { rr(ctx, 400, 97, Math.max(18, 150 * prog), 18, 9); ctx.fill(); }
  text(ctx, questStatusText(world.quest, world, state.caughtToday), 472, 106, 15, '#14202b', 'center');

  // Bottom buttons
  for (const b of BUTTONS) {
    const active = (b.id === 'logbook' && state.panel === 'logbook') ||
      (b.id === 'shop' && state.panel === 'shop') ||
      (b.id === 'mute' && state.muted);
    ctx.fillStyle = b.id === 'cast' ? '#e89b2e' : active ? '#2e7d5b' : 'rgba(16,34,44,0.92)';
    rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, b.id === 'mute' && state.muted ? 'MUTED  [M]' : b.label,
      b.x + b.w / 2, b.y + b.h / 2 + 1, 21, b.id === 'cast' ? '#2a1a08' : '#ffffff', 'center');
  }
  // Hint line centre-bottom
  const hints = {
    idle: 'SPACE: cast   ·   L: logbook   ·   B: shop   ·   M: sound',
    aiming: state.fishing.aimStage === 'power' ? 'SPACE to lock cast POWER…' : 'SPACE when the marker crosses the centre!',
    flying: 'Nice cast…',
    waiting: 'Wait for the bobber to dip…',
    bite: 'NOW! Press SPACE to hook!',
    fighting: 'HOLD SPACE to reel — release before the red zone snaps the line!',
    caught: 'SPACE to keep fishing',
    lost: 'SPACE to cast again',
  };
  // Hint pill sits above the button row; meters explain aiming/fighting.
  const phase = state.fishing.phase;
  if (phase !== 'aiming' && phase !== 'fighting' && !state.panel) {
    const hint = hints[phase] ?? hints.idle;
    ctx.font = `bold 20px ${FONT}`;
    const tw = ctx.measureText(hint).width + 44;
    ctx.fillStyle = 'rgba(10,26,36,0.82)';
    rr(ctx, (W - tw) / 2, 600, tw, 38, 19); ctx.fill();
    text(ctx, hint, W / 2, 620, 20, '#fff7e6', 'center');
  }
}

function drawCastMeters(ctx, state) {
  const f = state.fishing;
  if (f.phase !== 'aiming') return;
  const x = 440, y = 596, w = 400;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x - 24, y - 58, w + 48, 118, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'CAST POWER', x, y - 34, 19, '#ffe9b0');
  // Power bar with habitat zones
  const zones = [[0, 0.38, '#2e7d5b', 'REEDS'], [0.38, 0.72, '#35808e', 'OPEN'], [0.72, 1, '#274b73', 'DEEP']];
  for (const [a, b, c, label] of zones) {
    ctx.fillStyle = c;
    rr(ctx, x + a * w, y - 18, (b - a) * w - 3, 26, 6); ctx.fill();
    text(ctx, label, x + ((a + b) / 2) * w, y - 5, 15, '#ffffff', 'center');
  }
  ctx.fillStyle = '#ffffff';
  rr(ctx, x + f.power * w - 4, y - 24, 8, 38, 3); ctx.fill();
  ctx.strokeStyle = '#14202b'; ctx.lineWidth = 2; ctx.stroke();
  // Accuracy bar
  text(ctx, 'ACCURACY', x, y + 28, 19, '#ffe9b0');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, x, y + 40, w, 18, 8); ctx.fill();
  ctx.fillStyle = PALETTE.good;
  rr(ctx, x + w * 0.42, y + 40, w * 0.16, 18, 8); ctx.fill();
  ctx.fillStyle = '#ffffff';
  rr(ctx, x + f.accuracy * w - 3, y + 36, 7, 26, 3); ctx.fill();
}

function drawFightMeters(ctx, state) {
  const f = state.fishing;
  if (f.phase !== 'fighting' || !f.fish) return;
  const x = 340, y = 540, w = 600;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x - 26, y - 46, w + 52, 132, 16); ctx.fill();
  ctx.strokeStyle = f.tension > 0.82 ? PALETTE.danger : PALETTE.panelEdge;
  ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'LINE TENSION', x, y - 24, 20, '#ffe9b0');
  text(ctx, f.surge > 0.45 ? 'IT SURGES — RELEASE!' : 'HOLD SPACE to reel · release in the red',
    x + w, y - 24, 19, f.surge > 0.45 ? '#ff9a9e' : '#cfe3da', 'right');
  // Tension track: slack grey, green sweet spot, red snap zone
  const zones = [[0, 0.3, '#7d8b94'], [0.3, 0.82, '#46c26a'], [0.82, 1, '#e5484d']];
  for (const [a, b, c] of zones) {
    ctx.fillStyle = c;
    rr(ctx, x + a * w, y - 8, (b - a) * w - 3, 30, 7); ctx.fill();
  }
  text(ctx, 'SLACK', x + 0.15 * w, y + 7, 16, '#ffffff', 'center');
  text(ctx, 'SWEET SPOT', x + 0.56 * w, y + 7, 17, '#0d2b18', 'center');
  text(ctx, 'SNAP!', x + 0.91 * w, y + 7, 16, '#ffffff', 'center');
  ctx.fillStyle = '#ffffff';
  rr(ctx, x + f.tension * w - 5, y - 15, 10, 44, 4); ctx.fill();
  ctx.strokeStyle = '#14202b'; ctx.lineWidth = 2.4; ctx.stroke();
  // Fish stamina
  text(ctx, `${f.fish.sp.idn} stamina`, x, y + 44, 19, '#ffe9b0');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, x + 190, y + 33, w - 190, 20, 9); ctx.fill();
  ctx.fillStyle = f.stamina > 0.35 ? '#57b6e8' : '#ffc94d';
  if (f.stamina > 0.01) { rr(ctx, x + 190, y + 33, Math.max(20, (w - 190) * f.stamina), 20, 9); ctx.fill(); }
  textShadow(ctx, `${Math.round(f.stamina * 100)}%`, x + 190 + (w - 190) / 2, y + 44, 17, '#ffffff', 'center');
}

function drawCatchPopup(ctx, state) {
  const c = state.lastCatch;
  if (state.fishing.phase !== 'caught' || !c) return;
  const sp = c.sp;
  const x = 340, y = 150, w = 600, h = 386;
  ctx.fillStyle = 'rgba(8,20,28,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = RARITY[sp.rarity].color; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, c.isNew ? 'NEW SPECIES!' : 'CAUGHT!', x + w / 2, y + 44, 40, PALETTE.gold, 'center');
  // Sunburst behind the fish, clipped inside the popup card
  ctx.save();
  rr(ctx, x, y, w, h, 22); ctx.clip();
  ctx.translate(x + w / 2, y + 168);
  ctx.fillStyle = 'rgba(255,201,77,0.16)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(240, -26); ctx.lineTo(240, 26);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  drawFish(ctx, x + w / 2, y + 168, 330 * Math.min(1.25, sp.len), sp, { mouthOpen: true });
  text(ctx, `${sp.idn}`, x + w / 2, y + 262, 38, '#ffffff', 'center');
  text(ctx, sp.en, x + w / 2, y + 296, 22, '#bcd6cc', 'center', 'normal');
  // Rarity pill + numbers row
  ctx.fillStyle = RARITY[sp.rarity].color;
  rr(ctx, x + w / 2 - 86, y + 316, 172, 34, 17); ctx.fill();
  text(ctx, RARITY[sp.rarity].label.toUpperCase(), x + w / 2, y + 334, 20, '#14202b', 'center');
  text(ctx, `${c.kg.toFixed(2)} kg`, x + 130, y + 334, 28, '#ffffff', 'center');
  text(ctx, `+${c.value} coins`, x + w - 130, y + 334, 28, PALETTE.gold, 'center');
  if (c.isRecord && !c.isNew) text(ctx, 'New personal record!', x + w / 2, y + h - 18, 19, '#6fd08c', 'center');
}

function drawLogbookPanel(ctx, state, x, y, w, h) {
  const stats = collectionStats(state.log);
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, `LOGBOOK  ${stats.found}/${stats.of} species`, x + 26, y + 34, 27, PALETTE.gold);
  text(ctx, `${stats.total} fish · ${stats.value} coins all-time`, x + w - 26, y + 34, 18, '#bcd6cc', 'right', 'normal');
  const cols = 2, cellW = (w - 52) / cols, cellH = (h - 84) / 7;
  SPECIES.forEach((sp, i) => {
    const cx = x + 26 + (i % cols) * cellW;
    const cy = y + 62 + Math.floor(i / cols) * cellH;
    const e = state.log[sp.id];
    const found = e.count > 0;
    ctx.fillStyle = found ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
    rr(ctx, cx + 3, cy + 3, cellW - 6, cellH - 6, 10); ctx.fill();
    drawFish(ctx, cx + 70, cy + cellH / 2, 96, sp, { silhouette: !found });
    if (found) {
      text(ctx, sp.idn, cx + 126, cy + 22, 20, '#ffffff');
      text(ctx, `x${e.count} · record ${e.recordKg.toFixed(2)} kg`, cx + 126, cy + 46, 16, '#bcd6cc', 'left', 'normal');
      ctx.fillStyle = RARITY[sp.rarity].color;
      ctx.beginPath(); ctx.arc(cx + cellW - 22, cy + 22, 8, 0, Math.PI * 2); ctx.fill();
    } else {
      text(ctx, '???', cx + 126, cy + 22, 20, '#8fa5ad');
      text(ctx, HABITAT_HINT[sp.habitat], cx + 126, cy + 46, 14.5, '#7d939e', 'left', 'normal');
    }
  });
}

function drawShopPanel(ctx, state, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, 'JETTY SHOP', x + 26, y + 34, 27, PALETTE.gold);
  text(ctx, `${state.world.coins} coins`, x + w - 26, y + 34, 22, '#ffffff', 'right');
  let cy = y + 58;
  SHOP_ITEMS.forEach((item, idx) => {
    const tier = state.gear[item.id];
    const next = tier >= 2 ? null : item.tiers[tier + 1];
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    rr(ctx, x + 20, cy, w - 40, 66, 12); ctx.fill();
    // Tier pips
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i <= tier ? PALETTE.gold : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(x + 48 + i * 26, cy + 24, 9, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, `${item.name}: ${item.tiers[tier].name}`, x + 138, cy + 24, 21, '#ffffff');
    text(ctx, next ? `Next: ${next.name} — ${next.note}` : 'Top tier owned. The swamp respects you.',
      x + 138, cy + 48, 16, '#bcd6cc', 'left', 'normal');
    if (next) {
      const afford = state.world.coins >= next.price;
      ctx.fillStyle = afford ? '#2e7d5b' : 'rgba(255,255,255,0.14)';
      rr(ctx, x + w - 168, cy + 14, 128, 46, 10); ctx.fill();
      text(ctx, `[${idx + 1}] ${next.price}c`, x + w - 104, cy + 38, 21, afford ? '#ffffff' : '#93a8b2', 'center');
    } else {
      text(ctx, 'MAX', x + w - 104, cy + 38, 22, PALETTE.gold, 'center');
    }
    cy += 76;
  });
  // Bait pack row
  ctx.fillStyle = 'rgba(255,201,77,0.14)';
  rr(ctx, x + 20, cy, w - 40, 64, 12); ctx.fill();
  text(ctx, `Bait pack x${BAIT_PACK.count}  (you have ${state.world.bait})`, x + 40, cy + 24, 21, '#ffe9b0');
  text(ctx, 'One bait per cast. No bait, no fishing.', x + 40, cy + 48, 16, '#bcd6cc', 'left', 'normal');
  const afford = state.world.coins >= BAIT_PACK.price;
  ctx.fillStyle = afford ? '#e89b2e' : 'rgba(255,255,255,0.14)';
  rr(ctx, x + w - 168, cy + 10, 128, 44, 10); ctx.fill();
  text(ctx, `[5] ${BAIT_PACK.price}c`, x + w - 104, cy + 33, 21, afford ? '#2a1a08' : '#93a8b2', 'center');
  text(ctx, `Today: ${state.world.catchesToday} fish · ${state.world.weightToday.toFixed(1)} kg · ${state.world.valueToday} coins`,
    x + w / 2, y + h - 22, 19, '#ffe9b0', 'center');
}

function drawPanels(ctx, state) {
  if (state.panel === 'both') {
    ctx.fillStyle = 'rgba(8,20,28,0.42)';
    ctx.fillRect(0, 0, W, H);
    drawLogbookPanel(ctx, state, 36, 138, 624, 496);
    drawShopPanel(ctx, state, 684, 138, 560, 496);
  } else if (state.panel === 'logbook') {
    ctx.fillStyle = 'rgba(8,20,28,0.42)'; ctx.fillRect(0, 0, W, H);
    drawLogbookPanel(ctx, state, 220, 138, 840, 496);
  } else if (state.panel === 'shop') {
    ctx.fillStyle = 'rgba(8,20,28,0.42)'; ctx.fillRect(0, 0, W, H);
    drawShopPanel(ctx, state, 320, 138, 640, 496);
  }
}

function drawDayEnd(ctx, state) {
  if (!state.dayEnd) return;
  const w = state.world;
  ctx.fillStyle = 'rgba(8,16,30,0.62)';
  ctx.fillRect(0, 0, W, H);
  const x = 340, y = 150, pw = 600, ph = 380;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, y, pw, ph, 22); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, `DAY ${w.day} COMPLETE`, x + pw / 2, y + 52, 38, PALETTE.gold, 'center');
  const lines = [
    [`Fish caught`, `${w.catchesToday}`],
    [`Total weight`, `${w.weightToday.toFixed(1)} kg`],
    [`Earned today`, `${w.valueToday} coins`],
    [`Best fish`, w.bestToday ? `${w.bestToday.kg.toFixed(2)} kg` : '—'],
    [`Quest`, w.questDone ? 'complete' : 'missed'],
    [`Coins in pocket`, `${w.coins}`],
  ];
  lines.forEach(([k, v], i) => {
    text(ctx, k, x + 90, y + 118 + i * 38, 23, '#cfe3da', 'left', 'normal');
    text(ctx, v, x + pw - 90, y + 118 + i * 38, 23, '#ffffff', 'right');
  });
  text(ctx, 'SPACE — wake up to a new dawn', x + pw / 2, y + ph - 34, 22, '#ffe9b0', 'center');
}

export function draw(ctx, state) {
  drawSky(ctx, state);
  drawHillsAndTrees(ctx, state);
  drawWater(ctx, state);
  // A dark fish silhouette cruising under the bobber while waiting —
  // the visible promise that something down there is interested.
  if (state.fishing.phase === 'waiting' && state.shadowFish) {
    ctx.save();
    ctx.globalAlpha = 0.42;
    drawFish(ctx, state.fishing.bobber.x - 88, state.fishing.bobber.y + 44, 168, state.shadowFish, { silhouette: true });
    ctx.restore();
  }
  drawFightFish(ctx, state);
  const tip = drawDockAndAngler(ctx, state);
  drawLineAndBobber(ctx, state, tip);
  drawWeather(ctx, state.world.weather, state.t, state.frozen);
  drawCastMeters(ctx, state);
  drawFightMeters(ctx, state);
  drawCatchPopup(ctx, state);
  drawPanels(ctx, state);
  drawDayEnd(ctx, state);
  drawHUD(ctx, state);
  if (state.toast && state.toastTimer > 0) {
    ctx.font = `bold 22px ${FONT}`;
    const tw = ctx.measureText(state.toast).width + 52;
    ctx.fillStyle = 'rgba(16,34,44,0.94)';
    rr(ctx, (W - tw) / 2, 140, tw, 46, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, state.toast, W / 2, 164, 22, '#ffe9b0', 'center');
  }
  if (state.fishing.messageTimer > 0 && state.fishing.message) {
    textShadow(ctx, state.fishing.message, W / 2, 220, 32, '#ffffff', 'center');
  }
}
