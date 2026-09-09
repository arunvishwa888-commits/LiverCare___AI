"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/LanguageContext";
import { gamificationAPI, GamificationStatus } from "@/lib/api";
import XPWidget from "@/components/XPWidget";

const GAME_CARDS = [
  {
    id: "plate-builder",
    title: "Healthy Plate Builder",
    desc: "Assemble a hepatoprotective meal with greens, lean proteins, whole grains, and healthy fats.",
    icon: "🍽️",
    xp_reward: "Up to +120 XP",
    status: "active",
    href: "/games/plate-builder",
  },
  {
    id: "liver-quiz",
    title: "Liver Health Quiz Challenge",
    desc: "Test your knowledge on liver biomarkers, nutrition myths, and hepatology facts.",
    icon: "🧠",
    xp_reward: "+25 XP",
    status: "active",
    href: "/games/quiz",
  },
  {
    id: "smart-grocery",
    title: "Smart Grocery Shopper",
    desc: "Navigate supermarket aisles and pick low-fructose, liver-cleansing ingredients.",
    icon: "🛒",
    xp_reward: "+50 XP",
    status: "active",
    href: "/games/grocery",
  },
  {
    id: "liver-match3",
    title: "LiverFood Crush",
    desc: "Match 3+ antioxidant berries and cruciferous vegetables to detoxify the board. Educational cards explain each food's hepatoprotective role.",
    icon: "💎",
    xp_reward: "+50 XP",
    status: "active",
    href: "/games/match3",
  },
];

export default function GameCenterPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();

  const [status, setStatus] = useState<GamificationStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      gamificationAPI
        .getStatus()
        .then((res) => {
          setStatus(res);
          setLoading(false);
        })
        .catch(() => {
          setLoading(false);
        });
    }
  }, [isAuthenticated, authLoading, router]);

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  const localizedCards = [
    {
      id: "plate-builder",
      title: t("games.plateBuilderTitle"),
      desc: t("games.plateBuilderDesc"),
      icon: "🍽️",
      xp_reward: "Up to +120 XP",
      status: "active",
      href: "/games/plate-builder",
    },
    {
      id: "liver-quiz",
      title: t("games.quizTitle"),
      desc: t("games.quizDesc"),
      icon: "🧠",
      xp_reward: "+25 XP",
      status: "active",
      href: "/games/quiz",
    },
    {
      id: "smart-grocery",
      title: t("games.groceryTitle"),
      desc: t("games.groceryDesc"),
      icon: "🛒",
      xp_reward: "+50 XP",
      status: "active",
      href: "/games/grocery",
    },
    {
      id: "liver-match3",
      title: t("games.match3Title"),
      desc: t("games.match3Desc"),
      icon: "💎",
      xp_reward: "+50 XP",
      status: "active",
      href: "/games/match3",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* XP & Player Tier Banner */}
      <XPWidget />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900 flex items-center gap-2">
            <span>🎮</span>
            <span>{t("games.centerTitle")}</span>
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            {t("games.centerSubtitle")}
          </p>
        </div>
      </div>

      {/* SECTION 1: Games Catalog */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-gray-900">{t("games.activeGames")}</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {localizedCards.map((game) => (
            <div
              key={game.id}
              className={`card flex flex-col justify-between p-6 transition-all relative overflow-hidden ${
                game.status === "active"
                  ? "border-2 border-primary-400 hover:shadow-xl hover:scale-[1.02] bg-gradient-to-br from-white to-primary-50/30"
                  : "opacity-75 bg-gray-50 border-gray-200"
              }`}
            >
              <span className="absolute right-4 top-4 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-bold text-green-800">
                ● {t("games.playNow")}
              </span>

              <div>
                <span className="text-4xl mb-3 block">{game.icon}</span>
                <h3 className="text-lg font-bold text-gray-900">
                  {game.title}
                </h3>
                <p className="text-xs text-gray-600 mt-2 leading-relaxed">
                  {game.desc}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between">
                <span className="text-xs font-extrabold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg">
                  ✨ {game.xp_reward}
                </span>

                {game.status === "active" ? (
                  <Link
                    href={game.href}
                    className="btn-primary text-xs py-1.5 px-4 bg-gradient-to-r from-primary-600 to-teal-600"
                  >
                    {t("games.playNow")} →
                  </Link>
                ) : (
                  <span className="text-xs text-gray-400 font-medium">
                    Locked
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 2: Trophy Cabinet & Achievements */}
      {status && (
        <div className="card space-y-6">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b pb-3 gap-2">
            <div>
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <span>🏆</span>
                <span>Trophy Cabinet & Badges</span>
              </h2>
              <p className="text-xs text-gray-500">
                Unlock badges by demonstrating hepatoprotective nutrition and lifestyle balance
              </p>
            </div>
            <span className="text-xs font-bold bg-amber-100 text-amber-900 px-3 py-1 rounded-full border border-amber-300">
              {status.badges_unlocked_count} of {status.total_badges_count} Badges Unlocked
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {status.available_badges.map((badge) => (
              <div
                key={badge.badge_id}
                className={`p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                  badge.is_unlocked
                    ? "bg-gradient-to-br from-amber-50/60 to-yellow-50/80 border-amber-300 shadow-sm"
                    : "bg-gray-50/60 border-gray-200 opacity-60"
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shadow-xs ${
                    badge.is_unlocked
                      ? "bg-gradient-to-tr from-yellow-300 to-amber-400 border-2 border-yellow-400"
                      : "bg-gray-200 grayscale"
                  }`}
                >
                  {badge.badge_icon}
                </div>

                <div className="flex-1">
                  <div className="flex justify-between items-center">
                    <h4 className="text-sm font-bold text-gray-900">
                      {badge.badge_name}
                    </h4>
                    {badge.is_unlocked ? (
                      <span className="text-[10px] font-bold text-green-700 bg-green-100 px-1.5 py-0.2 rounded-full">
                        Unlocked
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-gray-400">
                        🔒 Locked
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-600 mt-1">
                    {badge.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Non-Negotiable Constraint Disclaimer */}
      <div className="p-4 bg-purple-50 rounded-xl border border-purple-200 text-xs text-purple-900">
        <strong>Gamification Rule: </strong> Game XP, levels, and achievements are educational gamification rewards. They are strictly separate from your clinical liver health scores and risk indicators.
      </div>
    </div>
  );
}
