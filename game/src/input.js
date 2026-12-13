// Input: Space (or tap / CAST button) drives cast, hook and reel;
// L logbook, B shop, M mute, 1-5 buy in the shop, Esc closes panels.
// Holding is tracked separately because the reel fight is hold-and-release.

import { BUTTONS } from './config.js';

export function attachInput(canvas, handlers) {
  const state = { holding: false };

  const press = () => { state.holding = true; handlers.onPress(); };
  const release = () => { state.holding = false; handlers.onRelease(); };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'enter') { e.preventDefault(); press(); }
    else if (k === 'l') handlers.onPanel('logbook');
    else if (k === 'b') handlers.onPanel('shop');
    else if (k === 'm') handlers.onMute();
    else if (k === 'escape') handlers.onPanel(null);
    else if (k >= '1' && k <= '5') handlers.onBuy(Number(k));
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') release();
  });

  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  };

  canvas.addEventListener('pointerdown', (e) => {
    const p = toCanvas(e);
    const hit = BUTTONS.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (hit) {
      if (hit.id === 'cast') press();
      else if (hit.id === 'logbook') handlers.onPanel('logbook');
      else if (hit.id === 'shop') handlers.onPanel('shop');
      else if (hit.id === 'mute') handlers.onMute();
      return;
    }
    press();
  });
  window.addEventListener('pointerup', release);
  canvas.addEventListener('pointerleave', release);

  return state;
}
