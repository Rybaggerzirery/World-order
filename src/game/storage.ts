import {
  INITIAL_CITY_PLOTS,
  INITIAL_FARM_PLOTS,
  ITEM_BY_ID,
  MAX_ENERGY,
  MAX_ITEM_LEVEL,
} from './data';
import type { CatalogItem, PlayerState } from './types';

const STORAGE_KEY = 'wayfare_player_save_v1';

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultState(): PlayerState {
  return {
    avatar: {
      name: 'Traveler',
      gender: 'male',
      skinTone: '#E1B089',
      hairStyle: 'crop',
      hairColor: '#2B1F1A',
      eyeColor: '#222831',
      equippedCostumeId: 'costume_wanderer',
      equippedModId: 'mod_none',
      equippedToolId: 'tool_satchel',
    },
    energy: MAX_ENERGY,
    maxEnergy: MAX_ENERGY,
    lastEnergyTickAt: Date.now(),
    coins: 260,
    cash: 22,
    xp: 0,
    rank: 1,
    unlockedItemIds: ['costume_wanderer', 'mod_none', 'tool_satchel'],
    itemLevels: {
      costume_wanderer: 1,
      mod_none: 1,
      tool_satchel: 1,
    },
    unlockedPlaces: ['city'],
    completedPuzzleIds: [],
    puzzleBestTimes: {},
    puzzleCompletions: 0,
    cityPlots: INITIAL_CITY_PLOTS.map((p) => ({ ...p })),
    farmPlots: INITIAL_FARM_PLOTS.map((p) => ({ ...p })),
    defeatedFighterIds: [],
    arenaWins: 0,
    arenaLosses: 0,
    dailyStreak: 0,
    lastDailyClaimDate: null,
    adsWatchedToday: 0,
    lastAdDate: null,
    totalAdCashEarned: 0,
    totalSpentUsd: 0,
    soundEnabled: true,
    natureEnabled: true,
    voiceEnabled: true,
    natureVolume: 0.35,
  };
}

export function getAdsWatchedToday(state: PlayerState): number {
  return state.lastAdDate === getTodayKey() ? state.adsWatchedToday : 0;
}

export function loadPlayerState(): PlayerState {
  if (typeof window === 'undefined') return createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<PlayerState>;
    const defaults = createDefaultState();
    const places = Array.isArray(parsed.unlockedPlaces)
      ? Array.from(new Set(['city' as const, ...parsed.unlockedPlaces]))
      : ['city' as const];

    const unlockedItems = Array.isArray(parsed.unlockedItemIds)
      ? Array.from(new Set([...defaults.unlockedItemIds, ...parsed.unlockedItemIds]))
      : defaults.unlockedItemIds;

    const itemLevels: Record<string, number> = { ...(parsed.itemLevels ?? {}) };
    for (const id of unlockedItems) {
      if (!itemLevels[id] || itemLevels[id] < 1) itemLevels[id] = 1;
    }

    const today = getTodayKey();
    const adsToday = parsed.lastAdDate === today ? (parsed.adsWatchedToday ?? 0) : 0;

    return {
      ...defaults,
      ...parsed,
      avatar: { ...defaults.avatar, ...(parsed.avatar ?? {}) },
      cityPlots:
        Array.isArray(parsed.cityPlots) && parsed.cityPlots.length > 0
          ? parsed.cityPlots
          : defaults.cityPlots,
      farmPlots:
        Array.isArray(parsed.farmPlots) && parsed.farmPlots.length > 0
          ? parsed.farmPlots
          : defaults.farmPlots,
      unlockedItemIds: unlockedItems,
      itemLevels,
      unlockedPlaces: places,
      completedPuzzleIds: Array.isArray(parsed.completedPuzzleIds) ? parsed.completedPuzzleIds : [],
      defeatedFighterIds: Array.isArray(parsed.defeatedFighterIds) ? parsed.defeatedFighterIds : [],
      adsWatchedToday: adsToday,
      lastAdDate: parsed.lastAdDate ?? null,
      totalAdCashEarned: parsed.totalAdCashEarned ?? 0,
    };
  } catch {
    return createDefaultState();
  }
}

