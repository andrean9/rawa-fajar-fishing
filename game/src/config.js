// Rawa Fajar — shared constants, dawn palette, layout and seeded RNG.
// Pure canvas, no libraries, no network: every pixel is drawn from these values.

export const W = 1280;
export const H = 720;
export const WATER_Y = 472;          // horizon line where sky meets swamp water
export const DOCK_Y = 566;           // top surface of the wooden jetty
export const ANGLER = { x: 238, y: DOCK_Y };   // feet of the fisherman
export const ROD_BASE = { x: 286, y: 448 };    // hands gripping the rod
export const DAY_SECONDS = 180;      // one full day cycle in real seconds (~3 minutes)
export const DAY_START_HOUR = 5.6;   // each day begins just before dawn
export const DAY_END_HOUR = 21.5;    // ... and ends after dark, then the day summary

export const PALETTE = {
  ink: '#14202b',
  paper: '#fff7e6',
  gold: '#ffc94d',
  goldDeep: '#e89b2e',
  leaf: '#2e7d5b',
  leafDark: '#173f33',
  waterDeep: '#14505c',
  waterLight: '#3d93a3',
  danger: '#e5484d',
  good: '#46c26a',
  panel: 'rgba(16,34,44,0.92)',
  panelEdge: 'rgba(255,201,77,0.85)',
  hud: 'rgba(10,26,36,0.88)',
};

export const RARITY = {
  common:    { label: 'Common',    color: '#b8c9c2', weight: 100 },
  uncommon:  { label: 'Uncommon',  color: '#6fd08c', weight: 46 },
  rare:      { label: 'Rare',      color: '#57b6e8', weight: 17 },
  epic:      { label: 'Epic',      color: '#c792ea', weight: 6 },
  legendary: { label: 'Legendary', color: '#ffc94d', weight: 1.6 },
};

// Clickable canvas buttons (also bound to keys). Rects are shared by render + input.
export const BUTTONS = [
  { id: 'cast',    label: 'CAST  [Space]', x: 1012, y: 648, w: 248, h: 52 },
  { id: 'logbook', label: 'LOGBOOK  [L]',  x: 20,   y: 648, w: 196, h: 52 },
  { id: 'shop',    label: 'SHOP  [B]',     x: 228,  y: 648, w: 168, h: 52 },
  { id: 'mute',    label: 'SOUND  [M]',    x: 408,  y: 648, w: 168, h: 52 },
];

// Deterministic RNG (mulberry32): all gameplay randomness flows through this,
// so a seed always reproduces the same day, the same bites, the same screenshots.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// Interpolate between two colours (#rrggbb or rgb(r,g,b), so mixes can be
// mixed again — the sky greys toward overcast on top of its hour keyframes).
export function mixColor(c1, c2, t) {
  const parse = (c) => c.startsWith('#')
    ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]
    : c.match(/\d+/g).slice(0, 3).map(Number);
  const a = parse(c1), b = parse(c2);
  const [r, g, bl] = a.map((v, i) => Math.round(lerp(v, b[i], t)));
  return `rgb(${r},${g},${bl})`;
}

export function formatHour(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function phaseName(hour) {
  if (hour < 6.4) return 'Dawn';
  if (hour < 10.5) return 'Morning';
  if (hour < 15) return 'Midday';
  if (hour < 17.8) return 'Afternoon';
  if (hour < 19.2) return 'Dusk';
  return 'Night';
}
