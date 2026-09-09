"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { gamificationAPI, PlateScoreResult } from "@/lib/api";
import XPWidget from "@/components/XPWidget";

const FOOD_PALETTE = {
  vegetables: [
    { name: "Steamed Broccoli", icon: "🥦", liver_tag: "Sulforaphane detox" },
    { name: "Raw Spinach & Kale", icon: "🥬", liver_tag: "Glutathione booster" },
    { name: "Roasted Carrots", icon: "🥕", liver_tag: "Beta-carotene" },
    { name: "Beetroot Slices", icon: "🍠", liver_tag: "Betaine protection" },
    { name: "Garlic Sautéed Okra", icon: "🧄", liver_tag: "Prebiotic fiber" },
    { name: "Cucumber Salad", icon: "🥒", liver_tag: "Hydration & polyphenols" },
  ],
  protein: [
    { name: "Grilled Salmon", icon: "🐟", liver_tag: "Omega-3 EPA/DHA" },
    { name: "Organic Tofu", icon: "🧈", liver_tag: "Plant isoflavones" },
    { name: "Boiled Eggs", icon: "🥚", liver_tag: "Choline for fat export" },
    { name: "Grilled Chicken Breast", icon: "🍗", liver_tag: "Lean amino acids" },
    { name: "Sprouted Moong Dal", icon: "🌱", liver_tag: "High protein & low GI" },
    { name: "Paneer Cubes", icon: "🧀", liver_tag: "Sustained calcium" },
  ],
  grains: [
    { name: "Quinoa Bowl", icon: "🥣", liver_tag: "Complete protein & low GI" },
    { name: "Brown Rice", icon: "🍚", liver_tag: "Complex insoluble fiber" },
    { name: "Steamed Millets (Ragi/Bajra)", icon: "🌾", liver_tag: "Ancient antioxidant grain" },
    { name: "Multigrain Roti", icon: "🫓", liver_tag: "Slow-release energy" },
    { name: "Rolled Oats", icon: "🥣", liver_tag: "Beta-glucan fiber" },
  ],
  healthy_fats: [
    { name: "Raw Walnuts & Almonds", icon: "🥜", liver_tag: "Omega-3 & Vitamin E" },
    { name: "Avocado Slices", icon: "🥑", liver_tag: "Monounsaturated fat" },
    { name: "Extra Virgin Olive Oil", icon: "🫒", liver_tag: "Oleic acid" },
    { name: "Chia & Flax Seeds", icon: "✨", liver_tag: "Alpha-linolenic acid" },
  ],
  fruit: [
    { name: "Fresh Blueberries", icon: "🫐", liver_tag: "Anthocyanin defense" },
    { name: "Apple Slices", icon: "🍎", liver_tag: "Pectin binds bile acids" },
    { name: "Papaya Cubes", icon: "🥭", liver_tag: "Digestive papain" },
  ],
  hydration: [
    { name: "Pure Water", icon: "💧", liver_tag: "Zero calorie hydration" },
    { name: "Antioxidant Green Tea", icon: "🍵", liver_tag: "EGCG fat oxidation" },
    { name: "Lemon Mint Water", icon: "🍋", liver_tag: "Vitamin C & freshness" },
    { name: "Sugary Soda", icon: "🥤", liver_tag: "⚠️ High fructose penalty" },
  ],
};

