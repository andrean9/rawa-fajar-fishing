// The jetty shop: rod, reel, line and bait, three tiers each.
// Every tier changes a real mechanic number — cast reach, reel speed,
// line strength against tension spikes, and the rare-fish weight in the pool.

export const SHOP_ITEMS = [
  {
    id: 'rod', name: 'Rod', icon: 'rod',
    tiers: [
      { name: 'Bamboo Rod',      price: 0,    note: 'Cast reach 62%' },
      { name: 'Fiberglass Rod',  price: 420,  note: 'Cast reach 82%, steadier aim' },
      { name: 'Carbon Rod',      price: 1250, note: 'Cast reach 100%, pinpoint aim' },
    ],
  },
  {
    id: 'reel', name: 'Reel', icon: 'reel',
    tiers: [
      { name: 'Hand Reel',   price: 0,    note: 'Reel speed 1.0x' },
      { name: 'Spinning Reel', price: 380, note: 'Reel speed 1.35x' },
      { name: 'Baitcaster',  price: 1100, note: 'Reel speed 1.7x, smooth drag' },
    ],
  },
  {
    id: 'line', name: 'Line', icon: 'line',
    tiers: [
      { name: 'Nylon 8 lb',   price: 0,    note: 'Snaps at full tension' },
      { name: 'Braided 20 lb', price: 350, note: 'Forgives tension spikes' },
      { name: 'Fluoro 40 lb', price: 980,  note: 'Nearly unbreakable' },
    ],
  },
  {
    id: 'bait', name: 'Bait', icon: 'bait',
    tiers: [
      { name: 'Earthworms',    price: 0,    note: 'Common fish love them' },
      { name: 'Shrimp Paste',  price: 300,  note: 'Rare fish bite 1.6x more' },
      { name: 'Golden Dough',  price: 900,  note: 'Rare fish bite 2.1x more' },
    ],
  },
];

export function createGear() {
  return { rod: 0, reel: 0, line: 0, bait: 0 };
}

// Derived mechanic numbers for the current gear tiers.
export function gearEffects(gear) {
  return {
    castReach: [0.62, 0.82, 1.0][gear.rod],
    aimSpread: [0.16, 0.09, 0.04][gear.rod],
    reelSpeed: [1.0, 1.35, 1.7][gear.reel],
    dragSmooth: [0, 0.25, 0.5][gear.reel],
    lineForgiveness: [0, 0.35, 0.7][gear.line], // seconds of grace at max tension
    baitTier: gear.bait,
  };
}

export function nextTier(item, gear) {
  const t = gear[item.id];
  return t >= 2 ? null : item.tiers[t + 1];
}

// Attempt a purchase; returns a message for the toast line either way.
export function buy(item, gear, world) {
  const next = nextTier(item, gear);
  if (!next) return `${item.name} is already top tier.`;
  if (world.coins < next.price) return `Need ${next.price - world.coins} more coins for ${next.name}.`;
  world.coins -= next.price;
  gear[item.id] += 1;
  return `Bought ${next.name}! ${next.note}.`;
}

export const BAIT_PACK = { count: 12, price: 45 };
export function buyBait(world) {
  if (world.coins < BAIT_PACK.price) return `Need ${BAIT_PACK.price - world.coins} more coins for bait.`;
  world.coins -= BAIT_PACK.price;
  world.bait += BAIT_PACK.count;
  return `+${BAIT_PACK.count} bait. The seller nods approvingly.`;
}
