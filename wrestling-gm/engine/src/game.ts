// לולאת המשחק: פתיחת משחק, הרצת שבוע, וסוף עונה.
import { aiPlanShow, pleWeeks } from './ai.ts';
import { CONFIG } from './config.ts';
import { runDraft } from './draft.ts';
import { rateMatch, rateShow } from './rating.ts';
import { Rng } from './rng.ts';
import { LOGISTICS_CATEGORIES } from './types.ts';
import type { Brand, Content, GameState, LogisticsCategory, MatchResult, Settings, ShowPlan, ShowResult, Title, Wrestler } from './types.ts';

export function newGame(settings: Settings, content: Content, opts: { draft?: boolean } = {}): { state: GameState; rng: Rng } {
  const rng = new Rng(settings.seed);
  const wrestlers: Record<string, Wrestler> = {};
  for (const d of content.roster) {
    wrestlers[d.id] = { ...d, maxStamina: d.stamina, brand: null, injuredWeeks: 0, weeksSinceBooked: 0, wins: 0, losses: 0 };
  }
  const brands: Brand[] = settings.brands.map((b) => ({
    ...b,
    cash: settings.budget,
    fans: CONFIG.economy.startFans,
    assets: 0,
    logistics: { arena: 0, crew: 0, effects: 0, advertising: 0 },
    roster: [],
    titles: [],
    rivalries: [],
    showRatings: [],
    trophies: 0,
  }));
  const state: GameState = { settings, week: 1, season: 1, wrestlers, brands, history: [] };
  if (opts.draft !== false) {
    runDraft(state, rng, 'snake');
    setupTitles(state);
  }
  return { state, rng };
}

/** אחרי הדראפט: תארים לכל מותג */
export function setupTitles(state: GameState): void {
  for (const b of state.brands) assignTitles(b, state);
}

/** תארים התחלתיים: עולמי ומשני לגברים ולנשים, למחזיקים החזקים ברוסטר */
function assignTitles(brand: Brand, state: GameState): void {
  const roster = brand.roster.map((id) => state.wrestlers[id]).sort((a, b) => b.popularity + b.ringLevel - (a.popularity + a.ringLevel));
  const make = (kind: Title['kind'], gender: 'M' | 'F', rank: number): Title => {
    const holder = roster.filter((w) => w.gender === gender)[rank];
    if (holder) holder.popularity = Math.min(CONFIG.popularity.max, holder.popularity + CONFIG.popularity.championBonus);
    const label = kind === 'world' ? 'World' : 'Secondary';
    return { id: `${brand.id}-${kind}-${gender}`, name: `${brand.name} ${gender === 'F' ? "Women's " : ''}${label} Championship`, gender, kind, holder: holder?.id ?? null, weeksHeld: 0 };
  };
  brand.titles = [make('world', 'M', 0), make('secondary', 'M', 2), make('world', 'F', 0), make('secondary', 'F', 2)];
}

function rivalryLevel(brand: Brand, a: string, b: string): number {
  return brand.rivalries.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a))?.level ?? 0;
}

function bumpRivalry(brand: Brand, a: string, b: string, rng: Rng, ends: boolean): void {
  let r = brand.rivalries.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  if (!r) {
    r = { a, b, level: 1 };
    brand.rivalries.push(r);
    return;
  }
  if (r.level < CONFIG.rivalry.maxLevel && rng.chance(CONFIG.rivalry.levelUpChance)) r.level++;
  if (ends) brand.rivalries.splice(brand.rivalries.indexOf(r), 1);
}

