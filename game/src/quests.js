// Daily quests from the village bait seller: a reason to fish past dawn.
// Three kinds — catch count, a named species, total weight — each paying
// coins on completion, checked after every landed fish.

import { SPECIES } from './species.js';

const COUNT_TARGETS = [4, 6, 8, 10];
const WEIGHT_TARGETS = [2, 4, 7, 12];

export function makeQuest(rng, day) {
  const kind = ['count', 'species', 'weight'][Math.floor(rng() * 3)];
  const tier = Math.min(3, Math.floor((day - 1) / 2));
  if (kind === 'count') {
    const target = COUNT_TARGETS[tier] + Math.floor(rng() * 3);
    return { kind, target, reward: 60 + target * 18, text: `Catch ${target} fish today` };
  }
  if (kind === 'weight') {
    const target = WEIGHT_TARGETS[tier];
    return { kind, target, reward: 70 + target * 22, text: `Land ${target} kg of fish today` };
  }
  const pool = SPECIES.filter((s) => s.rarity === 'common' || s.rarity === 'uncommon');
  const sp = pool[Math.floor(rng() * pool.length)];
  return {
    kind, speciesId: sp.id, target: 1, reward: 120 + Math.round(sp.price * 0.4),
    text: `Catch a ${sp.idn} (${sp.en})`,
  };
}

// Progress 0..1 for the HUD bar.
export function questProgress(quest, world, caughtSpeciesToday) {
  if (quest.kind === 'count') return Math.min(1, world.catchesToday / quest.target);
  if (quest.kind === 'weight') return Math.min(1, world.weightToday / quest.target);
  return caughtSpeciesToday.has(quest.speciesId) ? 1 : 0;
}

export function questComplete(quest, world, caughtSpeciesToday) {
  return questProgress(quest, world, caughtSpeciesToday) >= 1;
}

export function questStatusText(quest, world, caughtSpeciesToday) {
  if (quest.kind === 'count') return `${world.catchesToday}/${quest.target} fish`;
  if (quest.kind === 'weight') return `${world.weightToday.toFixed(1)}/${quest.target} kg`;
  return caughtSpeciesToday.has(quest.speciesId) ? 'done' : 'not yet';
}
