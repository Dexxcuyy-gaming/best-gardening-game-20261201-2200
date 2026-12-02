// Sunpatch Garden — every pixel is drawn in code: sky, beds, plants at five
// growth stages, the gardener with her watering can, the HUD, the calendar,
// the panels and the title / pause / game-over screens. Bright, high
// contrast, big type: the beds are the hero.
import { W, H, CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON, YEAR_DAYS, TOP_H, CAL_H, CAL_Y, BED_W, BED_H, BED_GAP, BED_X, BED_Y, TOOL_Y, TOOL_H, TOOL_W, TOOL_GAP, TOOL_X, GARDENER, END_DAY, PANEL, ORDER_CARD, DELIVER_BTN, SEED_CARD, HARVEST_CARD, SELL_BTN, TIP_Y, bedRect, plotRect, toolRect, inRect } from './config.js';
import { seasonOf, dayInSeason, stageOf, isMature, sellPrice } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

const SOIL = '#8a5a33';
const SOIL_DARK = '#6f4525';
const SOIL_WET = '#5d3a1e';
const GRASS = '#69b455';
const GRASS_DARK = '#4f9e3f';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function drawSun(ctx, t) {
  const x = 1180;
  const y = 34;
  ctx.save();
  ctx.strokeStyle = '#ffcf3d';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + t * 0.05;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34);
    ctx.lineTo(x + Math.cos(a) * 46, y + Math.sin(a) * 46);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(x, y, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(x - 6, y - 6, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCloud(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(x, y, 16 * s, 0, Math.PI * 2);
  ctx.arc(x + 18 * s, y - 6 * s, 14 * s, 0, Math.PI * 2);
  ctx.arc(x + 36 * s, y, 15 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 14 * s, y - 2 * s, 66 * s, 14 * s);
}

function drawPlant(ctx, cx, baseY, type, stage, wilted, t) {
  const c = CROPS[type];
  const sway = Math.sin(t * 1.6 + cx * 0.05) * (stage >= 2 ? 2 : 0);
  ctx.save();
  ctx.translate(cx + sway, baseY);
  if (wilted) ctx.globalAlpha = 0.75;
  const leaf = wilted ? '#8a7a4a' : c.leaf;
  const fruit = wilted ? '#a08a6a' : c.fruit;
  if (stage === 0) {
    ctx.fillStyle = '#5b3a1e';
    ctx.beginPath(); ctx.arc(-14, -4, 4, 0, Math.PI * 2); ctx.arc(0, -6, 4, 0, Math.PI * 2); ctx.arc(14, -4, 4, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 1) {
    ctx.strokeStyle = leaf; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -16); ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath(); ctx.ellipse(-9, -14, 10, 5, -0.5, 0, Math.PI * 2); ctx.ellipse(9, -14, 10, 5, 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 2) {
    ctx.strokeStyle = leaf; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke();
    ctx.fillStyle = leaf;
    for (const [dx, dy, rot] of [[-13, -22, -0.7], [13, -22, 0.7], [-10, -34, -0.4], [10, -34, 0.4]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 12, 6, rot, 0, Math.PI * 2); ctx.fill();
    }
  } else if (stage === 3) {
    ctx.strokeStyle = leaf; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -44); ctx.stroke();
    ctx.fillStyle = leaf;
    for (const [dx, dy, rot] of [[-18, -28, -0.8], [18, -28, 0.8], [-14, -44, -0.5], [14, -44, 0.5], [0, -52, 0]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 15, 7, rot, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.arc(0, -56, 5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = leaf; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-4, -52); ctx.moveTo(0, 0); ctx.lineTo(5, -48); ctx.stroke();
    ctx.fillStyle = leaf;
    for (const [dx, dy, rot] of [[-22, -32, -0.8], [22, -32, 0.8], [-16, -52, -0.5], [16, -52, 0.5], [0, -60, 0]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 18, 8, rot, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = fruit;
    const spots = type === 'pumpkin' ? [[-12, -8, 13], [12, -6, 12]] : type === 'tomato' ? [[-14, -14, 8], [10, -10, 8], [0, -26, 8]] : type === 'carrot' ? [[-8, -6, 7], [8, -4, 7]] : [[-10, -8, 6], [10, -6, 6], [0, -16, 6]];
    for (const [dx, dy, r] of spots) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.arc(dx - r * 0.3, dy - r * 0.3, r * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = fruit;
    }
    if (type === 'carrot') {
      ctx.fillStyle = '#f07f13';
      ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(8, -6); ctx.lineTo(0, 12); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
  if (wilted) {
    ctx.fillStyle = '#7a5c2e';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THIRSTY', cx, baseY - 72);
  }
}

function drawWeed(ctx, cx, baseY) {
  ctx.strokeStyle = '#2c6e2e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const dx of [-16, -8, 0, 8, 16]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, baseY);
    ctx.quadraticCurveTo(cx + dx * 1.4, baseY - 22, cx + dx * 1.8, baseY - 34 - Math.abs(dx) * 0.4);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx, baseY - 38, 4, 0, Math.PI * 2); ctx.fill();
}

function drawPest(ctx, cx, baseY, t) {
  const bob = Math.sin(t * 5 + cx) * 2;
  ctx.fillStyle = '#7b2fbe';
  ctx.beginPath(); ctx.arc(cx - 8, baseY - 52 + bob, 7, 0, Math.PI * 2); ctx.arc(cx + 8, baseY - 44 - bob, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx - 10, baseY - 54 + bob, 2, 0, Math.PI * 2); ctx.arc(cx + 6, baseY - 46 - bob, 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', cx + 22, baseY - 56);
}

function drawGardener(ctx, x, y, t) {
  // Mara the gardener, watering can in hand, at the garden's edge.
  ctx.save();
  ctx.translate(x, y);
  // legs
  ctx.fillStyle = '#4a6fa5';
  ctx.fillRect(-14, 96, 12, 44);
  ctx.fillRect(4, 96, 12, 44);
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(-16, 138, 16, 8);
  ctx.fillRect(2, 138, 16, 8);
  // dress
  ctx.fillStyle = '#e2543e';
  ctx.beginPath(); ctx.moveTo(-18, 96); ctx.lineTo(20, 96); ctx.lineTo(28, 52); ctx.lineTo(-26, 52); ctx.closePath(); ctx.fill();
  // apron
  ctx.fillStyle = '#fff8e7';
  ctx.beginPath(); ctx.moveTo(-10, 96); ctx.lineTo(12, 96); ctx.lineTo(16, 56); ctx.lineTo(-14, 56); ctx.closePath(); ctx.fill();
  // arms reaching to the can
  ctx.strokeStyle = '#f2c09a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(14, 62); ctx.lineTo(44, 78); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-12, 62); ctx.lineTo(30, 84); ctx.stroke();
  // watering can
  ctx.fillStyle = '#3f9e4d';
  rr(ctx, 34, 66, 44, 30, 6); ctx.fill();
  ctx.fillStyle = '#2f7d3a';
  ctx.fillRect(34, 66, 44, 8);
  ctx.strokeStyle = '#3f9e4d';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(78, 74); ctx.lineTo(98, 88); ctx.stroke();
  ctx.fillStyle = '#7ec850';
  ctx.beginPath(); ctx.arc(100, 90, 7, 0, Math.PI * 2); ctx.fill();
  // head + straw hat
  ctx.fillStyle = '#f2c09a';
  ctx.beginPath(); ctx.arc(0, 34, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5b3a1e';
  ctx.beginPath(); ctx.arc(-6, 30, 3, 0, Math.PI * 2); ctx.arc(6, 30, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5b3a1e';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(-1, 40, 7, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.fillStyle = '#f2b705';
  ctx.beginPath(); ctx.ellipse(0, 20, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e09e00';
  ctx.beginPath(); ctx.ellipse(0, 14, 16, 9, 0, Math.PI, 0); ctx.fill();
  // water drops from the can, gently
  ctx.fillStyle = 'rgba(80,180,255,0.85)';
  const drop = (t * 60) % 30;
  for (let i = 0; i < 3; i += 1) {
    const dy = (drop + i * 10) % 30;
    ctx.beginPath(); ctx.arc(100 + i * 3, 100 + dy, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  text(ctx, 'Mara', x + 8, y + 8, 15, '#2c4a1e', 'center');
}

function drawPlot(ctx, state, index, t) {
  const plot = state.plots[index];
  const r = plotRect(index);
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 18;
  ctx.save();
  // soil mound
  ctx.fillStyle = plot.moisture > 0 ? SOIL_WET : SOIL;
  rr(ctx, r.x + 4, r.y + 8, r.w - 8, r.h - 16, 14);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath(); ctx.ellipse(cx, baseY + 4, r.w / 2 - 10, 10, 0, 0, Math.PI * 2); ctx.fill();
  // moisture drops
  for (let i = 0; i < plot.moisture; i += 1) {
    ctx.fillStyle = '#4db2ff';
    ctx.beginPath(); ctx.arc(r.x + 16 + i * 14, r.y + 20, 5, 0, Math.PI * 2); ctx.fill();
  }
  if (plot.weed) drawWeed(ctx, cx, baseY);
  else if (plot.crop) drawPlant(ctx, cx, baseY, plot.crop.type, stageOf(plot.crop), plot.crop.wilted, t);
  if (plot.pest) drawPest(ctx, cx, baseY, t);
  // ready glow + label
  if (plot.crop && isMature(plot.crop)) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 4;
    rr(ctx, r.x + 2, r.y + 6, r.w - 4, r.h - 12, 14);
    ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    rr(ctx, cx - 42, r.y + 12, 84, 22, 10);
    ctx.fill();
    text(ctx, 'READY!', cx, r.y + 24, 14, '#5b3a1e', 'center');
  }
  ctx.restore();
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#2c5d1e';
  ctx.fillRect(0, 0, W, TOP_H);
  text(ctx, '🌻 Sunpatch Garden', 16, TOP_H / 2 + 1, 26, '#fff8e7');
  const season = seasonOf(state.day);
  text(ctx, `Day ${Math.min(state.day, YEAR_DAYS)} of ${YEAR_DAYS}  •  ${season.name} ${dayInSeason(Math.min(state.day, YEAR_DAYS))}/7`, W / 2, TOP_H / 2 + 1, 22, '#ffe9a8', 'center');
  text(ctx, `🪙 ${state.coins}`, W - 300, TOP_H / 2 + 1, 22, '#ffd94d', 'center');
  for (let i = 0; i < 3; i += 1) {
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(i < state.stars ? '⭐' : '☆', W - 190 + i * 34, TOP_H / 2 + 1);
  }
}

function drawCalendar(ctx, state) {
  const y = CAL_Y;
  ctx.fillStyle = '#f7f3e3';
  ctx.fillRect(0, y, W, CAL_H);
  const cellW = (W - 32) / YEAR_DAYS;
  for (let d = 1; d <= YEAR_DAYS; d += 1) {
    const s = seasonOf(d);
    const x = 16 + (d - 1) * cellW;
    ctx.fillStyle = s.color;
    ctx.globalAlpha = d === state.day ? 1 : 0.45;
    ctx.fillRect(x + 1, y + 6, cellW - 2, CAL_H - 12);
    ctx.globalAlpha = 1;
    if (d === state.day) {
      ctx.strokeStyle = '#2c5d1e';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1, y + 6, cellW - 2, CAL_H - 12);
    }
    text(ctx, String(d), x + cellW / 2, y + CAL_H / 2 + 1, 13, '#2c2c1e', 'center');
  }
}

function drawBeds(ctx, state, t) {
  for (let b = 0; b < 4; b += 1) {
    const r = bedRect(b);
    ctx.fillStyle = '#a9743f';
    rr(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.fillStyle = '#8a5a33';
    rr(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 10);
    ctx.fill();
  }
  for (let i = 0; i < 12; i += 1) drawPlot(ctx, state, i, t);
}

function drawToolButton(ctx, state, i, t) {
  const r = toolRect(i);
  const id = i < 4 ? `seed:${CROP_ORDER[i]}` : ['water', 'shovel', 'harvest'][i - 4];
  const selected = state.selected === id;
  ctx.fillStyle = selected ? '#ffe9a8' : '#fff8e7';
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.strokeStyle = selected ? '#e07b39' : '#c9b896';
  ctx.lineWidth = selected ? 4 : 2;
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.stroke();
  const cx = r.x + r.w / 2;
  if (i < 4) {
    const type = CROP_ORDER[i];
    const c = CROPS[type];
    ctx.fillStyle = c.fruit;
    ctx.beginPath(); ctx.arc(cx, r.y + 26, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.leaf;
    ctx.beginPath(); ctx.ellipse(cx - 6, r.y + 12, 7, 4, -0.6, 0, Math.PI * 2); ctx.ellipse(cx + 6, r.y + 12, 7, 4, 0.6, 0, Math.PI * 2); ctx.fill();
    text(ctx, c.name, cx, r.y + 52, 15, '#2c4a1e', 'center');
    text(ctx, `${state.seeds[type]} owned`, cx, r.y + 72, 12, '#5b5b3d', 'center');
    text(ctx, `${c.cost}c each  [${i + 1}]`, cx, r.y + 90, 12, '#8a6d1f', 'center');
  } else if (id === 'water') {
    ctx.fillStyle = '#3f9e4d';
    rr(ctx, cx - 20, r.y + 18, 34, 22, 5); ctx.fill();
    ctx.strokeStyle = '#3f9e4d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + 14, r.y + 28); ctx.lineTo(cx + 26, r.y + 38); ctx.stroke();
    ctx.fillStyle = '#4db2ff';
    for (let k = 0; k < 3; k += 1) { ctx.beginPath(); ctx.arc(cx + 18 + k * 6, r.y + 48 + ((t * 30 + k * 8) % 12), 3, 0, Math.PI * 2); ctx.fill(); }
    text(ctx, 'Water', cx, r.y + 72, 15, '#2c4a1e', 'center');
    text(ctx, '[W]', cx, r.y + 90, 12, '#8a6d1f', 'center');
  } else if (id === 'shovel') {
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 4, r.y + 44); ctx.lineTo(cx + 10, r.y + 16); ctx.stroke();
    ctx.fillStyle = '#9aa0a6';
    ctx.beginPath(); ctx.ellipse(cx + 12, r.y + 14, 10, 13, 0.6, 0, Math.PI * 2); ctx.fill();
    text(ctx, 'Shovel', cx, r.y + 72, 15, '#2c4a1e', 'center');
    text(ctx, 'weeds [S]', cx, r.y + 90, 12, '#8a6d1f', 'center');
  } else {
    ctx.fillStyle = '#b5762e';
    ctx.beginPath(); ctx.ellipse(cx, r.y + 30, 20, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 20, r.y + 22); ctx.lineTo(cx + 20, r.y + 22); ctx.stroke();
    ctx.fillStyle = '#e2543e';
    ctx.beginPath(); ctx.arc(cx - 8, r.y + 22, 6, 0, Math.PI * 2); ctx.arc(cx + 8, r.y + 22, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, 'Harvest', cx, r.y + 72, 15, '#2c4a1e', 'center');
    text(ctx, '[H]', cx, r.y + 90, 12, '#8a6d1f', 'center');
  }
}

function drawBottomStrip(ctx, state, t) {
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(0, 536, 960, 184);
  drawGardener(ctx, GARDENER.x + 60, GARDENER.y + 4, t);
  for (let i = 0; i < 7; i += 1) drawToolButton(ctx, state, i, t);
  ctx.fillStyle = '#e07b39';
  rr(ctx, END_DAY.x, END_DAY.y, END_DAY.w, END_DAY.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#b85c1e';
  ctx.lineWidth = 3;
  rr(ctx, END_DAY.x, END_DAY.y, END_DAY.w, END_DAY.h, 14);
  ctx.stroke();
  text(ctx, '🌙 End Day', END_DAY.x + END_DAY.w / 2, END_DAY.y + 38, 24, '#fff8e7', 'center');
  text(ctx, '[Space]', END_DAY.x + END_DAY.w / 2, END_DAY.y + 72, 14, '#ffe9a8', 'center');
  text(ctx, state.muted ? '🔇 M  •  P pause' : '🔊 M  •  P pause', END_DAY.x + END_DAY.w / 2, END_DAY.y + 94, 12, '#fff8e7', 'center');
}

function drawPanel(ctx, state) {
  ctx.fillStyle = '#f7f3e3';
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#c9b896';
  ctx.lineWidth = 2;
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.stroke();
  // Order card
  ctx.fillStyle = '#fff8e7';
  rr(ctx, ORDER_CARD.x, ORDER_CARD.y, ORDER_CARD.w, ORDER_CARD.h, 10);
  ctx.fill();
  text(ctx, '🛒 MARKET ORDER', ORDER_CARD.x + 12, ORDER_CARD.y + 18, 16, '#2c4a1e');
  const order = state.order;
  if (order) {
    order.items.forEach((it, i) => {
      const y = ORDER_CARD.y + 46 + i * 26;
      const c = CROPS[it.type];
      ctx.fillStyle = c.fruit;
      ctx.beginPath(); ctx.arc(ORDER_CARD.x + 22, y, 8, 0, Math.PI * 2); ctx.fill();
      const have = state.harvest[it.type];
      text(ctx, `${it.qty}× ${c.name}`, ORDER_CARD.x + 38, y, 16, '#2c2c1e');
      text(ctx, `${have}/${it.qty}`, ORDER_CARD.x + ORDER_CARD.w - 14, y, 16, have >= it.qty ? '#2f8f3a' : '#c0392b', 'right');
    });
    text(ctx, `Reward: ${order.reward}c + 1⭐ · due ${state.day >= order.due ? 'today' : 'tomorrow'}`, ORDER_CARD.x + 12, ORDER_CARD.y + 106, 14, '#8a6d1f');
    const can = order.items.every((it) => state.harvest[it.type] >= it.qty);
    ctx.fillStyle = order.done ? '#9aa0a6' : can ? '#2f8f3a' : '#c9b896';
    rr(ctx, DELIVER_BTN.x, DELIVER_BTN.y, DELIVER_BTN.w, DELIVER_BTN.h, 8);
    ctx.fill();
    text(ctx, order.done ? '✓ Delivered' : can ? 'Deliver order' : 'Need more harvest', DELIVER_BTN.x + DELIVER_BTN.w / 2, DELIVER_BTN.y + 17, 15, '#fff', 'center');
  }
  // Seed inventory
  text(ctx, '🌱 SEED STORE', SEED_CARD.x + 12, SEED_CARD.y + 18, 16, '#2c4a1e');
  CROP_ORDER.forEach((type, i) => {
    const y = SEED_CARD.y + 46 + i * 20;
    const c = CROPS[type];
    ctx.fillStyle = c.fruit;
    ctx.beginPath(); ctx.arc(SEED_CARD.x + 22, y, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${c.name} × ${state.seeds[type]}`, SEED_CARD.x + 38, y, 14, '#2c2c1e');
    const fav = c.fav === seasonOf(state.day).id;
    text(ctx, fav ? '★ loves it' : `${c.days}d to grow`, SEED_CARD.x + SEED_CARD.w - 12, y, 13, fav ? '#e07b39' : '#5b5b3d', 'right');
  });
  // Harvest inventory
  text(ctx, '🧺 HARVEST', HARVEST_CARD.x + 12, HARVEST_CARD.y + 18, 16, '#2c4a1e');
  let totalValue = 0;
  const season = seasonOf(state.day).id;
  CROP_ORDER.forEach((type, i) => {
    const y = HARVEST_CARD.y + 46 + i * 18;
    const c = CROPS[type];
    ctx.fillStyle = c.fruit;
    ctx.beginPath(); ctx.arc(HARVEST_CARD.x + 22, y, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${c.name} × ${state.harvest[type]}`, HARVEST_CARD.x + 38, y, 14, '#2c2c1e');
    text(ctx, `${sellPrice(type, season)}c each`, HARVEST_CARD.x + HARVEST_CARD.w - 12, y, 13, '#8a6d1f', 'right');
    totalValue += state.harvest[type] * sellPrice(type, season);
  });
  ctx.fillStyle = totalValue > 0 ? '#2f8f3a' : '#c9b896';
  rr(ctx, SELL_BTN.x, SELL_BTN.y, SELL_BTN.w, SELL_BTN.h, 8);
  ctx.fill();
  text(ctx, totalValue > 0 ? `Sell all for ${totalValue} coins` : 'Nothing to sell yet', SELL_BTN.x + SELL_BTN.w / 2, SELL_BTN.y + 17, 15, '#fff', 'center');
  // Tip
  text(ctx, 'Tip: water daily — dry crops wilt.', PANEL.x + 12, TIP_Y + 12, 13, '#5b5b3d');
  text(ctx, 'Aphids nibble growth: click them!', PANEL.x + 12, TIP_Y + 32, 13, '#5b5b3d');
  text(ctx, 'Season favourites grow faster.', PANEL.x + 12, TIP_Y + 52, 13, '#5b5b3d');
}

function drawCursorTool(ctx, state) {
  if (!state.cursor.inside || state.screen !== SCREEN_PLAY) return;
  const { x, y } = state.cursor;
  ctx.save();
  ctx.translate(x, y);
  if (state.selected === 'water') {
    ctx.fillStyle = '#3f9e4d';
    rr(ctx, -6, -14, 34, 22, 5); ctx.fill();
    ctx.strokeStyle = '#3f9e4d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(28, -4); ctx.lineTo(44, 6); ctx.stroke();
    ctx.fillStyle = 'rgba(80,180,255,0.9)';
    for (let k = 0; k < 3; k += 1) { ctx.beginPath(); ctx.arc(44 + k * 4, 12 + k * 6, 3, 0, Math.PI * 2); ctx.fill(); }
  } else if (state.selected === 'shovel') {
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, 10); ctx.lineTo(10, -14); ctx.stroke();
    ctx.fillStyle = '#9aa0a6';
    ctx.beginPath(); ctx.ellipse(12, -16, 8, 11, 0.6, 0, Math.PI * 2); ctx.fill();
  } else if (state.selected === 'harvest') {
    ctx.fillStyle = '#b5762e';
    ctx.beginPath(); ctx.ellipse(8, 0, 18, 11, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    const type = state.selected.slice(5);
    const c = CROPS[type];
    ctx.fillStyle = c.fruit;
    ctx.beginPath(); ctx.arc(8, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.leaf;
    ctx.beginPath(); ctx.ellipse(2, -10, 6, 3, -0.6, 0, Math.PI * 2); ctx.ellipse(14, -10, 6, 3, 0.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawToasts(ctx, state) {
  state.toasts.forEach((toast, i) => {
    const alpha = Math.max(0, 1 - Math.max(0, toast.t - 2) / 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#2c5d1e';
    rr(ctx, W / 2 - 260, 116 + i * 40, 520, 32, 16);
    ctx.fill();
    text(ctx, toast.text, W / 2, 133 + i * 40, 16, '#fff8e7', 'center');
    ctx.globalAlpha = 1;
  });
}

function drawTitle(ctx, state, t) {
  const season = seasonOf(1);
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, season.sky);
  grad.addColorStop(1, '#e8f7d8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  drawSun(ctx, t);
  drawCloud(ctx, 120 + t * 8, 90, 1.2);
  drawCloud(ctx, 900 - t * 6, 150, 0.9);
  ctx.fillStyle = GRASS;
  ctx.fillRect(0, 470, W, 250);
  ctx.fillStyle = GRASS_DARK;
  for (let x = 0; x < W; x += 90) {
    ctx.beginPath(); ctx.ellipse(x + 40, 470, 60, 10, 0, 0, Math.PI * 2); ctx.fill();
  }
  // A show garden: beds with crops at every stage.
  const demo = [0, 1, 2, 3, 4, 4, 2, 1];
  demo.forEach((stage, i) => {
    const cx = 120 + i * 140;
    ctx.fillStyle = SOIL;
    rr(ctx, cx - 55, 520, 110, 110, 12);
    ctx.fill();
    const types = ['radish', 'carrot', 'tomato', 'pumpkin'];
    drawPlant(ctx, cx, 610, types[i % 4], stage, false, t);
  });
  drawGardener(ctx, 1160, 520, t);
  text(ctx, '🌻 Sunpatch Garden', W / 2, 150, 72, '#2c5d1e', 'center');
  text(ctx, 'Plant it. Water it. Watch it grow.', W / 2, 215, 28, '#4a6b2f', 'center');
  ctx.fillStyle = '#e07b39';
  rr(ctx, W / 2 - 170, 260, 340, 72, 16);
  ctx.fill();
  text(ctx, '▶  Start planting', W / 2, 298, 30, '#fff8e7', 'center');
  text(ctx, 'Click a seed, then a plot  •  Water daily  •  Fill the market order', W / 2, 380, 20, '#2c4a1e', 'center');
  text(ctx, 'Keys: 1-4 seeds  •  W water  •  S shovel  •  H harvest  •  Space end day', W / 2, 412, 18, '#4a6b2f', 'center');
  if (state.best > 0) text(ctx, `Best score: ${state.best}`, W / 2, 448, 20, '#8a6d1f', 'center');
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(20,40,16,0.82)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff8e7';
  rr(ctx, W / 2 - 330, 130, 660, 460, 20);
  ctx.fill();
  const won = state.overReason === 'year';
  text(ctx, won ? '🌻 The Year Is Complete!' : '🥀 The Garden Closed', W / 2, 190, 40, '#2c5d1e', 'center');
  text(ctx, won ? 'Four seasons of planting, watering and harvest.' : 'Too many missed orders — the market moved on.', W / 2, 236, 19, '#4a6b2f', 'center');
  text(ctx, `Final score: ${state.score}`, W / 2, 300, 34, '#e07b39', 'center');
  text(ctx, `Coins ${state.coins}   •   Stars ${state.stars}   •   Orders filled ${state.stats.ordersDone}`, W / 2, 352, 20, '#2c2c1e', 'center');
  text(ctx, `Planted ${state.stats.planted}  •  Watered ${state.stats.watered}  •  Harvested ${state.stats.harvested}`, W / 2, 384, 20, '#2c2c1e', 'center');
  text(ctx, `Best score: ${state.best}`, W / 2, 424, 20, '#8a6d1f', 'center');
  ctx.fillStyle = '#2f8f3a';
  rr(ctx, W / 2 - 150, 460, 300, 64, 14);
  ctx.fill();
  text(ctx, '↻  Play again  [R]', W / 2, 493, 24, '#fff', 'center');
}

export function draw(ctx, state, t) {
  ctx.clearRect(0, 0, W, H);
  if (state.screen === SCREEN_TITLE) {
    drawTitle(ctx, state, t);
    return;
  }
  const season = seasonOf(Math.min(state.day, YEAR_DAYS));
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, season.sky);
  grad.addColorStop(1, '#dff2c8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  drawSun(ctx, t);
  drawCloud(ctx, 60 + t * 6, 130, 0.8);
  drawCloud(ctx, 700 - t * 5, 110, 0.7);
  ctx.fillStyle = GRASS;
  ctx.fillRect(0, 96, W, H - 96);
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  drawBeds(ctx, state, t);
  drawBottomStrip(ctx, state, t);
  drawPanel(ctx, state);
  drawParticles(ctx, state);
  drawToasts(ctx, state);
  drawCursorTool(ctx, state);
  if (state.screen === SCREEN_PAUSE) {
    ctx.fillStyle = 'rgba(20,40,16,0.6)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, '⏸ Paused', W / 2, H / 2 - 20, 56, '#fff8e7', 'center');
    text(ctx, 'Press P to keep gardening', W / 2, H / 2 + 40, 22, '#ffe9a8', 'center');
  }
  if (state.screen === SCREEN_OVER) drawOver(ctx, state);
}
