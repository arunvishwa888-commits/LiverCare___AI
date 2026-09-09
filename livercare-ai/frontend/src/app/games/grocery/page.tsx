"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { gamificationAPI, GroceryCartResult } from "@/lib/api";
import XPWidget from "@/components/XPWidget";

interface GroceryItem {
  id: string;
  name: string;
  category: string;
  is_healthy: boolean;
  icon: string;
  points: number;
  reason: string;
}

const GROCERY_ITEMS: GroceryItem[] = [
  { id: "g1", name: "Fresh Organic Spinach", category: "Produce", is_healthy: true, icon: "🥬", points: 25, reason: "Packed with glutathione and folate" },
  { id: "g2", name: "Sugary Carbonated Cola", category: "Beverages", is_healthy: false, icon: "🥤", points: -20, reason: "High-fructose corn syrup drives hepatic fat" },
  { id: "g3", name: "Wild Salmon Fillet", category: "Proteins", is_healthy: true, icon: "🐟", points: 30, reason: "Rich in anti-inflammatory EPA/DHA Omega-3s" },
  { id: "g4", name: "Deep-Fried Potato Chips", category: "Snacks", is_healthy: false, icon: "🥔", points: -25, reason: "High oxidized trans-fats and high sodium" },
  { id: "g5", name: "Rolled Oats (Unsweetened)", category: "Grains", is_healthy: true, icon: "🥣", points: 20, reason: "Soluble beta-glucan fiber clears cholesterol" },
  { id: "g6", name: "Packaged Ultra-Sweet Cookies", category: "Bakery", is_healthy: false, icon: "🍪", points: -25, reason: "Refined sugars and hydrogenated palm oil" },
  { id: "g7", name: "Extra Virgin Olive Oil", category: "Fats", is_healthy: true, icon: "🫒", points: 25, reason: "Oleic acid improves hepatic insulin sensitivity" },
  { id: "g8", name: "Raw Walnuts & Almonds", category: "Nuts", is_healthy: true, icon: "🥜", points: 25, reason: "Arginine and polyphenols support ammonia clearance" },
];

export default function SmartGroceryPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [checkedOut, setCheckedOut] = useState(false);
  const [scoreResult, setScoreResult] = useState<GroceryCartResult | null>(null);
  const [refreshWidget, setRefreshWidget] = useState(0);

  const toggleItem = (id: string) => {
    if (checkedOut || submitting) return;
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleCheckout = async () => {
    if (selectedIds.length === 0 || submitting) return;

    setSubmitting(true);
    try {
      const res = await gamificationAPI.scoreGroceryCart(selectedIds);
      setScoreResult(res);
      setRefreshWidget((prev) => prev + 1);
      setCheckedOut(true);
    } catch (err) {
      console.error("Failed to score grocery cart:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSelectedIds([]);
    setCheckedOut(false);
    setScoreResult(null);
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Universal XP Bar synced with database */}
      <XPWidget refreshTrigger={refreshWidget} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b pb-4 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-3xl">🛒</span>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900">
              Smart Grocery Shopper
            </h1>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Fill your cart with liver-cleansing produce and earn up to +50 XP in your health ledger!
          </p>
        </div>
        <Link href="/games" className="btn-secondary text-xs">
          ← All Games
        </Link>
      </div>

      {!checkedOut ? (
        <div className="space-y-6">
          <div className="flex justify-between items-center text-xs font-bold text-gray-600 bg-gray-100 p-3 rounded-xl border">
            <span>Items in Cart: {selectedIds.length} / {GROCERY_ITEMS.length}</span>
            <span>Tap items to select healthy liver foods</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {GROCERY_ITEMS.map((item) => {
              const isSelected = selectedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => toggleItem(item.id)}
                  disabled={submitting}
                  className={`card text-left p-4 transition-all relative overflow-hidden flex flex-col justify-between ${
                    isSelected
                      ? "ring-2 ring-primary-600 bg-primary-50/40 border-primary-300 shadow-md transform scale-[1.02]"
                      : "hover:border-gray-300 bg-white"
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-center">
                      <span className="text-3xl">{item.icon}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isSelected ? "bg-primary-600 text-white" : "bg-gray-100 text-gray-600"
                      }`}>
                        {isSelected ? "In Cart ✓" : "+ Add"}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-gray-900 mt-3">{item.name}</h3>
                    <p className="text-[11px] text-gray-500 mt-1">{item.category}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end pt-4 border-t">
            <button
              onClick={handleCheckout}
              disabled={selectedIds.length === 0 || submitting}
              className="btn-primary text-sm px-8 shadow-md flex items-center gap-2"
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Scoring Cart...
                </>
              ) : (
                "Checkout & Claim XP 🛒 →"
              )}
            </button>
          </div>
        </div>
      ) : (
        scoreResult && (
          <div className="card p-8 text-center space-y-6 max-w-2xl mx-auto">
            <div className="text-6xl animate-bounce">
              {scoreResult.cart_score >= 80 ? "🌟" : "🛒"}
            </div>
            <div>
              <span className="text-xs uppercase font-extrabold text-primary-700 tracking-wider">
                Cart Health Evaluation
              </span>
              <h2 className="text-3xl font-black text-gray-900 mt-1">
                Grade: {scoreResult.grade}
              </h2>
              <div className="text-4xl font-black text-primary-700 mt-2">
                {scoreResult.cart_score} / 100
              </div>
            </div>

            {/* Confirmed Backend XP Response */}
            <div
              className={`p-5 rounded-2xl border text-center space-y-1 ${
                scoreResult.xp_earned > 0
                  ? "bg-purple-100 border-purple-300 text-purple-950"
                  : "bg-amber-50 border-amber-300 text-amber-950"
              }`}
            >
              <div className="text-2xl font-black">
                {scoreResult.xp_earned > 0 ? `🎉 +${scoreResult.xp_earned} XP Awarded!` : "✓ Shopping Complete"}
              </div>
              <p className="text-xs text-purple-900 font-medium">
                {scoreResult.message || "Recorded to your permanent health ledger."}
              </p>
              <div className="pt-2 border-t border-purple-200/60 text-xs font-bold text-purple-800 flex justify-between">
                <span>Player Status: Level {scoreResult.level} ({scoreResult.title})</span>
                <span>{scoreResult.total_xp} Total XP</span>
              </div>
            </div>

            <div className="text-left bg-gray-50 p-4 rounded-xl border space-y-2 text-xs">
              <span className="font-bold text-gray-800 block">Clinical Shopping Feedback:</span>
              <ul className="space-y-1.5">
                {scoreResult.feedback.map((item, idx) => (
                  <li key={idx} className="text-gray-700 font-medium">
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-center gap-4 pt-4">
              <button onClick={handleReset} className="btn-secondary text-sm">
                🔄 Shop Again
              </button>
              <Link href="/games" className="btn-primary text-sm">
                Return to Game Center 🎮
              </Link>
            </div>
          </div>
        )
      )}
    </div>
  );
}
