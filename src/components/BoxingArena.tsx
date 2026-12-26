import { useEffect, useRef, useState } from 'react';
import { Lock, Shield, Swords, Trophy, Zap } from 'lucide-react';
import { sfx } from '../game/audio';
import { ARENA_FIGHTERS, ITEM_BY_ID } from '../game/data';
import { getPlayerStats } from '../game/storage';
import type { ArenaFighter, PlayerState } from '../game/types';
import { AvatarSvg, FighterSvg } from './AvatarSvg';

interface BoxingArenaProps {
  state: PlayerState;
  onUnlockPass: () => void;
  onFightComplete: (result: {
    fighter: ArenaFighter;
    won: boolean;
    coinsEarned: number;
    cashEarned: number;
    xpEarned: number;
  }) => void;
  onOpenCustomizer: () => void;
}

type FighterPose = 'idle' | 'punch' | 'kick' | 'block' | 'hurt';

export function BoxingArena({
  state,
  onUnlockPass,
  onFightComplete,
  onOpenCustomizer,
}: BoxingArenaProps) {
  const unlocked = state.unlockedPlaces.includes('arena');
  const stats = getPlayerStats(state);
  const [selectedFighterId, setSelectedFighterId] = useState(ARENA_FIGHTERS[0].id);
  const [inMatch, setInMatch] = useState(false);

  const [playerHp, setPlayerHp] = useState(stats.maxHp);
  const [enemyHp, setEnemyHp] = useState(ARENA_FIGHTERS[0].maxHp);
  const [energyMeter, setEnergyMeter] = useState(0); // 0-100 special charge
  const [playerPose, setPlayerPose] = useState<FighterPose>('idle');
  const [enemyPose, setEnemyPose] = useState<FighterPose>('idle');
  const [isBlocking, setIsBlocking] = useState(false);
  const [enemyTelegraph, setEnemyTelegraph] = useState(false);
  const [callout, setCallout] = useState<string>('Ready to spar');
  const [matchResult, setMatchResult] = useState<{
    won: boolean;
    coinsEarned: number;
    cashEarned: number;
    xpEarned: number;
  } | null>(null);
  const [shakeEnemy, setShakeEnemy] = useState(false);
  const [shakePlayer, setShakePlayer] = useState(false);
  const [cooldown, setCooldown] = useState(false);

  const blockingRef = useRef(false);
  const inMatchRef = useRef(false);
  const matchEndedRef = useRef(false);

  const fighter =
    ARENA_FIGHTERS.find((f) => f.id === selectedFighterId) ?? ARENA_FIGHTERS[0];

  useEffect(() => {
    blockingRef.current = isBlocking;
  }, [isBlocking]);

  useEffect(() => {
    inMatchRef.current = inMatch;
  }, [inMatch]);

  const finishMatch = (won: boolean) => {
    if (matchEndedRef.current) return;
    matchEndedRef.current = true;
    setInMatch(false);
    setEnemyTelegraph(false);
    setIsBlocking(false);

    const coinsEarned = won
      ? Math.round(fighter.coinPurse * stats.rewardMultiplier)
      : Math.round(fighter.coinPurse * 0.15);
    const cashEarned = won
      ? Math.max(1, Math.round(fighter.cashPurse * stats.rewardMultiplier))
      : 0;
    const xpEarned = won ? fighter.xpReward : 20;

    setMatchResult({ won, coinsEarned, cashEarned, xpEarned });
    if (won) sfx.victory(state.soundEnabled);
    else sfx.wrong(state.soundEnabled);

    onFightComplete({
      fighter,
      won,
      coinsEarned,
      cashEarned,
      xpEarned,
    });
  };

  // Opponent telegraphed attack AI loop
  useEffect(() => {
    if (!inMatch) return;
    const loop = window.setInterval(() => {
      if (!inMatchRef.current || matchEndedRef.current) return;
      setEnemyTelegraph(true);
      setCallout(`${fighter.name} winds up a strike — Block!`);

      window.setTimeout(() => {
        if (!inMatchRef.current || matchEndedRef.current) return;
        setEnemyTelegraph(false);
        setEnemyPose('punch');
        const raw = fighter.attack + Math.floor(Math.random() * 6);
        const mitigation = stats.defense * 0.45;
        let dmg = Math.max(4, Math.round(raw - mitigation));

        if (blockingRef.current) {
          dmg = Math.max(2, Math.round(dmg * 0.28));
          sfx.block(state.soundEnabled);
          setCallout(`Blocked! Took ${dmg} dmg`);
          setPlayerPose('block');
          setEnergyMeter((m) => Math.min(100, m + 18));
        } else {
          sfx.punch(state.soundEnabled);
          setCallout(`Hit! -${dmg} HP`);
          setPlayerPose('hurt');
          setShakePlayer(true);
          window.setTimeout(() => setShakePlayer(false), 220);
        }

        setPlayerHp((hp) => {
          const next = Math.max(0, hp - dmg);
          if (next <= 0) {
            window.setTimeout(() => finishMatch(false), 220);
          }
          return next;
        });

        window.setTimeout(() => {
          setEnemyPose('idle');
          setPlayerPose((p) => (p === 'block' && blockingRef.current ? 'block' : 'idle'));
        }, 240);
      }, 650);
    }, 2450);

    return () => window.clearInterval(loop);
  }, [inMatch, fighter.id, stats.defense]);

  const startMatch = () => {
    matchEndedRef.current = false;
    setPlayerHp(stats.maxHp);
    setEnemyHp(fighter.maxHp);
    setEnergyMeter(20);
    setPlayerPose('idle');
    setEnemyPose('idle');
    setIsBlocking(false);
    setEnemyTelegraph(false);
    setMatchResult(null);
    setCallout('Round 1 — Fight!');
    setInMatch(true);
    sfx.click(state.soundEnabled);
  };

  const performPlayerMove = (type: 'jab' | 'heavy' | 'special') => {
    if (!inMatch || cooldown || matchEndedRef.current) return;
    if (type === 'special' && energyMeter < 100) return;

    setCooldown(true);
    setIsBlocking(false);

    const base =
      type === 'jab'
        ? stats.attack * 0.85
        : type === 'heavy'
        ? stats.attack * 1.3
        : stats.attack * 2.15;
    const dmg = Math.max(6, Math.round(base - fighter.defense * 0.35 + Math.random() * 5));

    setPlayerPose(type === 'heavy' ? 'kick' : 'punch');
    setEnemyPose('hurt');
    setShakeEnemy(true);
    window.setTimeout(() => setShakeEnemy(false), 220);

    if (type === 'special') {
      setEnergyMeter(0);
      sfx.heavyHit(state.soundEnabled);
      setCallout(
        stats.costumeLevel >= 5
          ? `Blade-Claw Bite & Cyber Slash! -${dmg} HP`
          : `Combo Finish! -${dmg} HP`
      );
    } else if (type === 'heavy') {
      setEnergyMeter((m) => Math.min(100, m + 28));
      sfx.heavyHit(state.soundEnabled);
      setCallout(`Heavy Strike! -${dmg} HP`);
    } else {
      setEnergyMeter((m) => Math.min(100, m + 18));
      sfx.punch(state.soundEnabled);
      setCallout(`Quick Jab! -${dmg} HP`);
    }

    setEnemyHp((hp) => {
      const next = Math.max(0, hp - dmg);
      if (next <= 0) {
        window.setTimeout(() => finishMatch(true), 220);
      }
      return next;
    });

    window.setTimeout(() => {
      setPlayerPose('idle');
      setEnemyPose('idle');
      setCooldown(false);
    }, type === 'jab' ? 230 : 380);
  };

  // Keyboard bindings for snappy arena play
  useEffect(() => {
    if (!inMatch) return;
    const down = (e: KeyboardEvent) => {
      if (e.key === 'j' || e.key === 'J') performPlayerMove('jab');
      if (e.key === 'k' || e.key === 'K') performPlayerMove('heavy');
      if (e.key === 'l' || e.key === 'L') performPlayerMove('special');
      if (e.key === ' ') {
        e.preventDefault();
        setIsBlocking(true);
        setPlayerPose('block');
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        setIsBlocking(false);
        setPlayerPose('idle');
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [inMatch, cooldown, energyMeter]);

  if (!unlocked) {
    return (
      <div className="overflow-hidden rounded-2xl border border-[#E0DBD0] bg-white">
        <div className="grid grid-cols-1 items-stretch md:grid-cols-12">
          <div className="relative min-h-[260px] md:col-span-6">
            <img
              src="/src/assets/images/puzzle_boxing_arena_1798249596744.jpg"
              alt="Boxing and Martial Arts Dojo"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#17212E]/75 via-[#17212E]/20 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <div className="text-xs font-medium text-[#F0CA6C]">Ranked Arena · Online Pass</div>
              <h2 className="mt-0.5 font-display text-2xl font-semibold">
                Boxing &amp; Martial Arts Hall
              </h2>
            </div>
          </div>

          <div className="flex flex-col justify-between p-6 md:col-span-6 md:p-8">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium text-[#17212E]">
                <Lock className="h-4 w-4 text-[#C9821E]" />
                Requires $1.00 Arena Online Pass (Permanent)
              </div>
              <p className="text-sm leading-relaxed text-[#5A6472]">
                Step into the ring with your modified male or female fighter. Equipped costumes, dojo gis, leather gloves, and staffs directly boost your Attack and Defense against 5 ranked contenders.
              </p>
              <ul className="space-y-2 border-t border-[#E0DBD0] pt-4 text-xs text-[#5A6472]">
                <li>· Includes +200 Coins &amp; +$12 Cash starter bonus</li>
                <li>· Active Jab, Heavy Kick, Block, and Special Combo controls</li>
                <li>· Climb the ranked contender ladder for bigger fight purses</li>
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onUnlockPass}
                className="btn-tactile rounded-lg bg-[#B83630] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#962A25]"
              >
                Unlock Arena Pass ($1.00)
              </button>
              <button
                type="button"
                onClick={onOpenCustomizer}
                className="btn-tactile rounded-lg border border-[#E0DBD0] bg-white px-4 py-2.5 text-sm font-medium text-[#17212E] hover:bg-[#F6F5F0]"
              >
                Check Fighter Gear
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const equippedTool = ITEM_BY_ID[state.avatar.equippedToolId];
  const playerHpPct = Math.max(0, (playerHp / stats.maxHp) * 100);
  const enemyHpPct = Math.max(0, (enemyHp / fighter.maxHp) * 100);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#17212E]">
            Boxing &amp; Martial Arts Arena
          </h1>
          <p className="mt-1 text-sm text-[#5A6472]">
            Use puzzle-unlocked costumes and tools to power up. Record: {state.arenaWins}W – {state.arenaLosses}L
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCustomizer}
          className="btn-tactile rounded-lg border border-[#E0DBD0] bg-white px-4 py-2 text-xs font-medium text-[#17212E] hover:bg-[#EFECE4]"
        >
          Equip Combat Gear
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Ring Stage */}
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[#D4CEC0] bg-white lg:col-span-8">
          {/* HUD Health Bars */}
          <div className="grid grid-cols-12 items-center gap-3 border-b border-[#E0DBD0] bg-[#17212E] px-5 py-3.5 text-white">
            <div className="col-span-5 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="truncate font-semibold">{state.avatar.name}</span>
                <span className="font-mono tabular-nums">
                  {playerHp}/{stats.maxHp}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full bg-[#1F9E70] transition-all duration-150"
                  style={{ width: `${playerHpPct}%` }}
                />
              </div>
            </div>

            <div className="col-span-2 text-center font-display text-xs font-semibold text-[#F0CA6C]">
              VS
            </div>

            <div className="col-span-5 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono tabular-nums">
                  {enemyHp}/{fighter.maxHp}
                </span>
                <span className="truncate font-semibold">{fighter.name}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-white/15">
                <div
                  className="ml-auto h-full bg-[#D94A43] transition-all duration-150"
                  style={{ width: `${enemyHpPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Animated Ring Canvas */}
          <div className="relative flex min-h-[290px] items-end justify-around overflow-hidden px-6 pb-8 pt-10">
            <img
              src="/src/assets/images/puzzle_boxing_arena_1798249596744.jpg"
              alt=""
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#E8DFC8] via-[#E8DFC8]/40 to-[#F6F5F0]/75" />

            {/* Status callout */}
            <div
              className={`absolute left-1/2 top-4 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold shadow-sm ${
                enemyTelegraph
                  ? 'bg-[#B83630] text-white'
                  : 'border border-[#E0DBD0] bg-white/95 text-[#17212E]'
              }`}
            >
              {callout}
            </div>

            {/* Player Avatar Fighter */}
            <div className={`relative z-10 ${shakePlayer ? 'animate-hit-shake' : ''}`}>
              <AvatarSvg
                avatar={state.avatar}
                itemLevels={state.itemLevels}
                size={112}
                variant="full"
                facing="right"
                pose={playerPose}
              />
              <div className="mt-1 text-center text-[11px] font-medium text-[#17212E]">
                ATK {stats.attack} · DEF {stats.defense}
              </div>
            </div>

            {/* Opponent Fighter */}
            <div className={`relative z-10 ${shakeEnemy ? 'animate-hit-shake' : ''}`}>
              <FighterSvg
                gender={fighter.gender}
                skinTone={fighter.skinTone}
                hairColor={fighter.hairColor}
                outfitColor={fighter.outfitColor}
                trimColor={fighter.trimColor}
                facing="left"
                pose={enemyPose}
                size={112}
              />
              <div className="mt-1 text-center text-[11px] font-medium text-[#17212E]">
                {fighter.style}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="border-t border-[#E0DBD0] bg-[#F6F5F0] p-4">
            {!inMatch ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#5A6472]">
                  {matchResult ? (
                    <span className={matchResult.won ? 'font-semibold text-[#176649]' : 'font-semibold text-[#B83630]'}>
                      {matchResult.won ? 'Victory!' : 'Defeated.'} Earned +{matchResult.coinsEarned} Coins
                      {matchResult.cashEarned > 0 ? ` · +$${matchResult.cashEarned}` : ''} · +{matchResult.xpEarned} XP
                    </span>
                  ) : (
                    <span>
                      Gear: {equippedTool?.name ?? 'Basic'} · Purse: +{Math.round(fighter.coinPurse * stats.rewardMultiplier)} Coins
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={startMatch}
                  className="btn-tactile flex items-center gap-2 rounded-lg bg-[#B83630] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#962A25]"
                >
                  <Swords className="h-4 w-4" />
                  {matchResult ? 'Rematch' : `Fight ${fighter.name}`}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#5A6472]">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Zap className="h-3.5 w-3.5 text-[#C9821E]" />
                    Special Combo Meter
                  </span>
                  <span className="font-mono tabular-nums">{energyMeter}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#DED8CA]">
                  <div
                    className="h-full bg-[#C9821E] transition-all duration-150"
                    style={{ width: `${energyMeter}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <button
                    type="button"
                    disabled={cooldown}
                    onClick={() => performPlayerMove('jab')}
                    className="btn-tactile rounded-lg bg-[#17212E] px-3 py-2.5 text-xs font-medium text-white hover:bg-[#263547] disabled:opacity-60"
                  >
                    Jab (J)
                  </button>
                  <button
                    type="button"
                    disabled={cooldown}
                    onClick={() => performPlayerMove('heavy')}
                    className="btn-tactile rounded-lg bg-[#1C3E63] px-3 py-2.5 text-xs font-medium text-white hover:bg-[#15314F] disabled:opacity-60"
                  >
                    Heavy Kick (K)
                  </button>
                  <button
                    type="button"
                    onMouseDown={() => {
                      setIsBlocking(true);
                      setPlayerPose('block');
                    }}
                    onMouseUp={() => {
                      setIsBlocking(false);
                      setPlayerPose('idle');
                    }}
                    onMouseLeave={() => {
                      setIsBlocking(false);
                      setPlayerPose('idle');
                    }}
                    onTouchStart={() => {
                      setIsBlocking(true);
                      setPlayerPose('block');
                    }}
                    onTouchEnd={() => {
                      setIsBlocking(false);
                      setPlayerPose('idle');
                    }}
                    className={`btn-tactile flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-medium ${
                      isBlocking
                        ? 'border-[#176649] bg-[#176649] text-white'
                        : 'border-[#C7BFAB] bg-white text-[#17212E]'
                    }`}
                  >
                    <Shield className="h-3.5 w-3.5" />
                    Block (Space)
                  </button>
                  <button
                    type="button"
                    disabled={cooldown || energyMeter < 100}
                    onClick={() => performPlayerMove('special')}
                    className="btn-tactile rounded-lg bg-[#C9821E] px-3 py-2.5 text-xs font-medium text-white hover:bg-[#A56912] disabled:cursor-not-allowed disabled:bg-[#DFDBD0] disabled:text-[#787F8A]"
                  >
                    Combo (L)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Ranked Standings Ladder */}
        <aside className="rounded-2xl border border-[#E0DBD0] bg-white p-5 lg:col-span-4">
          <div className="mb-3 flex items-center gap-2 border-b border-[#E0DBD0] pb-3">
            <Trophy className="h-4 w-4 text-[#C9821E]" />
            <h2 className="font-display text-base font-semibold text-[#17212E]">
              Ranked Contenders
            </h2>
          </div>

          <div className="space-y-2.5">
            {ARENA_FIGHTERS.map((f) => {
              const beaten = state.defeatedFighterIds.includes(f.id);
              const selected = f.id === selectedFighterId;
              return (
                <button
                  key={f.id}
                  type="button"
                  disabled={inMatch}
                  onClick={() => {
                    setSelectedFighterId(f.id);
                    setEnemyHp(f.maxHp);
                    setPlayerHp(stats.maxHp);
                    setMatchResult(null);
                    setCallout(`Next bout: ${f.name}`);
                  }}
                  className={`btn-tactile flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left ${
                    selected
                      ? 'border-[#B83630] bg-[#FDF5F4]'
                      : 'border-[#E0DBD0] bg-white hover:bg-[#F6F5F0]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#17212E]">
                      <span className="font-mono text-xs text-[#5A6472] tabular-nums">
                        #{f.rankPosition}
                      </span>
                      <span className="truncate">{f.name}</span>
                    </div>
                    <div className="text-xs text-[#5A6472]">
                      {f.style} · HP {f.maxHp}
                      {beaten ? ' · Defeated' : ''}
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-mono text-xs font-semibold text-[#176649] tabular-nums">
                    +{Math.round(f.coinPurse * stats.rewardMultiplier)}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
}
