import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  RotateCcw,
  Shuffle,
  Trophy,
  Zap,
} from 'lucide-react';
import { sfx } from '../game/audio';
import { ENERGY_PER_PUZZLE, ITEM_BY_ID, PUZZLE_LEVELS } from '../game/data';
import { formatTime, getPlayerStats } from '../game/storage';
import type { PlayerState, PuzzleLevel } from '../game/types';

interface PieceMeta {
  index: number;
  row: number;
  col: number;
  top: number;    // 0 flat, 1 tab out, -1 blank in
  right: number;
  bottom: number;
  left: number;
}

function buildEdgeMap(rows: number, cols: number, seed: number): PieceMeta[] {
  const hEdges: number[][] = [];
  for (let r = 0; r <= rows; r++) {
    hEdges[r] = [];
    for (let c = 0; c < cols; c++) {
      if (r === 0 || r === rows) hEdges[r][c] = 0;
      else hEdges[r][c] = ((r * 17 + c * 31 + seed * 13) % 2 === 0 ? 1 : -1);
    }
  }
  const vEdges: number[][] = [];
  for (let r = 0; r < rows; r++) {
    vEdges[r] = [];
    for (let c = 0; c <= cols; c++) {
      if (c === 0 || c === cols) vEdges[r][c] = 0;
      else vEdges[r][c] = ((r * 23 + c * 11 + seed * 7) % 2 === 0 ? 1 : -1);
    }
  }

  const pieces: PieceMeta[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      pieces.push({
        index: r * cols + c,
        row: r,
        col: c,
        top: r === 0 ? 0 : -hEdges[r][c],
        right: c === cols - 1 ? 0 : vEdges[r][c + 1],
        bottom: r === rows - 1 ? 0 : hEdges[r + 1][c],
        left: c === 0 ? 0 : -vEdges[r][c],
      });
    }
  }
  return pieces;
}

