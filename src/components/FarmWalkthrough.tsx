import { useEffect, useState } from 'react';
import { Droplets, Lock, Sprout, Wheat } from 'lucide-react';
import { sfx } from '../game/audio';
import { CROP_DEFS } from '../game/data';
import { getPlayerStats } from '../game/storage';
import type { FarmPlot, PlayerState } from '../game/types';
import { AvatarSvg } from './AvatarSvg';

interface FarmWalkthroughProps {
  state: PlayerState;
  onUnlockPass: () => void;
  onTillPlot: (plotId: string) => void;
  onPlantPlot: (plotId: string, cropId: string, costCoins: number) => void;
  onWaterPlot: (plotId: string) => void;
  onHarvestPlot: (plotId: string, coinsEarned: number, cashEarned: number, xpEarned: number) => void;
  onGoToPuzzles: () => void;
}

export function FarmWalkthrough({
  state,
  onUnlockPass,
  onTillPlot,
  onPlantPlot,
  onWaterPlot,
  onHarvestPlot,
  onGoToPuzzles,
}: FarmWalkthroughProps) {
  const unlocked = state.unlockedPlaces.includes('farm');
  const stats = getPlayerStats(state);
  const [selectedCropId, setSelectedCropId] = useState(CROP_DEFS[0].id);
  const [avatarPos, setAvatarPos] = useState({ x: 50, y: 78 });
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [nowMs, setNowMs] = useState(Date.now());
  const [feedback, setFeedback] = useState<string | null>(null);

  const hasCopperCan = state.avatar.equippedToolId === 'tool_watering_can';

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  if (!unlocked) {
    return (
      <div className="overflow-hidden rounded-2xl border border-[#E0DBD0] bg-white">
        <div className="grid grid-cols-1 items-stretch md:grid-cols-12">
          <div className="relative min-h-[260px] md:col-span-6">
            <img
              src="/src/assets/images/puzzle_valley_farm_1798249596528.jpg"
              alt="Sunlit Valley Farm"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#17212E]/70 via-[#17212E]/20 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <div className="text-xs font-medium text-[#F0CA6C]">Valley Farm · Online Pass</div>
              <h2 className="mt-0.5 font-display text-2xl font-semibold">
                Sunlit Farm Walk-Through
              </h2>
            </div>
          </div>

          <div className="flex flex-col justify-between p-6 md:col-span-6 md:p-8">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium text-[#17212E]">
                <Lock className="h-4 w-4 text-[#C9821E]" />
                Requires $1.00 Farm Online Pass (Permanent)
              </div>
              <p className="text-sm leading-relaxed text-[#5A6472]">
                Walk your customized adventurer across 8 fertile valley plots. Till soil, plant seeds, water crops, and harvest golden produce at prices scaled by your Rank ({stats.rewardMultiplier.toFixed(2)}x).
              </p>
              <ul className="space-y-2 border-t border-[#E0DBD0] pt-4 text-xs text-[#5A6472]">
                <li>· Includes +180 Coins &amp; +$10 Cash starter bonus</li>
                <li>· 4 crop tiers from Sunwheat to Gold Orchids</li>
                <li>· Equip the Copper Farm Can for faster growth &amp; higher sale prices</li>
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onUnlockPass}
                className="btn-tactile rounded-lg bg-[#176649] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#12513A]"
              >
                Unlock Farm Pass ($1.00)
              </button>
              <button
                type="button"
                onClick={onGoToPuzzles}
                className="btn-tactile rounded-lg border border-[#E0DBD0] bg-white px-4 py-2.5 text-sm font-medium text-[#17212E] hover:bg-[#F6F5F0]"
              >
                Earn Coins in Puzzles
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const selectedCrop = CROP_DEFS.find((c) => c.id === selectedCropId) ?? CROP_DEFS[0];

  const getPlotProgress = (plot: FarmPlot) => {
    if (!plot.cropId || !plot.plantedAt) return { crop: null, pct: 0, ready: false, secLeft: 0 };
    const crop = CROP_DEFS.find((c) => c.id === plot.cropId) ?? null;
    if (!crop) return { crop: null, pct: 0, ready: false, secLeft: 0 };
    const speedBoost = (plot.watered ? 1.45 : 1) * (hasCopperCan ? 1.25 : 1);
    const effectiveSec = crop.growSeconds / speedBoost;
    const elapsed = (nowMs - plot.plantedAt) / 1000;
    const pct = Math.min(100, (elapsed / effectiveSec) * 100);
    return {
      crop,
      pct,
      ready: pct >= 100,
      secLeft: Math.max(0, Math.ceil(effectiveSec - elapsed)),
    };
  };

  const announce = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((cur) => (cur === msg ? null : cur)), 2000);
  };

  const handlePlotAction = (plot: FarmPlot) => {
    const col = plot.index % 4;
    const row = Math.floor(plot.index / 4);
    const targetX = 20 + col * 20;
    const targetY = 38 + row * 28;
    setFacing(targetX < avatarPos.x ? 'left' : 'right');
    setAvatarPos({ x: targetX, y: targetY + 12 });

    if (!plot.tilled) {
      onTillPlot(plot.id);
      sfx.build(state.soundEnabled);
      announce('Soil tilled and ready for seeds.');
      return;
    }

    if (!plot.cropId) {
      if (state.coins < selectedCrop.seedCostCoins) {
        sfx.wrong(state.soundEnabled);
        announce(`Need ${selectedCrop.seedCostCoins} Coins to plant ${selectedCrop.name}.`);
        return;
      }
      onPlantPlot(plot.id, selectedCrop.id, selectedCrop.seedCostCoins);
      sfx.snap(state.soundEnabled);
      announce(`Planted ${selectedCrop.name}. Click again to water!`);
      return;
    }

    const prog = getPlotProgress(plot);
    if (prog.ready && prog.crop) {
      const bonusMult = stats.rewardMultiplier * (hasCopperCan ? 1.2 : 1);
      const coinsEarned = Math.round(prog.crop.sellCoins * bonusMult);
      const cashEarned = Math.max(1, Math.round(prog.crop.sellCash * bonusMult));
      onHarvestPlot(plot.id, coinsEarned, cashEarned, prog.crop.xpReward);
      sfx.coin(state.soundEnabled);
      announce(`Harvested ${prog.crop.name}: +${coinsEarned} Coins · +$${cashEarned} Cash`);
      return;
    }

    if (!plot.watered) {
      onWaterPlot(plot.id);
      sfx.water(state.soundEnabled);
      announce('Watered! Growth accelerated.');
      return;
    }

    announce(`Growing... ready in ${prog.secLeft}s`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#17212E]">
            Sunlit Valley Farm
          </h2>
          <p className="text-xs text-[#5A6472]">
            Click any soil plot to Till → Plant → Water → Harvest.
            {hasCopperCan ? ' Copper Farm Can active: +20% sell price & faster growth.' : ''}
          </p>
        </div>
        <div className="font-mono text-xs text-[#176649] tabular-nums">
          {feedback ?? `${stats.rewardMultiplier.toFixed(2)}x Crop Sale Multiplier`}
        </div>
      </div>

      {/* Seed selector toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E0DBD0] bg-white p-3">
        <span className="px-2 text-xs font-medium text-[#5A6472]">Active Seed:</span>
        {CROP_DEFS.map((crop) => {
          const active = crop.id === selectedCropId;
          const sellEst = Math.round(crop.sellCoins * stats.rewardMultiplier * (hasCopperCan ? 1.2 : 1));
          return (
            <button
              key={crop.id}
              type="button"
              onClick={() => setSelectedCropId(crop.id)}
              className={`btn-tactile flex items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium ${
                active
                  ? 'border-[#176649] bg-[#EEF6F2] text-[#176649]'
                  : 'border-[#E0DBD0] bg-[#F6F5F0] text-[#17212E] hover:bg-white'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: crop.color }}
              />
              <span>{crop.name}</span>
              <span className="font-mono text-[11px] text-[#5A6472] tabular-nums">
                {crop.seedCostCoins}→{sellEst}
              </span>
            </button>
          );
        })}
      </div>

      {/* Walkable Field */}
      <div className="relative overflow-hidden rounded-2xl border border-[#C7BFAB] bg-[#DCE4C9] p-5 sm:p-8">
        {/* Background barn accent strip */}
        <div className="mb-6 flex items-center justify-between border-b border-[#B7C39F] pb-3 text-xs text-[#3C4D33]">
          <span className="flex items-center gap-1.5 font-medium">
            <Wheat className="h-4 w-4 text-[#A56912]" />
            8 Terraced Farm Plots
          </span>
          <span>Click any plot to send {state.avatar.name} over</span>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {state.farmPlots.map((plot) => {
            const prog = getPlotProgress(plot);
            return (
              <button
                key={plot.id}
                type="button"
                onClick={() => handlePlotAction(plot)}
                className={`btn-tactile flex aspect-[4/3] flex-col items-center justify-between rounded-xl border-2 p-3 text-center ${
                  !plot.tilled
                    ? 'border-[#9DAE82] bg-[#BFCFA1] hover:border-[#176649]'
                    : prog.ready
                    ? 'border-[#C9821E] bg-[#6E492D] ring-2 ring-[#C9821E]/40'
                    : plot.watered
                    ? 'border-[#3C2819] bg-[#523721]'
                    : 'border-[#5D3F28] bg-[#7A5438]'
                }`}
              >
                <div className="flex w-full items-center justify-between text-[10px] font-medium">
                  <span className={plot.tilled ? 'text-[#F0E6D6]' : 'text-[#31412A]'}>
                    Plot {plot.index + 1}
                  </span>
                  {plot.cropId && plot.watered && !prog.ready && (
                    <Droplets className="h-3.5 w-3.5 text-[#87CEF0]" />
                  )}
                </div>

                <div className="flex flex-col items-center">
                  {!plot.tilled ? (
                    <span className="text-xs font-semibold text-[#2E3F27]">Tap to Till</span>
                  ) : !plot.cropId ? (
                    <Sprout className="h-7 w-7 text-[#D9CEBC]/75" />
                  ) : prog.ready && prog.crop ? (
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#FFF8E6] shadow"
                      style={{ backgroundColor: prog.crop.color }}
                    >
                      <Wheat className="h-5 w-5 text-white" />
                    </div>
                  ) : prog.crop ? (
                    <div className="flex flex-col items-center gap-1">
                      <div
                        className="h-5 w-5 rounded-full border border-white/50"
                        style={{
                          backgroundColor: prog.crop.leafColor,
                          transform: `scale(${0.65 + prog.pct / 200})`,
                        }}
                      />
                    </div>
                  ) : null}
                </div>

                <div className="w-full">
                  {!plot.tilled ? (
                    <span className="text-[11px] text-[#3B4E32]">Wild Grass</span>
                  ) : !plot.cropId ? (
                    <span className="text-[11px] font-medium text-[#F0E6D6]">
                      Plant {selectedCrop.name}
                    </span>
                  ) : prog.ready && prog.crop ? (
                    <span className="block rounded bg-[#C9821E] px-2 py-0.5 text-[11px] font-semibold text-white">
                      Harvest
                    </span>
                  ) : (
                    <div className="space-y-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/30">
                        <div
                          className="h-full bg-[#AEE8CE] transition-all duration-300"
                          style={{ width: `${prog.pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] text-[#EFE6D6] tabular-nums">
                        {plot.watered ? `${prog.secLeft}s left` : 'Tap to water'}
                      </span>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Positioned walker avatar overlay */}
        <div
          style={{
            left: `${avatarPos.x}%`,
            top: `${avatarPos.y}%`,
            transition: 'left 260ms ease-out, top 260ms ease-out',
          }}
          className="pointer-events-none absolute hidden -translate-x-1/2 -translate-y-1/2 drop-shadow-md md:block"
        >
          <AvatarSvg
            avatar={state.avatar}
            itemLevels={state.itemLevels}
            size={58}
            variant="full"
            facing={facing}
          />
        </div>
      </div>
    </div>
  );
}
