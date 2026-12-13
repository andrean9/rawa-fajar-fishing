// Fishing mechanics: the cast meter, the bobber, the bite window and the
// tension reel fight. Hold to reel: tension climbs and the fish tires;
// release to let tension fall, but slack line for too long lets it shake free.
// Pin the tension in the red and the line snaps (better line forgives more).

import { WATER_Y, clamp } from './config.js';
import { rollSpecies, rollWeight, fishValue } from './species.js';
import { biteMultiplier } from './weather.js';

export function createFishing() {
  return {
    phase: 'idle',        // idle | aiming | flying | waiting | bite | fighting | caught | lost
    power: 0,             // cast meter 0..1, ping-pongs while aiming
    powerDir: 1,
    accuracy: 0,          // second meter: centre is perfect
    accDir: 1,
    aimStage: 'power',
    bobber: { x: 0, y: 0 },
    flyT: 0,
    flyFrom: { x: 0, y: 0 },
    flyTo: { x: 0, y: 0 },
    distance01: 0,        // 0 = at your feet, 1 = far channel
    waitTimer: 0,
    biteWindow: 0,
    nibbles: 0,
    fish: null,           // {sp, kg, value}
    tension: 0,           // 0..1, red zone above 0.82
    stamina: 1,           // fish stamina 1 -> 0, then it is landed
    distance: 1,          // fish distance 1 -> 0 as you reel it in
    slackTimer: 0,
    redTimer: 0,
    surge: 0,             // fish surge strength, spikes tension
    surgeTimer: 0,
    message: '',
    messageTimer: 0,
  };
}

export function startAim(f) {
  f.phase = 'aiming';
  f.power = 0; f.powerDir = 1;
  f.accuracy = 0; f.accDir = 1;
  f.aimStage = 'power';
}

export function updateAim(f, dt) {
  if (f.aimStage === 'power') {
    f.power += f.powerDir * dt * 1.15;
    if (f.power > 1) { f.power = 1; f.powerDir = -1; }
    if (f.power < 0) { f.power = 0; f.powerDir = 1; }
  } else {
    f.accuracy += f.accDir * dt * 1.7;
    if (f.accuracy > 1) { f.accuracy = 1; f.accDir = -1; }
    if (f.accuracy < 0) { f.accuracy = 0; f.accDir = 1; }
  }
}

// Lock power, then accuracy; the second press launches the bobber.
// Perfect-centre accuracy lands exactly where the power said.
export function pressAim(f, effects, rodTip) {
  if (f.aimStage === 'power') { f.aimStage = 'accuracy'; return 'locked'; }
  const centreErr = Math.abs(f.accuracy - 0.5) * 2;       // 0 perfect, 1 worst
  const scatter = (centreErr * centreErr) * effects.aimSpread;
  f.distance01 = clamp(f.power * effects.castReach - scatter * 0.5, 0.08, 1);
  const landX = 470 + f.distance01 * 700;
  const landY = WATER_Y + 46 + f.distance01 * 96;
  f.flyFrom = { ...rodTip };
  f.flyTo = { x: landX, y: landY };
  f.flyT = 0;
  f.phase = 'flying';
  return centreErr < 0.12 ? 'perfect' : 'cast';
}

export function updateFlight(f, dt) {
  f.flyT += dt / 0.85;
  const t = clamp(f.flyT, 0, 1);
  f.bobber.x = f.flyFrom.x + (f.flyTo.x - f.flyFrom.x) * t;
  const arc = Math.sin(t * Math.PI) * 190;
  f.bobber.y = f.flyFrom.y + (f.flyTo.y - f.flyFrom.y) * t - arc;
  if (f.flyT >= 1) {
    f.bobber = { ...f.flyTo };
    f.phase = 'waiting';
    return 'landed';
  }
  return null;
}

// Waiting: the bite timer scales with weather and bait. Small nibbles tease
// before the real bite; press during the bite window to hook.
export function armWait(f, rng, weather, baitTier) {
  const base = 2.6 + rng() * 4.2;
  f.waitTimer = base / (biteMultiplier(weather) * (1 + baitTier * 0.18));
  f.nibbles = 0;
}

export function updateWaiting(f, dt, rng) {
  f.waitTimer -= dt;
  if (f.waitTimer < 1.1 && f.nibbles === 0 && rng() < dt * 2) { f.nibbles = 1; return 'nibble'; }
  if (f.waitTimer <= 0) {
    f.phase = 'bite';
    f.biteWindow = 0.85;
    return 'bite';
  }
  return null;
}

export function updateBite(f, dt) {
  f.biteWindow -= dt;
  if (f.biteWindow <= 0) { f.phase = 'idle'; return 'missed'; }
  return null;
}

export function hookFish(f, rng, world, effects) {
  const sp = rollSpecies(rng, world.hour, f.distance01, effects.baitTier, biteMultiplier(world.weather));
  const kg = rollWeight(rng, sp);
  f.fish = { sp, kg, value: fishValue(sp, kg) };
  f.phase = 'fighting';
  f.tension = 0.42;
  f.stamina = 1;
  f.distance = 0.55 + f.distance01 * 0.45;
  f.slackTimer = 0;
  f.redTimer = 0;
  f.surge = 0;
  f.surgeTimer = 1 + rng() * 1.6;
  return f.fish;
}

// One fight tick. Returns 'landed' | 'snapped' | 'escaped' | null.
export function updateFight(f, dt, holding, rng, effects) {
  const sp = f.fish.sp;
  const strength = sp.fight * (0.7 + f.fish.kg / Math.max(1, sp.kg[1]) * 0.6);

  // Fish surges: telegraphed bursts that spike tension if you keep holding.
  f.surgeTimer -= dt;
  if (f.surgeTimer <= 0) {
    f.surge = 0.5 + rng() * 0.8;
    f.surgeTimer = 1.4 + rng() * 2.2 - Math.min(0.7, strength * 0.4);
  }
  f.surge = Math.max(0, f.surge - dt * 1.6);

  if (holding) {
    const climb = (0.34 + strength * 0.3 + f.surge * 0.42) * (1 - effects.dragSmooth * 0.4);
    f.tension = clamp(f.tension + climb * dt, 0, 1);
    const inGreen = f.tension > 0.3 && f.tension < 0.82;
    const drain = (inGreen ? 0.16 : 0.07) * effects.reelSpeed / (0.55 + strength);
    f.stamina = clamp(f.stamina - drain * dt, 0, 1);
    f.distance = clamp(f.distance - dt * 0.055 * effects.reelSpeed * (inGreen ? 1.5 : 0.6), 0, 1);
    f.slackTimer = 0;
  } else {
    f.tension = clamp(f.tension - dt * (0.85 - effects.dragSmooth * 0.3), 0, 1);
    if (f.tension < 0.14) f.slackTimer += dt; else f.slackTimer = 0;
    f.distance = clamp(f.distance + dt * 0.02 * strength, 0, 1);
  }

  if (f.tension >= 0.995) {
    f.redTimer += dt;
    if (f.redTimer > 0.12 + effects.lineForgiveness) return 'snapped';
  } else {
    f.redTimer = Math.max(0, f.redTimer - dt * 2);
  }
  if (f.slackTimer > 2.4) return 'escaped';
  if (f.stamina <= 0 || f.distance <= 0.02) return 'landed';
  return null;
}

export function resetToIdle(f, message = '') {
  f.phase = 'idle';
  f.fish = null;
  f.tension = 0;
  f.message = message;
  f.messageTimer = message ? 3.2 : 0;
}