// Builds an interlocking jigsaw path in board coordinates (boardW x boardH)
function createPiecePath(
  p: PieceMeta,
  cellW: number,
  cellH: number
): string {
  const x0 = p.col * cellW;
  const y0 = p.row * cellH;
  const x1 = x0 + cellW;
  const y1 = y0 + cellH;
  const tab = Math.min(cellW, cellH) * 0.22;

  const parts: string[] = [`M ${x0} ${y0}`];

  // Top edge (left -> right)
  if (p.top === 0) {
    parts.push(`L ${x1} ${y0}`);
  } else {
    const dir = -p.top; // outward is negative y
    const mx = x0 + cellW / 2;
    const nw = cellW * 0.14;
    parts.push(
      `L ${mx - nw} ${y0}`,
      `C ${mx - nw} ${y0 + dir * tab * 0.45} ${mx - nw * 1.35} ${y0 + dir * tab} ${mx} ${y0 + dir * tab}`,
      `C ${mx + nw * 1.35} ${y0 + dir * tab} ${mx + nw} ${y0 + dir * tab * 0.45} ${mx + nw} ${y0}`,
      `L ${x1} ${y0}`
    );
  }

  // Right edge (top -> bottom)
  if (p.right === 0) {
    parts.push(`L ${x1} ${y1}`);
  } else {
    const dir = p.right; // outward is positive x
    const my = y0 + cellH / 2;
    const nh = cellH * 0.14;
    parts.push(
      `L ${x1} ${my - nh}`,
      `C ${x1 + dir * tab * 0.45} ${my - nh} ${x1 + dir * tab} ${my - nh * 1.35} ${x1 + dir * tab} ${my}`,
      `C ${x1 + dir * tab} ${my + nh * 1.35} ${x1 + dir * tab * 0.45} ${my + nh} ${x1} ${my + nh}`,
      `L ${x1} ${y1}`
    );
  }

  // Bottom edge (right -> left)
  if (p.bottom === 0) {
    parts.push(`L ${x0} ${y1}`);
  } else {
    const dir = p.bottom; // outward is positive y
    const mx = x0 + cellW / 2;
    const nw = cellW * 0.14;
    parts.push(
      `L ${mx + nw} ${y1}`,
      `C ${mx + nw} ${y1 + dir * tab * 0.45} ${mx + nw * 1.35} ${y1 + dir * tab} ${mx} ${y1 + dir * tab}`,
      `C ${mx - nw * 1.35} ${y1 + dir * tab} ${mx - nw} ${y1 + dir * tab * 0.45} ${mx - nw} ${y1}`,
      `L ${x0} ${y1}`
    );
  }

  // Left edge (bottom -> top)
  if (p.left === 0) {
    parts.push(`L ${x0} ${y0}`);
  } else {
    const dir = -p.left; // outward is negative x
    const my = y0 + cellH / 2;
    const nh = cellH * 0.14;
    parts.push(
      `L ${x0} ${my + nh}`,
      `C ${x0 + dir * tab * 0.45} ${my + nh} ${x0 + dir * tab} ${my + nh * 1.35} ${x0 + dir * tab} ${my}`,
      `C ${x0 + dir * tab} ${my - nh * 1.35} ${x0 + dir * tab * 0.45} ${my - nh} ${x0} ${my - nh}`,
      `L ${x0} ${y0}`
    );
  }

  parts.push('Z');
  return parts.join(' ');
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface JigsawPuzzleViewProps {
  state: PlayerState;
  activeLevelId: string | null;
  onSelectLevel: (levelId: string | null) => void;
  onSpendEnergy: (amount: number) => boolean;
  onNeedEnergy: () => void;
  onCompletePuzzle: (payload: {
    level: PuzzleLevel;
    elapsedSeconds: number;
    moves: number;
    coinsEarned: number;
    cashEarned: number;
    xpEarned: number;
    unlockedItemId: string;
    isNewItem: boolean;
  }) => void;
  onEquipItem: (itemId: string) => void;
}

export function JigsawPuzzleView({
  state,
  activeLevelId,
  onSelectLevel,
  onSpendEnergy,
  onNeedEnergy,
  onCompletePuzzle,
  onEquipItem,
}: JigsawPuzzleViewProps) {
  const activeLevel = PUZZLE_LEVELS.find((l) => l.id === activeLevelId) ?? null;
  const stats = getPlayerStats(state);

  const [placedIndices, setPlacedIndices] = useState<number[]>([]);
  const [trayOrder, setTrayOrder] = useState<number[]>([]);
  const [selectedPiece, setSelectedPiece] = useState<number | null>(null);
  const [draggingPiece, setDraggingPiece] = useState<number | null>(null);
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(true);
  const [moves, setMoves] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [wrongFlashSlot, setWrongFlashSlot] = useState<number | null>(null);
  const [lastPlacedSlot, setLastPlacedSlot] = useState<number | null>(null);
  const [victory, setVictory] = useState<{
    coinsEarned: number;
    cashEarned: number;
    xpEarned: number;
    rewardItemId: string;
    isNewItem: boolean;
  } | null>(null);

  const completedRef = useRef(false);

  const boardW = 720;
  const boardH = 540;

  const pieces = useMemo(() => {
    if (!activeLevel) return [];
    return buildEdgeMap(activeLevel.rows, activeLevel.cols, activeLevel.number);
  }, [activeLevel]);

  const cellW = activeLevel ? boardW / activeLevel.cols : 180;
  const cellH = activeLevel ? boardH / activeLevel.rows : 180;

  const initBoard = (lvl: PuzzleLevel) => {
    const total = lvl.cols * lvl.rows;
    setPlacedIndices([]);
    setTrayOrder(shuffleArray(Array.from({ length: total }, (_, i) => i)));
    setSelectedPiece(null);
    setDraggingPiece(null);
    setHoveredSlot(null);
    setMoves(0);
    setElapsedSeconds(0);
    setWrongFlashSlot(null);
    setLastPlacedSlot(null);
    setVictory(null);
    completedRef.current = false;
  };

  useEffect(() => {
    if (!activeLevel) return;
    initBoard(activeLevel);
  }, [activeLevel?.id]);

  useEffect(() => {
    if (!activeLevel || victory) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeLevel, victory]);

  const handleStartLevel = (lvl: PuzzleLevel) => {
    if (state.energy < ENERGY_PER_PUZZLE) {
      sfx.wrong(state.soundEnabled);
      onNeedEnergy();
      return;
    }
    const ok = onSpendEnergy(ENERGY_PER_PUZZLE);
    if (!ok) {
      onNeedEnergy();
      return;
    }
    sfx.click(state.soundEnabled);
    onSelectLevel(lvl.id);
  };

  const tryPlacePiece = (pieceIdx: number, slotIdx: number) => {
    if (!activeLevel || victory) return;
    if (placedIndices.includes(slotIdx)) return;

    setMoves((m) => m + 1);

    if (pieceIdx === slotIdx) {
      const nextPlaced = [...placedIndices, pieceIdx];
      setPlacedIndices(nextPlaced);
      setTrayOrder((prev) => prev.filter((id) => id !== pieceIdx));
      setSelectedPiece(null);
      setDraggingPiece(null);
      setHoveredSlot(null);
      setLastPlacedSlot(pieceIdx);
      window.setTimeout(() => setLastPlacedSlot(null), 260);
      sfx.snap(state.soundEnabled);

      const total = activeLevel.cols * activeLevel.rows;
      if (nextPlaced.length === total && !completedRef.current) {
        completedRef.current = true;
        const alreadyDone = state.completedPuzzleIds.includes(activeLevel.id);
        const speedBonus = elapsedSeconds < total * 8 ? 1.15 : 1.0;
        const coinsEarned = Math.round(
          activeLevel.baseCoins * stats.rewardMultiplier * speedBonus * (alreadyDone ? 0.72 : 1)
        );
        const cashEarned = Math.max(
          1,
          Math.round(activeLevel.baseCash * stats.rewardMultiplier * (alreadyDone ? 0.65 : 1))
        );
        const xpEarned = Math.round(activeLevel.baseXp * (alreadyDone ? 0.6 : 1));
        const isNewItem = !state.unlockedItemIds.includes(activeLevel.rewardItemId);

        setVictory({
          coinsEarned,
          cashEarned,
          xpEarned,
          rewardItemId: activeLevel.rewardItemId,
          isNewItem,
        });
        sfx.victory(state.soundEnabled);
        onCompletePuzzle({
          level: activeLevel,
          elapsedSeconds,
          moves: moves + 1,
          coinsEarned,
          cashEarned,
          xpEarned,
          unlockedItemId: activeLevel.rewardItemId,
          isNewItem,
        });
      }
    } else {
      sfx.wrong(state.soundEnabled);
      setWrongFlashSlot(slotIdx);
      window.setTimeout(() => setWrongFlashSlot(null), 260);
    }
  };

  // === LEVEL SELECTOR VIEW ===
  if (!activeLevel) {
    return (
      <section className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#17212E]">
              Jigsaw Puzzle Hall
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#5A6472]">
              Best way to earn Coins, Cash, Rank XP, and exclusive costumes. Each puzzle uses 2 energy bars and scales payouts with your current Rank ({stats.rewardMultiplier.toFixed(2)}x active multiplier).
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-[#5A6472] tabular-nums">
              {state.completedPuzzleIds.length}/{PUZZLE_LEVELS.length} Solved
            </span>
            <button
              type="button"
              onClick={onNeedEnergy}
              className="btn-tactile flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E0DBD0] bg-white px-3.5 py-2 text-xs font-medium text-[#17212E] hover:bg-[#EFECE4]"
            >
              <Zap className="h-3.5 w-3.5 text-[#C9821E]" />
              Recharge +5 ($1)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {PUZZLE_LEVELS.map((lvl) => {
            const solved = state.completedPuzzleIds.includes(lvl.id);
            const rewardItem = ITEM_BY_ID[lvl.rewardItemId];
            const estCoins = Math.round(lvl.baseCoins * stats.rewardMultiplier * (solved ? 0.72 : 1));
            const estCash = Math.max(1, Math.round(lvl.baseCash * stats.rewardMultiplier * (solved ? 0.65 : 1)));
            const best = state.puzzleBestTimes[lvl.id];

            return (
              <article
                key={lvl.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#E0DBD0] bg-white"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#EFECE4]">
                  <img
                    src={lvl.image}
                    alt={lvl.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#17212E]/75 via-[#17212E]/25 to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white">
                    <span className="font-medium">
                      Level {lvl.number} · {lvl.cols}×{lvl.rows} ({lvl.cols * lvl.rows} pcs)
                    </span>
                    {solved && (
                      <span className="flex items-center gap-1 font-medium text-[#AEE8CE]">
                        <Check className="h-3.5 w-3.5" />
                        Solved
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="text-xs text-[#5A6472]">
                    {lvl.difficulty} · {lvl.energyCost} Energy
                    {best ? ` · Best ${formatTime(best)}` : ''}
                  </div>
                  <h2 className="mt-1 font-display text-lg font-semibold text-[#17212E]">
                    {lvl.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#5A6472]">
                    {lvl.subtitle}
                  </p>

                  <div className="mt-4 space-y-1.5 border-t border-[#E0DBD0] pt-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#5A6472]">Payout</span>
                      <span className="font-mono font-semibold text-[#17212E] tabular-nums">
                        +{estCoins} Coins · +${estCash}
                      </span>
                    </div>
                    {rewardItem && (
                      <div className="flex items-center justify-between">
                        <span className="text-[#5A6472]">Costume Drop</span>
                        <span className="font-medium text-[#C9821E]">
                          {state.unlockedItemIds.includes(rewardItem.id)
                            ? 'Owned'
                            : rewardItem.name}
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStartLevel(lvl)}
                    className={`btn-tactile mt-4 w-full rounded-lg px-4 py-2.5 text-sm font-medium ${
                      state.energy < ENERGY_PER_PUZZLE
                        ? 'border border-[#C9821E] bg-[#FDF8EF] text-[#A56912] hover:bg-[#F9ECD4]'
                        : 'bg-[#17212E] text-white hover:bg-[#263547]'
                    }`}
                  >
                    {state.energy < ENERGY_PER_PUZZLE
                      ? 'Recharge Energy ($1)'
                      : solved
                      ? `Replay Puzzle (${ENERGY_PER_PUZZLE} Energy)`
                      : `Start Puzzle (${ENERGY_PER_PUZZLE} Energy)`}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  // === ACTIVE JIGSAW BOARD ===
  const totalPieces = activeLevel.cols * activeLevel.rows;
  const rewardItem = victory ? ITEM_BY_ID[victory.rewardItemId] : ITEM_BY_ID[activeLevel.rewardItemId];

  return (
    <section className="space-y-4">
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E0DBD0] bg-white px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onSelectLevel(null)}
            className="btn-tactile flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#5A6472] hover:bg-[#EFECE4] hover:text-[#17212E]"
          >
            <ArrowLeft className="h-4 w-4" />
            All Puzzles
          </button>
          <span className="h-5 w-px bg-[#E0DBD0]" aria-hidden="true" />
          <div>
            <h1 className="font-display text-base font-semibold text-[#17212E]">
              {activeLevel.number}. {activeLevel.title}
            </h1>
            <p className="text-xs text-[#5A6472] tabular-nums">
              {placedIndices.length}/{totalPieces} placed · {moves} moves · {formatTime(elapsedSeconds)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHint((h) => !h)}
            className="btn-tactile flex items-center gap-1.5 rounded-lg border border-[#E0DBD0] bg-white px-3 py-2 text-xs font-medium text-[#17212E] hover:bg-[#F6F5F0]"
          >
            {showHint ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showHint ? 'Hide Guide' : 'Show Guide'}
          </button>
          <button
            type="button"
            onClick={() => setTrayOrder((prev) => shuffleArray(prev))}
            className="btn-tactile flex items-center gap-1.5 rounded-lg border border-[#E0DBD0] bg-white px-3 py-2 text-xs font-medium text-[#17212E] hover:bg-[#F6F5F0]"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Shuffle
          </button>
          <button
            type="button"
            onClick={() => initBoard(activeLevel)}
            className="btn-tactile flex items-center gap-1.5 rounded-lg border border-[#E0DBD0] bg-white px-3 py-2 text-xs font-medium text-[#17212E] hover:bg-[#F6F5F0]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Board + Piece Tray */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Main Board */}
        <div className="lg:col-span-8">
          <div className="overflow-hidden rounded-2xl border border-[#D4CEC0] bg-[#E8E3D8] p-3">
            <svg
              viewBox={`0 0 ${boardW} ${boardH}`}
              className="block h-auto w-full select-none rounded-lg bg-[#DED8CA]"
              role="application"
              aria-label={`${activeLevel.title} jigsaw board`}
            >
              <defs>
                {pieces.map((p) => (
                  <clipPath key={`clip-${p.index}`} id={`board-clip-${p.index}`}>
                    <path d={createPiecePath(p, cellW, cellH)} />
                  </clipPath>
                ))}
              </defs>

              {/* Soft ghost preview guide */}
              {showHint && (
                <image
                  href={activeLevel.image}
                  x="0"
                  y="0"
                  width={boardW}
                  height={boardH}
                  preserveAspectRatio="xMidYMid slice"
                  opacity="0.24"
                />
              )}

              {/* Empty slot outlines (drop & click targets) */}
              {pieces.map((p) => {
                const isPlaced = placedIndices.includes(p.index);
                if (isPlaced) return null;
                const d = createPiecePath(p, cellW, cellH);
                const isHovered = hoveredSlot === p.index;
                const isWrong = wrongFlashSlot === p.index;
                const isTargetable = selectedPiece !== null || draggingPiece !== null;

                return (
                  <path
                    key={`slot-${p.index}`}
                    d={d}
                    fill={
                      isWrong
                        ? 'rgba(184, 54, 48, 0.30)'
                        : isHovered
                        ? 'rgba(201, 130, 30, 0.30)'
                        : isTargetable
                        ? 'rgba(255, 255, 255, 0.24)'
                        : 'rgba(255, 255, 255, 0.08)'
                    }
                    stroke={
                      isWrong
                        ? '#B83630'
                        : isHovered
                        ? '#C9821E'
                        : 'rgba(23, 33, 46, 0.28)'
                    }
                    strokeWidth={isHovered || isWrong ? 3.5 : 1.5}
                    strokeDasharray={isHovered ? undefined : '6 5'}
                    className="cursor-pointer transition-colors duration-150"
                    onClick={() => {
                      if (selectedPiece !== null) {
                        tryPlacePiece(selectedPiece, p.index);
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setHoveredSlot(p.index);
                    }}
                    onDragLeave={() => {
                      if (hoveredSlot === p.index) setHoveredSlot(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const raw = e.dataTransfer.getData('text/plain');
                      const idx = raw !== '' ? Number(raw) : draggingPiece;
                      if (idx !== null && !Number.isNaN(idx)) {
                        tryPlacePiece(idx, p.index);
                      }
                      setHoveredSlot(null);
                    }}
                  />
                );
              })}

              {/* Placed interlocking image pieces */}
              {pieces.map((p) => {
                if (!placedIndices.includes(p.index)) return null;
                const d = createPiecePath(p, cellW, cellH);
                const isFresh = lastPlacedSlot === p.index;
                return (
                  <g key={`placed-${p.index}`}>
                    <image
                      href={activeLevel.image}
                      x="0"
                      y="0"
                      width={boardW}
                      height={boardH}
                      preserveAspectRatio="xMidYMid slice"
                      clipPath={`url(#board-clip-${p.index})`}
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke={isFresh ? '#C9821E' : 'rgba(23, 33, 46, 0.26)'}
                      strokeWidth={isFresh ? 3.5 : 1.2}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
          <p className="mt-2.5 text-xs text-[#5A6472]">
            Drag any piece from the tray to its matching shape on the board, or click a piece then click its matching outline.
          </p>
        </div>

        {/* Piece Tray */}
        <aside className="flex flex-col rounded-2xl border border-[#E0DBD0] bg-white p-4 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between border-b border-[#E0DBD0] pb-2.5">
            <h2 className="font-display text-sm font-semibold text-[#17212E]">
              Piece Tray ({trayOrder.length} left)
            </h2>
            {selectedPiece !== null && (
              <span className="text-xs font-medium text-[#C9821E]">
                Piece selected
              </span>
            )}
          </div>

          <div className="grid max-h-[520px] grid-cols-3 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-4 lg:grid-cols-3">
            {trayOrder.map((idx) => {
              const p = pieces[idx];
              if (!p) return null;
              const pad = Math.min(cellW, cellH) * 0.26;
              const vbX = p.col * cellW - pad;
              const vbY = p.row * cellH - pad;
              const vbW = cellW + pad * 2;
              const vbH = cellH + pad * 2;
              const isSelected = selectedPiece === idx;
              const d = createPiecePath(p, cellW, cellH);

              return (
                <button
                  key={`tray-${idx}`}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', String(idx));
                    setDraggingPiece(idx);
                    setSelectedPiece(idx);
                  }}
                  onDragEnd={() => {
                    setDraggingPiece(null);
                    setHoveredSlot(null);
                  }}
                  onClick={() => {
                    sfx.click(state.soundEnabled);
                    setSelectedPiece((prev) => (prev === idx ? null : idx));
                  }}
                  className={`btn-tactile flex aspect-[4/3] cursor-grab items-center justify-center rounded-xl border p-1.5 active:cursor-grabbing ${
                    isSelected
                      ? 'border-[#C9821E] bg-[#FDF8EF] ring-2 ring-[#C9821E]/35'
                      : 'border-[#E0DBD0] bg-[#F6F5F0] hover:border-[#C9821E]/60'
                  }`}
                  aria-label={`Puzzle piece ${idx + 1}`}
                >
                  <svg viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`} className="h-full w-full overflow-visible">
                    <defs>
                      <clipPath id={`tray-clip-${idx}`}>
                        <path d={d} />
                      </clipPath>
                    </defs>
                    <path d={d} fill="#DDD7CA" transform="translate(3, 4)" opacity="0.55" />
                    <image
                      href={activeLevel.image}
                      x="0"
                      y="0"
                      width={boardW}
                      height={boardH}
                      preserveAspectRatio="xMidYMid slice"
                      clipPath={`url(#tray-clip-${idx})`}
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke={isSelected ? '#C9821E' : '#17212E'}
                      strokeWidth="3"
                    />
                  </svg>
                </button>
              );
            })}
          </div>

          {trayOrder.length === 0 && (
            <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
              <Trophy className="h-8 w-8 text-[#C9821E]" />
              <p className="mt-2 font-display text-base font-semibold text-[#17212E]">
                Puzzle Complete
              </p>
            </div>
          )}

          {rewardItem && (
            <div className="mt-4 border-t border-[#E0DBD0] pt-3 text-xs text-[#5A6472]">
              Completion reward: <span className="font-semibold text-[#17212E]">{rewardItem.name}</span>
            </div>
          )}
        </aside>
      </div>

      {/* Victory Modal */}
      {victory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17212E]/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Puzzle Complete"
        >
          <div className="animate-panel-in w-full max-w-md overflow-hidden rounded-2xl border border-[#E0DBD0] bg-white shadow-2xl">
            <div className="relative h-44 overflow-hidden bg-[#EFECE4]">
              <img
                src={activeLevel.image}
                alt={activeLevel.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#17212E]/85 via-[#17212E]/25 to-transparent" />
              <div className="absolute bottom-4 left-6 right-6 text-white">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#F0CA6C]">
                  <Trophy className="h-4 w-4" />
                  Level {activeLevel.number} Solved
                </div>
                <h2 className="mt-0.5 font-display text-2xl font-semibold">
                  {activeLevel.title}
                </h2>
              </div>
            </div>

            <div className="space-y-4 p-6">
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F6F5F0] p-3.5 text-center">
                <div>
                  <div className="text-[11px] text-[#5A6472]">Coins</div>
                  <div className="font-mono text-base font-semibold text-[#C9821E] tabular-nums">
                    +{victory.coinsEarned}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#5A6472]">Cash</div>
                  <div className="font-mono text-base font-semibold text-[#176649] tabular-nums">
                    +${victory.cashEarned}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#5A6472]">Rank XP</div>
                  <div className="font-mono text-base font-semibold text-[#1C3E63] tabular-nums">
                    +{victory.xpEarned}
                  </div>
                </div>
              </div>

              {rewardItem && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C9821E]/40 bg-[#FDF8EF] p-3.5">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-black/10"
                      style={{ backgroundColor: rewardItem.primaryColor }}
                    >
                      <div className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: rewardItem.accentColor }} />
                    </div>
                    <div>
                      <div className="text-xs font-medium text-[#A56912]">
                        {victory.isNewItem ? 'New Costume Unlocked' : 'Costume Reward'}
                      </div>
                      <div className="text-sm font-semibold text-[#17212E]">
                        {rewardItem.name}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onEquipItem(rewardItem.id);
                      sfx.click(state.soundEnabled);
                    }}
                    className="btn-tactile rounded-lg bg-[#17212E] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#263547]"
                  >
                    Equip
                  </button>
                </div>
              )}

              <div className="text-center text-xs text-[#5A6472] tabular-nums">
                Finished in {formatTime(elapsedSeconds)} with {moves} moves.
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onSelectLevel(null)}
                  className="btn-tactile flex-1 rounded-lg border border-[#E0DBD0] bg-white px-4 py-2.5 text-sm font-medium text-[#17212E] hover:bg-[#F6F5F0]"
                >
                  Puzzle Hall
                </button>
                {(() => {
                  const nextIdx = PUZZLE_LEVELS.findIndex((l) => l.id === activeLevel.id) + 1;
                  const nextLevel = PUZZLE_LEVELS[nextIdx];
                  if (!nextLevel) return null;
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        setVictory(null);
                        handleStartLevel(nextLevel);
                      }}
                      className="btn-tactile flex-1 rounded-lg bg-[#C9821E] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#A56912]"
                    >
                      Next Puzzle ({ENERGY_PER_PUZZLE}⚡)
                    </button>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
