// Sunpatch Garden — tuning and layout. Every number the game plays by lives here,
// so balancing the garden means editing this file and no other.
export const W = 1280;
export const H = 720;

export const TOP_H = 56;
export const CAL_H = 40;
export const CAL_Y = TOP_H;

// Crops: days = watered days to mature. fav season grows one stage faster
// (progress +2 a day), hated season one stage slower (progress +0.5 a day).
// sell = coins when the harvest is sold; fav season pays +50%.
export const CROPS = {
  radish: { name: 'Radish', days: 2, cost: 2, sell: 6, fav: 'spring', hate: 'winter', leaf: '#3f9e4d', fruit: '#e2543e' },
  carrot: { name: 'Carrot', days: 3, cost: 3, sell: 10, fav: 'autumn', hate: 'summer', leaf: '#2f8f3a', fruit: '#f07f13' },
  tomato: { name: 'Tomato', days: 4, cost: 5, sell: 16, fav: 'summer', hate: 'winter', leaf: '#2e7d32', fruit: '#e03131' },
  pumpkin: { name: 'Pumpkin', days: 5, cost: 7, sell: 26, fav: 'autumn', hate: 'spring', leaf: '#2f7d2a', fruit: '#f08c1a' },
};
export const CROP_ORDER = ['radish', 'carrot', 'tomato', 'pumpkin'];

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', sky: '#aee7ff', accent: '#ff8fb3' },
  { id: 'summer', name: 'Summer', color: '#f2b705', sky: '#8fd8ff', accent: '#ffcf3d' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', sky: '#ffd9a0', accent: '#e07b39' },
  { id: 'winter', name: 'Winter', color: '#7fb2d9', sky: '#cfe8ff', accent: '#9fc7e8' },
];
export const DAYS_PER_SEASON = 7;
export const YEAR_DAYS = 28;
export const START_COINS = 40;
export const START_SEEDS = 2;
export const MAX_STARS = 3;

// Garden geometry: 4 beds of 3 plots, 2 rows x 2 columns.
export const BED_W = 464;
export const BED_H = 196;
export const BED_GAP = 16;
export const BED_X = 24;
export const BED_Y = 112;
export const PLOT_W = 144;
export const PLOT_H = 180;
export const PLOT_PAD = 8;
export const PLOT_GAP = 8;

// Bottom strip: gardener, tool buttons, End Day.
export const TOOL_Y = 556;
export const TOOL_H = 108;
export const TOOL_W = 78;
export const TOOL_GAP = 8;
export const TOOL_X = 170;
export const GARDENER = { x: 24, y: 548, w: 136, h: 156 };
export const END_DAY = { x: 784, y: 556, w: 172, h: 108 };

// Right panel: order card, seed and harvest inventories.
export const PANEL = { x: 984, y: 112, w: 272, h: 592 };
export const ORDER_CARD = { x: 996, y: 124, w: 248, h: 168 };
export const DELIVER_BTN = { x: 1012, y: 248, w: 216, h: 32 };
export const SEED_CARD = { x: 996, y: 304, w: 248, h: 128 };
export const HARVEST_CARD = { x: 996, y: 444, w: 248, h: 148 };
export const SELL_BTN = { x: 1012, y: 556, w: 216, h: 28 };
export const TIP_Y = 604;

export function bedRect(bed) {
  const col = bed % 2;
  const row = Math.floor(bed / 2);
  return {
    x: BED_X + col * (BED_W + BED_GAP),
    y: BED_Y + row * (BED_H + BED_GAP),
    w: BED_W,
    h: BED_H,
  };
}

export function plotRect(index) {
  const bed = Math.floor(index / 3);
  const slot = index % 3;
  const b = bedRect(bed);
  return {
    x: b.x + PLOT_PAD + slot * (PLOT_W + PLOT_GAP),
    y: b.y + PLOT_PAD,
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function toolRect(i) {
  return { x: TOOL_X + i * (TOOL_W + TOOL_GAP), y: TOOL_Y, w: TOOL_W, h: TOOL_H };
}

export function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}
