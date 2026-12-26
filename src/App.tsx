import { useEffect, useState } from 'react';
import { Gift, Mic, Plus, Volume2, VolumeX, Zap } from 'lucide-react';
import { narrateCue, natureAudio, sfx, type NatureScene } from './game/audio';
import {
  DAILY_AD_ALLOWANCE,
  DAILY_BONUS_DAYS,
  ENERGY_PER_PUZZLE,
  ITEM_BY_ID,
  MAX_ENERGY,
  MAX_ITEM_LEVEL,
  ONLINE_CHECKOUT_PRODUCTS,
  PUZZLE_LEVELS,
  type PlayStoreAdSlot,
} from './game/data';
import {
  canClaimDailyBonus,
  computeRankFromXp,
  getAdsWatchedToday,
  getItemLevel,
  getTodayKey,
  getUpgradeCost,
  loadPlayerState,
  savePlayerState,
} from './game/storage';
import type {
  ArenaFighter,
  AvatarConfig,
  CatalogItem,
  CheckoutProduct,
  NavTab,
  PlayerState,
  PuzzleLevel,
  WorldPlace,
} from './game/types';
import { AdBonusModal } from './components/AdBonusModal';
import { AudioStudioModal } from './components/AudioStudioModal';
import { AvatarCustomizerModal } from './components/AvatarCustomizerModal';
import { AvatarSvg } from './components/AvatarSvg';
import { BoxingArena } from './components/BoxingArena';
import { CheckoutModal } from './components/CheckoutModal';
import { CityFreeRoam } from './components/CityFreeRoam';
import { DailyBonusModal } from './components/DailyBonusModal';
import { EnergyModal } from './components/EnergyModal';
import { FarmWalkthrough } from './components/FarmWalkthrough';
import { HubView } from './components/HubView';
import { JigsawPuzzleView } from './components/JigsawPuzzle';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { StoreView } from './components/StoreView';

