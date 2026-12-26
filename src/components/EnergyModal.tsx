import { CreditCard, Coins, DollarSign, X, Zap } from 'lucide-react';
import { ENERGY_BUY_OPTIONS, MAX_ENERGY } from '../game/data';
import type { PlayerState } from '../game/types';

interface EnergyModalProps {
  state: PlayerState;
  reason?: string;
  onBuyWithCurrency: (energy: number, currency: 'coins' | 'cash', cost: number) => void;
  onBuyOnline: () => void;
  onOpenAds: () => void;
  onClose: () => void;
}

export function EnergyModal({
  state,
  reason,
  onBuyWithCurrency,
  onBuyOnline,
  onOpenAds,
  onClose,
}: EnergyModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17212E]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Recharge Energy"
    >
      <div className="animate-panel-in w-full max-w-lg overflow-hidden rounded-2xl border border-[#E0DBD0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E0DBD0] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF4E3] text-[#C9821E]">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-[#17212E]">
                Recharge Energy
              </h2>
              <p className="font-mono text-xs text-[#5A6472] tabular-nums">
                Current: {state.energy}/{MAX_ENERGY} bars · Coins: {state.coins.toLocaleString()} · Cash: ${state.cash}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile flex h-9 w-9 items-center justify-center rounded-lg text-[#5A6472] hover:bg-[#EFECE4]"
            aria-label="Close recharge modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {reason && (
            <div className="rounded-lg bg-[#FDF8EF] px-3.5 py-2.5 text-xs font-medium text-[#A56912]">
              {reason}
            </div>
          )}

          {/* Coins & Cash Instant Refills */}
          <div className="space-y-2.5">
            <div className="text-xs font-medium text-[#5A6472]">
              Buy energy with Coins or Cash
            </div>
            {ENERGY_BUY_OPTIONS.map((opt) => {
              const balance = opt.currency === 'coins' ? state.coins : state.cash;
              const canAfford = balance >= opt.cost;
              const atFull = state.energy >= MAX_ENERGY;
              const disabled = !canAfford || atFull;

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onBuyWithCurrency(opt.energy, opt.currency, opt.cost)}
                  className={`btn-tactile flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left ${
                    disabled
                      ? 'cursor-not-allowed border-[#E0DBD0] bg-[#F6F5F0] opacity-65'
                      : 'border-[#E0DBD0] bg-white hover:border-[#C9821E] hover:bg-[#FDF8EF]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        opt.currency === 'coins'
                          ? 'bg-[#FDF4E3] text-[#C9821E]'
                          : 'bg-[#EEF6F2] text-[#176649]'
                      }`}
                    >
                      {opt.currency === 'coins' ? (
                        <Coins className="h-4 w-4" />
                      ) : (
                        <DollarSign className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#17212E]">
                        {opt.label}
                      </div>
                      <div className="text-xs text-[#5A6472]">{opt.note}</div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-semibold text-[#17212E] tabular-nums">
                    {opt.currency === 'coins' ? `${opt.cost} Coins` : `$${opt.cost} Cash`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Online $1.00 option */}
          <div className="space-y-2.5 border-t border-[#E0DBD0] pt-4">
            <div className="text-xs font-medium text-[#5A6472]">
              Online demo checkout or free ad bonus
            </div>
            <button
              type="button"
              onClick={onBuyOnline}
              disabled={state.energy >= MAX_ENERGY}
              className="btn-tactile flex w-full items-center justify-between rounded-xl bg-[#17212E] px-4 py-3 text-white hover:bg-[#263547] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="flex items-center gap-2 text-sm font-medium">
                <CreditCard className="h-4 w-4" />
                +5 Energy Bar (Online)
              </span>
              <span className="font-mono text-sm font-semibold tabular-nums">$1.00</span>
            </button>
            <button
              type="button"
              onClick={onOpenAds}
              className="btn-tactile flex w-full items-center justify-between rounded-xl border border-[#176649]/35 bg-[#EEF6F2] px-4 py-2.5 text-xs font-semibold text-[#176649] hover:bg-[#E1EFE7]"
            >
              <span>Earn extra Cash via Play Store Ad Bonus</span>
              <span>Free →</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