/** מריץ תוכנית של מותג אחד */
export function runShow(brand: Brand, plan: ShowPlan, state: GameState, content: Content, rng: Rng): ShowResult {
  const isPle = pleWeeks(state).includes(state.week);
  const pleIdx = pleWeeks(state).indexOf(state.week);
  const startingCash = brand.cash;
  // נכס אחד בכל שבוע (מאומת), ואז קניות לוגיסטיקה
  brand.assets += 1;
  let investments = 0;
  for (const cat of plan.purchases ?? []) {
    const next = nextLogistics(brand, content, cat);
    if (next && brand.assets >= next.assets && brand.cash - investments >= next.cost) {
      brand.assets -= next.assets;
      investments += next.cost;
      brand.logistics[cat]++;
    }
  }
  const pb = PLE_BOOST;
  const pleBoost = isPle && !!plan.pleBoost && brand.assets >= pb.assets && brand.cash - investments >= pb.cost;
  if (pleBoost) { brand.assets -= pb.assets; investments += pb.cost; }
  const venue = content.venues[brand.logistics.arena] ?? content.venues[0];
  let costs = 0;
  let promoFans = 0;
  const results: MatchResult[] = [];
  const injuries: string[] = [];
  const booked = new Set<string>();

  for (const m of plan.matches) {
    const stip = content.stipulations.find((s) => s.name === m.stipulation) ?? content.stipulations[0];
    costs += (stip.costTier - 1) * CONFIG.economy.stipCostPerTier;
    const sides = m.sides.map((ids) => ids.map((id) => state.wrestlers[id]));
    const flat = sides.flat();
    const level = flat.length === 2 ? rivalryLevel(brand, flat[0].id, flat[1].id) : 0;
    const stars = rateMatch({ sides, stip, rivalryLevel: level, isTitle: !!m.titleId, rng });
    // מנצח: לפי כוח הצד ועוד מזל
    const power = sides.map((s) => s.reduce((t, w) => t + w.popularity + w.ringLevel * 2 + w.stamina / 5, 0) / s.length + rng.range(0, 40));
    const winnerSide = power.indexOf(Math.max(...power));
    const winners = m.sides[winnerSide];
    const finisher = state.wrestlers[winners[0]].finisher;
    let newChampion: string | null = null;
    if (m.titleId) {
      const title = brand.titles.find((t) => t.id === m.titleId);
      if (title && title.holder && !winners.includes(title.holder)) {
        state.wrestlers[title.holder].popularity -= CONFIG.popularity.championBonus;
        title.holder = winners[0];
        title.weeksHeld = 0;
        state.wrestlers[winners[0]].popularity = Math.min(CONFIG.popularity.max, state.wrestlers[winners[0]].popularity + CONFIG.popularity.championBonus);
        newChampion = winners[0];
      }
    }
    // השפעות על המתאבקים
    const staminaCost = (CONFIG.stamina.cost[stip.stamina] ?? 10) + (m.titleId ? CONFIG.stamina.titleExtra : 0);
    sides.forEach((side, i) => {
      for (const w of side) {
        booked.add(w.id);
        w.stamina = Math.max(0, w.stamina - staminaCost);
        if (i === winnerSide) {
          w.wins++;
          w.popularity = Math.min(CONFIG.popularity.max, w.popularity + CONFIG.popularity.winBase + CONFIG.popularity.winPerStar * Math.max(0, stars - 2.5));
          w.morale = Math.min(100, w.morale + CONFIG.morale.winGain);
        } else {
          w.losses++;
          if (stars < CONFIG.popularity.badLossBelowStars) w.popularity = Math.max(1, w.popularity - CONFIG.popularity.badLoss);
          w.morale = Math.max(0, w.morale - CONFIG.morale.lossDrop);
        }
        if (m.slot === 'main') w.morale = Math.min(100, w.morale + CONFIG.morale.mainEventGain);
        // פציעה: מתחת ל-40 סיבולת (מאומת), סיכוי עולה ככל שהיא נמוכה
        if (w.stamina < CONFIG.stamina.injuryBelow && rng.chance(((CONFIG.stamina.injuryBelow - w.stamina) / CONFIG.stamina.injuryBelow) * CONFIG.stamina.injuryMaxChance)) {
          w.injuredWeeks = rng.int(...(state.settings.seasonWeeks === 50 ? CONFIG.stamina.injuryWeeks50 : CONFIG.stamina.injuryWeeks));
          injuries.push(w.id);
        }
      }
    });
    if (flat.length === 2) bumpRivalry(brand, flat[0].id, flat[1].id, rng, stip.rivalry === 'מסיים יריבות');
    results.push({ match: m, stars, winnerSide, winners, finisher, newChampion });
  }

  // פרומואים
  for (const p of plan.promos) {
    costs += CONFIG.economy.promoCost[p.kind] ?? 0;
    for (const id of p.wrestlers) {
      const w = state.wrestlers[id];
      booked.add(id);
      w.stamina = Math.min(w.maxStamina, w.stamina + CONFIG.stamina.promoRecovery);
      if (p.kind !== 'Training') promoFans += Math.round(((w.mic - 2.5) * CONFIG.economy.promoFansPerMic) / 500) * 500;
      if (p.kind === 'Self-Promo') w.popularity = Math.max(1, Math.min(CONFIG.popularity.max, w.popularity + (w.mic - 2.5) * 1.2));
      if (p.kind === 'Training') w.ringLevel = Math.min(30, w.ringLevel + CONFIG.economy.trainingXp * 0.25);
    }
  }

  // ---- דוח סוף השבוע, באותם סעיפים כמו במקור ----
  const E = CONFIG.economy;
  const opener = results.find((r) => r.match.slot === 'opener')?.stars ?? 0;
  const main = results.find((r) => r.match.slot === 'main')?.stars ?? 0;
  const mids = results.filter((r) => r.match.slot === 'midcard').map((r) => r.stars);
  const rating = rateShow(opener, mids, main, 0);
  // צפייה
  const showQualityPct = LOGISTICS_CATEGORIES.reduce((s, c) => s + logisticsTier(content, c, brand.logistics[c]).quality, 0) + (pleBoost ? pb.quality : 0);
  const showQuality = Math.min(E.showQualityMax, Math.round((E.showQualityMax * showQualityPct) / 100));
  const matchCardQuality = matchCardScore(opener, mids, main);
  const cardLevels = results.flatMap((r) => r.match.sides.flat()).map((id) => state.wrestlers[id].ringLevel);
  const superstarBonus = Math.round((cardLevels.reduce((a, b) => a + b, 0) / Math.max(1, cardLevels.length)) * E.superstarPerLevel);
  const showBonus = isPle ? E.pleShowBonus : 0;
  const ratingsScore = showQuality + matchCardQuality + superstarBonus + showBonus;
  const goHome = pleWeeks(state).includes(state.week + 1);
  const mult = isPle ? E.pleFansMult : goHome ? E.goHomeFansMult : 1;
  const baseFans = Math.max(0, Math.round((E.fansPerPoint * (ratingsScore - E.fansBaseline) * mult) / 500) * 500);
  const logisticFans = LOGISTICS_CATEGORIES.reduce((s, c) => s + logisticsTier(content, c, brand.logistics[c]).fanBonus, 0) + (pleBoost ? 500 : 0);
  const newFans = baseFans + promoFans + logisticFans;
  const lastWeekFans = brand.fans;
  const totalFans = Math.max(1000, Math.round((lastWeekFans + newFans) * E.retention));
  // הכנסות
  const showCost = Math.round(costs * (1 - logisticsTier(content, 'crew', brand.logistics.crew).costComp / 100));
  const arenaCrowd = venue.capacity + (pleBoost ? pb.capacity : 0);
  const ticketPrice = venue.ticket + (pleBoost ? pb.ticket : 0);
  const ticketSales = Math.round(arenaCrowd * ticketPrice);
  const adRate = adRateFor(totalFans);
  const adRevenue = Math.round(totalFans * adRate);
  const grossRevenue = E.networkPayout + ticketSales + adRevenue;
  const profit = grossRevenue - showCost;
  brand.cash += profit - investments;
  brand.fans = totalFans;
  brand.showRatings.push(rating);
  const report = {
    showQualityPct, showQuality, matchCardQuality, superstarBonus, showBonus, ratingsScore,
    promoFans, logisticFans, pleFans: 0, newFans, lastWeekFans, retention: E.retention, totalFans,
    startingCash, showCost, networkPayout: E.networkPayout, arenaCrowd, ticketPrice, ticketSales, adRate, adRevenue, grossRevenue, profit, investments,
  };
  const attendance = arenaCrowd, revenue = grossRevenue, fansGained = totalFans - lastWeekFans;

  // מנוחה ומורל למי שלא הופיע
  for (const id of brand.roster) {
    const w = state.wrestlers[id];
    if (w.injuredWeeks > 0 && !injuries.includes(id)) w.injuredWeeks--;
    if (!booked.has(id)) {
      w.stamina = Math.min(w.maxStamina, w.stamina + CONFIG.stamina.restRecovery);
      w.weeksSinceBooked++;
      if (w.weeksSinceBooked > CONFIG.morale.idleWeeksBeforeDrop) w.morale = Math.max(0, w.morale - CONFIG.morale.idleDrop);
    } else {
      w.weeksSinceBooked = 0;
    }
  }
  for (const t of brand.titles) if (t.holder) t.weeksHeld++;

  return {
    brand: brand.id, week: state.week, isPle, pleName: isPle ? CONFIG.pleNames[pleIdx] ?? null : null,
    matches: results, rating, attendance, revenue, costs: showCost, fansGained, injuries, report,
  };
}

