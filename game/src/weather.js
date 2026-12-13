// Weather over the swamp: clear, cloudy, drizzle and rain.
// Rain wakes the fish up (higher bite rate) but greys the sky and stipples
// the water; clear dawns are calm and slow. Weather re-rolls each day phase.

import { W, WATER_Y, clamp } from './config.js';

export const WEATHERS = {
  clear:   { label: 'Clear',   icon: 'sun',   bite: 1.0,  grey: 0.0,  rain: 0 },
  cloudy:  { label: 'Cloudy',  icon: 'cloud', bite: 1.12, grey: 0.35, rain: 0 },
  drizzle: { label: 'Drizzle', icon: 'rain',  bite: 1.3,  grey: 0.55, rain: 0.45 },
  rain:    { label: 'Rain',    icon: 'rain',  bite: 1.5,  grey: 0.75, rain: 1.0 },
};

export function rollWeather(rng, hour) {
  const r = rng();
  // Dawn leans clear (the money hour), afternoons lean wet.
  const wet = hour > 13 && hour < 18 ? 0.22 : 0;
  if (r < 0.42 - wet) return 'clear';
  if (r < 0.72 - wet) return 'cloudy';
  if (r < 0.88) return 'drizzle';
  return 'rain';
}

// Rain streaks + mist band. Positions derive from time so the shot mode
// (frozen time) still shows a full, deterministic curtain of rain.
export function drawWeather(ctx, weather, t, frozen) {
  const w = WEATHERS[weather];
  if (w.rain > 0) {
    const drops = Math.floor(150 * w.rain);
    ctx.strokeStyle = 'rgba(210,230,240,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < drops; i++) {
      const seedX = (i * 173.3) % W;
      const speed = 620 + (i % 7) * 60;
      const y = frozen ? (i * 97.7) % 640 : ((i * 97.7 + t * speed) % 680);
      const x = seedX + y * 0.12;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 22);
    }
    ctx.stroke();
    // Rain rings on the water surface
    ctx.strokeStyle = 'rgba(220,240,245,0.4)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 26 * w.rain; i++) {
      const x = (i * 211.7 + (frozen ? 0 : t * 30)) % W;
      const y = WATER_Y + 14 + ((i * 53.1) % 190);
      const r = 4 + ((i * 7) % 9);
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Low mist always hugs the dawn water; thicker when it rains.
  const mist = weather === 'clear' ? 0.16 : 0.3;
  const g = ctx.createLinearGradient(0, WATER_Y - 64, 0, WATER_Y + 26);
  g.addColorStop(0, 'rgba(240,244,238,0)');
  g.addColorStop(0.75, `rgba(240,244,238,${mist})`);
  g.addColorStop(1, 'rgba(240,244,238,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y - 64, W, 90);
}

export function drawWeatherIcon(ctx, weather, x, y, s) {
  const kind = WEATHERS[weather].icon;
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'sun') {
    ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.62, Math.sin(a) * s * 0.62);
      ctx.lineTo(Math.cos(a) * s * 0.92, Math.sin(a) * s * 0.92);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd873';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = kind === 'cloud' ? '#dfe7ea' : '#aebfc7';
    ctx.beginPath();
    ctx.arc(-s * 0.34, s * 0.12, s * 0.42, 0, Math.PI * 2);
    ctx.arc(0, -s * 0.16, s * 0.55, 0, Math.PI * 2);
    ctx.arc(s * 0.38, s * 0.12, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
    if (kind === 'rain') {
      ctx.strokeStyle = '#7fc4e8'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (const dx of [-0.4, 0, 0.4]) {
        ctx.beginPath();
        ctx.moveTo(dx * s, s * 0.55);
        ctx.lineTo(dx * s - 4, s * 0.95);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

export const biteMultiplier = (weather) => clamp(WEATHERS[weather].bite, 0.5, 2);
