// Rawa Fajar — main loop and state machine.
// idle -> aiming (power, accuracy) -> flying -> waiting -> bite ->
// fighting (tension reel) -> caught / lost -> idle. Days roll dawn to
// night; the logbook and shop panels pause the clock.
// Shot mode (?shot=cast|fight|catch|logshop&seed=1) freezes a composed,
// seeded scene so screenshots are real renders of this exact game.

import { W, H, mulberry32 } from './config.js';
import { SPECIES, byId } from './species.js';
import { createWorld, advanceWorld, nextDay, recordCatch } from './world.js';
import {
  createFishing, startAim, updateAim, pressAim, updateFlight, armWait,
  updateWaiting, updateBite, hookFish, updateFight, resetToIdle,
} from './fishing.js';
import { createGear, gearEffects, SHOP_ITEMS, buy, buyBait } from './shop.js';
import { createLogbook, logCatch } from './logbook.js';
import { questComplete } from './quests.js';
import { ensureAudio, toggleMute, sfx, setRain } from './audio.js';
import { saveGame, loadGame } from './save.js';
import { draw, rodTip } from './render.js';
import { attachInput } from './input.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 1) || 1;
const rng = mulberry32(shot ? seed * 7919 : (Date.now() % 2147483647));

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const state = {
  t: 0,
  frozen: Boolean(shot),
  world: createWorld(rng),
  fishing: createFishing(),
  gear: createGear(),
  log: createLogbook(),
  panel: null,
  dayEnd: false,
  lastCatch: null,
  caughtToday: new Set(),
  toast: '',
  toastTimer: 0,
  muted: false,
  fightFishPos: null,
  birdTimer: 4,
  reelClickTimer: 0,
};

if (!shot) loadGame(state.world, state.gear, state.log);

function toast(msg) {
  state.toast = msg;
  state.toastTimer = 3.4;
}

function effects() { return gearEffects(state.gear); }

function onPress() {
  ensureAudio();
  const f = state.fishing;
  if (state.dayEnd) {
    state.dayEnd = false;
    nextDay(state.world, rng);
    state.caughtToday = new Set();
    resetToIdle(f);
    toast(`Day ${state.world.day} — dawn over the rawa. Good fishing!`);
    saveGame(state.world, state.gear, state.log);
    return;
  }
  if (state.panel) { state.panel = null; return; }
  switch (f.phase) {
    case 'idle': {
      if (state.world.bait <= 0) {
        toast('Out of bait! Press B and buy a bait pack [5].');
        sfx.ui();
        return;
      }
      state.world.bait -= 1;
      startAim(f);
      sfx.ui();
      break;
    }
    case 'aiming': {
      const result = pressAim(f, effects(), rodTip(state));
      if (result === 'perfect') toast('Perfect cast!');
      if (result !== 'locked') sfx.cast();
      break;
    }
    case 'bite': {
      const fish = hookFish(f, rng, state.world, effects());
      toast(`Hooked something ${fish.sp.fight > 0.8 ? 'BIG' : 'lively'}…`);
      sfx.splash();
      break;
    }
    case 'caught':
    case 'lost':
      resetToIdle(f);
      break;
    default:
      break;
  }
}

function onPanel(which) {
  ensureAudio();
  state.panel = state.panel === which ? null : which;
  sfx.ui();
}

function onBuy(n) {
  if (state.panel !== 'shop' && state.panel !== 'both') return;
  ensureAudio();
  const msg = n === 5 ? buyBait(state.world) : buy(SHOP_ITEMS[n - 1], state.gear, state.world);
  toast(msg);
  sfx.coin();
  saveGame(state.world, state.gear, state.log);
}

const input = attachInput(canvas, {
  onPress,
  onRelease: () => {},
  onPanel,
  onBuy,
  onMute: () => {
    ensureAudio();
    state.muted = toggleMute();
    toast(state.muted ? 'Sound off' : 'Sound on');
  },
});

function landFish() {
  const f = state.fishing;
  const { sp, kg, value } = f.fish;
  const { isNew, isRecord } = logCatch(state.log, sp, kg, value);
  recordCatch(state.world, sp, kg, value);
  state.caughtToday.add(sp.id);
  state.lastCatch = { sp, kg, value, isNew, isRecord };
  f.phase = 'caught';
  sfx.splash();
  sfx.coin();
  if (!state.world.questDone && questComplete(state.world.quest, state.world, state.caughtToday)) {
    state.world.questDone = true;
    state.world.coins += state.world.quest.reward;
    toast(`Quest complete! +${state.world.quest.reward} coins`);
    sfx.quest();
  }
  saveGame(state.world, state.gear, state.log);
}