export default function App() {
  const [state, setState] = useState<PlayerState>(() => loadPlayerState());
  const [tab, setTab] = useState<NavTab>('hub');
  const [worldSubTab, setWorldSubTab] = useState<'city' | 'farm'>('city');
  const [activePuzzleId, setActivePuzzleId] = useState<string | null>(null);

  const [showCustomizer, setShowCustomizer] = useState(false);
  const [showDailyBonus, setShowDailyBonus] = useState(false);
  const [showAdModal, setShowAdModal] = useState(false);
  const [showAudioStudio, setShowAudioStudio] = useState(false);
  const [energyModalReason, setEnergyModalReason] = useState<string | null>(null);
  const [showEnergyModal, setShowEnergyModal] = useState(false);
  const [checkoutProduct, setCheckoutProduct] = useState<CheckoutProduct | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const activeNatureScene: NatureScene =
    tab === 'puzzles'
      ? 'puzzle'
      : tab === 'arena'
      ? 'arena'
      : tab === 'world'
      ? worldSubTab
      : 'coastal';

  useEffect(() => {
    savePlayerState(state);
  }, [state]);

  useEffect(() => {
    natureAudio.update(activeNatureScene, state.natureEnabled, state.natureVolume);
  }, [activeNatureScene, state.natureEnabled, state.natureVolume]);

  useEffect(() => {
    return () => {
      natureAudio.dispose();
    };
  }, []);

  const narrateForTab = (nextTab: NavTab, subTab: 'city' | 'farm' = worldSubTab) => {
    if (nextTab === 'arena') {
      narrateCue('arena_enter', state.voiceEnabled);
    } else if (nextTab === 'world') {
      narrateCue(subTab === 'farm' ? 'farm_enter' : 'city_enter', state.voiceEnabled);
    }
  };

  const narratePuzzleEntry = (levelId: string | null) => {
    if (!levelId) return;
    const lvl = PUZZLE_LEVELS.find((l) => l.id === levelId);
    if (!lvl) return;
    narrateCue(
      'puzzle_enter',
      state.voiceEnabled,
      `Level ${lvl.number}: ${lvl.title}. Drag or click each piece onto its matching outline to earn coins, cash, and gear.`
    );
  };

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3000);
  };

  const applyXpGain = (current: PlayerState, xpDelta: number): { xp: number; rank: number; rankedUp: boolean } => {
    const nextXp = current.xp + xpDelta;
    const { rank: nextRank } = computeRankFromXp(nextXp);
    const rankedUp = nextRank > current.rank;
    return { xp: nextXp, rank: nextRank, rankedUp };
  };

  const handleUpdateAvatar = (patch: Partial<AvatarConfig>) => {
    setState((prev) => ({
      ...prev,
      avatar: { ...prev.avatar, ...patch },
    }));
  };

  const handleEquipItem = (itemId: string) => {
    const item = ITEM_BY_ID[itemId];
    if (!item) return;
    setState((prev) => {
      if (!prev.unlockedItemIds.includes(itemId)) return prev;
      const avatarPatch: Partial<AvatarConfig> =
        item.category === 'costume'
          ? { equippedCostumeId: itemId }
          : item.category === 'modification'
          ? { equippedModId: itemId }
          : { equippedToolId: itemId };
      return { ...prev, avatar: { ...prev.avatar, ...avatarPatch } };
    });
    showToast(`Equipped ${item.name}`);
  };

  const handleUpgradeItem = (item: CatalogItem) => {
    if (!state.unlockedItemIds.includes(item.id)) return;
    const curLvl = getItemLevel(state, item.id);
    if (curLvl >= MAX_ITEM_LEVEL) return;
    const cost = getUpgradeCost(item, curLvl);
    if (state.coins < cost.coinCost || state.cash < cost.cashCost) {
      sfx.wrong(state.soundEnabled);
      showToast('Need more Coins or Cash to upgrade this form.');
      return;
    }

    const nextLvl = curLvl + 1;
    const nextForm = item.formNames[nextLvl - 1] ?? item.name;
    setState((prev) => ({
      ...prev,
      coins: prev.coins - cost.coinCost,
      cash: prev.cash - cost.cashCost,
      itemLevels: { ...prev.itemLevels, [item.id]: nextLvl },
    }));
    sfx.rankUp(state.soundEnabled);
    narrateCue(
      'form_upgrade',
      state.voiceEnabled,
      `${item.name} upgraded to Form ${nextLvl}: ${nextForm}.`
    );
    showToast(`Upgraded ${item.name} to Lv.${nextLvl}: ${nextForm}!`);
  };

  const handleSpendEnergy = (amount: number): boolean => {
    if (state.energy < amount) return false;
    setState((prev) => ({
      ...prev,
      energy: Math.max(0, prev.energy - amount),
    }));
    return true;
  };

  const openEnergyModal = (reason?: string) => {
    setEnergyModalReason(reason ?? null);
    setShowEnergyModal(true);
    if (reason) {
      narrateCue('low_energy', state.voiceEnabled);
    }
  };

  const handleBuyEnergyWithCurrency = (
    energy: number,
    currency: 'coins' | 'cash',
    cost: number
  ) => {
    if (state.energy >= MAX_ENERGY) {
      showToast('Energy bar is already full.');
      return;
    }
    const bal = currency === 'coins' ? state.coins : state.cash;
    if (bal < cost) {
      sfx.wrong(state.soundEnabled);
      showToast(`Not enough ${currency === 'coins' ? 'Coins' : 'Cash'}.`);
      return;
    }
    setState((prev) => ({
      ...prev,
      energy: Math.min(prev.maxEnergy, prev.energy + energy),
      coins: currency === 'coins' ? prev.coins - cost : prev.coins,
      cash: currency === 'cash' ? prev.cash - cost : prev.cash,
    }));
    sfx.coin(state.soundEnabled);
    setShowEnergyModal(false);
    showToast(`Recharged +${energy} Energy with ${currency === 'coins' ? `${cost} Coins` : `$${cost} Cash`}`);
  };

  const openOnlineEnergyCheckout = () => {
    setShowEnergyModal(false);
    const product = ONLINE_CHECKOUT_PRODUCTS.find((p) => p.kind === 'energy');
    if (product) setCheckoutProduct(product);
  };

  const handleClaimAdBonus = (
    slot: PlayStoreAdSlot,
    cashEarned: number,
    coinsEarned: number
  ) => {
    const used = getAdsWatchedToday(state);
    if (used >= DAILY_AD_ALLOWANCE) {
      showToast('Daily Play Store ad bonus limit reached.');
      return;
    }
    const today = getTodayKey();
    setState((prev) => ({
      ...prev,
      cash: prev.cash + cashEarned,
      coins: prev.coins + coinsEarned,
      energy: Math.min(prev.maxEnergy, prev.energy + slot.energyBonus),
      adsWatchedToday: (prev.lastAdDate === today ? prev.adsWatchedToday : 0) + 1,
      lastAdDate: today,
      totalAdCashEarned: prev.totalAdCashEarned + cashEarned,
    }));
    sfx.coin(state.soundEnabled);
    showToast(
      `Ad bonus claimed: +$${cashEarned} Cash · +${coinsEarned} Coins${
        slot.energyBonus > 0 ? ` · +${slot.energyBonus} Energy` : ''
      }`
    );
  };

  const openPassCheckout = (zone: WorldPlace) => {
    const product = ONLINE_CHECKOUT_PRODUCTS.find((p) => p.passZone === zone);
    if (product) setCheckoutProduct(product);
  };

  const handleConfirmCheckout = (product: CheckoutProduct) => {
    setState((prev) => {
      const nextEnergy = Math.min(prev.maxEnergy, prev.energy + (product.energyGrant ?? 0));
      const nextCoins = prev.coins + (product.coinsGrant ?? 0);
      const nextCash = prev.cash + (product.cashGrant ?? 0);
      const nextPlaces =
        product.passZone && !prev.unlockedPlaces.includes(product.passZone)
          ? [...prev.unlockedPlaces, product.passZone]
          : prev.unlockedPlaces;

      return {
        ...prev,
        energy: nextEnergy,
        coins: nextCoins,
        cash: nextCash,
        unlockedPlaces: nextPlaces,
        totalSpentUsd: Number((prev.totalSpentUsd + product.priceUsd).toFixed(2)),
      };
    });

    sfx.coin(state.soundEnabled);
    setCheckoutProduct(null);
    showToast(`Unlocked: ${product.title}`);

    if (product.passZone === 'farm') {
      setTab('world');
      setWorldSubTab('farm');
      narrateCue('farm_enter', state.voiceEnabled);
    } else if (product.passZone === 'arena') {
      setTab('arena');
      narrateCue('arena_enter', state.voiceEnabled);
    }
  };

  const handleClaimDailyBonus = () => {
    if (!canClaimDailyBonus(state)) return;
    const dayIdx = state.dailyStreak % DAILY_BONUS_DAYS.length;
    const reward = DAILY_BONUS_DAYS[dayIdx];

    setState((prev) => {
      const xpRes = applyXpGain(prev, reward.xp);
      const unlocked =
        reward.rewardItemId && !prev.unlockedItemIds.includes(reward.rewardItemId)
          ? [...prev.unlockedItemIds, reward.rewardItemId]
          : prev.unlockedItemIds;
      const nextLevels =
        reward.rewardItemId && !prev.itemLevels[reward.rewardItemId]
          ? { ...prev.itemLevels, [reward.rewardItemId]: 1 }
          : prev.itemLevels;
      if (xpRes.rankedUp) sfx.rankUp(prev.soundEnabled);
      return {
        ...prev,
        coins: prev.coins + reward.coins,
        cash: prev.cash + reward.cash,
        energy: Math.min(prev.maxEnergy, prev.energy + reward.energy),
        xp: xpRes.xp,
        rank: xpRes.rank,
        unlockedItemIds: unlocked,
        itemLevels: nextLevels,
        dailyStreak: prev.dailyStreak + 1,
        lastDailyClaimDate: getTodayKey(),
      };
    });
    sfx.victory(state.soundEnabled);
    showToast(`Day ${reward.day} bonus claimed: +${reward.coins} Coins · +$${reward.cash}`);
  };

  const handleCompletePuzzle = ({
    level,
    elapsedSeconds,
    coinsEarned,
    cashEarned,
    xpEarned,
    unlockedItemId,
  }: {
    level: PuzzleLevel;
    elapsedSeconds: number;
    moves: number;
    coinsEarned: number;
    cashEarned: number;
    xpEarned: number;
    unlockedItemId: string;
    isNewItem: boolean;
  }) => {
    setState((prev) => {
      const xpRes = applyXpGain(prev, xpEarned);
      const prevBest = prev.puzzleBestTimes[level.id];
      const nextBest = prevBest ? Math.min(prevBest, elapsedSeconds) : elapsedSeconds;
      const completed = prev.completedPuzzleIds.includes(level.id)
        ? prev.completedPuzzleIds
        : [...prev.completedPuzzleIds, level.id];
      const unlocked = prev.unlockedItemIds.includes(unlockedItemId)
        ? prev.unlockedItemIds
        : [...prev.unlockedItemIds, unlockedItemId];
      const nextLevels = prev.itemLevels[unlockedItemId]
        ? prev.itemLevels
        : { ...prev.itemLevels, [unlockedItemId]: 1 };
      if (xpRes.rankedUp) {
        window.setTimeout(() => sfx.rankUp(prev.soundEnabled), 350);
        showToast(`Rank Up! You reached Rank ${xpRes.rank} — higher prizes unlocked!`);
      }
      return {
        ...prev,
        coins: prev.coins + coinsEarned,
        cash: prev.cash + cashEarned,
        xp: xpRes.xp,
        rank: xpRes.rank,
        completedPuzzleIds: completed,
        puzzleBestTimes: { ...prev.puzzleBestTimes, [level.id]: nextBest },
        puzzleCompletions: prev.puzzleCompletions + 1,
        unlockedItemIds: unlocked,
        itemLevels: nextLevels,
      };
    });
    narrateCue('puzzle_complete', state.voiceEnabled);
  };

  const handleBuyItem = (item: CatalogItem) => {
    if (state.unlockedItemIds.includes(item.id)) return;
    if (state.coins < item.coinPrice || state.cash < item.cashPrice) {
      sfx.wrong(state.soundEnabled);
      showToast('Not enough Coins or Cash yet — solve puzzles to earn more!');
      return;
    }
    setState((prev) => {
      const avatarPatch: Partial<AvatarConfig> =
        item.category === 'costume'
          ? { equippedCostumeId: item.id }
          : item.category === 'modification'
          ? { equippedModId: item.id }
          : { equippedToolId: item.id };
      return {
        ...prev,
        coins: prev.coins - item.coinPrice,
        cash: prev.cash - item.cashPrice,
        unlockedItemIds: [...prev.unlockedItemIds, item.id],
        itemLevels: { ...prev.itemLevels, [item.id]: 1 },
        avatar: { ...prev.avatar, ...avatarPatch },
      };
    });
    sfx.coin(state.soundEnabled);
    showToast(`Purchased and equipped ${item.name} (Lv.1)`);
  };

  const handleOpenWorldPlace = (place: WorldPlace) => {
    if (place === 'arena') {
      setTab('arena');
      narrateCue('arena_enter', state.voiceEnabled);
      return;
    }
    setTab('world');
    setWorldSubTab(place);
    narrateCue(place === 'farm' ? 'farm_enter' : 'city_enter', state.voiceEnabled);
  };

  const handleStartQuickPuzzle = (levelId: string) => {
    if (state.energy < ENERGY_PER_PUZZLE) {
      openEnergyModal('Puzzles require 2 Energy. Buy energy with Coins, Cash, or $1.');
      return;
    }
    if (handleSpendEnergy(ENERGY_PER_PUZZLE)) {
      setActivePuzzleId(levelId);
      setTab('puzzles');
      narratePuzzleEntry(levelId);
    }
  };

  const handleCityStreetFind = (coins: number, cash: number, xp: number) => {
    setState((prev) => {
      const xpRes = applyXpGain(prev, xp);
      if (xpRes.rankedUp) {
        sfx.rankUp(prev.soundEnabled);
        showToast(`Rank Up! Reached Rank ${xpRes.rank}`);
      }
      return {
        ...prev,
        coins: prev.coins + coins,
        cash: prev.cash + cash,
        xp: xpRes.xp,
        rank: xpRes.rank,
      };
    });
  };

  const handleFightComplete = ({
    fighter,
    won,
    coinsEarned,
    cashEarned,
    xpEarned,
  }: {
    fighter: ArenaFighter;
    won: boolean;
    coinsEarned: number;
    cashEarned: number;
    xpEarned: number;
  }) => {
    setState((prev) => {
      const xpRes = applyXpGain(prev, xpEarned);
      const defeated =
        won && !prev.defeatedFighterIds.includes(fighter.id)
          ? [...prev.defeatedFighterIds, fighter.id]
          : prev.defeatedFighterIds;
      if (xpRes.rankedUp) {
        sfx.rankUp(prev.soundEnabled);
        showToast(`Rank Up! Reached Rank ${xpRes.rank}`);
      }
      return {
        ...prev,
        coins: prev.coins + coinsEarned,
        cash: prev.cash + cashEarned,
        xp: xpRes.xp,
        rank: xpRes.rank,
        defeatedFighterIds: defeated,
        arenaWins: prev.arenaWins + (won ? 1 : 0),
        arenaLosses: prev.arenaLosses + (won ? 0 : 1),
      };
    });
  };

  const dailyReady = canClaimDailyBonus(state);

  const navItems: { id: NavTab; label: string }[] = [
    { id: 'hub', label: 'Hub' },
    { id: 'puzzles', label: 'Puzzles' },
    { id: 'world', label: 'World' },
    { id: 'arena', label: 'Arena' },
    { id: 'store', label: 'Store' },
  ];

  return (
    <div className="min-h-screen bg-[#F6F5F0] text-[#17212E]">
      {/* Top Bar Contract: strictly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-[#E0DBD0] bg-[#F6F5F0]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => {
              setTab('hub');
              setActivePuzzleId(null);
            }}
            className="font-display text-xl font-bold tracking-tight text-[#17212E] whitespace-nowrap shrink-0"
          >
            Wayfare
          </button>

          <nav className="hidden items-center gap-6 md:flex">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  sfx.click(state.soundEnabled);
                  setTab(item.id);
                  if (item.id !== 'puzzles') setActivePuzzleId(null);
                  narrateForTab(item.id);
                }}
                className={`whitespace-nowrap shrink-0 text-sm font-medium transition-colors ${
                  tab === item.id
                    ? 'text-[#17212E] underline decoration-[#C9821E] decoration-2 underline-offset-8'
                    : 'text-[#5A6472] hover:text-[#17212E]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setShowDailyBonus(true)}
            className={`btn-tactile flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-medium ${
              dailyReady
                ? 'bg-[#C9821E] text-white hover:bg-[#A56912]'
                : 'border border-[#E0DBD0] bg-white text-[#17212E] hover:bg-[#EFECE4]'
            }`}
          >
            <Gift className="h-3.5 w-3.5" />
            {dailyReady ? 'Daily Bonus' : 'Bonuses'}
          </button>
        </div>
      </header>

      {/* Mobile navigation row */}
      <div className="border-b border-[#E0DBD0] bg-white md:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-3 py-1.5">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                if (item.id !== 'puzzles') setActivePuzzleId(null);
                narrateForTab(item.id);
              }}
              className={`whitespace-nowrap rounded-md px-2.5 py-2 text-xs font-medium ${
                tab === item.id ? 'bg-[#EFECE4] text-[#17212E]' : 'text-[#5A6472]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {/* Compact Workspace Resource Bar */}
        <section
          aria-label="Player resources"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E0DBD0] bg-white px-4 py-2.5"
        >
          <button
            type="button"
            onClick={() => setShowCustomizer(true)}
            className="btn-tactile flex items-center gap-2.5 text-left hover:opacity-85"
          >
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-[#E0DBD0] bg-[#EFECE4]">
              <AvatarSvg
                avatar={state.avatar}
                itemLevels={state.itemLevels}
                size={38}
                variant="portrait"
              />
            </div>
            <div>
              <div className="text-sm font-semibold leading-tight text-[#17212E]">
                {state.avatar.name}
              </div>
              <div className="font-mono text-[11px] text-[#5A6472] tabular-nums">
                Rank {state.rank} · {state.avatar.gender === 'female' ? 'Female' : 'Male'}
              </div>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-5">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-[#C9821E]" />
              <div className="hidden items-center gap-0.5 sm:flex" aria-hidden="true">
                {Array.from({ length: MAX_ENERGY }, (_, i) => (
                  <span
                    key={i}
                    className={`h-3.5 w-2 rounded-[2px] ${
                      i < state.energy ? 'bg-[#C9821E]' : 'bg-[#E5E0D5]'
                    }`}
                  />
                ))}
              </div>
              <span className="font-mono text-xs font-semibold text-[#17212E] tabular-nums">
                {state.energy}/{state.maxEnergy}
              </span>
              <button
                type="button"
                onClick={() => openEnergyModal()}
                className="btn-tactile flex h-7 w-7 items-center justify-center rounded-md border border-[#E0DBD0] bg-[#F6F5F0] text-[#17212E] hover:border-[#C9821E] hover:bg-[#FDF8EF]"
                title="Buy Energy with Coins, Cash, or $1"
                aria-label="Buy energy"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="h-5 w-px bg-[#E0DBD0]" aria-hidden="true" />

            <div className="flex items-center gap-4 text-xs">
              <div>
                <span className="text-[#5A6472]">Coins </span>
                <span className="font-mono font-semibold text-[#17212E] tabular-nums">
                  {state.coins.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-[#5A6472]">Cash </span>
                <span className="font-mono font-semibold text-[#176649] tabular-nums">
                  ${state.cash.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <PWAInstallButton />

              <button
                type="button"
                onClick={() => setShowAudioStudio(true)}
                className="btn-tactile flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E0DBD0] bg-[#F6F5F0] px-2.5 py-1.5 text-xs font-medium text-[#17212E] hover:border-[#C9821E] hover:bg-[#FDF8EF]"
                title="Nature Sounds & My Voice Studio"
              >
                <Mic className="h-3.5 w-3.5 text-[#176649]" />
                <span className="hidden sm:inline">Audio &amp; Voice</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
                }
                className="btn-tactile flex h-8 w-8 items-center justify-center rounded-lg text-[#5A6472] hover:bg-[#EFECE4] hover:text-[#17212E]"
                aria-label={state.soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
                title={state.soundEnabled ? 'SFX On' : 'SFX Off'}
              >
                {state.soundEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Active View */}
        {tab === 'hub' && (
          <HubView
            state={state}
            onNavigate={(next) => {
              setTab(next);
              setActivePuzzleId(null);
              narrateForTab(next);
            }}
            onOpenWorldPlace={handleOpenWorldPlace}
            onOpenCustomizer={() => setShowCustomizer(true)}
            onOpenDailyBonus={() => setShowDailyBonus(true)}
            onOpenAds={() => setShowAdModal(true)}
            onStartQuickPuzzle={handleStartQuickPuzzle}
          />
        )}

        {tab === 'puzzles' && (
          <JigsawPuzzleView
            state={state}
            activeLevelId={activePuzzleId}
            onSelectLevel={(lvlId) => {
              setActivePuzzleId(lvlId);
              narratePuzzleEntry(lvlId);
            }}
            onSpendEnergy={handleSpendEnergy}
            onNeedEnergy={() =>
              openEnergyModal('Puzzles require 2 Energy. Buy energy with Coins, Cash, or $1.')
            }
            onCompletePuzzle={handleCompletePuzzle}
            onEquipItem={handleEquipItem}
          />
        )}

        {tab === 'world' && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight text-[#17212E]">
                  World Districts
                </h1>
                <p className="mt-1 text-sm text-[#5A6472]">
                  Roam Harbor City freely (-1 Energy per block) to find loot and build houses, or unlock the Valley Farm pass.
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-[#EFECE4] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setWorldSubTab('city');
                    narrateCue('city_enter', state.voiceEnabled);
                  }}
                  className={`btn-tactile whitespace-nowrap rounded-md px-4 py-2 text-xs font-medium ${
                    worldSubTab === 'city'
                      ? 'bg-white text-[#17212E] shadow-sm'
                      : 'text-[#5A6472] hover:text-[#17212E]'
                  }`}
                >
                  City Free Roam
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWorldSubTab('farm');
                    narrateCue('farm_enter', state.voiceEnabled);
                  }}
                  className={`btn-tactile whitespace-nowrap rounded-md px-4 py-2 text-xs font-medium ${
                    worldSubTab === 'farm'
                      ? 'bg-white text-[#17212E] shadow-sm'
                      : 'text-[#5A6472] hover:text-[#17212E]'
                  }`}
                >
                  Valley Farm
                </button>
              </div>
            </div>

            {worldSubTab === 'city' ? (
              <CityFreeRoam
                state={state}
                onSpendEnergy={handleSpendEnergy}
                onNeedEnergy={(reason) => openEnergyModal(reason)}
                onStreetFind={handleCityStreetFind}
                onUpgradePlot={(plotId, nextLevel, coinCost, cashCost) => {
                  setState((prev) => ({
                    ...prev,
                    coins: prev.coins - coinCost,
                    cash: prev.cash - cashCost,
                    cityPlots: prev.cityPlots.map((p) =>
                      p.id === plotId
                        ? { ...p, level: nextLevel, lastCollectedAt: Date.now() }
                        : p
                    ),
                  }));
                }}
                onCollectRent={(plotId, coinsEarned) => {
                  setState((prev) => ({
                    ...prev,
                    coins: prev.coins + coinsEarned,
                    cityPlots: prev.cityPlots.map((p) =>
                      p.id === plotId ? { ...p, lastCollectedAt: Date.now() } : p
                    ),
                  }));
                }}
                onGoToPuzzles={() => setTab('puzzles')}
              />
            ) : (
              <FarmWalkthrough
                state={state}
                onUnlockPass={() => openPassCheckout('farm')}
                onTillPlot={(plotId) => {
                  setState((prev) => ({
                    ...prev,
                    farmPlots: prev.farmPlots.map((p) =>
                      p.id === plotId ? { ...p, tilled: true } : p
                    ),
                  }));
                }}
                onPlantPlot={(plotId, cropId, costCoins) => {
                  setState((prev) => ({
                    ...prev,
                    coins: prev.coins - costCoins,
                    farmPlots: prev.farmPlots.map((p) =>
                      p.id === plotId
                        ? { ...p, cropId, plantedAt: Date.now(), watered: false }
                        : p
                    ),
                  }));
                }}
                onWaterPlot={(plotId) => {
                  setState((prev) => ({
                    ...prev,
                    farmPlots: prev.farmPlots.map((p) =>
                      p.id === plotId ? { ...p, watered: true } : p
                    ),
                  }));
                }}
                onHarvestPlot={(plotId, coinsEarned, cashEarned, xpEarned) => {
                  setState((prev) => {
                    const xpRes = applyXpGain(prev, xpEarned);
                    if (xpRes.rankedUp) {
                      sfx.rankUp(prev.soundEnabled);
                      showToast(`Rank Up! Reached Rank ${xpRes.rank}`);
                    }
                    return {
                      ...prev,
                      coins: prev.coins + coinsEarned,
                      cash: prev.cash + cashEarned,
                      xp: xpRes.xp,
                      rank: xpRes.rank,
                      farmPlots: prev.farmPlots.map((p) =>
                        p.id === plotId
                          ? { ...p, cropId: null, plantedAt: null, watered: false }
                          : p
                      ),
                    };
                  });
                }}
                onGoToPuzzles={() => setTab('puzzles')}
              />
            )}
          </section>
        )}

        {tab === 'arena' && (
          <BoxingArena
            state={state}
            onUnlockPass={() => openPassCheckout('arena')}
            onFightComplete={handleFightComplete}
            onOpenCustomizer={() => setShowCustomizer(true)}
          />
        )}

        {tab === 'store' && (
          <StoreView
            state={state}
            onStartCheckout={(product) => setCheckoutProduct(product)}
            onBuyEnergyWithCurrency={handleBuyEnergyWithCurrency}
            onBuyItem={handleBuyItem}
            onUpgradeItem={handleUpgradeItem}
            onEquipItem={handleEquipItem}
            onOpenAds={() => setShowAdModal(true)}
            onGoToPuzzles={() => setTab('puzzles')}
          />
        )}
      </main>

      {/* Modals */}
      {showCustomizer && (
        <AvatarCustomizerModal
          state={state}
          onUpdateAvatar={handleUpdateAvatar}
          onUpgradeItem={handleUpgradeItem}
          onOpenStore={() => setTab('store')}
          onClose={() => setShowCustomizer(false)}
        />
      )}

      {showDailyBonus && (
        <DailyBonusModal
          state={state}
          onClaim={handleClaimDailyBonus}
          onClose={() => setShowDailyBonus(false)}
        />
      )}

      {showAdModal && (
        <AdBonusModal
          state={state}
          onClaimAdBonus={handleClaimAdBonus}
          onClose={() => setShowAdModal(false)}
        />
      )}

      {showAudioStudio && (
        <AudioStudioModal
          state={state}
          activeScene={activeNatureScene}
          onUpdatePrefs={(patch) => setState((prev) => ({ ...prev, ...patch }))}
          onClose={() => setShowAudioStudio(false)}
        />
      )}

      {showEnergyModal && (
        <EnergyModal
          state={state}
          reason={energyModalReason ?? undefined}
          onBuyWithCurrency={handleBuyEnergyWithCurrency}
          onBuyOnline={openOnlineEnergyCheckout}
          onOpenAds={() => {
            setShowEnergyModal(false);
            setShowAdModal(true);
          }}
          onClose={() => setShowEnergyModal(false)}
        />
      )}

      {checkoutProduct && (
        <CheckoutModal
          product={checkoutProduct}
          currentEnergy={state.energy}
          maxEnergy={state.maxEnergy}
          onConfirm={handleConfirmCheckout}
          onClose={() => setCheckoutProduct(null)}
        />
      )}

      {/* Offline banner */}
      <OfflineIndicator />

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="animate-panel-in fixed bottom-5 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-xl bg-[#17212E] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      <footer className="mt-12 border-t border-[#E0DBD0] py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-[#5A6472] sm:px-6">
          <span>Wayfare · Local progress saved automatically</span>
          <span>Online store purchases are simulated for gameplay</span>
        </div>
      </footer>
    </div>
  );
}
