import { useEffect, useState } from 'react';
import { CheckCircle2, Play, Smartphone, X } from 'lucide-react';
import { DAILY_AD_ALLOWANCE, PLAYSTORE_AD_SLOTS, type PlayStoreAdSlot } from '../game/data';
import { getAdsWatchedToday, getPlayerStats } from '../game/storage';
import type { PlayerState } from '../game/types';

interface AdBonusModalProps {
  state: PlayerState;
  onClaimAdBonus: (slot: PlayStoreAdSlot, cashEarned: number, coinsEarned: number) => void;
  onClose: () => void;
}

export function AdBonusModal({ state, onClaimAdBonus, onClose }: AdBonusModalProps) {
  const stats = getPlayerStats(state);
  const usedToday = getAdsWatchedToday(state);
  const remaining = Math.max(0, DAILY_AD_ALLOWANCE - usedToday);

  const [activeSlot, setActiveSlot] = useState<PlayStoreAdSlot | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [readyToClaim, setReadyToClaim] = useState(false);

  useEffect(() => {
    if (!activeSlot || readyToClaim) return;
    if (secondsLeft <= 0) {
      setReadyToClaim(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [activeSlot, secondsLeft, readyToClaim]);

  const startAd = (slot: PlayStoreAdSlot) => {
    if (remaining <= 0) return;
    setActiveSlot(slot);
    setSecondsLeft(slot.durationSec);
    setReadyToClaim(false);
  };

  const handleClaim = () => {
    if (!activeSlot || !readyToClaim) return;
    const cashEarned = Math.max(1, Math.round(activeSlot.baseCashReward * stats.rewardMultiplier));
    const coinsEarned = Math.round(activeSlot.baseCoinsReward * stats.rewardMultiplier);
    onClaimAdBonus(activeSlot, cashEarned, coinsEarned);
    setActiveSlot(null);
    setReadyToClaim(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17212E]/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Play Store Ad Bonus Allowance"
    >
      <div className="animate-panel-in flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E0DBD0] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E0DBD0] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF6F2] text-[#176649]">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-[#17212E]">
                Play Store Ad Bonus Allowance
              </h2>
              <p className="font-mono text-xs text-[#5A6472] tabular-nums">
                {remaining}/{DAILY_AD_ALLOWANCE} daily claims left · Earned ${state.totalAdCashEarned} total
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile flex h-9 w-9 items-center justify-center rounded-lg text-[#5A6472] hover:bg-[#EFECE4]"
            aria-label="Close ad bonus modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeSlot ? (
            <div className="space-y-4">
              <div className="relative overflow-hidden rounded-2xl border border-[#E0DBD0] bg-[#17212E]">
                <img
                  src={activeSlot.image}
                  alt={activeSlot.headline}
                  referrerPolicy="no-referrer"
                  className="aspect-[16/9] w-full object-cover opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#17212E]/90 via-[#17212E]/25 to-transparent" />
                <div className="absolute left-4 top-4 text-xs font-medium text-[#F0CA6C]">
                  Simulated Play Store Promo · {activeSlot.publisher}
                </div>
                <div className="absolute bottom-4 left-5 right-5 text-white">
                  <div className="text-xs text-white/80">{activeSlot.category}</div>
                  <h3 className="mt-0.5 font-display text-2xl font-semibold">
                    {activeSlot.appTitle}
                  </h3>
                  <p className="mt-1 max-w-lg text-xs leading-relaxed text-white/85">
                    {activeSlot.body}
                  </p>
                </div>
              </div>

              {/* Countdown bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#5A6472]">
                  <span>
                    {readyToClaim
                      ? 'Ad preview finished — claim your extra Cash bonus!'
                      : `Viewing game promo... ${secondsLeft}s remaining`}
                  </span>
                  <span className="font-mono font-semibold text-[#176649] tabular-nums">
                    +${Math.max(1, Math.round(activeSlot.baseCashReward * stats.rewardMultiplier))} Cash · +{Math.round(activeSlot.baseCoinsReward * stats.rewardMultiplier)} Coins
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#EFECE4]">
                  <div
                    className="h-full bg-[#176649] transition-all duration-700 ease-linear"
                    style={{
                      width: `${Math.min(100, ((activeSlot.durationSec - secondsLeft) / activeSlot.durationSec) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSlot(null);
                    setReadyToClaim(false);
                  }}
                  className="btn-tactile rounded-lg border border-[#E0DBD0] bg-white px-4 py-2.5 text-sm font-medium text-[#17212E] hover:bg-[#F6F5F0]"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={!readyToClaim}
                  onClick={handleClaim}
                  className={`btn-tactile flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium ${
                    readyToClaim
                      ? 'bg-[#176649] text-white hover:bg-[#12513A]'
                      : 'cursor-not-allowed bg-[#EFECE4] text-[#5A6472]'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {readyToClaim ? 'Claim Cash Bonus' : `Wait ${secondsLeft}s`}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#F6F5F0] p-3.5 text-xs text-[#5A6472]">
                Tap any Play Store promo about <span className="font-semibold text-[#17212E]">Wayfare</span> below to earn extra Cash, Coins, and Energy. Payouts scale with your Rank ({stats.rewardMultiplier.toFixed(2)}x). Demo mode — no external ad tracking or redirects.
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {PLAYSTORE_AD_SLOTS.map((slot) => {
                  const estCash = Math.max(1, Math.round(slot.baseCashReward * stats.rewardMultiplier));
                  const estCoins = Math.round(slot.baseCoinsReward * stats.rewardMultiplier);

                  return (
                    <article
                      key={slot.id}
                      className="flex flex-col overflow-hidden rounded-xl border border-[#E0DBD0] bg-white"
                    >
                      <div className="relative aspect-[16/9] overflow-hidden bg-[#EFECE4]">
                        <img
                          src={slot.image}
                          alt={slot.appTitle}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#17212E]/75 via-transparent to-transparent" />
                        <div className="absolute bottom-2 left-3 right-3 text-xs font-medium text-white">
                          {slot.appTitle}
                        </div>
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-3.5">
                        <div>
                          <div className="text-[11px] text-[#5A6472]">
                            {slot.category} · {slot.durationSec}s preview
                          </div>
                          <h3 className="mt-0.5 font-display text-sm font-semibold text-[#17212E]">
                            {slot.headline}
                          </h3>
                          <div className="mt-2 font-mono text-xs font-semibold text-[#176649] tabular-nums">
                            +${estCash} Cash · +{estCoins} Coins
                            {slot.energyBonus > 0 ? ` · +${slot.energyBonus} Energy` : ''}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={remaining <= 0}
                          onClick={() => startAd(slot)}
                          className={`btn-tactile mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium ${
                            remaining > 0
                              ? 'bg-[#17212E] text-white hover:bg-[#263547]'
                              : 'cursor-not-allowed bg-[#EFECE4] text-[#5A6472]'
                          }`}
                        >
                          <Play className="h-3.5 w-3.5" />
                          {remaining > 0 ? slot.ctaText : 'Daily Limit Reached'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#E0DBD0] bg-[#F6F5F0] px-6 py-3 text-xs text-[#5A6472]">
          <span>Allowance resets every day (local demo)</span>
          <span className="font-mono font-semibold text-[#17212E] tabular-nums">
            Balance: ${state.cash} Cash
          </span>
        </div>
      </div>
    </div>
  );
}
