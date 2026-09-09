"use client";

import { useState, useCallback, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { gamificationAPI, Match3Result } from "@/lib/api";
import XPWidget from "@/components/XPWidget";

// ─── Tile Types ───────────────────────────────────────────────────────────────
const TILE_TYPES = [
  { id: "veg",     emoji: "🥦", label: "Vegetables",      isHealthy: true,  color: "bg-green-100 border-green-400 text-green-900",   info: "Cruciferous vegetables like broccoli contain sulforaphane, which activates NRF2 pathways that protect hepatocytes from oxidative stress." },
  { id: "fruit",   emoji: "🫐", label: "Fruits",           isHealthy: true,  color: "bg-purple-100 border-purple-400 text-purple-900", info: "Blueberries are rich in anthocyanin antioxidants that reduce hepatic inflammation and can lower ALT/AST levels in MASLD patients." },
  { id: "grain",   emoji: "🌾", label: "Whole Grains",     isHealthy: true,  color: "bg-yellow-100 border-yellow-400 text-yellow-900", info: "Oats and whole grains provide beta-glucan fiber that slows glucose absorption and reduces post-prandial insulin spikes — key for reducing hepatic fat." },
  { id: "protein", emoji: "🐟", label: "Lean Protein",     isHealthy: true,  color: "bg-blue-100 border-blue-400 text-blue-900",       info: "Wild salmon contains EPA and DHA Omega-3 fatty acids that directly reduce hepatic triglycerides and suppress pro-inflammatory cytokines." },
  { id: "legume",  emoji: "🫘", label: "Legumes",          isHealthy: true,  color: "bg-orange-100 border-orange-400 text-orange-900", info: "Lentils and beans are high in arginine, an amino acid critical for the urea cycle that helps the liver clear ammonia from the blood." },
  { id: "water",   emoji: "💧", label: "Water",            isHealthy: true,  color: "bg-sky-100 border-sky-400 text-sky-900",          info: "Optimal hydration (2–3L/day) supports hepatic blood flow, bile production, and the elimination of water-soluble metabolic waste." },
  { id: "limit",   emoji: "⚠️", label: "Limit This",       isHealthy: false, color: "bg-red-100 border-red-400 text-red-900",          info: "High-fructose foods, ultra-processed snacks, and sugary drinks drive de novo lipogenesis in the liver, directly worsening MASLD progression." },
];

const TILE_MAP: Record<string, typeof TILE_TYPES[0]> = {};
TILE_TYPES.forEach(t => { TILE_MAP[t.id] = t; });

const TILE_IDS = TILE_TYPES.map(t => t.id);
const GRID_SIZE = 6;
const MAX_MOVES = 20;

// ─── Helpers ─────────────────────────────────────────────────────────────────
function randomTileId(): string {
  return TILE_IDS[Math.floor(Math.random() * TILE_IDS.length)];
}

function findMatches(grid: string[][]): { matchedSet: Set<string>; counts: Record<string, number> } {
  const matchedSet = new Set<string>();
  const counts: Record<string, number> = {};

  // Horizontal check
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE - 2; c++) {
      const t = grid[r][c];
      if (t && t === grid[r][c + 1] && t === grid[r][c + 2]) {
        let ext = c;
        while (ext < GRID_SIZE && grid[r][ext] === t) {
          matchedSet.add(`${r},${ext}`);
          counts[t] = (counts[t] || 0) + 1;
          ext++;
        }
      }
    }
  }

  // Vertical check
  for (let c = 0; c < GRID_SIZE; c++) {
    for (let r = 0; r < GRID_SIZE - 2; r++) {
      const t = grid[r][c];
      if (t && t === grid[r + 1][c] && t === grid[r + 2][c]) {
        let ext = r;
        while (ext < GRID_SIZE && grid[ext][c] === t) {
          matchedSet.add(`${ext},${c}`);
          counts[t] = (counts[t] || 0) + 1;
          ext++;
        }
      }
    }
  }

  return { matchedSet, counts };
}