export function savePlayerState(state: PlayerState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function getXpForRank(rank: number): number {
  return 100 + (rank - 1) * 85;
}

export function computeRankFromXp(xp: number): {
  rank: number;
  currentLevelXp: number;
  nextLevelXp: number;
} {
  let rank = 1;
  let remaining = Math.max(0, Math.floor(xp));
  while (remaining >= getXpForRank(rank)) {
    remaining -= getXpForRank(rank);
    rank += 1;
  }
  return {
    rank,
    currentLevelXp: remaining,
    nextLevelXp: getXpForRank(rank),
  };
}

export function getItemLevel(state: PlayerState, itemId: string): number {
  const lvl = state.itemLevels[itemId] ?? 1;
  return Math.max(1, Math.min(MAX_ITEM_LEVEL, lvl));
}

export function getScaledItemStats(item: CatalogItem | undefined, level: number) {
  if (!item) return { attack: 0, defense: 0, incomePct: 0, formName: 'Base' };
  const clamped = Math.max(1, Math.min(MAX_ITEM_LEVEL, level));
  // Steep power scaling peaking at Lv.5 Humanoid Cyborg Swordsman form
  const mult = clamped === 5 ? 3.8 : 1 + (clamped - 1) * 0.62;
  const flatBonus = clamped === 5 ? 14 : clamped > 1 ? (clamped - 1) * 2 : 0;
  return {
    attack: Math.round(item.attackBonus * mult) + flatBonus,
    defense: Math.round(item.defenseBonus * mult) + Math.round(flatBonus * 0.75),
    incomePct: Math.round(item.incomeBonusPct * mult) + (clamped === 5 ? 20 : (clamped - 1) * 4),
    formName: item.formNames[clamped - 1] ?? item.formNames[0],
  };
}

export function getUpgradeCost(
  item: CatalogItem,
  currentLevel: number
): { coinCost: number; cashCost: number } {
  const baseCoins = Math.max(110, Math.round(item.coinPrice * 0.52));
  const baseCash = Math.max(4, Math.round(item.cashPrice * 0.42));
  const scale =
    currentLevel === 1
      ? 1
      : currentLevel === 2
      ? 1.7
      : currentLevel === 3
      ? 2.6
      : 3.9;
  return {
    coinCost: Math.round(baseCoins * scale),
    cashCost: currentLevel === 1 ? Math.max(2, Math.round(baseCash * 0.65)) : Math.round(baseCash * scale),
  };
}

export function getPlayerStats(state: PlayerState) {
  const costume = ITEM_BY_ID[state.avatar.equippedCostumeId];
  const mod = ITEM_BY_ID[state.avatar.equippedModId];
  const tool = ITEM_BY_ID[state.avatar.equippedToolId];

  const costumeLevel = getItemLevel(state, state.avatar.equippedCostumeId);
  const modLevel = getItemLevel(state, state.avatar.equippedModId);
  const toolLevel = getItemLevel(state, state.avatar.equippedToolId);

  const cStats = getScaledItemStats(costume, costumeLevel);
  const mStats = getScaledItemStats(mod, modLevel);
  const tStats = getScaledItemStats(tool, toolLevel);

  const rankAttack = (state.rank - 1) * 4;
  const rankDefense = (state.rank - 1) * 3;
  const attack = 12 + rankAttack + cStats.attack + mStats.attack + tStats.attack;
  const defense = 6 + rankDefense + cStats.defense + mStats.defense + tStats.defense;
  const maxHp = 95 + (state.rank - 1) * 16 + cStats.defense * 2 + mStats.defense;
  const gearIncomePct = cStats.incomePct + mStats.incomePct + tStats.incomePct;
  const rankIncomePct = (state.rank - 1) * 15;
  const rewardMultiplier = Number((1 + (rankIncomePct + gearIncomePct) / 100).toFixed(2));

  return {
    attack,
    defense,
    maxHp,
    gearIncomePct,
    rankIncomePct,
    rewardMultiplier,
    costume,
    mod,
    tool,
    costumeLevel,
    modLevel,
    toolLevel,
    costumeForm: cStats.formName,
    modForm: mStats.formName,
    toolForm: tStats.formName,
  };
}

export function canClaimDailyBonus(state: PlayerState): boolean {
  return state.lastDailyClaimDate !== getTodayKey();
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}
