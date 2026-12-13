// Fourteen fish of Indonesian swamps, rivers and reservoirs.
// Each species carries its own rarity, habitat, active hours, size range,
// market price, colours, body pattern and fight strength, so the catch pool
// genuinely changes with the clock, the weather and your bait.

export const SPECIES = [
  { id: 'sepat',   en: 'Three-spot Gourami', idn: 'Sepat Siam',   rarity: 'common',    habitat: 'reeds',  hours: [5.5, 18],  kg: [0.05, 0.35], price: 60,   body: '#9db8a4', belly: '#e6efdd', fin: '#5d7f6a', pattern: 'spots',   fight: 0.15, len: 0.55 },
  { id: 'betok',   en: 'Climbing Perch',     idn: 'Betok',        rarity: 'common',    habitat: 'reeds',  hours: [5.5, 20],  kg: [0.08, 0.5],  price: 70,   body: '#7d8f6a', belly: '#d9dfc0', fin: '#4c5c3e', pattern: 'plain',   fight: 0.22, len: 0.6 },
  { id: 'mujair',  en: 'Mozambique Tilapia', idn: 'Mujair',       rarity: 'common',    habitat: 'open',   hours: [6, 17.5],  kg: [0.15, 0.9],  price: 55,   body: '#8fa3ad', belly: '#e8ece7', fin: '#5b707c', pattern: 'bands',   fight: 0.28, len: 0.75 },
  { id: 'nila',    en: 'Nile Tilapia',       idn: 'Nila',         rarity: 'common',    habitat: 'open',   hours: [6, 18],    kg: [0.2, 1.4],   price: 65,   body: '#7e97a8', belly: '#f0e9dc', fin: '#c46a5a', pattern: 'bands',   fight: 0.34, len: 0.85 },
  { id: 'lele',    en: 'Walking Catfish',    idn: 'Lele',         rarity: 'common',    habitat: 'mud',    hours: [17, 23],   kg: [0.2, 2.2],   price: 80,   body: '#4c5a63', belly: '#c9cfc4', fin: '#333f47', pattern: 'whiskers',fight: 0.45, len: 1.0 },
  { id: 'gurame',  en: 'Giant Gourami',      idn: 'Gurame',       rarity: 'uncommon',  habitat: 'reeds',  hours: [6, 16],    kg: [0.4, 3.0],   price: 150,  body: '#a8a06b', belly: '#efe6c4', fin: '#7a6f3f', pattern: 'spots',   fight: 0.5,  len: 1.05 },
  { id: 'patin',   en: 'Iridescent Shark',   idn: 'Patin',        rarity: 'uncommon',  habitat: 'deep',   hours: [6, 20],    kg: [0.5, 4.5],   price: 110,  body: '#93a7b5', belly: '#f2f3ee', fin: '#647d8f', pattern: 'plain',   fight: 0.62, len: 1.2 },
  { id: 'haruan',  en: 'Striped Snakehead',  idn: 'Haruan',       rarity: 'uncommon',  habitat: 'reeds',  hours: [5.5, 11],  kg: [0.3, 2.4],   price: 140,  body: '#5f7050', belly: '#e3ddba', fin: '#3d4a32', pattern: 'stripes', fight: 0.66, len: 1.15 },
  { id: 'gabus',   en: 'Snakehead',          idn: 'Gabus',        rarity: 'uncommon',  habitat: 'reeds',  hours: [5.5, 12],  kg: [0.4, 3.2],   price: 165,  body: '#54684e', belly: '#e9e3c2', fin: '#33402e', pattern: 'stripes', fight: 0.74, len: 1.3 },
  { id: 'baung',   en: 'Asian Redtail Catfish', idn: 'Baung',     rarity: 'rare',      habitat: 'deep',   hours: [17.5, 23], kg: [0.8, 6.0],   price: 230,  body: '#6b6257', belly: '#e6dcc8', fin: '#b04a3a', pattern: 'whiskers',fight: 0.85, len: 1.4 },
  { id: 'belida',  en: 'Giant Featherback',  idn: 'Belida',       rarity: 'rare',      habitat: 'deep',   hours: [5.5, 9],   kg: [0.6, 5.0],   price: 320,  body: '#b9c4c6', belly: '#f4f6f2', fin: '#8fa3a8', pattern: 'spots',   fight: 0.8,  len: 1.45 },
  { id: 'toman',   en: 'Giant Snakehead',    idn: 'Toman',        rarity: 'rare',      habitat: 'reeds',  hours: [5.5, 10],  kg: [1.5, 9.0],   price: 380,  body: '#3f5a4a', belly: '#d8e0c0', fin: '#b85c38', pattern: 'bands',   fight: 1.05, len: 1.65 },
  { id: 'arwana',  en: 'Silver Arowana',     idn: 'Arwana Silver',rarity: 'epic',      habitat: 'open',   hours: [6, 8.5],   kg: [0.8, 4.0],   price: 900,  body: '#c8d4d6', belly: '#ffffff', fin: '#e08a4c', pattern: 'scales',  fight: 1.15, len: 1.55 },
  { id: 'tapah',   en: 'Wallago Catfish',    idn: 'Tapah',        rarity: 'legendary', habitat: 'deep',   hours: [18.5, 23], kg: [4.0, 24.0],  price: 1400, body: '#46525e', belly: '#dfe3d8', fin: '#2b343d', pattern: 'whiskers',fight: 1.45, len: 2.0 },
];