function hasValidMove(grid: string[][]): boolean {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      // Try right swap
      if (c < GRID_SIZE - 1) {
        const copy = grid.map(row => [...row]);
        const tmp = copy[r][c]; copy[r][c] = copy[r][c + 1]; copy[r][c + 1] = tmp;
        if (findMatches(copy).matchedSet.size > 0) return true;
      }
      // Try down swap
      if (r < GRID_SIZE - 1) {
        const copy = grid.map(row => [...row]);
        const tmp = copy[r][c]; copy[r][c] = copy[r + 1][c]; copy[r + 1][c] = tmp;
        if (findMatches(copy).matchedSet.size > 0) return true;
      }
    }
  }
  return false;
}

function buildCleanGrid(): string[][] {
  for (let attempt = 0; attempt < 100; attempt++) {
    const grid: string[][] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      const row: string[] = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        let candidate = randomTileId();
        while (
          (c >= 2 && candidate === row[c - 1] && candidate === row[c - 2]) ||
          (r >= 2 && candidate === grid[r - 1][c] && candidate === grid[r - 2][c])
        ) {
          candidate = randomTileId();
        }
        row.push(candidate);
      }
      grid.push(row);
    }
    if (hasValidMove(grid)) {
      return grid;
    }
  }

  // Fallback safe grid
  return [
    ["veg", "fruit", "grain", "protein", "legume", "water"],
    ["fruit", "grain", "protein", "legume", "water", "veg"],
    ["grain", "protein", "legume", "water", "veg", "fruit"],
    ["protein", "legume", "water", "veg", "fruit", "grain"],
    ["legume", "water", "veg", "fruit", "grain", "protein"],
    ["water", "veg", "fruit", "grain", "protein", "legume"],
  ];
}

