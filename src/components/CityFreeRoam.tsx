import { useEffect, useState } from 'react';
import { Building2, Coins, Compass, Hammer, Navigation, Sparkles, Zap } from 'lucide-react';
import { sfx } from '../game/audio';
import { ENERGY_PER_CITY_ROAM, HOUSE_TIERS } from '../game/data';
import { getPlayerStats } from '../game/storage';
import type { CityPlot, PlayerState } from '../game/types';
import { AvatarSvg } from './AvatarSvg';

interface CityFreeRoamProps {
  state: PlayerState;
  onSpendEnergy: (amount: number) => boolean;
  onNeedEnergy: (reason?: string) => void;
  onStreetFind: (coins: number, cash: number, xp: number) => void;
  onUpgradePlot: (plotId: string, nextLevel: number, coinCost: number, cashCost: number) => void;
  onCollectRent: (plotId: string, coinsEarned: number) => void;
  onGoToPuzzles: () => void;
}

const STREET_FINDS = [
  { label: 'Market Coin Purse', coins: 65, cash: 2, xp: 20 },
  { label: 'Mummified Relic Coin', coins: 90, cash: 4, xp: 28 },
  { label: 'Salvaged Brass Gear', coins: 75, cash: 5, xp: 25 },
  { label: 'Harbor Merchant Tip', coins: 110, cash: 3, xp: 30 },
];

