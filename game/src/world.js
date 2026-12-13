// World state: the day clock, sky keyframes, coins, bait and the daily tally.
// One day runs dawn -> night in about three real minutes; selling the day's
// catch at dusk is how the shop upgrades get funded.

import { DAY_SECONDS, DAY_START_HOUR, DAY_END_HOUR, lerp, mixColor } from './config.js';
import { rollWeather } from './weather.js';
import { makeQuest } from './quests.js';

export function createWorld(rng) {
  return {
    day: 1,
    hour: DAY_START_HOUR,
    weather: 'clear',
    weatherPhase: -1,
    coins: 240,
    bait: 24,
    catchesToday: 0,
    valueToday: 0,
    weightToday: 0,
    bestToday: null,       // {speciesId, kg}
    quest: makeQuest(rng, 1),
    questDone: false,
    totalCatches: 0,
    totalEarned: 0,
  };
}

// Advance the clock; returns true when the day is over.
export function advanceWorld(world, dt, rng) {
  const span = DAY_END_HOUR - DAY_START_HOUR;
  world.hour += (dt / DAY_SECONDS) * span;
  const phase = Math.floor((world.hour - DAY_START_HOUR) / (span / 4));
  if (phase !== world.weatherPhase) {
    world.weatherPhase = phase;
    if (phase > 0) world.weather = rollWeather(rng, world.hour);
  }
  return world.hour >= DAY_END_HOUR;
}

export function nextDay(world, rng) {
  world.day += 1;
  world.hour = DAY_START_HOUR;
  world.weather = rollWeather(rng, world.hour);
  world.weatherPhase = 0;
  world.catchesToday = 0;
  world.valueToday = 0;
  world.weightToday = 0;
  world.bestToday = null;
  world.quest = makeQuest(rng, world.day);
  world.questDone = false;
  world.bait = Math.max(world.bait, 10); // the bait seller leaves a starter pack
}

export function recordCatch(world, sp, kg, value) {
  world.catchesToday += 1;
  world.valueToday += value;
  world.weightToday = +(world.weightToday + kg).toFixed(2);
  world.coins += value;
  world.totalCatches += 1;
  world.totalEarned += value;
  if (!world.bestToday || kg > world.bestToday.kg) {
    world.bestToday = { speciesId: sp.id, kg };
  }
}

// Sky keyframes: [hour, top, horizon, sunGlow]
const SKY = [
  [5.6,  '#2c3e5e', '#e88a5a', '#ffb36b'],
  [6.6,  '#4a6b9c', '#f7b267', '#ffd08a'],
  [8.5,  '#5d9ec9', '#cfe8dd', '#fff3c4'],
  [12.5, '#4f9fd8', '#d9f0e4', '#ffffff'],
  [16.5, '#5d93c4', '#f2d9a0', '#ffe9a8'],
  [18.4, '#4a4a7d', '#f08a4b', '#ffab5e'],
  [19.6, '#232c4e', '#7a4a63', '#c96a4a'],
  [21.5, '#10182e', '#2c3550', '#8a6a8a'],
];

export function skyAt(hour, grey) {
  let a = SKY[0], b = SKY[SKY.length - 1];
  for (let i = 0; i < SKY.length - 1; i++) {
    if (hour >= SKY[i][0] && hour <= SKY[i + 1][0]) { a = SKY[i]; b = SKY[i + 1]; break; }
  }
  const t = a[0] === b[0] ? 0 : (hour - a[0]) / (b[0] - a[0]);
  const greyMix = (c) => mixColor(c, '#7d8b94', grey * 0.55);
  return {
    top: greyMix(mixColor(a[1], b[1], t)),
    horizon: greyMix(mixColor(a[2], b[2], t)),
    glow: mixColor(a[3], b[3], t),
  };
}

// Sun arcs east (right) to west (left) across the swamp; moon after 19:00.
export function sunPosition(hour) {
  const t = (hour - 5.6) / (18.8 - 5.6);
  const x = lerp(905, 315, t);
  // sqrt() lifts the sun quickly off the ridge so dawn shows a real disc,
  // not just glow behind the hills.
  const y = 448 - Math.sqrt(Math.sin(Math.max(0, Math.min(1, t)) * Math.PI)) * 302;
  return { x, y, up: hour > 5.7 && hour < 18.9 };
}

export function isNight(hour) { return hour >= 19.0 || hour < 5.9; }