function applyGravityAndRefill(grid: string[][], matchedSet: Set<string>): string[][] {
  const newGrid = grid.map(row => [...row]);
  for (const key of Array.from(matchedSet)) {
    const [r, c] = key.split(",").map(Number);
    newGrid[r][c] = "";
  }

  for (let c = 0; c < GRID_SIZE; c++) {
    let writeRow = GRID_SIZE - 1;
    for (let r = GRID_SIZE - 1; r >= 0; r--) {
      if (newGrid[r][c] !== "") {
        newGrid[writeRow][c] = newGrid[r][c];
        if (writeRow !== r) newGrid[r][c] = "";
        writeRow--;
      }
    }
    while (writeRow >= 0) {
      newGrid[writeRow][c] = randomTileId();
      writeRow--;
    }
  }
  return newGrid;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function Match3Page() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [grid, setGrid] = useState<string[][]>(() => buildCleanGrid());
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [animating, setAnimating] = useState(false);
  const [invalidPair, setInvalidPair] = useState<string | null>(null);
  const [matchedCells, setMatchedCells] = useState<Set<string>>(new Set());
  const [score, setScore] = useState(0);
  const [matchesCleared, setMatchesCleared] = useState(0);
  const [movesLeft, setMovesLeft] = useState(MAX_MOVES);
  const [gameOver, setGameOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Match3Result | null>(null);
  const [refreshWidget, setRefreshWidget] = useState(0);
  const [lastMatchNotice, setLastMatchNotice] = useState<string | null>(null);

  // Active Educational Insight (updates live without blocking the board)
  const [activeInsight, setActiveInsight] = useState<{
    tileId: string;
    tilesCount: number;
    combo: number;
  }>({
    tileId: "veg",
    tilesCount: 0,
    combo: 0,
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [authLoading, isAuthenticated, router]);

  // Tile click and swap handler
  const handleTileClick = useCallback((row: number, col: number) => {
    if (animating || gameOver || movesLeft <= 0) return;

    // 1. First click — select tile
    if (!selected) {
      setSelected([row, col]);
      setInvalidPair(null);
      return;
    }

    const [sr, sc] = selected;

    // 2. Clicked same tile — deselect
    if (sr === row && sc === col) {
      setSelected(null);
      return;
    }

    // 3. Must be orthogonal adjacent (up, down, left, right)
    const isAdjacent =
      (Math.abs(sr - row) === 1 && sc === col) ||
      (Math.abs(sc - col) === 1 && sr === row);

    if (!isAdjacent) {
      // Pick new selection
      setSelected([row, col]);
      setInvalidPair(null);
      return;
    }

    // 4. Attempt adjacent swap
    setSelected(null);
    setAnimating(true);

    // Test swap on copy
    const testGrid = grid.map(r => [...r]);
    const tmp = testGrid[sr][sc];
    testGrid[sr][sc] = testGrid[row][col];
    testGrid[row][col] = tmp;

    const initialCheck = findMatches(testGrid);

    // INVALID MOVE: Swap does not create any match!
    if (initialCheck.matchedSet.size === 0) {
      setInvalidPair(`${sr},${sc}-${row},${col}`);
      setLastMatchNotice("No 3-in-a-row formed! Tiles reverted.");
      setTimeout(() => {
        setInvalidPair(null);
        setAnimating(false);
      }, 350);
      return;
    }

    // VALID MOVE: Process match & cascades
    setLastMatchNotice(null);
    let currentGrid = testGrid;
    let turnScore = 0;
    let turnMatches = 0;
    let combo = 1;
    let dominantTileId = "veg";

    // Immediate match
    const firstMatches = initialCheck.matchedSet;
    const sortedCounts = Object.entries(initialCheck.counts).sort((a, b) => b[1] - a[1]);
    if (sortedCounts.length > 0) dominantTileId = sortedCounts[0][0];

    turnMatches += 1;
    turnScore += firstMatches.size * 10 * combo;

    // Highlight matched cells briefly
    setMatchedCells(firstMatches);

    setTimeout(() => {
      // Clear & Gravity first pass
      currentGrid = applyGravityAndRefill(currentGrid, firstMatches);
      setGrid(currentGrid);
      setMatchedCells(new Set());

      // Cascade loop
      let cascadeCount = 0;
      while (cascadeCount < 8) {
        const nextCheck = findMatches(currentGrid);
        if (nextCheck.matchedSet.size === 0) break;

        combo++;
        turnMatches += 1;
        turnScore += nextCheck.matchedSet.size * 15 * combo;

        const nextSorted = Object.entries(nextCheck.counts).sort((a, b) => b[1] - a[1]);
        if (nextSorted.length > 0) dominantTileId = nextSorted[0][0];

        currentGrid = applyGravityAndRefill(currentGrid, nextCheck.matchedSet);
        cascadeCount++;
      }

      // Check if board has valid moves after cascade; if not, shuffle
      if (!hasValidMove(currentGrid)) {
        currentGrid = buildCleanGrid();
      }

      const nextScore = score + turnScore;
      const nextMatches = matchesCleared + turnMatches;
      const nextMoves = movesLeft - 1;

      setGrid(currentGrid);
      setScore(nextScore);
      setMatchesCleared(nextMatches);
      setMovesLeft(nextMoves);

      setActiveInsight({
        tileId: dominantTileId,
        tilesCount: turnMatches * 3,
        combo: combo > 1 ? combo : 0,
      });

      setAnimating(false);

      if (nextMoves <= 0 || nextMatches >= 25) {
        setGameOver(true);
      }
    }, 250);
  }, [animating, gameOver, grid, matchesCleared, movesLeft, score, selected]);

  const handleSubmitScore = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await gamificationAPI.scoreMatch3(score, matchesCleared, movesLeft);
      setResult(res);
      setRefreshWidget(prev => prev + 1);
    } catch (err) {
      console.error("Failed to submit Match-3 score:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setGrid(buildCleanGrid());
    setSelected(null);
    setAnimating(false);
    setInvalidPair(null);
    setMatchedCells(new Set());
    setScore(0);
    setMatchesCleared(0);
    setMovesLeft(MAX_MOVES);
    setGameOver(false);
    setSubmitting(false);
    setResult(null);
    setLastMatchNotice(null);
    setActiveInsight({ tileId: "veg", tilesCount: 0, combo: 0 });
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  const currentInsightTile = TILE_MAP[activeInsight.tileId] || TILE_TYPES[0];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      {/* Universal XP bar synced with database */}
      <XPWidget refreshTrigger={refreshWidget} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b pb-4 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-3xl">💎</span>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900">LiverFood Crush</h1>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Match 3+ antioxidant foods to detoxify the board — earn +50 XP on completion!
          </p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button onClick={handleReset} className="btn-secondary text-xs py-1.5 px-3">
            🔄 New Board
          </button>
          <Link href="/games" className="btn-secondary text-xs py-1.5 px-3">
            ← All Games
          </Link>
        </div>
      </div>

      {/* Scoreboard */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Score", value: score, color: "text-primary-700" },
          { label: "Matches", value: matchesCleared, color: "text-teal-700" },
          { label: "Moves Left", value: movesLeft, color: movesLeft <= 5 ? "text-red-600" : "text-gray-800" },
        ].map(s => (
          <div key={s.label} className="card p-4 text-center">
            <div className={`text-3xl font-black ${s.color}`}>{s.value}</div>
            <div className="text-xs text-gray-500 font-semibold mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Notice / Feedback banner */}
      {lastMatchNotice && (
        <div className="text-center text-xs font-semibold py-1.5 px-3 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 animate-pulse">
          {lastMatchNotice}
        </div>
      )}

      {/* Main Game Area: Grid + Live Educational Insight Card */}
      {!gameOver && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {/* 6x6 Game Grid (2 cols on md+) */}
          <div className="md:col-span-2 card p-4 select-none bg-slate-50/70 border-2 border-slate-200">
            <div
              className="grid gap-2 mx-auto"
              style={{
                gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
                maxWidth: 420,
              }}
            >
              {grid.map((row, r) =>
                row.map((tileId, c) => {
                  const tile = TILE_MAP[tileId] || TILE_TYPES[0];
                  const isSelected = selected && selected[0] === r && selected[1] === c;
                  const isMatched = matchedCells.has(`${r},${c}`);
                  const isInvalid = invalidPair && invalidPair.includes(`${r},${c}`);

                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => handleTileClick(r, c)}
                      disabled={animating}
                      className={`
                        aspect-square rounded-2xl border-2 flex flex-col items-center justify-center
                        transition-all duration-150 text-center font-bold relative shadow-xs
                        ${tile.color}
                        ${isSelected ? "ring-4 ring-primary-500 ring-offset-2 scale-105 z-10 shadow-lg" : "hover:scale-102"}
                        ${isMatched ? "scale-90 opacity-40 bg-white" : "opacity-100"}
                        ${isInvalid ? "animate-pulse ring-2 ring-red-400" : ""}
                      `}
                      title={`${tile.label}: ${tile.info}`}
                    >
                      <span className="text-2xl sm:text-3xl leading-none select-none pointer-events-none">
                        {tile.emoji}
                      </span>
                      <span className="text-[9px] font-extrabold text-gray-700 mt-1 leading-none hidden sm:block truncate max-w-full px-1">
                        {tile.label}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Food Legend */}
            <div className="mt-4 pt-3 border-t border-slate-200 flex flex-wrap gap-1.5 justify-center">
              {TILE_TYPES.map(t => (
                <span
                  key={t.id}
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${t.color}`}
                >
                  {t.emoji} {t.label}
                </span>
              ))}
            </div>
          </div>

          {/* Live Educational Card (Updates dynamically, NEVER freezes the board) */}
          <div className="card border-2 border-teal-300 bg-gradient-to-br from-teal-50 to-emerald-50 p-5 space-y-4 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="text-4xl p-2 rounded-2xl bg-white shadow-xs border border-teal-200">
                {currentInsightTile.emoji}
              </span>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-teal-800 bg-teal-100/80 px-2 py-0.5 rounded-full">
                  🧪 Clinical Food Insight
                </span>
                <h3 className="text-base font-extrabold text-gray-900 mt-1">
                  {currentInsightTile.label}
                </h3>
              </div>
            </div>

            <p className="text-xs text-gray-700 leading-relaxed font-medium bg-white/70 p-3 rounded-xl border border-teal-100">
              {currentInsightTile.info}
            </p>

            {activeInsight.combo > 0 && (
              <div className="flex items-center justify-between text-xs font-bold text-teal-900 bg-teal-100/60 p-2.5 rounded-lg border border-teal-200">
                <span>🔥 Combo Multiplier!</span>
                <span className="text-sm font-black">{activeInsight.combo}x Multiplier</span>
              </div>
            )}

            <div className="text-[11px] text-teal-700 font-medium">
              💡 <strong>Gameplay Tip:</strong> Click a tile, then an adjacent tile to swap. Swaps must form 3-in-a-row to match!
            </div>
          </div>
        </div>
      )}

      {/* Game Over Panel */}
      {gameOver && !result && (
        <div className="card p-8 text-center space-y-5 max-w-lg mx-auto border-2 border-primary-300 shadow-xl">
          <div className="text-5xl">🏆</div>
          <h2 className="text-2xl font-black text-gray-900">Round Complete!</h2>
          <p className="text-xs text-gray-600">
            Great job reinforcing hepatoprotective foods! Claim your XP below.
          </p>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-primary-50 rounded-xl p-3 border border-primary-200">
              <div className="text-3xl font-black text-primary-700">{score}</div>
              <div className="text-xs text-gray-500 font-semibold mt-1">Final Score</div>
            </div>
            <div className="bg-teal-50 rounded-xl p-3 border border-teal-200">
              <div className="text-3xl font-black text-teal-700">{matchesCleared}</div>
              <div className="text-xs text-gray-500 font-semibold mt-1">Matches Made</div>
            </div>
          </div>

          <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
            <div className="text-xs font-extrabold text-purple-700 uppercase tracking-wider">XP Reward</div>
            <div className="text-3xl font-black text-purple-900 mt-1">+50 XP</div>
            <p className="text-xs text-purple-700 mt-1">Will be recorded to your clinical health ledger</p>
          </div>

          <button
            type="button"
            onClick={handleSubmitScore}
            disabled={submitting}
            className="btn-primary text-sm px-8 py-3 flex items-center gap-2 mx-auto font-bold shadow-md hover:shadow-lg"
          >
            {submitting ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Claiming XP...
              </>
            ) : (
              "Claim +50 XP & Submit Score 🎉"
            )}
          </button>
        </div>
      )}

      {/* XP Confirmation Result (from backend) */}
      {result && (
        <div className="card p-8 text-center space-y-5 max-w-lg mx-auto border-2 border-purple-300 shadow-xl animate-fade-in">
          <div className="text-5xl animate-bounce">✅</div>
          <h2 className="text-2xl font-black text-gray-900">XP Recorded!</h2>

          <div
            className={`p-5 rounded-2xl border space-y-1.5 ${
              result.xp_earned > 0
                ? "bg-purple-50 border-purple-200"
                : "bg-amber-50 border-amber-200"
            }`}
          >
            <div className={`text-2xl font-black ${result.xp_earned > 0 ? "text-purple-900" : "text-amber-900"}`}>
              {result.xp_earned > 0 ? `🎉 +${result.xp_earned} XP Awarded!` : "✓ Round Recorded"}
            </div>
            <p className="text-xs font-medium text-gray-700">{result.message}</p>
            <div className="pt-2 border-t border-purple-200/60 flex justify-between text-xs font-bold text-purple-800">
              <span>Level {result.level} ({result.title})</span>
              <span>{result.total_xp} Total XP</span>
            </div>
          </div>

          <div className="text-xs text-gray-500 italic">
            Verified: XPLedger entry created with <code>source=&quot;liver_match3&quot;</code>
          </div>

          <div className="flex justify-center gap-3 pt-2">
            <button type="button" onClick={handleReset} className="btn-secondary text-sm">
              🔄 Play Again
            </button>
            <Link href="/games" className="btn-primary text-sm">
              🎮 Game Center
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
