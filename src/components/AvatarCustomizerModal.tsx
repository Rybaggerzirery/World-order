import { useState } from 'react';
import { ArrowUpCircle, Check, Lock, X } from 'lucide-react';
import {
  CATALOG_ITEMS,
  EYE_COLORS,
  HAIR_COLORS,
  HAIR_STYLES,
  MAX_ITEM_LEVEL,
  SKIN_TONES,
  STYLE_THEME_LABELS,
} from '../game/data';
import {
  getItemLevel,
  getPlayerStats,
  getScaledItemStats,
  getUpgradeCost,
} from '../game/storage';
import type { AvatarConfig, CatalogItem, Gender, ItemCategory, PlayerState } from '../game/types';
import { AvatarSvg } from './AvatarSvg';

interface AvatarCustomizerModalProps {
  state: PlayerState;
  onUpdateAvatar: (patch: Partial<AvatarConfig>) => void;
  onUpgradeItem: (item: CatalogItem) => void;
  onOpenStore: () => void;
  onClose: () => void;
}

export function AvatarCustomizerModal({
  state,
  onUpdateAvatar,
  onUpgradeItem,
  onOpenStore,
  onClose,
}: AvatarCustomizerModalProps) {
  const [tab, setTab] = useState<'profile' | ItemCategory>('profile');
  const [previewLevel, setPreviewLevel] = useState<number | null>(null);
  const stats = getPlayerStats(state);
  const { avatar } = state;
  const activePreviewLvl = previewLevel ?? stats.costumeLevel;
  const previewFormName =
    stats.costume?.formNames[Math.max(0, Math.min(4, activePreviewLvl - 1))] ?? stats.costumeForm;

  const switchGender = (gender: Gender) => {
    const validHair = HAIR_STYLES[gender][0].id;
    onUpdateAvatar({ gender, hairStyle: validHair });
  };

  const categoryItems = CATALOG_ITEMS.filter((i) => i.category === tab);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17212E]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Customize Character"
    >
      <div className="animate-panel-in flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#E0DBD0] bg-[#FFFFFF] shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E0DBD0] px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#17212E]">
              Character Studio &amp; 5-Form Evolution
            </h2>
            <p className="text-xs text-[#5A6472]">
              Every Male/Female costume evolves across 5 forms into a Humanoid Cyborg Swordsman with fangs and blade claws.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile flex h-10 w-10 items-center justify-center rounded-lg text-[#5A6472] hover:bg-[#EFECE4] hover:text-[#17212E]"
            aria-label="Close character studio"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
          {/* Live Transforming Preview */}
          <div className="flex flex-col items-center justify-between border-b border-[#E0DBD0] bg-[#F6F5F0] p-6 md:col-span-5 md:border-r md:border-b-0">
            <div className="flex w-full items-center justify-between">
              <div className="flex rounded-lg bg-[#E6E2D8] p-1">
                {(['male', 'female'] as Gender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => switchGender(g)}
                    className={`btn-tactile whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium capitalize ${
                      avatar.gender === g
                        ? 'bg-[#FFFFFF] text-[#17212E] shadow-sm'
                        : 'text-[#5A6472] hover:text-[#17212E]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <span className="font-mono text-xs text-[#5A6472] tabular-nums">
                Rank {state.rank}
              </span>
            </div>

            <div className="my-3 flex items-center justify-center">
              <AvatarSvg
                avatar={avatar}
                itemLevels={state.itemLevels}
                overrideCostumeLevel={activePreviewLvl}
                size={185}
                variant="full"
              />
            </div>

            {/* 5-Form Preview Stepper */}
            <div className="mb-3 w-full space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#5A6472]">
                <span>Preview Costume Form</span>
                <span className="font-mono font-semibold text-[#C9821E] tabular-nums">
                  {previewLevel ? `Preview Lv.${previewLevel}` : `Equipped Lv.${stats.costumeLevel}`}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1 rounded-lg bg-[#E6E2D8] p-1">
                {[1, 2, 3, 4, 5].map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setPreviewLevel(lv === stats.costumeLevel ? null : lv)}
                    className={`btn-tactile rounded-md py-1 font-mono text-xs font-semibold tabular-nums ${
                      activePreviewLvl === lv
                        ? 'bg-[#17212E] text-white'
                        : 'text-[#5A6472] hover:text-[#17212E]'
                    }`}
                  >
                    F{lv}
                  </button>
                ))}
              </div>
              <div className="text-center text-xs font-semibold text-[#17212E]">
                {previewFormName}
              </div>
            </div>

            <div className="w-full space-y-3 border-t border-[#E0DBD0] pt-3">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-[11px] text-[#5A6472]">Attack</div>
                  <div className="font-mono text-sm font-semibold text-[#17212E] tabular-nums">
                    {stats.attack}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#5A6472]">Defense</div>
                  <div className="font-mono text-sm font-semibold text-[#17212E] tabular-nums">
                    {stats.defense}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#5A6472]">Prize Mult</div>
                  <div className="font-mono text-sm font-semibold text-[#176649] tabular-nums">
                    {stats.rewardMultiplier.toFixed(2)}x
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex flex-col p-6 md:col-span-7">
            <div className="mb-5 flex flex-wrap gap-1 rounded-lg bg-[#EFECE4] p-1">
              {(
                [
                  { id: 'profile', label: 'Appearance' },
                  { id: 'costume', label: 'Garments' },
                  { id: 'modification', label: 'Modifications' },
                  { id: 'tool', label: 'Weapons & Tools' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`btn-tactile flex-1 whitespace-nowrap rounded-md px-2.5 py-2 text-xs font-medium ${
                    tab === t.id
                      ? 'bg-[#FFFFFF] text-[#17212E] shadow-sm'
                      : 'text-[#5A6472] hover:text-[#17212E]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab === 'profile' ? (
              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="avatar-name-input"
                    className="mb-1.5 block text-xs font-medium text-[#5A6472]"
                  >
                    Display Name
                  </label>
                  <input
                    id="avatar-name-input"
                    type="text"
                    maxLength={20}
                    value={avatar.name}
                    onChange={(e) => onUpdateAvatar({ name: e.target.value || 'Traveler' })}
                    className="w-full rounded-lg border border-[#E0DBD0] bg-[#F6F5F0] px-3.5 py-2.5 text-sm font-medium text-[#17212E] focus:border-[#C9821E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-2 text-xs font-medium text-[#5A6472]">Skin Tone (includes Post-Mortem Ash)</div>
                  <div className="flex flex-wrap gap-2.5">
                    {SKIN_TONES.map((tone) => (
                      <button
                        key={tone.id}
                        type="button"
                        onClick={() => onUpdateAvatar({ skinTone: tone.hex })}
                        className={`btn-tactile flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                          avatar.skinTone === tone.hex
                            ? 'border-[#17212E] ring-2 ring-[#C9821E]/40'
                            : 'border-[#E0DBD0]'
                        }`}
                        style={{ backgroundColor: tone.hex }}
                        title={tone.label}
                        aria-label={tone.label}
                      >
                        {avatar.skinTone === tone.hex && (
                          <Check className="h-4 w-4 text-[#17212E]" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-medium text-[#5A6472]">Hairstyle</div>
                  <div className="grid grid-cols-2 gap-2">
                    {HAIR_STYLES[avatar.gender].map((hs) => (
                      <button
                        key={hs.id}
                        type="button"
                        onClick={() => onUpdateAvatar({ hairStyle: hs.id })}
                        className={`btn-tactile rounded-lg border px-3 py-2.5 text-left text-xs font-medium ${
                          avatar.hairStyle === hs.id
                            ? 'border-[#17212E] bg-[#17212E] text-white'
                            : 'border-[#E0DBD0] bg-white text-[#17212E] hover:bg-[#F6F5F0]'
                        }`}
                      >
                        {hs.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-medium text-[#5A6472]">Hair Color</div>
                  <div className="flex flex-wrap gap-2.5">
                    {HAIR_COLORS.map((hc) => (
                      <button
                        key={hc.id}
                        type="button"
                        onClick={() => onUpdateAvatar({ hairColor: hc.hex })}
                        className={`btn-tactile h-9 w-9 rounded-full border-2 ${
                          avatar.hairColor === hc.hex
                            ? 'border-[#C9821E] ring-2 ring-[#C9821E]/40'
                            : 'border-[#E0DBD0]'
                        }`}
                        style={{ backgroundColor: hc.hex }}
                        title={hc.label}
                        aria-label={hc.label}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-medium text-[#5A6472]">Eye Color</div>
                  <div className="flex flex-wrap gap-2.5">
                    {EYE_COLORS.map((ec) => (
                      <button
                        key={ec.id}
                        type="button"
                        onClick={() => onUpdateAvatar({ eyeColor: ec.hex })}
                        className={`btn-tactile h-9 w-9 rounded-full border-2 ${
                          avatar.eyeColor === ec.hex
                            ? 'border-[#C9821E] ring-2 ring-[#C9821E]/40'
                            : 'border-[#E0DBD0]'
                        }`}
                        style={{ backgroundColor: ec.hex }}
                        title={ec.label}
                        aria-label={ec.label}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {categoryItems.map((item) => {
                  const unlocked = state.unlockedItemIds.includes(item.id);
                  const lvl = getItemLevel(state, item.id);
                  const scaled = getScaledItemStats(item, lvl);
                  const nextForm = lvl < MAX_ITEM_LEVEL ? item.formNames[lvl] : null;
                  const upgradeCost = getUpgradeCost(item, lvl);
                  const canUpgrade =
                    unlocked &&
                    lvl < MAX_ITEM_LEVEL &&
                    state.coins >= upgradeCost.coinCost &&
                    state.cash >= upgradeCost.cashCost;

                  const equipped =
                    (item.category === 'costume' && avatar.equippedCostumeId === item.id) ||
                    (item.category === 'modification' && avatar.equippedModId === item.id) ||
                    (item.category === 'tool' && avatar.equippedToolId === item.id);

                  const equipItem = () => {
                    if (!unlocked) return;
                    if (item.category === 'costume') onUpdateAvatar({ equippedCostumeId: item.id });
                    if (item.category === 'modification') onUpdateAvatar({ equippedModId: item.id });
                    if (item.category === 'tool') onUpdateAvatar({ equippedToolId: item.id });
                  };

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3.5 ${
                        equipped
                          ? 'border-[#C9821E] bg-[#FDF8EF]'
                          : 'border-[#E0DBD0] bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-black/10"
                            style={{ backgroundColor: item.primaryColor }}
                          >
                            <div
                              className="h-3.5 w-3.5 rounded-full"
                              style={{ backgroundColor: item.accentColor }}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#17212E]">
                              <span className="truncate">{item.name}</span>
                              {unlocked && (
                                <span className="font-mono text-xs text-[#C9821E] tabular-nums">
                                  Lv.{lvl}/{MAX_ITEM_LEVEL}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#5A6472]">
                              {STYLE_THEME_LABELS[item.theme]} · Form: {scaled.formName}
                            </div>
                            <div className="text-[11px] text-[#5A6472] tabular-nums">
                              ATK +{scaled.attack} · DEF +{scaled.defense}
                              {scaled.incomePct > 0 ? ` · +${scaled.incomePct}% Rewards` : ''}
                            </div>
                          </div>
                        </div>

                        {unlocked ? (
                          <button
                            type="button"
                            onClick={equipItem}
                            disabled={equipped}
                            className={`btn-tactile shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium ${
                              equipped
                                ? 'bg-[#EFECE4] text-[#5A6472]'
                                : 'bg-[#17212E] text-white hover:bg-[#263547]'
                            }`}
                          >
                            {equipped ? 'Equipped' : 'Equip'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenStore();
                            }}
                            className="btn-tactile flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E0DBD0] bg-white px-3 py-1.5 text-xs font-medium text-[#17212E] hover:bg-[#F6F5F0]"
                          >
                            <Lock className="h-3.5 w-3.5 text-[#5A6472]" />
                            Store
                          </button>
                        )}
                      </div>

                      {unlocked && nextForm && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E0DBD0] pt-2.5 text-xs">
                          <span className="text-[#5A6472]">
                            Next form: <span className="font-semibold text-[#17212E]">{nextForm}</span>
                          </span>
                          <button
                            type="button"
                            disabled={!canUpgrade}
                            onClick={() => onUpgradeItem(item)}
                            className={`btn-tactile flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium ${
                              canUpgrade
                                ? 'bg-[#176649] text-white hover:bg-[#12513A]'
                                : 'cursor-not-allowed bg-[#EFECE4] text-[#5A6472]'
                            }`}
                          >
                            <ArrowUpCircle className="h-3.5 w-3.5" />
                            Upgrade · {upgradeCost.coinCost}C{upgradeCost.cashCost > 0 ? ` + $${upgradeCost.cashCost}` : ''}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#E0DBD0] bg-[#F6F5F0] px-6 py-3.5">
          <p className="font-mono text-xs text-[#5A6472] tabular-nums">
            Coins: {state.coins.toLocaleString()} · Cash: ${state.cash}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile rounded-lg bg-[#17212E] px-5 py-2 text-xs font-medium text-white hover:bg-[#263547]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
