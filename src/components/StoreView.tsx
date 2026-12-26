import { useState } from 'react';
import { ArrowUpCircle, Check, Coins, DollarSign, ShoppingBag, Smartphone, Zap } from 'lucide-react';
import {
  CATALOG_ITEMS,
  DAILY_AD_ALLOWANCE,
  ENERGY_BUY_OPTIONS,
  MAX_ITEM_LEVEL,
  ONLINE_CHECKOUT_PRODUCTS,
  STYLE_THEME_LABELS,
} from '../game/data';
import {
  getAdsWatchedToday,
  getItemLevel,
  getPlayerStats,
  getScaledItemStats,
  getUpgradeCost,
} from '../game/storage';
import type {
  CatalogItem,
  CheckoutProduct,
  ItemCategory,
  PlayerState,
  StyleTheme,
} from '../game/types';
import { AvatarSvg } from './AvatarSvg';

interface StoreViewProps {
  state: PlayerState;
  onStartCheckout: (product: CheckoutProduct) => void;
  onBuyEnergyWithCurrency: (energy: number, currency: 'coins' | 'cash', cost: number) => void;
  onBuyItem: (item: CatalogItem) => void;
  onUpgradeItem: (item: CatalogItem) => void;
  onEquipItem: (itemId: string) => void;
  onOpenAds: () => void;
  onGoToPuzzles: () => void;
}