const PLE_BOOST = { cost: 50000, assets: 1, capacity: 5000, ticket: 2, quality: 5 }; // מאומת (S1 41:55)

/** השכבה בתחום מסוים (0 = שכבה 1) */
export function logisticsTier(content: Content, cat: LogisticsCategory, idx: number): { assets: number; cost: number; quality: number; costComp: number; fanBonus: number; name: string; nameHe?: string } {
  if (cat === 'arena') {
    const v = content.venues[idx] ?? content.venues[0];
    return { assets: v.assets, cost: v.cost, quality: v.quality, costComp: 0, fanBonus: 0, name: v.tier, nameHe: v.tierHe };
  }
  const t = content.logistics[cat]?.[idx];
  return t ?? { assets: 0, cost: 0, quality: 5, costComp: 0, fanBonus: 0, name: cat };
}

/** השכבה הבאה לקנייה בתחום, או null אם כבר בשיא */
export function nextLogistics(brand: Brand, content: Content, cat: LogisticsCategory) {
  const max = cat === 'arena' ? content.venues.length : content.logistics[cat]?.length ?? 1;
  return brand.logistics[cat] + 1 < max ? logisticsTier(content, cat, brand.logistics[cat] + 1) : null;
}

/** תעריף הפרסום בטלוויזיה: 0.035 במיליון מעריצים, יורד מעט ככל שיש יותר */
export function adRateFor(fans: number): number {
  const E = CONFIG.economy;
  return Math.round(E.adRateBase * Math.min(1, Math.pow(1_000_000 / Math.max(1, fans), E.adRateDecay)) * 10000) / 10000;
}