export default function PlateBuilderGame() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  // Plate selections
  const [selectedVeggies, setSelectedVeggies] = useState<string[]>([
    "Steamed Broccoli",
    "Raw Spinach & Kale",
  ]);
  const [selectedProtein, setSelectedProtein] = useState<string[]>([
    "Grilled Salmon",
  ]);
  const [selectedGrains, setSelectedGrains] = useState<string[]>([
    "Quinoa Bowl",
  ]);
  const [selectedFats, setSelectedFats] = useState<string[]>([
    "Extra Virgin Olive Oil",
  ]);
  const [selectedFruit, setSelectedFruit] = useState<string[]>([
    "Fresh Blueberries",
  ]);
  const [selectedHydration, setSelectedHydration] = useState<string>("Pure Water");

  const [activeCategory, setActiveCategory] = useState<
    "vegetables" | "protein" | "grains" | "healthy_fats" | "fruit" | "hydration"
  >("vegetables");

  const [scoring, setScoring] = useState(false);
  const [scoreResult, setScoreResult] = useState<PlateScoreResult | null>(null);
  const [showCelebrationModal, setShowCelebrationModal] = useState(false);
  const [refreshWidget, setRefreshWidget] = useState(0);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, authLoading, router]);

  const toggleSelection = (category: string, item: string) => {
    if (category === "vegetables") {
      setSelectedVeggies((prev) =>
        prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
      );
    } else if (category === "protein") {
      setSelectedProtein((prev) => (prev.includes(item) ? [] : [item]));
    } else if (category === "grains") {
      setSelectedGrains((prev) => (prev.includes(item) ? [] : [item]));
    } else if (category === "healthy_fats") {
      setSelectedFats((prev) =>
        prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
      );
    } else if (category === "fruit") {
      setSelectedFruit((prev) =>
        prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
      );
    } else if (category === "hydration") {
      setSelectedHydration(item);
    }
  };

  const clearPlate = () => {
    setSelectedVeggies([]);
    setSelectedProtein([]);
    setSelectedGrains([]);
    setSelectedFats([]);
    setSelectedFruit([]);
    setSelectedHydration("Pure Water");
  };

  const handleScorePlate = async () => {
    setScoring(true);
    try {
      const res = await gamificationAPI.scorePlate({
        vegetables: selectedVeggies,
        protein: selectedProtein,
        grains: selectedGrains,
        healthy_fats: selectedFats,
        fruit: selectedFruit,
        hydration: selectedHydration,
      });

      setScoreResult(res);
      setShowCelebrationModal(true);
      setRefreshWidget((prev) => prev + 1);
    } catch {
      // Ignored
    } finally {
      setScoring(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Top XP Bar */}
      <XPWidget refreshTrigger={refreshWidget} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🍽️</span>
            <h1 className="text-3xl font-extrabold text-gray-900">
              Healthy Plate Builder Game
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-600">
            Assemble the ultimate hepatoprotective meal to earn XP, level up, and unlock mastery badges!
          </p>
        </div>

        <div className="flex gap-2">
          <button onClick={clearPlate} className="btn-secondary text-xs">
            🔄 Clear Plate
          </button>
          <button
            onClick={handleScorePlate}
            disabled={scoring}
            className="btn-primary text-sm px-6 bg-gradient-to-r from-green-600 to-teal-600 shadow-lg hover:shadow-xl hover:scale-105 transition-all"
          >
            {scoring ? "Scoring Plate..." : "🌟 Submit & Earn XP"}
          </button>
        </div>
      </div>

      {/* GAME ARENA: Plate on Left, Ingredients Palette on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT ARENA: Partitioned Interactive Plate (5 cols) */}
        <div className="lg:col-span-5 card p-6 bg-gradient-to-b from-gray-50 to-white flex flex-col items-center justify-center relative overflow-hidden shadow-inner border-2 border-gray-200">
          <h3 className="text-xs uppercase font-extrabold tracking-wider text-gray-400 mb-4">
            Interactive Plate Visualizer
          </h3>

          {/* The Plate Circle */}
          <div className="relative w-72 h-72 sm:w-80 sm:h-80 rounded-full border-8 border-gray-100 shadow-2xl bg-white p-3 flex flex-col justify-between overflow-hidden">
            {/* Top Half: 1/2 Vegetables & Leafy Greens */}
            <div
              onClick={() => setActiveCategory("vegetables")}
              className={`h-1/2 w-full rounded-t-full p-2 flex flex-col items-center justify-center cursor-pointer transition-all border-b-2 border-dashed border-green-300 ${
                selectedVeggies.length > 0
                  ? "bg-green-50/80 hover:bg-green-100/80"
                  : "bg-green-50/30 hover:bg-green-50 border-gray-200"
              }`}
            >
              <span className="text-[10px] uppercase font-bold text-green-800 tracking-wider">
                ½ Plate: Vegetables & Greens
              </span>
              <div className="flex flex-wrap gap-1 mt-1 justify-center max-w-[200px]">
                {selectedVeggies.map((v) => (
                  <span
                    key={v}
                    className="px-1.5 py-0.5 rounded bg-green-200/80 text-green-900 text-[10px] font-bold shadow-xs animate-fade-in"
                  >
                    {v.split(" ")[0]}
                  </span>
                ))}
                {selectedVeggies.length === 0 && (
                  <span className="text-[10px] text-gray-400 italic">
                    Tap to add greens
                  </span>
                )}
              </div>
            </div>

            {/* Bottom Half: Split into 1/4 Lean Protein & 1/4 Whole Grains */}
            <div className="h-1/2 w-full flex">
              {/* Bottom Left: 1/4 Protein */}
              <div
                onClick={() => setActiveCategory("protein")}
                className={`w-1/2 h-full rounded-bl-full p-2 flex flex-col items-center justify-center cursor-pointer transition-all border-r-2 border-dashed border-rose-300 ${
                  selectedProtein.length > 0
                    ? "bg-rose-50/80 hover:bg-rose-100/80"
                    : "bg-rose-50/30 hover:bg-rose-50"
                }`}
              >
                <span className="text-[9px] uppercase font-bold text-rose-800 tracking-tight text-center">
                  ¼ Lean Protein
                </span>
                <div className="mt-1 text-center">
                  {selectedProtein.map((p) => (
                    <span
                      key={p}
                      className="px-1.5 py-0.5 rounded bg-rose-200/80 text-rose-900 text-[10px] font-bold shadow-xs block"
                    >
                      {p.split(" ")[0]}
                    </span>
                  ))}
                  {selectedProtein.length === 0 && (
                    <span className="text-[9px] text-gray-400 italic">
                      Tap to add
                    </span>
                  )}
                </div>
              </div>

              {/* Bottom Right: 1/4 Whole Grains */}
              <div
                onClick={() => setActiveCategory("grains")}
                className={`w-1/2 h-full rounded-br-full p-2 flex flex-col items-center justify-center cursor-pointer transition-all ${
                  selectedGrains.length > 0
                    ? "bg-amber-50/80 hover:bg-amber-100/80"
                    : "bg-amber-50/30 hover:bg-amber-50"
                }`}
              >
                <span className="text-[9px] uppercase font-bold text-amber-800 tracking-tight text-center">
                  ¼ Whole Grains
                </span>
                <div className="mt-1 text-center">
                  {selectedGrains.map((g) => (
                    <span
                      key={g}
                      className="px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-900 text-[10px] font-bold shadow-xs block"
                    >
                      {g.split(" ")[0]}
                    </span>
                  ))}
                  {selectedGrains.length === 0 && (
                    <span className="text-[9px] text-gray-400 italic">
                      Tap to add
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Side Trays: Healthy Fats, Fruits, Hydration Cup */}
          <div className="grid grid-cols-3 gap-2 w-full mt-6 text-xs">
            <div
              onClick={() => setActiveCategory("healthy_fats")}
              className="p-2 rounded-xl bg-yellow-50 border border-yellow-200 text-center cursor-pointer hover:border-yellow-400 transition-colors"
            >
              <span className="font-bold text-yellow-900 block text-[10px] uppercase">
                🥑 Healthy Fats
              </span>
              <span className="text-[11px] text-yellow-800 font-semibold truncate block mt-0.5">
                {selectedFats.length > 0 ? selectedFats.join(", ") : "None added"}
              </span>
            </div>

            <div
              onClick={() => setActiveCategory("fruit")}
              className="p-2 rounded-xl bg-purple-50 border border-purple-200 text-center cursor-pointer hover:border-purple-400 transition-colors"
            >
              <span className="font-bold text-purple-900 block text-[10px] uppercase">
                🫐 Fruit / Berries
              </span>
              <span className="text-[11px] text-purple-800 font-semibold truncate block mt-0.5">
                {selectedFruit.length > 0 ? selectedFruit.join(", ") : "None added"}
              </span>
            </div>

            <div
              onClick={() => setActiveCategory("hydration")}
              className="p-2 rounded-xl bg-blue-50 border border-blue-200 text-center cursor-pointer hover:border-blue-400 transition-colors"
            >
              <span className="font-bold text-blue-900 block text-[10px] uppercase">
                💧 Hydration Cup
              </span>
              <span className="text-[11px] text-blue-800 font-semibold truncate block mt-0.5">
                {selectedHydration}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT ARENA: Food Palette Selector (7 cols) */}
        <div className="lg:col-span-7 card space-y-6">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b pb-3 gap-2">
            <h3 className="text-base font-bold text-gray-900">
              Ingredient Shelf — Choose Your Plate Components
            </h3>
            <span className="text-xs text-primary-700 bg-primary-50 px-2.5 py-1 rounded-full font-semibold">
              Click items to toggle on/off plate
            </span>
          </div>

          {/* Category Tabs */}
          <div className="flex overflow-x-auto gap-2 pb-1">
            {[
              { id: "vegetables", label: "🥦 Veggies (1/2)", color: "text-green-700" },
              { id: "protein", label: "🐟 Protein (1/4)", color: "text-rose-700" },
              { id: "grains", label: "🌾 Grains (1/4)", color: "text-amber-700" },
              { id: "healthy_fats", label: "🥑 Healthy Fats", color: "text-yellow-700" },
              { id: "fruit", label: "🫐 Fruit", color: "text-purple-700" },
              { id: "hydration", label: "💧 Hydration", color: "text-blue-700" },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id as any)}
                className={`flex-shrink-0 text-xs font-bold px-3 py-2 rounded-xl border transition-all ${
                  activeCategory === cat.id
                    ? "bg-gray-900 text-white border-gray-900 shadow-sm"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Food Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[440px] overflow-y-auto pr-1">
            {FOOD_PALETTE[activeCategory].map((food) => {
              let isSelected = false;
              if (activeCategory === "vegetables") isSelected = selectedVeggies.includes(food.name);
              else if (activeCategory === "protein") isSelected = selectedProtein.includes(food.name);
              else if (activeCategory === "grains") isSelected = selectedGrains.includes(food.name);
              else if (activeCategory === "healthy_fats") isSelected = selectedFats.includes(food.name);
              else if (activeCategory === "fruit") isSelected = selectedFruit.includes(food.name);
              else if (activeCategory === "hydration") isSelected = selectedHydration === food.name;

              return (
                <div
                  key={food.name}
                  onClick={() => toggleSelection(activeCategory, food.name)}
                  className={`p-3.5 rounded-xl border cursor-pointer flex items-start gap-3 transition-all ${
                    isSelected
                      ? "bg-primary-50/80 border-primary-500 shadow-sm ring-2 ring-primary-200"
                      : "bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50/60"
                  }`}
                >
                  <span className="text-2xl mt-0.5">{food.icon}</span>
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <h4 className="text-xs font-bold text-gray-900">
                        {food.name}
                      </h4>
                      {isSelected && (
                        <span className="text-[10px] font-bold text-primary-700 bg-primary-100 px-1.5 py-0.2 rounded-full">
                          ✓ On Plate
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">
                      {food.liver_tag}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* CELEBRATION REVEAL MODAL */}
      {showCelebrationModal && scoreResult && (
        <div className="fixed inset-0 bg-gray-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl border-4 border-yellow-300 animate-scale-up">
            {/* Top Grade & XP Banner */}
            <div className="text-center space-y-2">
              <div className="inline-flex h-20 w-20 rounded-3xl bg-gradient-to-tr from-yellow-400 to-amber-500 text-gray-900 font-black text-4xl items-center justify-center shadow-lg transform -rotate-3">
                {scoreResult.grade}
              </div>

              <h2 className="text-2xl font-black text-gray-900 mt-2">
                Plate Score: {scoreResult.meal_score} / 100
              </h2>

              <div className="inline-block px-4 py-1.5 rounded-full bg-purple-100 text-purple-900 font-extrabold text-sm border border-purple-300 animate-bounce">
                🎉 +{scoreResult.xp_earned} XP Awarded!
              </div>
            </div>

            {/* Newly Unlocked Badges (if any) */}
            {scoreResult.new_badges_unlocked.length > 0 && (
              <div className="p-4 bg-gradient-to-r from-amber-50 to-yellow-50 rounded-2xl border-2 border-yellow-300 text-center space-y-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
                  🏆 New Badge Unlocked!
                </span>
                <div className="flex justify-center gap-3">
                  {scoreResult.new_badges_unlocked.map((badge) => (
                    <div key={badge.badge_id} className="flex flex-col items-center">
                      <span className="text-3xl">{badge.badge_icon}</span>
                      <span className="text-xs font-bold text-gray-900">
                        {badge.badge_name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Strengths & Liver Improvements */}
            <div className="space-y-3 text-xs">
              <div>
                <h4 className="font-bold text-green-800 uppercase tracking-wider mb-1">
                  ✓ Nutritional Strengths
                </h4>
                <ul className="space-y-1 text-gray-700">
                  {scoreResult.strengths.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-1">
                      <span className="text-green-600 font-bold">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {scoreResult.improvements.length > 0 && (
                <div>
                  <h4 className="font-bold text-amber-800 uppercase tracking-wider mb-1">
                    💡 Liver Health Improvements
                  </h4>
                  <ul className="space-y-1 text-gray-700">
                    {scoreResult.improvements.map((imp, idx) => (
                      <li key={idx} className="flex items-start gap-1">
                        <span className="text-amber-600 font-bold">•</span>
                        <span>{imp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Modal Buttons */}
            <div className="flex gap-3 pt-2 border-t">
              <button
                type="button"
                onClick={() => setShowCelebrationModal(false)}
                className="btn-primary flex-1 text-sm bg-gradient-to-r from-purple-600 to-indigo-600"
              >
                Play Again & Build Plate 🍽️
              </button>

              <Link
                href="/games"
                className="btn-secondary flex-1 text-sm text-center"
              >
                View Trophy Hub 🏆
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