export function StoreView({
  state,
  onStartCheckout,
  onBuyEnergyWithCurrency,
  onBuyItem,
  onUpgradeItem,
  onEquipItem,
  onOpenAds,
  onGoToPuzzles,
}: StoreViewProps) {
  const [catFilter, setCatFilter] = useState<'all' | ItemCategory>('all');
  const [themeFilter, setThemeFilter] = useState<'all' | StyleTheme>('all');
  const stats = getPlayerStats(state);
  const adsRemaining = Math.max(0, DAILY_AD_ALLOWANCE - getAdsWatchedToday(state));

  const visibleItems = CATALOG_ITEMS.filter((item) => {
    if (catFilter !== 'all' && item.category !== catFilter) return false;
    if (themeFilter !== 'all' && item.theme !== themeFilter) return false;
    if (item.coinPrice === 0 && item.cashPrice === 0 && !state.unlockedItemIds.includes(item.id)) return false;
    return true;
  });

  return (
    <section className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#17212E]">
            Guild &amp; Online Store
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#5A6472]">
            Buy energy with Coins, Cash, or $1 online. Collect and upgrade Modern, Post-Mortem, Gypsy Mummified, and Human Modification garments, weapons &amp; tools to transform their forms and power ({stats.rewardMultiplier.toFixed(2)}x active prize multiplier).
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToPuzzles}
          className="btn-tactile whitespace-nowrap rounded-lg border border-[#E0DBD0] bg-white px-4 py-2 text-xs font-medium text-[#17212E] hover:bg-[#EFECE4]"
        >
          Win Coins in Puzzles
        </button>
      </div>

      {/* Play Store PPC Ad Bonus Allowance Card */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#176649]/30 bg-[#EEF6F2] p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#176649] shadow-sm">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-[#17212E]">
              Play Store Ad Bonus Allowance
            </h2>
            <p className="text-xs text-[#3A5247]">
              Watch short promo cards about Wayfare to claim extra Cash, Coins, and Energy ·{' '}
              <span className="font-mono font-semibold tabular-nums">
                {adsRemaining}/{DAILY_AD_ALLOWANCE} left today
              </span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenAds}
          className="btn-tactile shrink-0 whitespace-nowrap rounded-lg bg-[#176649] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#12513A]"
        >
          {adsRemaining > 0 ? 'Claim Ad Cash Bonus' : 'View Ad Allowance'}
        </button>
      </div>

      {/* Section 1: Buy Energy with Coins / Cash */}
      <div className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-[#E0DBD0] pb-2">
          <h2 className="font-display text-xl font-semibold text-[#17212E]">
            01. Instant Energy Refills (Coins &amp; Cash)
          </h2>
          <span className="font-mono text-xs text-[#5A6472] tabular-nums">
            Energy: {state.energy}/{state.maxEnergy}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {ENERGY_BUY_OPTIONS.map((opt) => {
            const bal = opt.currency === 'coins' ? state.coins : state.cash;
            const disabled = bal < opt.cost || state.energy >= state.maxEnergy;
            return (
              <div
                key={opt.id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[#E0DBD0] bg-white p-4"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      opt.currency === 'coins'
                        ? 'bg-[#FDF4E3] text-[#C9821E]'
                        : 'bg-[#EEF6F2] text-[#176649]'
                    }`}
                  >
                    {opt.currency === 'coins' ? (
                      <Coins className="h-5 w-5" />
                    ) : (
                      <DollarSign className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <div className="font-display text-base font-semibold text-[#17212E]">
                      {opt.label}
                    </div>
                    <div className="text-xs text-[#5A6472]">{opt.note}</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onBuyEnergyWithCurrency(opt.energy, opt.currency, opt.cost)}
                  className={`btn-tactile shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 font-mono text-xs font-semibold tabular-nums ${
                    disabled
                      ? 'cursor-not-allowed bg-[#EFECE4] text-[#5A6472]'
                      : 'bg-[#C9821E] text-white hover:bg-[#A56912]'
                  }`}
                >
                  {opt.currency === 'coins' ? `${opt.cost}C` : `$${opt.cost}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 2: Online Passes & Bundles */}
      <div className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-[#E0DBD0] pb-2">
          <h2 className="font-display text-xl font-semibold text-[#17212E]">
            02. Online Passes &amp; Bundles
          </h2>
          <span className="text-xs text-[#5A6472]">City Free Roam is free to enter (-1 Energy per block)</span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {ONLINE_CHECKOUT_PRODUCTS.map((product) => {
            const ownedPass =
              product.kind === 'pass' &&
              product.passZone !== undefined &&
              state.unlockedPlaces.includes(product.passZone);

            return (
              <div
                key={product.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E0DBD0] bg-white p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5A6472]">
                    <span className="capitalize">
                      {product.kind === 'energy'
                        ? 'Energy Top-Up'
                        : product.kind === 'pass'
                        ? 'World Place Pass'
                        : 'Currency Bundle'}
                    </span>
                    <span className="font-mono font-semibold text-[#17212E] tabular-nums">
                      ${product.priceUsd.toFixed(2)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-semibold text-[#17212E]">
                    {product.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#5A6472]">
                    {product.subtitle}
                  </p>
                  <div className="mt-3 text-xs font-medium text-[#176649]">
                    {product.bonusLabel}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={ownedPass}
                  onClick={() => onStartCheckout(product)}
                  className={`btn-tactile mt-5 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium ${
                    ownedPass
                      ? 'cursor-not-allowed bg-[#EFECE4] text-[#5A6472]'
                      : product.kind === 'energy'
                      ? 'bg-[#C9821E] text-white hover:bg-[#A56912]'
                      : 'bg-[#17212E] text-white hover:bg-[#263547]'
                  }`}
                >
                  {ownedPass ? (
                    <>
                      <Check className="h-4 w-4" />
                      Pass Unlocked
                    </>
                  ) : product.kind === 'energy' ? (
                    <>
                      <Zap className="h-4 w-4" />
                      Recharge (${product.priceUsd.toFixed(2)})
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4" />
                      Buy for ${product.priceUsd.toFixed(2)}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 3: Garments, Modifications, Weapons & Tools (Upgradeable Lv.1–5) */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 border-b border-[#E0DBD0] pb-3 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="font-display text-xl font-semibold text-[#17212E]">
            03. Costumes, Modifications &amp; Weapons (5-Form Cyber Evolution)
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-[#EFECE4] p-1">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'costume', label: 'Costumes' },
                  { id: 'modification', label: 'Mods' },
                  { id: 'tool', label: 'Weapons' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCatFilter(f.id)}
                  className={`btn-tactile whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium ${
                    catFilter === f.id
                      ? 'bg-white text-[#17212E] shadow-sm'
                      : 'text-[#5A6472] hover:text-[#17212E]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Style theme selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All Styles' },
              { id: 'celestial_fiend', label: 'Angel & Devil' },
              { id: 'beast_spirit', label: 'Beast & Ghost' },
              { id: 'undead_cyber', label: 'Skeleton & Zombie' },
              { id: 'modern', label: 'Modern' },
              { id: 'postmortem', label: 'Post-Mortem' },
              { id: 'gypsy_mummy', label: 'Gypsy Mummified' },
              { id: 'human_mod', label: 'Human Mod' },
            ] as const
          ).map((tf) => (
            <button
              key={tf.id}
              type="button"
              onClick={() => setThemeFilter(tf.id)}
              className={`btn-tactile whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium ${
                themeFilter === tf.id
                  ? 'border-[#17212E] bg-[#17212E] text-white'
                  : 'border-[#E0DBD0] bg-white text-[#5A6472] hover:text-[#17212E]'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => {
            const owned = state.unlockedItemIds.includes(item.id);
            const lvl = getItemLevel(state, item.id);
            const scaled = getScaledItemStats(item, lvl);
            const nextForm = lvl < MAX_ITEM_LEVEL ? item.formNames[lvl] : null;
            const upgradeCost = getUpgradeCost(item, lvl);
            const canUpgrade =
              owned &&
              lvl < MAX_ITEM_LEVEL &&
              state.coins >= upgradeCost.coinCost &&
              state.cash >= upgradeCost.cashCost;

            const equipped =
              state.avatar.equippedCostumeId === item.id ||
              state.avatar.equippedModId === item.id ||
              state.avatar.equippedToolId === item.id;
            const canAfford =
              state.coins >= item.coinPrice && state.cash >= item.cashPrice;

            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 ${
                  equipped ? 'border-[#C9821E] bg-[#FDF8EF]' : 'border-[#E0DBD0] bg-white'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    {item.category === 'costume' ? (
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-[#E0DBD0] bg-[#F6F5F0]">
                        <AvatarSvg
                          avatar={{ ...state.avatar, equippedCostumeId: item.id }}
                          overrideCostumeLevel={owned ? lvl : 5}
                          size={60}
                          variant="full"
                        />
                      </div>
                    ) : (
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-black/10"
                        style={{ backgroundColor: item.primaryColor }}
                      >
                        <div
                          className="h-4 w-4 rounded-full"
                          style={{ backgroundColor: item.accentColor }}
                        />
                      </div>
                    )}
                    <div className="text-right text-xs text-[#5A6472]">
                      <div className="font-medium text-[#17212E]">
                        {STYLE_THEME_LABELS[item.theme]}
                      </div>
                      <div className="tabular-nums">
                        {owned ? `Lv.${lvl}/${MAX_ITEM_LEVEL}` : 'Previews Form 5'} · {item.genderFit}
                      </div>
                    </div>
                  </div>

                  <h3 className="mt-3 font-display text-lg font-semibold text-[#17212E]">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#5A6472]">
                    {item.description}
                  </p>

                  <div className="mt-3 space-y-1 border-t border-[#E0DBD0] pt-3 text-xs text-[#5A6472]">
                    <div>
                      Form: <span className="font-semibold text-[#17212E]">{scaled.formName}</span>
                      {nextForm ? ` → ${nextForm}` : ' (Max Form)'}
                    </div>
                    <div className="font-mono tabular-nums">
                      ATK +{scaled.attack} · DEF +{scaled.defense}
                      {scaled.incomePct > 0 ? ` · +${scaled.incomePct}%` : ''}
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  {owned ? (
                    <>
                      <button
                        type="button"
                        disabled={equipped}
                        onClick={() => onEquipItem(item.id)}
                        className={`btn-tactile w-full rounded-lg px-4 py-2 text-xs font-medium ${
                          equipped
                            ? 'bg-[#EFECE4] text-[#5A6472]'
                            : 'bg-[#17212E] text-white hover:bg-[#263547]'
                        }`}
                      >
                        {equipped ? 'Equipped' : 'Equip'}
                      </button>
                      {nextForm && (
                        <button
                          type="button"
                          disabled={!canUpgrade}
                          onClick={() => onUpgradeItem(item)}
                          className={`btn-tactile flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-medium ${
                            canUpgrade
                              ? 'bg-[#176649] text-white hover:bg-[#12513A]'
                              : 'cursor-not-allowed bg-[#EFECE4] text-[#5A6472]'
                          }`}
                        >
                          <ArrowUpCircle className="h-3.5 w-3.5" />
                          Upgrade to Lv.{lvl + 1} · {upgradeCost.coinCost}C
                          {upgradeCost.cashCost > 0 ? ` + $${upgradeCost.cashCost}` : ''}
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyItem(item)}
                        className={`btn-tactile w-full rounded-lg px-4 py-2.5 text-sm font-medium ${
                          canAfford
                            ? 'bg-[#176649] text-white hover:bg-[#12513A]'
                            : 'cursor-not-allowed bg-[#EFECE4] text-[#5A6472]'
                        }`}
                      >
                        Buy · {item.coinPrice} Coins
                        {item.cashPrice > 0 ? ` + $${item.cashPrice}` : ''}
                      </button>
                      <p className="text-center text-[11px] text-[#5A6472]">
                        {item.unlockHint}
                      </p>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
