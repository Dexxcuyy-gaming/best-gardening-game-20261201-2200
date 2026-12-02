// Mouse and keyboard for Sunpatch Garden. Input only decides WHAT was
// clicked or pressed; main.js decides what it means. Plot, tool, panel and
// End Day hit areas all come from config.js, so the drawing and the clicks
// can never drift apart.
import { CROP_ORDER, TOOL_W, TOOL_GAP, TOOL_X, TOOL_Y, TOOL_H, END_DAY, DELIVER_BTN, SELL_BTN, PANEL, plotRect, toolRect, inRect } from './config.js';

const SEED_KEYS = { 1: 'radish', 2: 'carrot', 3: 'tomato', 4: 'pumpkin' };

export function bindInput(canvas, handlers) {
  const scale = () => {
    const r = canvas.getBoundingClientRect();
    return { x: r.width / canvas.width, y: r.height / canvas.height };
  };
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    const s = scale();
    return { x: (e.clientX - r.left) / s.x, y: (e.clientY - r.top) / s.y };
  };

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    handlers.onMove(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => handlers.onMove(-1, -1));
  canvas.addEventListener('click', (e) => {
    const p = toGame(e);
    handlers.onClick(p.x, p.y);
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const key = e.key.toLowerCase();
    if (SEED_KEYS[e.key]) handlers.onTool(`seed:${SEED_KEYS[e.key]}`);
    else if (key === 'w') handlers.onTool('water');
    else if (key === 's') handlers.onTool('shovel');
    else if (key === 'h') handlers.onTool('harvest');
    else if (key === ' ') { e.preventDefault(); handlers.onEndDay(); }
    else if (key === 'p') handlers.onPause();
    else if (key === 'm') handlers.onMute();
    else if (key === 'r') handlers.onRestart();
    else if (key === 'enter') handlers.onStart();
  });
}

// Which plot, if any, sits under (x, y)?
export function plotAt(x, y) {
  for (let i = 0; i < 12; i += 1) {
    if (inRect(x, y, plotRect(i))) return i;
  }
  return -1;
}

// Which tool button, if any, sits under (x, y)? Index 0-3 seeds, 4 water,
// 5 shovel, 6 harvest.
export function toolAt(x, y) {
  for (let i = 0; i < 7; i += 1) {
    if (inRect(x, y, toolRect(i))) return i;
  }
  return -1;
}

export function toolId(i) {
  if (i < 4) return `seed:${CROP_ORDER[i]}`;
  return ['water', 'shovel', 'harvest'][i - 4];
}

export function panelButtonAt(x, y) {
  if (inRect(x, y, DELIVER_BTN)) return 'deliver';
  if (inRect(x, y, SELL_BTN)) return 'sell';
  return null;
}

export function endDayAt(x, y) {
  return inRect(x, y, END_DAY);
}

export { TOOL_W, TOOL_GAP, TOOL_X, TOOL_Y, TOOL_H, PANEL };
