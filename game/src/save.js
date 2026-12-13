// localStorage save: coins, gear, logbook and totals survive a reload.
// The day clock always restarts at dawn so a returning player gets the
// best fishing light. Shot mode never reads or writes the save.

const KEY = 'rawa-fajar-save-v1';

export function saveGame(world, gear, log) {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      day: world.day,
      coins: world.coins,
      bait: world.bait,
      totalCatches: world.totalCatches,
      totalEarned: world.totalEarned,
      gear,
      log,
    }));
  } catch { /* storage unavailable (private mode): play session-only */ }
}

export function loadGame(world, gear, log) {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    world.day = data.day ?? world.day;
    world.coins = data.coins ?? world.coins;
    world.bait = data.bait ?? world.bait;
    world.totalCatches = data.totalCatches ?? 0;
    world.totalEarned = data.totalEarned ?? 0;
    Object.assign(gear, data.gear ?? {});
    for (const id of Object.keys(log)) {
      if (data.log && data.log[id]) Object.assign(log[id], data.log[id]);
    }
    return true;
  } catch {
    return false;
  }
}

export function resetSave() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
