import { ArrowRight, Gift, Lock, Puzzle, Smartphone, Swords, Trees, Building2 } from 'lucide-react';
import { DAILY_AD_ALLOWANCE, PUZZLE_LEVELS } from '../game/data';
import { canClaimDailyBonus, computeRankFromXp, getAdsWatchedToday, getPlayerStats } from '../game/storage';
import type { NavTab, PlayerState, WorldPlace } from '../game/types';
import { AvatarSvg } from './AvatarSvg';

interface HubViewProps {
  state: PlayerState;
  onNavigate: (tab: NavTab) => void;
  onOpenWorldPlace: (place: WorldPlace) => void;
  onOpenCustomizer: () => void;
  onOpenDailyBonus: () => void;
  onOpenAds: () => void;
  onStartQuickPuzzle: (levelId: string) => void;
}

export function HubView({
  state,
  onNavigate,
  onOpenWorldPlace,
  onOpenCustomizer,
  onOpenDailyBonus,
  onOpenAds,
  onStartQuickPuzzle,
}: HubViewProps) {
  const stats = getPlayerStats(state);
  const rankInfo = computeRankFromXp(state.xp);
  const xpPct = Math.min(100, Math.round((rankInfo.currentLevelXp / rankInfo.nextLevelXp) * 100));
  const dailyReady = canClaimDailyBonus(state);
  const adsLeft = Math.max(0, DAILY_AD_ALLOWANCE - getAdsWatchedToday(state));

  const nextUnsolvedPuzzle =
    PUZZLE_LEVELS.find((l) => !state.completedPuzzleIds.includes(l.id)) ?? PUZZLE_LEVELS[0];

  const places: {
    id: WorldPlace;
    title: string;
    subtitle: string;
    image: string;
    icon: typeof Building2;
    actionLabel: string;
    badgeText: string;
  }[] = [
    {
      id: 'city',
      title: 'Harbor City Free Roam',
      subtitle: 'Walk freely across the square (-1 Energy per block roamed), find street loot, and build houses.',
      image: '/src/assets/images/puzzle_city_market_1798249595044.jpg',
      icon: Building2,
      actionLabel: 'Enter City (Free)',
      badgeText: 'Free Entry · 1 Energy/block',
    },
    {
      id: 'farm',
      title: 'Sunlit Valley Farm',
      subtitle: 'Walk terraced fields, plant crops, water plots, and sell at higher rank prices.',
      image: '/src/assets/images/puzzle_valley_farm_1798249596528.jpg',
      icon: Trees,
      actionLabel: state.unlockedPlaces.includes('farm') ? 'Enter Farm' : 'Unlock ($1.00)',
      badgeText: state.unlockedPlaces.includes('farm') ? 'Unlocked' : 'Online Pass · $1.00',
    },
    {
      id: 'arena',
      title: 'Boxing & Martial Arts Hall',
      subtitle: 'Challenge 5 ranked fighters with your upgraded garments, modifications, and weapons.',
      image: '/src/assets/images/puzzle_boxing_arena_1798249596744.jpg',
      icon: Swords,
      actionLabel: state.unlockedPlaces.includes('arena') ? 'Enter Arena' : 'Unlock ($1.00)',
      badgeText: state.unlockedPlaces.includes('arena') ? 'Unlocked' : 'Online Pass · $1.00',
    },
  ];

  return (
    <div className="space-y-10">
      {/* Hero Split */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-[#E0DBD0] bg-white p-6 sm:p-8 lg:col-span-7">
          <div>
            <p className="text-xs font-medium text-[#C9821E]">
              Angel · Devil · Beast Bear · Ghost · Skeleton · Zombie · 5-Form Cyber Evolution
            </p>
            <h1 className="mt-2 max-w-xl font-display text-[clamp(2rem,3.6vw,3rem)] font-semibold leading-[1.08] tracking-tight text-[#17212E] [text-wrap:balance]">
              Solve puzzles, evolve 5 forms, and roam the city.
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#5A6472]">
              Customize your male or female character with Angel, Devil, Beast Bear, Animal Ghost, Skeleton, Zombie, Modern, and Mummified costumes. Upgrade any costume through 5 forms into a humanoid cyborg swordsman with fangs and sharp finger blade claws.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onStartQuickPuzzle(nextUnsolvedPuzzle.id)}
              className="btn-tactile flex items-center gap-2 rounded-lg bg-[#C9821E] px-5 py-3 text-sm font-medium text-white hover:bg-[#A56912]"
            >
              <Puzzle className="h-4 w-4" />
              Play Level {nextUnsolvedPuzzle.number} (2 Energy)
            </button>
            <button
              type="button"
              onClick={onOpenCustomizer}
              className="btn-tactile rounded-lg border border-[#E0DBD0] bg-white px-4 py-3 text-sm font-medium text-[#17212E] hover:bg-[#F6F5F0]"
            >
              Customize &amp; Upgrade
            </button>
            <button
              type="button"
              onClick={onOpenAds}
              className="btn-tactile flex items-center gap-1.5 rounded-lg px-3 py-3 text-sm font-medium text-[#176649] hover:bg-[#EEF6F2]"
            >
              <Smartphone className="h-4 w-4" />
              Ad Cash ({adsLeft}/{DAILY_AD_ALLOWANCE})
            </button>
            {dailyReady && (
              <button
                type="button"
                onClick={onOpenDailyBonus}
                className="btn-tactile flex items-center gap-1.5 rounded-lg px-3 py-3 text-sm font-medium text-[#C9821E] hover:bg-[#FDF8EF]"
              >
                <Gift className="h-4 w-4" />
                Daily Bonus
              </button>
            )}
          </div>
        </div>

        {/* Avatar Spotlight Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E0DBD0] bg-[#EFECE4] p-6 lg:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs text-[#5A6472] capitalize">
                {state.avatar.gender} Adventurer · Rank {state.rank}
              </div>
              <h2 className="font-display text-xl font-semibold text-[#17212E]">
                {state.avatar.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenCustomizer}
              className="btn-tactile whitespace-nowrap text-xs font-medium text-[#17212E] underline underline-offset-4 hover:text-[#C9821E]"
            >
              Upgrade Form
            </button>
          </div>

          <div className="my-2 flex items-center justify-center">
            <AvatarSvg
              avatar={state.avatar}
              itemLevels={state.itemLevels}
              size={156}
              variant="full"
            />
          </div>

          <div className="space-y-2 border-t border-[#D9D3C4] pt-3">
            <div className="flex items-center justify-between text-xs text-[#5A6472]">
              <span>Rank Progress</span>
              <span className="font-mono tabular-nums">
                {rankInfo.currentLevelXp}/{rankInfo.nextLevelXp} XP
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#DDD7C8]">
              <div
                className="h-full bg-[#1C3E63] transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between pt-1 text-xs text-[#5A6472]">
              <span>{stats.costumeForm} (Lv.{stats.costumeLevel})</span>
              <span className="font-mono font-semibold text-[#176649] tabular-nums">
                {stats.rewardMultiplier.toFixed(2)}x Prices
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4-column Progress Strip */}
      <section className="grid grid-cols-2 gap-4 border-y border-[#E0DBD0] py-5 lg:grid-cols-4">
        <div>
          <div className="text-xs text-[#5A6472]">Puzzles Solved</div>
          <div className="mt-0.5 font-mono text-xl font-semibold text-[#17212E] tabular-nums">
            {state.completedPuzzleIds.length} / {PUZZLE_LEVELS.length}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#5A6472]">Unlocked Gear</div>
          <div className="mt-0.5 font-mono text-xl font-semibold text-[#17212E] tabular-nums">
            {state.unlockedItemIds.length} items
          </div>
        </div>
        <div>
          <div className="text-xs text-[#5A6472]">World Places Open</div>
          <div className="mt-0.5 font-mono text-xl font-semibold text-[#17212E] tabular-nums">
            {state.unlockedPlaces.length} / 3
          </div>
        </div>
        <div>
          <div className="text-xs text-[#5A6472]">Fighter Power</div>
          <div className="mt-0.5 font-mono text-xl font-semibold text-[#17212E] tabular-nums">
            ATK {stats.attack} · DEF {stats.defense}
          </div>
        </div>
      </section>

      {/* World Places Grid */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#17212E]">
              Explore World Places
            </h2>
            <p className="mt-0.5 text-sm text-[#5A6472]">
              Each destination requires a one-time $1.00 online pass and includes bonus Coins and Cash.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="btn-tactile hidden items-center gap-1 whitespace-nowrap text-xs font-medium text-[#17212E] hover:text-[#C9821E] sm:flex"
          >
            Open Store
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {places.map((place) => {
            const isUnlocked = place.id === 'city' || state.unlockedPlaces.includes(place.id);
            const Icon = place.icon;
            return (
              <article
                key={place.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#E0DBD0] bg-white"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#EFECE4]">
                  <img
                    src={place.image}
                    alt={place.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#17212E]/75 to-transparent" />
                  <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-xs font-medium text-white">
                    {isUnlocked ? (
                      <Icon className="h-3.5 w-3.5 text-[#AEE8CE]" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-[#F0CA6C]" />
                    )}
                    <span>{place.badgeText}</span>
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="font-display text-lg font-semibold text-[#17212E]">
                    {place.title}
                  </h3>
                  <p className="mt-1 flex-1 text-xs leading-relaxed text-[#5A6472]">
                    {place.subtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenWorldPlace(place.id)}
                    className={`btn-tactile mt-4 w-full rounded-lg px-4 py-2.5 text-sm font-medium ${
                      isUnlocked
                        ? 'bg-[#17212E] text-white hover:bg-[#263547]'
                        : 'border border-[#C9821E] bg-[#FDF8EF] text-[#A56912] hover:bg-[#F9ECD4]'
                    }`}
                  >
                    {place.actionLabel}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
