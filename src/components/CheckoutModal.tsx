import { CheckCircle2, ShieldCheck, X, Zap } from 'lucide-react';
import type { CheckoutProduct } from '../game/types';

interface CheckoutModalProps {
  product: CheckoutProduct;
  currentEnergy: number;
  maxEnergy: number;
  onConfirm: (product: CheckoutProduct) => void;
  onClose: () => void;
}

export function CheckoutModal({
  product,
  currentEnergy,
  maxEnergy,
  onConfirm,
  onClose,
}: CheckoutModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17212E]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Store Checkout"
    >
      <div className="animate-panel-in w-full max-w-md overflow-hidden rounded-2xl border border-[#E0DBD0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E0DBD0] px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#17212E]">
              Online Store Checkout
            </h2>
            <p className="text-xs text-[#5A6472]">Simulated in-game purchase (no real charge)</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile flex h-9 w-9 items-center justify-center rounded-lg text-[#5A6472] hover:bg-[#EFECE4]"
            aria-label="Close checkout"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="rounded-xl border border-[#E0DBD0] bg-[#F6F5F0] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-[#17212E]">
                  {product.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5A6472]">
                  {product.subtitle}
                </p>
              </div>
              <div className="shrink-0 font-mono text-lg font-semibold text-[#17212E] tabular-nums">
                ${product.priceUsd.toFixed(2)}
              </div>
            </div>

            <div className="mt-3 border-t border-[#E0DBD0] pt-3 text-xs font-medium text-[#176649]">
              Includes: {product.bonusLabel}
            </div>
          </div>

          {product.kind === 'energy' && (
            <div className="flex items-center justify-between rounded-lg bg-[#FDF8EF] px-3.5 py-2.5 text-xs text-[#17212E]">
              <span className="flex items-center gap-1.5 font-medium">
                <Zap className="h-4 w-4 text-[#C9821E]" />
                Energy after recharge
              </span>
              <span className="font-mono font-semibold tabular-nums">
                {currentEnergy}/{maxEnergy} → {Math.min(maxEnergy, currentEnergy + (product.energyGrant ?? 5))}/{maxEnergy}
              </span>
            </div>
          )}

          <div className="flex items-start gap-2.5 text-xs text-[#5A6472]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#176649]" />
            <span>
              Demo store mode: clicking Pay adds your items immediately to your local save without charging any card.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-tactile rounded-lg border border-[#E0DBD0] bg-white px-4 py-2.5 text-sm font-medium text-[#17212E] hover:bg-[#F6F5F0]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onConfirm(product)}
              className="btn-tactile flex items-center gap-2 rounded-lg bg-[#C9821E] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#A56912]"
            >
              <CheckCircle2 className="h-4 w-4" />
              Pay ${product.priceUsd.toFixed(2)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