export function CityFreeRoam({
  state,
  onSpendEnergy,
  onNeedEnergy,
  onStreetFind,
  onUpgradePlot,
  onCollectRent,
  onGoToPuzzles,
}: CityFreeRoamProps) {
  const stats = getPlayerStats(state);
  const [pos, setPos] = useState({ x: 50, y: 54 });
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [selectedPlotId, setSelectedPlotId] = useState<string>(state.cityPlots[0]?.id ?? 'plot_1');
  const [stepsTaken, setStepsTaken] = useState(0);
  const [nowMs, setNowMs] = useState(Date.now());
  const [floatText, setFloatText] = useState<{ id: number; text: string; x: number; y: number; tone?: string } | null>(null);
  const [lastFind, setLastFind] = useState<string | null>(null);

  const hasHammer = state.avatar.equippedToolId === 'tool_hammer';

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const triggerFloat = (text: string, x: number, y: number, tone = 'text-[#176649]') => {
    setFloatText({ id: Date.now(), text, x, y, tone });
    window.setTimeout(() => setFloatText(null), 850);
  };

  const spendRoamStepEnergy = (nextX: number, nextY: number) => {
    const nextSteps = stepsTaken + 1;
    // Free roam is open to everyone — every 5 roam moves costs 1 energy & uncovers loot
    if (nextSteps >= 5) {
      if (state.energy < ENERGY_PER_CITY_ROAM) {
        sfx.wrong(state.soundEnabled);
        onNeedEnergy('City roaming takes 1 Energy per block. Buy Energy with Coins, Cash, or $1.');
        return false;
      }
      const ok = onSpendEnergy(ENERGY_PER_CITY_ROAM);
      if (!ok) {
        onNeedEnergy('City roaming takes 1 Energy per block. Buy Energy with Coins, Cash, or $1.');
        return false;
      }
      setStepsTaken(0);
      const find = STREET_FINDS[Math.floor(Math.random() * STREET_FINDS.length)];
      const coins = Math.round(find.coins * stats.rewardMultiplier);
      const cash = Math.max(1, Math.round(find.cash * stats.rewardMultiplier));
      onStreetFind(coins, cash, find.xp);
      sfx.coin(state.soundEnabled);
      setLastFind(`${find.label}: +${coins} Coins · +$${cash} Cash (-1 Energy)`);
      triggerFloat(`-1⚡ +${coins} Coins`, nextX, Math.max(14, nextY - 10), 'text-[#A56912]');
      return true;
    }
    setStepsTaken(nextSteps);
    return true;
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
      } else if (!['a', 'A', 'd', 'D', 'w', 'W', 's', 'S'].includes(e.key)) {
        return;
      }

      if (state.energy < ENERGY_PER_CITY_ROAM) {
        onNeedEnergy('Out of energy to roam the city. Refill using Coins, Cash, or $1.');
        return;
      }

      const step = 4.5;
      let nx = pos.x;
      let ny = pos.y;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        nx = Math.max(8, pos.x - step);
        setFacing('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        nx = Math.min(92, pos.x + step);
        setFacing('right');
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        ny = Math.max(16, pos.y - step);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        ny = Math.min(86, pos.y + step);
      }
      if (nx !== pos.x || ny !== pos.y) {
        if (spendRoamStepEnergy(nx, ny)) {
          setPos({ x: nx, y: ny });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pos, stepsTaken, state.energy, stats.rewardMultiplier]);

  const handleScoutDistrict = () => {
    if (state.energy < ENERGY_PER_CITY_ROAM) {
      sfx.wrong(state.soundEnabled);
      onNeedEnergy('Roaming a city block costs 1 Energy. Recharge with Coins, Cash, or $1.');
      return;
    }
    const ok = onSpendEnergy(ENERGY_PER_CITY_ROAM);
    if (!ok) {
      onNeedEnergy('Roaming a city block costs 1 Energy. Recharge with Coins, Cash, or $1.');
      return;
    }
    const nx = 18 + Math.random() * 64;
    const ny = 24 + Math.random() * 54;
    setFacing(nx < pos.x ? 'left' : 'right');
    setPos({ x: nx, y: ny });
    setStepsTaken(0);
    const find = STREET_FINDS[Math.floor(Math.random() * STREET_FINDS.length)];
    const coins = Math.round(find.coins * stats.rewardMultiplier);
    const cash = Math.max(1, Math.round(find.cash * stats.rewardMultiplier));
    onStreetFind(coins, cash, find.xp);
    sfx.coin(state.soundEnabled);
    setLastFind(`${find.label}: +${coins} Coins · +$${cash} Cash (-1 Energy)`);
    triggerFloat(`-1⚡ +${coins} Coins`, nx, Math.max(14, ny - 10), 'text-[#A56912]');
  };

  const selectedPlot: CityPlot =
    state.cityPlots.find((p) => p.id === selectedPlotId) ?? state.cityPlots[0];
  const currentTier = HOUSE_TIERS[selectedPlot.level];
  const nextTier = HOUSE_TIERS[selectedPlot.level + 1];
  const discountFactor = hasHammer ? 0.85 : 1;
  const upgradeCoins = nextTier ? Math.round(nextTier.coinCost * discountFactor) : 0;
  const upgradeCash = nextTier ? nextTier.cashCost : 0;
  const canAfford = nextTier ? state.coins >= upgradeCoins && state.cash >= upgradeCash : false;

  const isRentReady = (plot: CityPlot) => {
    if (plot.level === 0) return false;
    const tier = HOUSE_TIERS[plot.level];
    return nowMs - plot.lastCollectedAt >= tier.rentIntervalSec * 1000;
  };

  const getRentAmount = (plot: CityPlot) => {
    const tier = HOUSE_TIERS[plot.level];
    return Math.round(tier.rentCoins * stats.rewardMultiplier * (hasHammer ? 1.15 : 1));
  };

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (state.energy < ENERGY_PER_CITY_ROAM) {
      sfx.wrong(state.soundEnabled);
      onNeedEnergy('You are out of energy to roam the city. Buy energy with Coins, Cash, or $1.');
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const ny = Math.max(16, Math.min(86, ((e.clientY - rect.top) / rect.height) * 100));
    setFacing(nx < pos.x ? 'left' : 'right');
    if (spendRoamStepEnergy(nx, ny)) {
      setPos({ x: nx, y: ny });
    }
  };

  const handlePlotClick = (e: React.MouseEvent, plot: CityPlot) => {
    e.stopPropagation();
    setSelectedPlotId(plot.id);
    setFacing(plot.xPct < pos.x ? 'left' : 'right');
    setPos({ x: plot.xPct, y: Math.min(84, plot.yPct + 12) });
    if (isRentReady(plot)) {
      const amount = getRentAmount(plot);
      onCollectRent(plot.id, amount);
      sfx.coin(state.soundEnabled);
      triggerFloat(`+${amount} Coins`, plot.xPct, plot.yPct - 8);
    } else {
      sfx.click(state.soundEnabled);
    }
  };

  const totalBuilt = state.cityPlots.filter((p) => p.level > 0).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#17212E]">
            Harbor City Free Roam
          </h2>
          <p className="text-xs text-[#5A6472]">
            Free to enter! Roaming uses <span className="font-semibold text-[#17212E]">1 Energy</span> per block ({5 - stepsTaken} steps to next energy tick). Recharge anytime with Coins, Cash, or $1.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleScoutDistrict}
            className="btn-tactile flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#C9821E] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#A56912]"
          >
            <Compass className="h-3.5 w-3.5" />
            Scout Block (-1 Energy)
          </button>
          <button
            type="button"
            onClick={() => onNeedEnergy('Recharge Energy with Coins, Cash, or $1.00 online.')}
            className="btn-tactile flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E0DBD0] bg-white px-3 py-2 text-xs font-medium text-[#17212E] hover:bg-[#EFECE4]"
          >
            <Zap className="h-3.5 w-3.5 text-[#C9821E]" />
            Buy Energy
          </button>
        </div>
      </div>

      {lastFind && (
        <div className="rounded-lg border border-[#E0DBD0] bg-[#FDF8EF] px-4 py-2 text-xs font-medium text-[#17212E]">
          {lastFind}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Interactive Top-Down City Square */}
        <div className="lg:col-span-8">
          <div
            onClick={handleMapClick}
            className="relative aspect-[16/10] w-full cursor-crosshair overflow-hidden rounded-2xl border border-[#D4CEC0] bg-[#E8DFC8] select-none"
          >
            <svg viewBox="0 0 800 500" className="h-full w-full" aria-hidden="true">
              <rect width="800" height="500" fill="#DDD3BC" />
              <rect x="20" y="20" width="130" height="90" rx="18" fill="#8FAF7A" opacity="0.55" />
              <rect x="650" y="385" width="130" height="95" rx="18" fill="#8FAF7A" opacity="0.55" />
              <rect x="340" y="0" width="120" height="500" fill="#EFE9DA" />
              <rect x="0" y="205" width="800" height="95" fill="#EFE9DA" />
              <line x1="400" y1="0" x2="400" y2="500" stroke="#D5CCB6" strokeWidth="2" strokeDasharray="10 12" />
              <line x1="0" y1="252" x2="800" y2="252" stroke="#D5CCB6" strokeWidth="2" strokeDasharray="10 12" />
              <circle cx="400" cy="252" r="46" fill="#C9C0AA" stroke="#8C8370" strokeWidth="3" />
              <circle cx="400" cy="252" r="34" fill="#5FA3BE" stroke="#EFE9DA" strokeWidth="3" />
              <circle cx="400" cy="252" r="14" fill="#EFE9DA" stroke="#8C8370" strokeWidth="2" />
              <circle cx="400" cy="252" r="6" fill="#9BD1E3" />
              {[
                [305, 190], [495, 190], [305, 315], [495, 315],
                [76, 65], [116, 44], [712, 434], [750, 412],
              ].map(([cx, cy], idx) => (
                <g key={idx}>
                  <circle cx={cx + 3} cy={cy + 4} r="18" fill="rgba(23,33,46,0.12)" />
                  <circle cx={cx} cy={cy} r="17" fill="#5E8552" stroke="#3F5E36" strokeWidth="2" />
                  <circle cx={cx - 4} cy={cy - 4} r="7" fill="#7CA36E" opacity="0.7" />
                </g>
              ))}
              <rect x="330" y="180" width="22" height="7" rx="2" fill="#8B5A2B" />
              <rect x="448" y="316" width="22" height="7" rx="2" fill="#8B5A2B" />
              <rect x="45" y="218" width="44" height="22" rx="3" fill="#B83630" stroke="#17212E" strokeWidth="1.5" />
              <rect x="712" y="218" width="44" height="22" rx="3" fill="#1C3E63" stroke="#17212E" strokeWidth="1.5" />
            </svg>

            {state.cityPlots.map((plot) => {
              const isSelected = plot.id === selectedPlot.id;
              const ready = isRentReady(plot);
              const tier = HOUSE_TIERS[plot.level];
              return (
                <button
                  key={plot.id}
                  type="button"
                  onClick={(e) => handlePlotClick(e, plot)}
                  style={{ left: `${plot.xPct}%`, top: `${plot.yPct}%` }}
                  className={`btn-tactile absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-xl border-2 p-2 shadow-sm ${
                    isSelected
                      ? 'border-[#C9821E] bg-[#FFFDF8] ring-2 ring-[#C9821E]/35'
                      : 'border-[#B9B09A] bg-[#F6F2E7]/95 hover:border-[#C9821E]'
                  }`}
                >
                  <div className="flex h-12 w-20 items-end justify-center">
                    {plot.level === 0 && (
                      <div className="flex h-9 w-16 items-center justify-center rounded border-2 border-dashed border-[#9E937C] text-[10px] font-medium text-[#5A6472]">
                        Empty Lot
                      </div>
                    )}
                    {plot.level === 1 && (
                      <div className="h-6 w-16 rounded-t border-2 border-[#17212E] bg-[#B4A994]" />
                    )}
                    {plot.level === 2 && (
                      <div className="flex flex-col items-center">
                        <div className="h-0 w-0 border-r-[26px] border-b-[14px] border-l-[26px] border-r-transparent border-b-[#B8523B] border-l-transparent" />
                        <div className="flex h-7 w-12 items-end justify-center border-2 border-[#17212E] bg-[#EFE6D2]">
                          <div className="h-4 w-3 bg-[#6E4F33]" />
                        </div>
                      </div>
                    )}
                    {plot.level === 3 && (
                      <div className="flex flex-col items-center">
                        <div className="h-0 w-0 border-r-[32px] border-b-[14px] border-l-[32px] border-r-transparent border-b-[#A5412D] border-l-transparent" />
                        <div className="flex h-9 w-16 items-end justify-around border-2 border-[#17212E] bg-[#E8D5B7] px-1">
                          <div className="mb-3 h-3 w-2.5 bg-[#2E5B88]" />
                          <div className="h-5 w-4 bg-[#6E4F33]" />
                          <div className="mb-3 h-3 w-2.5 bg-[#2E5B88]" />
                        </div>
                      </div>
                    )}
                    {plot.level === 4 && (
                      <div className="flex flex-col items-center">
                        <div className="h-2.5 w-3 rounded-t bg-[#C9821E]" />
                        <div className="h-0 w-0 border-r-[36px] border-b-[14px] border-l-[36px] border-r-transparent border-b-[#1C3E63] border-l-transparent" />
                        <div className="flex h-9 w-18 items-end justify-around border-2 border-[#17212E] bg-[#FFF8EA] px-1">
                          <div className="mb-3 h-3.5 w-2.5 bg-[#C9821E]" />
                          <div className="h-5 w-4 bg-[#17212E]" />
                          <div className="mb-3 h-3.5 w-2.5 bg-[#C9821E]" />
                        </div>
                      </div>
                    )}
                  </div>
                  <span className="mt-1 whitespace-nowrap text-[10px] font-semibold text-[#17212E]">
                    {tier.label}
                  </span>
                  {ready && (
                    <span className="mt-0.5 flex items-center gap-0.5 whitespace-nowrap rounded bg-[#176649] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                      <Coins className="h-2.5 w-2.5" />+{getRentAmount(plot)}
                    </span>
                  )}
                </button>
              );
            })}

            <div
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                transition: 'left 180ms ease-out, top 180ms ease-out',
              }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-3/4 drop-shadow-md"
            >
              <AvatarSvg
                avatar={state.avatar}
                itemLevels={state.itemLevels}
                size={54}
                variant="full"
                facing={facing}
              />
            </div>

            {floatText && (
              <div
                key={floatText.id}
                style={{ left: `${floatText.x}%`, top: `${floatText.y}%` }}
                className={`animate-float-up pointer-events-none absolute -translate-x-1/2 whitespace-nowrap font-mono text-sm font-bold drop-shadow ${floatText.tone ?? 'text-[#176649]'}`}
              >
                {floatText.text}
              </div>
            )}
          </div>

          <div className="mt-2.5 flex items-center justify-between text-xs text-[#5A6472]">
            <span className="flex items-center gap-1.5">
              <Navigation className="h-3.5 w-3.5" />
              Click map or use arrow keys · {totalBuilt}/{state.cityPlots.length} Built
            </span>
            <span className="font-mono tabular-nums">
              Energy: {state.energy}/{state.maxEnergy}
            </span>
          </div>
        </div>

        {/* Selected Lot Builder Panel */}
        <aside className="flex flex-col justify-between rounded-2xl border border-[#E0DBD0] bg-white p-5 lg:col-span-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[#E0DBD0] pb-3">
              <Building2 className="h-5 w-5 text-[#1C3E63]" />
              <div>
                <h3 className="font-display text-base font-semibold text-[#17212E]">
                  {selectedPlot.name}
                </h3>
                <p className="text-xs text-[#5A6472]">
                  Tier {selectedPlot.level}/4 · {currentTier.label}
                </p>
              </div>
            </div>

            {selectedPlot.level > 0 && (
              <div className="rounded-xl bg-[#F6F5F0] p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#5A6472]">Rent Payout</span>
                  <span className="font-mono font-semibold text-[#176649] tabular-nums">
                    +{getRentAmount(selectedPlot)} Coins / 25s
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!isRentReady(selectedPlot)}
                  onClick={() => {
                    const amount = getRentAmount(selectedPlot);
                    onCollectRent(selectedPlot.id, amount);
                    sfx.coin(state.soundEnabled);
                    triggerFloat(`+${amount} Coins`, selectedPlot.xPct, selectedPlot.yPct - 8);
                  }}
                  className={`btn-tactile mt-3 w-full rounded-lg px-3 py-2 text-xs font-medium ${
                    isRentReady(selectedPlot)
                      ? 'bg-[#176649] text-white hover:bg-[#12513A]'
                      : 'cursor-not-allowed bg-[#E6E2D8] text-[#5A6472]'
                  }`}
                >
                  {isRentReady(selectedPlot)
                    ? `Collect Rent (+${getRentAmount(selectedPlot)} Coins)`
                    : `Ready in ${Math.max(1, Math.ceil((currentTier.rentIntervalSec * 1000 - (nowMs - selectedPlot.lastCollectedAt)) / 1000))}s`}
                </button>
              </div>
            )}

            {nextTier ? (
              <div className="space-y-3">
                <div className="text-xs font-medium text-[#5A6472]">
                  Next Upgrade: <span className="font-semibold text-[#17212E]">{nextTier.label}</span>
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#5A6472]">Build Cost</span>
                    <span className="font-mono font-semibold text-[#17212E] tabular-nums">
                      {upgradeCoins} Coins{upgradeCash > 0 ? ` · $${upgradeCash}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#5A6472]">New Rent</span>
                    <span className="font-mono font-semibold text-[#176649] tabular-nums">
                      +{Math.round(nextTier.rentCoins * stats.rewardMultiplier)} Coins / 25s
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => {
                    onUpgradePlot(selectedPlot.id, nextTier.level, upgradeCoins, upgradeCash);
                    sfx.build(state.soundEnabled);
                    triggerFloat(`Built ${nextTier.label}`, selectedPlot.xPct, selectedPlot.yPct - 8);
                  }}
                  className={`btn-tactile flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium ${
                    canAfford
                      ? 'bg-[#17212E] text-white hover:bg-[#263547]'
                      : 'cursor-not-allowed bg-[#EFECE4] text-[#5A6472]'
                  }`}
                >
                  <Hammer className="h-4 w-4" />
                  {selectedPlot.level === 0 ? 'Build Foundation' : 'Upgrade House'}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl bg-[#FDF8EF] p-3.5 text-xs font-medium text-[#A56912]">
                <Sparkles className="h-4 w-4" />
                This lot is upgraded to a Grand Estate.
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onGoToPuzzles}
            className="btn-tactile mt-5 w-full rounded-lg border border-[#E0DBD0] bg-white px-4 py-2 text-xs font-medium text-[#17212E] hover:bg-[#F6F5F0]"
          >
            Earn Coins in Puzzles
          </button>
        </aside>
      </div>
    </div>
  );
}
