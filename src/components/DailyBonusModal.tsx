import { Check, Gift, X } from 'lucide-react';
import { DAILY_BONUS_DAYS, ITEM_BY_ID } from '../game/data';
import { canClaimDailyBonus } from '../game/storage';
import type { PlayerState } from '../game/types';

interface DailyBonusModalProps {
  state: PlayerState;
  onClaim: () => void;
  onClose: () => void;
}

export function DailyBonusModal({ state, onClaim, onClose }: DailyBonusModalProps) {
  const claimable = canClaimDailyBonus(state);
  const currentCycleIndex = state.dailyStreak % 7;
  const activeDayNumber = claimable ? currentCycleIndex + 1 : currentCycleIndex === 0 && state.dailyStreak > 0 ? 7 : currentCycleIndex;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17212E]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Daily Bonus"
    >
      <div className="animate-panel-in w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E0DBD0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E0DBD0] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF4E3] text-[#C9821E]">
              <Gift className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-[#17212E]">
                Daily Bonus
              </h2>
              <p className="text-xs text-[#5A6472]">
                Current streak: {state.dailyStreak} day{state.dailyStreak === 1 ? '' : 's'} · Claim daily for Coins, Cash, Energy &amp; gear.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile flex h-10 w-10 items-center justify-center rounded-lg text-[#5A6472] hover:bg-[#EFECE4]"
            aria-label="Close daily bonus"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {DAILY_BONUS_DAYS.map((day) => {
              const isClaimed = claimable
                ? day.day <= currentCycleIndex
                : day.day <= activeDayNumber;
              const isToday = claimable && day.day === activeDayNumber;
              const bonusItem = day.rewardItemId ? ITEM_BY_ID[day.rewardItemId] : null;

              return (
                <div
                  key={day.day}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                    day.day === 7 ? 'col-span-2 sm:col-span-2' : ''
                  } ${
                    isToday
                      ? 'border-[#C9821E] bg-[#FDF8EF]'
                      : isClaimed
                      ? 'border-[#E0DBD0] bg-[#F6F5F0] opacity-75'
                      : 'border-[#E0DBD0] bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-medium text-[#5A6472] tabular-nums">
                      Day {day.day}
                    </span>
                    {isClaimed && <Check className="h-4 w-4 text-[#176649]" />}
                  </div>

                  <div className="mt-2.5 space-y-0.5">
                    <div className="font-mono text-sm font-semibold text-[#17212E] tabular-nums">
                      +{day.coins} Coins
                    </div>
                    <div className="font-mono text-xs text-[#176649] tabular-nums">
                      +${day.cash} Cash · +{day.energy} Energy
                    </div>
                    {bonusItem && (
                      <div className="pt-1 text-xs font-medium text-[#C9821E]">
                        Unlock: {bonusItem.name}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-[#E0DBD0] pt-4">
            <span className="text-xs text-[#5A6472]">
              {claimable
                ? `Day ${activeDayNumber} reward is ready to collect.`
                : 'Today’s bonus is claimed. Come back tomorrow for the next tier.'}
            </span>
            <button
              type="button"
              onClick={onClaim}
              disabled={!claimable}
              className={`btn-tactile whitespace-nowrap rounded-lg px-5 py-2.5 text-sm font-medium ${
                claimable
                  ? 'bg-[#C9821E] text-white hover:bg-[#A56912]'
                  : 'cursor-not-allowed bg-[#EFECE4] text-[#5A6472]'
              }`}
            >
              {claimable ? `Claim Day ${activeDayNumber}` : 'Claimed Today'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
