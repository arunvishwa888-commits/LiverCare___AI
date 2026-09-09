"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { gamificationAPI, GamificationStatus } from "@/lib/api";

export default function XPWidget({
  refreshTrigger,
}: {
  refreshTrigger?: number;
}) {
  const [status, setStatus] = useState<GamificationStatus | null>(null);

  useEffect(() => {
    gamificationAPI
      .getStatus()
      .then(setStatus)
      .catch(() => {});
  }, [refreshTrigger]);

  if (!status) return null;

  return (
    <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-primary-900 text-white rounded-2xl p-5 shadow-lg border border-purple-500/30 relative overflow-hidden">
      {/* Decorative background glow */}
      <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-purple-500/20 rounded-full blur-2xl pointer-events-none" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
        {/* Left: Level & Title */}
        <div className="flex items-center gap-3.5">
          <div className="relative">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-200 text-gray-900 font-extrabold flex flex-col items-center justify-center shadow-md border-2 border-yellow-300 transform rotate-1 hover:rotate-0 transition-transform">
              <span className="text-[10px] uppercase font-bold tracking-tighter -mb-1">
                LVL
              </span>
              <span className="text-2xl font-black">{status.level}</span>
            </div>
            <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-4 w-4 bg-yellow-500 text-[9px] items-center justify-center font-bold text-gray-900">
                ★
              </span>
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-lg text-white tracking-wide">
                {status.title}
              </h3>
              <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/30 text-purple-200 border border-purple-400/30 font-medium">
                {status.total_xp} Total XP
              </span>
            </div>

            <p className="text-xs text-purple-200/80 mt-0.5">
              {status.xp_to_next_level > 0
                ? `${status.xp_to_next_level} XP to Level ${status.level + 1}`
                : "Max Mastery Achieved!"}
            </p>
          </div>
        </div>

        {/* Middle & Right: Progress Bar & Badges link */}
        <div className="flex flex-1 max-w-xs flex-col gap-1.5">
          <div className="flex justify-between text-xs font-semibold text-purple-200">
            <span>Tier Progress</span>
            <span>{status.progress_percent}%</span>
          </div>

          <div className="w-full bg-purple-950/80 rounded-full h-3 p-0.5 border border-purple-500/40">
            <div
              className="bg-gradient-to-r from-yellow-400 via-amber-300 to-green-400 h-full rounded-full transition-all duration-700 shadow-sm"
              style={{ width: `${status.progress_percent}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/games"
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold transition-all hover:scale-105"
          >
            <span>🏆</span>
            <span>
              {status.badges_unlocked_count}/{status.total_badges_count} Badges
            </span>
          </Link>

          <Link
            href="/games/plate-builder"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 text-gray-900 font-extrabold text-xs shadow-md hover:brightness-110 transition-all hover:scale-105"
          >
            🎮 Play Plate Builder
          </Link>
        </div>
      </div>
    </div>
  );
}
