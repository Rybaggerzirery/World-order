export type Gender = 'male' | 'female';

export type NavTab = 'hub' | 'puzzles' | 'world' | 'arena' | 'store';
export type WorldPlace = 'city' | 'farm' | 'arena';

export type ItemCategory = 'costume' | 'modification' | 'tool';
export type ItemRarity = 'Starter' | 'Common' | 'Rare' | 'Master';

export type StyleTheme =
  | 'classic'
  | 'modern'
  | 'postmortem'
  | 'gypsy_mummy'
  | 'human_mod'
  | 'celestial_fiend'
  | 'beast_spirit'
  | 'undead_cyber';

export interface CatalogItem {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: ItemRarity;
  theme: StyleTheme;
  genderFit: 'unisex' | 'male' | 'female';
  description: string;
  coinPrice: number;
  cashPrice: number;
  unlockHint: string;
  attackBonus: number;
  defenseBonus: number;
  incomeBonusPct: number;
  styleTag: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  formNames: [string, string, string, string, string];
}

export interface AvatarConfig {
  name: string;
  gender: Gender;
  skinTone: string;
  hairStyle: string;
  hairColor: string;
  eyeColor: string;
  equippedCostumeId: string;
  equippedModId: string;
  equippedToolId: string;
}

export interface PuzzleLevel {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  image: string;
  cols: number;
  rows: number;
  difficulty: 'Beginner' | 'Classic' | 'Skilled' | 'Artisan' | 'Master' | 'Grandmaster';
  energyCost: number;
  baseCoins: number;
  baseCash: number;
  baseXp: number;
  rewardItemId: string;
  recommendedRank: number;
}

export interface CityPlot {
  id: string;
  name: string;
  xPct: number;
  yPct: number;
  level: number; // 0 = empty, 1 = foundation, 2 = townhouse, 3 = villa, 4 = landmark estate
  lastCollectedAt: number;
}

export interface CropDef {
  id: string;
  name: string;
  seedCostCoins: number;
  growSeconds: number;
  sellCoins: number;
  sellCash: number;
  xpReward: number;
  color: string;
  leafColor: string;
}

export interface FarmPlot {
  id: string;
  index: number;
  tilled: boolean;
  cropId: string | null;
  plantedAt: number | null;
  watered: boolean;
}

export interface ArenaFighter {
  id: string;
  name: string;
  title: string;
  gender: Gender;
  style: string;
  rankPosition: number;
  maxHp: number;
  attack: number;
  defense: number;
  coinPurse: number;
  cashPurse: number;
  xpReward: number;
  skinTone: string;
  hairColor: string;
  outfitColor: string;
  trimColor: string;
}

export interface CheckoutProduct {
  id: string;
  kind: 'energy' | 'pass' | 'bundle';
  title: string;
  subtitle: string;
  priceUsd: number;
  energyGrant?: number;
  coinsGrant?: number;
  cashGrant?: number;
  passZone?: WorldPlace;
  bonusLabel: string;
}

export interface DailyBonusDay {
  day: number;
  coins: number;
  cash: number;
  energy: number;
  xp: number;
  rewardItemId?: string;
  label: string;
}

export interface PlayerState {
  avatar: AvatarConfig;
  energy: number;
  maxEnergy: number;
  lastEnergyTickAt: number;
  coins: number;
  cash: number;
  xp: number;
  rank: number;
  unlockedItemIds: string[];
  itemLevels: Record<string, number>;
  unlockedPlaces: WorldPlace[];
  completedPuzzleIds: string[];
  puzzleBestTimes: Record<string, number>;
  puzzleCompletions: number;
  cityPlots: CityPlot[];
  farmPlots: FarmPlot[];
  defeatedFighterIds: string[];
  arenaWins: number;
  arenaLosses: number;
  dailyStreak: number;
  lastDailyClaimDate: string | null;
  adsWatchedToday: number;
  lastAdDate: string | null;
  totalAdCashEarned: number;
  totalSpentUsd: number;
  soundEnabled: boolean;
  natureEnabled: boolean;
  voiceEnabled: boolean;
  natureVolume: number;
}
