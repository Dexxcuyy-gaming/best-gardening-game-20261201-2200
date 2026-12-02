// Sunpatch Garden — boot, loop and the click/keys that drive the world.
// The game loop is requestAnimationFrame; the world itself is pure rules
// in world.js, the pixels are render.js. ?shot=<name>&seed=<n> stages one
// screenshot scene instead of starting the interactive game.
import { W, H, CROP_ORDER, plotRect } from './config.js';
import { newWorld, reset, plantAt, waterAt, shovelAt, harvestAt, shooPestAt, deliverOrder, sellHarvest, sellSurplus, endDay, finalScore } from './world.js';
import { draw, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER } from './render.js';
import { bindInput, plotAt, toolAt, toolId, panelButtonAt, endDayAt } from './input.js';
import { sound } from './sound.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot') || '';

const state = newWorld(seed);
let best = 0;
let last = performance.now();
let time = 0;

function burst(x, y, color, n) {
  for (let i = 0; i < n; i += 1) {
    state.particles.push({
      x: x + (Math.random() - 0.5) * 40,
      y: y + (Math.random() - 0.5) * 20,
      r: 2 + Math.random() * 3,
      color,
      t: 0,
      life: 0.6 + Math.random() * 0.4,
    });
  }
}

function useToolOnPlot(index) {
  const plot = state.plots[index];
  if (plot.pest) {
    shooPestAt(state, index);
    sound.click();
    burst(plotRect(index).x + 72, plotRect(index).y + 60, '#c9a0ff', 8);
    return;
  }
  const tool = state.selected;
  if (tool.startsWith('seed:')) {
    const type = tool.slice(5);
    const res = plantAt(state, index, type);
    if (res === 'ok') {
      sound.plant();
      burst(plotRect(index).x + 72, plotRect(index).y + 140, '#7ec850', 8);
    } else {
      sound.error();
      state.toasts.push({ text: res === 'weed' ? 'Pull the weed first!' : res === 'taken' ? 'Something grows here already' : 'Not enough coins for a seed', t: 0 });
    }
  } else if (tool === 'water') {
    if (waterAt(state, index) === 'ok') {
      sound.water();
      const r = plotRect(index);
      burst(r.x + 72, r.y + 40, '#4db2ff', 12);
    } else {
      sound.error();
      state.toasts.push({ text: 'Pull the weed first!', t: 0 });
    }
  } else if (tool === 'shovel') {
    const res = shovelAt(state, index);
    if (res === 'weed') { sound.click(); burst(plotRect(index).x + 72, plotRect(index).y + 120, '#2c6e2e', 10); }
    else if (res === 'cleared') sound.click();
    else sound.error();
  } else if (tool === 'harvest') {
    const res = harvestAt(state, index);
    if (res === 'ok') {
      sound.harvest();
      const r = plotRect(index);
      burst(r.x + 72, r.y + 80, '#ffd94d', 12);
    } else if (res === 'growing') {
      sound.error();
      state.toasts.push({ text: 'Not ripe yet — keep watering', t: 0 });
    } else sound.error();
  }
}

function onClick(x, y) {
  sound.unlock();
  if (state.screen === SCREEN_TITLE) {
    state.screen = SCREEN_PLAY;
    sound.day();
    return;
  }
  if (state.screen === SCREEN_OVER) return;
  if (state.screen === SCREEN_PAUSE) {
    state.screen = SCREEN_PLAY;
    return;
  }
  const plot = plotAt(x, y);
  if (plot >= 0) { useToolOnPlot(plot); return; }
  const tool = toolAt(x, y);
  if (tool >= 0) {
    state.selected = toolId(tool);
    sound.click();
    return;
  }
  const panel = panelButtonAt(x, y);
  if (panel === 'deliver') {
    const res = deliverOrder(state);
    if (res === 'ok') { sound.star(); sound.coin(); }
    else sound.error();
    return;
  }
  if (panel === 'sell') {
    if (sellHarvest(state) > 0) sound.coin();
    else sound.error();
    return;
  }
  if (endDayAt(x, y)) {
    doEndDay();
  }
}

function doEndDay() {
  if (state.screen !== SCREEN_PLAY) return;
  const events = endDay(state);
  sound.day();
  if (events.includes('missed')) sound.error();
  if (state.screen === SCREEN_OVER) {
    best = Math.max(best, state.score);
    sound.over();
  }
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  time += dt;
  for (const p of state.particles) p.t += dt;
  state.particles = state.particles.filter((p) => p.t < p.life);
  for (const toast of state.toasts) toast.t += dt;
  state.toasts = state.toasts.filter((t) => t.t < 2.5);
  draw(ctx, state, time);
  requestAnimationFrame(frame);
}

bindInput(canvas, {
  onMove(x, y) {
    state.cursor = { x, y, inside: x >= 0 && y >= 0 };
  },
  onClick,
  onTool(id) {
    if (state.screen === SCREEN_PLAY) {
      state.selected = id;
      sound.click();
    }
  },
  onEndDay() { doEndDay(); },
  onPause() {
    if (state.screen === SCREEN_PLAY) state.screen = SCREEN_PAUSE;
    else if (state.screen === SCREEN_PAUSE) state.screen = SCREEN_PLAY;
  },
  onMute() {
    state.muted = !state.muted;
    sound.setMuted(state.muted);
  },
  onRestart() {
    if (state.screen === SCREEN_OVER || state.screen === SCREEN_PAUSE) {
      reset(state);
      state.best = best;
      state.screen = SCREEN_TITLE;
    }
  },
  onStart() {
    if (state.screen === SCREEN_TITLE) {
      state.screen = SCREEN_PLAY;
      sound.unlock();
      sound.day();
    }
  },
});

if (shot) {
  const staged = stageShot(shot, state);
  state.screen = staged.screen;
  state.best = staged.best;
  draw(ctx, state, 1.2);
  document.title = `Sunpatch Garden — shot ${shot}`;
} else {
  requestAnimationFrame(frame);
}

// For play-testing from a script: the world, the rules and the click path.
window.__sunpatch = { state, reset, plantAt, waterAt, shovelAt, harvestAt, deliverOrder, sellHarvest, sellSurplus, endDay, finalScore, CROP_ORDER };
