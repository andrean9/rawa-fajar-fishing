// The logbook: a 14-species collection page. Uncaught fish stay silhouettes
// with a habitat hint; caught ones show count, record weight and total value.

import { SPECIES } from './species.js';

export function createLogbook() {
  const entries = {};
  for (const sp of SPECIES) entries[sp.id] = { count: 0, recordKg: 0, totalValue: 0 };
  return entries;
}

// Record a catch; reports whether it is a new species or a new record,
// which the catch popup celebrates.
export function logCatch(log, sp, kg, value) {
  const e = log[sp.id];
  const isNew = e.count === 0;
  const isRecord = kg > e.recordKg;
  e.count += 1;
  e.recordKg = Math.max(e.recordKg, kg);
  e.totalValue += value;
  return { isNew, isRecord };
}

export function collectionStats(log) {
  let found = 0, total = 0, value = 0;
  for (const sp of SPECIES) {
    const e = log[sp.id];
    if (e.count > 0) found += 1;
    total += e.count;
    value += e.totalValue;
  }
  return { found, of: SPECIES.length, total, value };
}

export const HABITAT_HINT = {
  reeds: 'among the reeds (short cast)',
  open: 'open water (mid cast)',
  deep: 'deep channel (long cast)',
  mud: 'muddy bottom, after dark',
};