/** איכות כרטיס הקרבות (מתוך 120): פותח וראשי שוקלים הכי הרבה, ועונש על שבירת עקומת הדרמה. מודל שמותאם לדוחות */
export function matchCardScore(opener: number, mids: number[], main: number): number {
  const mid = mids.length ? mids.reduce((a, b) => a + b, 0) / mids.length : (opener + main) / 2;
  let score = (0.25 * opener + 0.35 * main + 0.4 * mid) / 5;
  if (mids.some((m) => m > opener)) score *= 0.95; // פתיחה חלשה
  if (mids.some((m) => m > main) || opener > main) score *= 0.9; // סיום חלש
  return Math.round(CONFIG.economy.matchCardMax * score);
}

/** שבוע אחד לכל המותגים. plans: תוכניות של שחקנים אנושיים; למחשב המנוע מתכנן לבד */
export function advanceWeek(state: GameState, content: Content, rng: Rng, plans: Record<string, ShowPlan> = {}): ShowResult[] {
  const results = state.brands.map((b) => {
    const plan = plans[b.id] ?? aiPlanShow(b, state, content, rng);
    return runShow(b, plan, state, content, rng);
  });
  // ניצחון באירוע שיא: 5,000 מעריצים (מאומת). כאן למותג עם ציון הרייטינג הגבוה ביותר, כי אין עדיין קרבות בין מותגים
  if (results[0]?.isPle) {
    const best = [...results].sort((a, b) => b.report.ratingsScore - a.report.ratingsScore)[0];
    const brand = state.brands.find((b) => b.id === best.brand)!;
    const gain = Math.round(CONFIG.economy.pleWinFans * CONFIG.economy.retention);
    brand.fans += gain;
    best.report.pleFans = CONFIG.economy.pleWinFans;
    best.report.newFans += CONFIG.economy.pleWinFans;
    best.report.totalFans = brand.fans;
    best.fansGained += gain;
  }
  state.history.push(...results);
  if (state.settings.seasonWeeks === 50 && state.week === CONFIG.midSeason.week) midSeasonBoost(state);
  state.week++;
  return results;
}

/** אמצע עונה (מאומת, 2K26): כל מותג מחזק עד 6 מתאבקים. המחשב בוחר את העייפים ביותר */
export function midSeasonBoost(state: GameState, picks: Record<string, string[]> = {}): void {
  const { count, stamina, morale } = CONFIG.midSeason;
  for (const b of state.brands) {
    const ids = (picks[b.id] ?? [...b.roster].sort((x, y) => {
      const a = state.wrestlers[x], c = state.wrestlers[y];
      return a.stamina + a.morale - (c.stamina + c.morale);
    })).slice(0, count);
    for (const id of ids) {
      const w = state.wrestlers[id];
      w.stamina = Math.min(w.maxStamina, w.stamina + stamina);
      w.morale = Math.min(100, w.morale + morale);
    }
  }
}

/** סוף עונה: דירוג לפי מעריצים, וגביע למקום הראשון */
export function endSeason(state: GameState): Brand[] {
  const standings = [...state.brands].sort((a, b) => b.fans - a.fans);
  standings[0].trophies++;
  return standings;
}

export function isSeasonOver(state: GameState): boolean {
  return state.week > state.settings.seasonWeeks;
}
