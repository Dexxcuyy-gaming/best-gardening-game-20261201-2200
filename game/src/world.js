// Sunpatch Garden — the garden itself: plots, days, seasons, orders, coins.
// Pure rules: no drawing, no sound, no DOM. Every function takes the state
// and returns what happened, so the game, the autopilot and the tests all
// play through the same code.
import { CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON, YEAR_DAYS, START_COINS, START_SEEDS, MAX_STARS } from './config.js';
import { makeRng, pick, roll } from './random.js';

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// A crop's growth step for one watered day in this season.
export function growthStep(type, seasonId) {
  const c = CROPS[type];
  if (c.fav === seasonId) return 2;
  if (c.hate === seasonId) return 0.5;
  return 1;
}

export function sellPrice(type, seasonId) {
  const c = CROPS[type];
  return c.fav === seasonId ? Math.ceil(c.sell * 1.5) : c.sell;
}

export function stageOf(crop) {
  const c = CROPS[crop.type];
  if (crop.progress >= c.days) return 4;
  return Math.min(3, Math.floor((crop.progress / c.days) * 4));
}

export function isMature(crop) {
  return crop !== null && crop.progress >= CROPS[crop.type].days;
}

export function newWorld(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    stars: MAX_STARS,
    seeds: {},
    harvest: {},
    plots: [],
    order: null,
    screen: 'title',
    overReason: null,
    score: 0,
    best: 0,
    muted: false,
    paused: false,
    selected: 'seed:radish',
    cursor: { x: -1, y: -1, inside: false },
    particles: [],
    toasts: [],
    stats: { planted: 0, watered: 0, harvested: 0, ordersDone: 0, ordersMissed: 0, weedsPulled: 0, pestsShooed: 0 },
  };
  for (const t of CROP_ORDER) {
    state.seeds[t] = START_SEEDS;
    state.harvest[t] = 0;
  }
  // Yesterday's basket: the first order is always fillable.
  state.harvest.radish = 2;
  state.harvest.carrot = 2;
  for (let i = 0; i < 12; i += 1) {
    state.plots.push({ crop: null, moisture: 0, weed: false, pest: false, dryDays: 0 });
  }
  state.order = makeOrder(state);
  return state;
}

export function reset(state) {
  const fresh = newWorld(state.seed);
  fresh.best = state.best;
  fresh.muted = state.muted;
  Object.assign(state, fresh);
  state.rng = makeRng(state.seed);
}

function makeOrder(state) {
  // Early orders ask only for fast crops, so day one is always winnable;
  // the full menu opens once the garden has had time to grow.
  const pool = state.day <= 2 ? ['radish', 'carrot'] : state.day <= 5 ? ['radish', 'carrot', 'tomato'] : CROP_ORDER;
  const first = pick(state.rng, pool);
  let second = pick(state.rng, pool);
  if (second === first) second = pool[(pool.indexOf(first) + 1) % pool.length];
  const items = [
    { type: first, qty: 1 },
    { type: second, qty: 1 },
  ];
  const season = seasonOf(state.day).id;
  const reward = items.reduce((s, it) => s + sellPrice(it.type, season) * it.qty, 0) + 8;
  // An order lives two days: issued today, due tomorrow.
  return { items, reward, done: false, issued: state.day, due: state.day + 1 };
}

export function toast(state, text) {
  state.toasts.push({ text, t: 0 });
  if (state.toasts.length > 2) state.toasts.shift();
}

export function plantAt(state, index, type) {
  const plot = state.plots[index];
  if (plot.crop) return 'taken';
  if (plot.weed) return 'weed';
  const c = CROPS[type];
  if (state.seeds[type] <= 0) {
    if (state.coins < c.cost) return 'broke';
    state.coins -= c.cost;
    toast(state, `Bought a ${c.name} seed for ${c.cost} coins`);
  } else {
    state.seeds[type] -= 1;
  }
  plot.crop = { type, progress: 0, wilted: false };
  plot.dryDays = 0;
  state.stats.planted += 1;
  return 'ok';
}

export function waterAt(state, index) {
  const plot = state.plots[index];
  if (plot.weed) return 'weed';
  plot.moisture = Math.min(3, plot.moisture + 2);
  plot.dryDays = 0;
  if (plot.crop) plot.crop.wilted = false;
  state.stats.watered += 1;
  return 'ok';
}

export function shovelAt(state, index) {
  const plot = state.plots[index];
  if (plot.weed) {
    plot.weed = false;
    state.stats.weedsPulled += 1;
    return 'weed';
  }
  if (plot.crop && (plot.crop.wilted || plot.crop.dead)) {
    plot.crop = null;
    return 'cleared';
  }
  return 'nothing';
}

export function harvestAt(state, index) {
  const plot = state.plots[index];
  if (!plot.crop) return 'empty';
  if (!isMature(plot.crop)) return 'growing';
  const type = plot.crop.type;
  state.harvest[type] += 1;
  plot.crop = null;
  plot.moisture = Math.max(0, plot.moisture - 1);
  state.stats.harvested += 1;
  return 'ok';
}

