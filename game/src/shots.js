// Screenshot scenes for ?shot=1-bloom|2-plant|3-title|4-harvest. Each scene
// plays the real rules forward from a fresh world with a simple autopilot
// (plant empty plots, water dry soil, harvest what is ripe, end the day),
// so the frame is what a real game looks like and the same seed always
// gives the same frame.
import { CROP_ORDER } from './config.js';
import { reset, plantAt, waterAt, harvestAt, endDay, isMature, sellSurplus, deliverOrder } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';

// One day of honest gardening: plant what is empty, water what is dry,
// harvest what is ripe, sell the surplus, deliver the order if it is ready.
// With harvest off, crops are left to ripen for the camera.
function autopilotDay(state, harvest = true) {
  for (let i = 0; i < 12; i += 1) {
    const plot = state.plots[i];
    if (!plot.crop && !plot.weed) {
      const type = CROP_ORDER[(i + state.day) % CROP_ORDER.length];
      plantAt(state, i, type);
    }
  }
  for (let i = 0; i < 12; i += 1) {
    if (state.plots[i].moisture < 2) waterAt(state, i);
  }
  if (harvest) {
    for (let i = 0; i < 12; i += 1) {
      if (state.plots[i].crop && isMature(state.plots[i].crop)) harvestAt(state, i);
    }
  }
  deliverOrder(state);
  // Sell only when the seed purse runs low: a stocked basket is what
  // fills tomorrow's order, so surplus goes only when coins are needed.
  if (state.coins < 30) sellSurplus(state);
  endDay(state);
}

export function stageShot(name, world) {
  reset(world);
  let result;
  if (name === '3-title') {
    result = { screen: SCREEN_TITLE, best: 0 };
  } else if (name === '2-plant') {
    // Day 2, mid-morning: a few seeds in, the can in hand over a dry plot.
    autopilotDay(world);
    world.selected = 'water';
    world.cursor = { x: 430, y: 300, inside: true };
    result = { screen: SCREEN_PLAY, best: 0 };
  } else if (name === '4-harvest') {
    // Play the whole year out: the score screen is the harvest.
    for (let d = 0; d < 28; d += 1) {
      if (world.screen === SCREEN_OVER) break;
      autopilotDay(world);
    }
    if (world.screen !== SCREEN_OVER) {
      world.screen = SCREEN_OVER;
      world.overReason = 'year';
      world.score = world.coins + world.stars * 10 + world.stats.ordersDone * 5;
      world.best = Math.max(world.best, world.score);
    }
    result = { screen: SCREEN_OVER, best: world.score };
  } else {
    // 1-bloom (the cover): day 13, high summer, beds full of crops at every
    // stage, the can in hand, coins and harvest in the bank. The last three
    // days ripen without harvesting, so mature crops stand in the beds.
    for (let d = 0; d < 9; d += 1) autopilotDay(world);
    autopilotDay(world, false);
    autopilotDay(world, false);
    autopilotDay(world, false);
    world.selected = 'water';
    world.cursor = { x: 560, y: 250, inside: true };
    result = { screen: SCREEN_PLAY, best: 0 };
  }
  world.toasts = [];
  return result;
}