export const byId = (id) => SPECIES.find((s) => s.id === id);

// Is this species awake at the given hour? Night species wrap past midnight.
export function isActive(sp, hour) {
  const [a, b] = sp.hours;
  return hour >= a && hour <= b;
}

// Weighted catch pool for the current conditions. Habitat follows cast
// distance (short = reeds, far = deep), bait tier lifts rare weights,
// and off-hours species almost never bite.
export function catchPool(hour, distance01, baitTier, weatherBite) {
  const habitat = distance01 < 0.38 ? 'reeds' : distance01 > 0.72 ? 'deep' : 'open';
  return SPECIES.map((sp) => {
    let w = { common: 100, uncommon: 46, rare: 17, epic: 6, legendary: 1.6 }[sp.rarity];
    if (sp.habitat === habitat) w *= 2.6;
    else if (sp.habitat === 'open') w *= 0.8;
    else w *= 0.35;
    w *= isActive(sp, hour) ? 1 : 0.06;
    if (sp.rarity === 'rare' || sp.rarity === 'epic' || sp.rarity === 'legendary') {
      w *= 1 + baitTier * 0.55;
    }
    w *= weatherBite;
    return { sp, w };
  });
}

export function rollSpecies(rng, hour, distance01, baitTier, weatherBite) {
  const pool = catchPool(hour, distance01, baitTier, weatherBite);
  const total = pool.reduce((n, p) => n + p.w, 0);
  let r = rng() * total;
  for (const p of pool) { r -= p.w; if (r <= 0) return p.sp; }
  return pool[0].sp;
}

// Weight skews small: most fish are modest, trophies are earned.
export function rollWeight(rng, sp) {
  const t = Math.pow(rng(), 1.7);
  return +(sp.kg[0] + (sp.kg[1] - sp.kg[0]) * t).toFixed(2);
}

export function fishValue(sp, kg) {
  return Math.max(3, Math.round(sp.price * kg));
}