function update(dt) {
  state.t += dt;
  if (state.toastTimer > 0) state.toastTimer -= dt;
  const f = state.fishing;
  if (f.messageTimer > 0) f.messageTimer -= dt;

  const paused = state.panel || state.dayEnd || f.phase === 'caught';
  if (!paused) {
    if (advanceWorld(state.world, dt, rng)) {
      state.dayEnd = true;
      resetToIdle(f);
      saveGame(state.world, state.gear, state.log);
      return;
    }
  }

  // Ambient audio: rain loop + dawn birds
  setRain(state.world.weather === 'rain' || state.world.weather === 'drizzle',
    state.world.weather === 'rain' ? 1 : 0.45);
  state.birdTimer -= dt;
  if (state.birdTimer <= 0) {
    state.birdTimer = 3 + rng() * 6;
    if (state.world.hour < 9.5) sfx.bird();
  }

  switch (f.phase) {
    case 'aiming':
      updateAim(f, dt);
      break;
    case 'flying':
      if (updateFlight(f, dt) === 'landed') {
        armWait(f, rng, state.world.weather, effects().baitTier);
        sfx.plip();
      }
      break;
    case 'waiting': {
      const ev = updateWaiting(f, dt, rng);
      if (ev === 'nibble') sfx.plip();
      if (ev === 'bite') sfx.bite();
      break;
    }
    case 'bite':
      if (updateBite(f, dt) === 'missed') {
        resetToIdle(f, 'It slipped away… cast again!');
        sfx.splash();
      }
      break;
    case 'fighting': {
      const result = updateFight(f, dt, input.holding, rng, effects());
      if (input.holding) {
        state.reelClickTimer -= dt;
        if (state.reelClickTimer <= 0) { state.reelClickTimer = 0.09; sfx.reel(); }
      }
      if (result === 'landed') landFish();
      else if (result === 'snapped') {
        resetToIdle(f, 'SNAP! The line broke — ease off in the red!');
        f.phase = 'lost';
        sfx.snap();
      } else if (result === 'escaped') {
        resetToIdle(f, 'It shook free in the slack…');
        f.phase = 'lost';
        sfx.splash();
      }
      break;
    }
    default:
      break;
  }
}

// ---- Shot mode: compose exact scenes from the real state, then freeze.
function setupShot(name) {
  const w = state.world;
  const f = state.fishing;
  state.t = 12.5;
  if (name === 'cast') {
    w.day = 3; w.hour = 6.35; w.weather = 'clear';
    w.coins = 1240; w.bait = 18; w.catchesToday = 7;
    w.weightToday = 6.4; w.valueToday = 486;
    w.quest = { kind: 'count', target: 10, reward: 240, text: 'Catch 10 fish today' };
    f.phase = 'waiting';
    f.distance01 = 0.78;
    f.bobber = { x: 892, y: 548 };
    f.nibbles = 0;
    // A gabus shadow cruises under the bobber — visible promise of a bite.
    state.shadowFish = byId('gabus');
  } else if (name === 'fight') {
    w.day = 3; w.hour = 7.15; w.weather = 'cloudy';
    w.coins = 1240; w.bait = 17; w.catchesToday = 7;
    w.weightToday = 6.4; w.valueToday = 486;
    w.quest = { kind: 'count', target: 10, reward: 240, text: 'Catch 10 fish today' };
    const sp = byId('toman');
    f.phase = 'fighting';
    f.fish = { sp, kg: 4.82, value: 1832 };
    f.tension = 0.68;
    f.stamina = 0.46;
    f.distance = 0.62;
    f.surge = 0.8;
  } else if (name === 'catch') {
    w.day = 3; w.hour = 6.3; w.weather = 'clear';
    w.coins = 1628; w.bait = 16; w.catchesToday = 8;
    w.weightToday = 8.1; w.valueToday = 874;
    w.quest = { kind: 'count', target: 10, reward: 240, text: 'Catch 10 fish today' };
    const sp = byId('gabus');
    f.phase = 'caught';
    state.lastCatch = { sp, kg: 1.74, value: 287, isNew: true, isRecord: true };
  } else if (name === 'logshop') {
    w.day = 4; w.hour = 8.2; w.weather = 'drizzle';
    w.coins = 1240; w.bait = 21; w.catchesToday = 9;
    w.weightToday = 11.3; w.valueToday = 1246;
    w.quest = { kind: 'weight', target: 12, reward: 334, text: 'Land 12 kg of fish today' };
    state.gear = { rod: 1, reel: 1, line: 0, bait: 1 };
    const found = {
      sepat: [6, 0.31], betok: [4, 0.44], mujair: [8, 0.82], nila: [7, 1.21],
      lele: [3, 1.86], gurame: [2, 2.14], patin: [2, 3.4], haruan: [3, 1.92],
      gabus: [4, 2.67], toman: [1, 4.82],
    };
    for (const [id, [count, record]] of Object.entries(found)) {
      const sp = byId(id);
      state.log[id] = { count, recordKg: record, totalValue: Math.round(sp.price * record * count * 0.6) };
    }
    state.panel = 'both';
  }
}

if (shot) {
  setupShot(shot);
  draw(ctx, state);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    // Underwater shadow fish drifting past the jetty (ambience)
    draw(ctx, state);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Exposed for debugging in the console; harmless in play.
window.__rawa = { state, SPECIES };