export function shooPestAt(state, index) {
  const plot = state.plots[index];
  if (!plot.pest) return 'none';
  plot.pest = false;
  state.stats.pestsShooed += 1;
  return 'ok';
}

export function deliverOrder(state) {
  const order = state.order;
  if (!order || order.done) return 'none';
  for (const it of order.items) {
    if (state.harvest[it.type] < it.qty) return 'short';
  }
  for (const it of order.items) state.harvest[it.type] -= it.qty;
  state.coins += order.reward;
  state.stars = Math.min(MAX_STARS, state.stars + 1);
  state.stats.ordersDone += 1;
  order.done = true;
  toast(state, `Order delivered! +${order.reward} coins, +1 star`);
  return 'ok';
}

export function sellHarvest(state) {
  const season = seasonOf(state.day).id;
  let total = 0;
  let count = 0;
  for (const t of CROP_ORDER) {
    total += state.harvest[t] * sellPrice(t, season);
    count += state.harvest[t];
    state.harvest[t] = 0;
  }
  if (count === 0) return 0;
  state.coins += total;
  toast(state, `Sold ${count} crops for ${total} coins`);
  return total;
}

// Sell everything the market order does NOT need, so the basket never
// empties the crops an order is waiting for.
export function sellSurplus(state) {
  const season = seasonOf(state.day).id;
  const needed = {};
  for (const t of CROP_ORDER) needed[t] = 0;
  if (state.order && !state.order.done) {
    for (const it of state.order.items) needed[it.type] += it.qty;
  }
  let total = 0;
  let count = 0;
  for (const t of CROP_ORDER) {
    const surplus = Math.max(0, state.harvest[t] - needed[t]);
    total += surplus * sellPrice(t, season);
    count += surplus;
    state.harvest[t] -= surplus;
  }
  if (count === 0) return 0;
  state.coins += total;
  return total;
}

export function finalScore(state) {
  const season = seasonOf(Math.min(state.day, YEAR_DAYS)).id;
  let harvestValue = 0;
  for (const t of CROP_ORDER) harvestValue += state.harvest[t] * sellPrice(t, season);
  return state.coins + harvestValue + state.stars * 10 + state.stats.ordersDone * 5;
}

// One day passes: crops grow on watered soil, soil dries, weeds and pests
// arrive, the unfilled order costs a star. Returns a list of event words.
export function endDay(state) {
  const events = [];
  const season = seasonOf(state.day);
  for (const plot of state.plots) {
    if (plot.crop) {
      if (plot.weed) {
        plot.moisture = 0;
        events.push('weed');
      } else if (plot.moisture > 0) {
        plot.crop.progress += growthStep(plot.crop.type, season.id);
        plot.dryDays = 0;
        if (plot.crop.wilted) plot.crop.wilted = false;
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= 2) {
          plot.crop.progress = Math.max(0, plot.crop.progress - 1);
          plot.crop.wilted = true;
          plot.dryDays = 1;
          events.push('wilt');
          if (plot.crop.progress <= 0 && plot.crop.wilted) {
            plot.crop = null;
            events.push('died');
          }
        }
      }
      if (plot.pest && plot.crop) {
        plot.crop.progress = Math.max(0, plot.crop.progress - 1);
        events.push('pest');
      }
    }
    plot.moisture = Math.max(0, plot.moisture - (season.id === 'summer' ? 2 : 1));
  }
  // Weeds: 0-2 new ones on random plots.
  const weedCount = Math.floor(state.rng() * 3);
  for (let i = 0; i < weedCount; i += 1) {
    const plot = pick(state.rng, state.plots);
    if (!plot.weed) {
      plot.weed = true;
      events.push('weed');
    }
  }
  // Pests: one aphid on a random grown crop.
  if (roll(state.rng, 0.35)) {
    const grown = state.plots.filter((p) => p.crop && stageOf(p.crop) >= 2);
    if (grown.length > 0) {
      pick(state.rng, grown).pest = true;
      events.push('pest');
    }
  }
  // The order lives two days: issued today, due tomorrow. Fill it or lose
  // a star when its due day passes — but the market is patient while the
  // garden is new: no penalty for an order issued on days 1 or 2.
  if (state.order && !state.order.done && state.day >= state.order.due) {
    if (state.order.issued > 2) {
      state.stars -= 1;
      state.stats.ordersMissed += 1;
      events.push('missed');
      toast(state, 'Order missed — lost a star');
    } else {
      events.push('missed');
      toast(state, 'Order missed — no penalty yet, the market waits');
    }
  }
  state.day += 1;
  if (state.day > YEAR_DAYS) {
    state.screen = 'over';
    state.overReason = 'year';
    state.score = finalScore(state);
    state.best = Math.max(state.best, state.score);
    return events;
  }
  if (!state.order || state.order.done || state.day > state.order.due) {
    state.order = makeOrder(state);
  }
  if (state.stars <= 0) {
    state.screen = 'over';
    state.overReason = 'closed';
    state.score = finalScore(state);
    state.best = Math.max(state.best, state.score);
  }
  return events;
}