// Draw one fish centred at (x, y), head pointing right unless flip.
// lengthPx is the full body length; silhouette paints a flat dark shape
// for logbook species not yet caught.
export function drawFish(ctx, x, y, lengthPx, sp, opts = {}) {
  const { flip = false, silhouette = false, bend = 0, mouthOpen = false } = opts;
  const L = lengthPx, Hh = L * 0.34;
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.rotate(bend);
  const body = silhouette ? '#33505f' : sp.body;
  const belly = silhouette ? '#33505f' : sp.belly;
  const fin = silhouette ? '#29424f' : sp.fin;

  // Tail fin
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.38, 0);
  ctx.quadraticCurveTo(-L * 0.62, -Hh * 0.85, -L * 0.58, -Hh * 0.15);
  ctx.quadraticCurveTo(-L * 0.5, 0, -L * 0.58, Hh * 0.15);
  ctx.quadraticCurveTo(-L * 0.62, Hh * 0.85, -L * 0.38, 0);
  ctx.fill();
  // Dorsal fin
  ctx.beginPath();
  ctx.moveTo(-L * 0.28, -Hh * 0.42);
  ctx.quadraticCurveTo(-L * 0.02, -Hh * 0.95, L * 0.22, -Hh * 0.4);
  ctx.quadraticCurveTo(-L * 0.05, -Hh * 0.3, -L * 0.28, -Hh * 0.42);
  ctx.fill();
  // Body: tapered torpedo, deep at the gill, narrow at the tail
  const grad = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.34, -Hh * 0.52, L * 0.02, -Hh * 0.5);
  ctx.quadraticCurveTo(-L * 0.3, -Hh * 0.42, -L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.3, Hh * 0.42, L * 0.02, Hh * 0.5);
  ctx.quadraticCurveTo(L * 0.34, Hh * 0.52, L * 0.5, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,25,30,0.35)';
  ctx.lineWidth = Math.max(1, L * 0.012);
  ctx.stroke();

  if (!silhouette) {
    ctx.save();
    ctx.clip();
    if (sp.pattern === 'stripes' || sp.pattern === 'bands') {
      ctx.fillStyle = 'rgba(20,35,25,0.4)';
      const n = sp.pattern === 'stripes' ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const bx = L * 0.32 - i * L * 0.11;
        ctx.beginPath();
        ctx.ellipse(bx, 0, L * 0.028, Hh * 0.55, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sp.pattern === 'spots') {
      ctx.fillStyle = 'rgba(25,40,35,0.45)';
      const spots = [[0.18, -0.12], [0.02, 0.08], [-0.14, -0.06], [-0.28, 0.1], [0.28, 0.14], [-0.05, -0.22]];
      for (const [sx, sy] of spots) {
        ctx.beginPath();
        ctx.ellipse(L * sx, Hh * sy, L * 0.035, Hh * 0.11, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sp.pattern === 'scales') {
      ctx.strokeStyle = 'rgba(120,140,145,0.55)';
      ctx.lineWidth = Math.max(1, L * 0.01);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(L * (0.3 - i * 0.1), Hh * (-0.22 + r * 0.22), L * 0.055, 0.3, Math.PI - 0.3);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Pectoral fin
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.18, Hh * 0.12);
  ctx.quadraticCurveTo(L * 0.02, Hh * 0.62, -L * 0.06, Hh * 0.5);
  ctx.quadraticCurveTo(L * 0.06, Hh * 0.2, L * 0.18, Hh * 0.12);
  ctx.fill();
  // Gill curve
  ctx.strokeStyle = 'rgba(10,25,30,0.45)';
  ctx.lineWidth = Math.max(1.2, L * 0.016);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, Hh * 0.42, -1.15, 1.15);
  ctx.stroke();
  // Whiskers for catfish
  if (sp.pattern === 'whiskers' && !silhouette) {
    ctx.strokeStyle = 'rgba(240,240,230,0.85)';
    ctx.lineWidth = Math.max(1.2, L * 0.014);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.46, Hh * 0.08 * s);
      ctx.quadraticCurveTo(L * 0.58, Hh * 0.28 * s, L * 0.66, Hh * 0.16 * s);
      ctx.stroke();
    }
  }
  // Eye + mouth
  if (!silhouette) {
    ctx.fillStyle = '#10181d';
    ctx.beginPath(); ctx.arc(L * 0.38, -Hh * 0.14, Math.max(2, L * 0.032), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(L * 0.39, -Hh * 0.17, Math.max(0.8, L * 0.012), 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(10,25,30,0.6)';
  ctx.lineWidth = Math.max(1.2, L * 0.016);
  ctx.beginPath();
  if (mouthOpen) ctx.ellipse(L * 0.47, Hh * 0.05, L * 0.045, Hh * 0.13, 0, 0, Math.PI * 2);
  else { ctx.moveTo(L * 0.5, Hh * 0.02); ctx.quadraticCurveTo(L * 0.42, Hh * 0.1, L * 0.36, Hh * 0.08); }
  ctx.stroke();
  ctx.restore();
}
