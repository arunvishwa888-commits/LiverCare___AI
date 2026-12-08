/**
 * Multilingual Translation Dictionaries & Helpers for Meals & Exercises.
 * Provides complete Tamil, Hindi, and English translations for:
 * 1. Meal sequence items (names, slots, timings, serving sizes, notes)
 * 2. Exercise checklist items (names, categories, reps/duration, instructions, benefits)
 * 3. Client-side caching (memory + localStorage) for dynamic text
 */

export interface TranslationItem {
  en: string;
  ta: string;
  hi: string;
}

// 1. Fixed Dishes Dictionary
export const DISH_TRANSLATIONS: Record<string, TranslationItem> = {
  "oatmeal with berries and walnuts": {
    en: "Oatmeal with Berries and Walnuts",
    ta: "ஓட்ஸ், பழங்கள் மற்றும் அக்ரூட் பருப்புகள்",
    hi: "बेरीज़ और अखरोट वाला ओट्स दलिया",
  },
  "idli with sambar and mint chutney": {
    en: "Idli with Sambar and Mint Chutney",
    ta: "இட்லி, சாம்பார் மற்றும் புதினா சட்னி",
    hi: "इडली, सांभर और पुदीना चटनी",
  },
  "moong dal chilla with green chutney": {
    en: "Moong Dal Chilla with Green Chutney",
    ta: "பாசிப்பருப்பு தோசை மற்றும் பச்சை சட்னி",
    hi: "मूंग दाल चीला और हरी चटनी",
  },
  "boiled eggs with avocado whole grain toast": {
    en: "Boiled Eggs with Avocado Whole Grain Toast",
    ta: "வேகவைத்த முட்டை மற்றும் அவகேடோ முழுதானிய டோஸ்ட்",
    hi: "उबले अंडे और एवोकाडो साबुत अनाज टोस्ट",
  },
  "spinach and tofu scramble": {
    en: "Spinach and Tofu Scramble",
    ta: "கீரை மற்றும் டோஃபு பொரியல்",
    hi: "पालक और टोफू भुर्जी",
  },
  "poha with peanuts and vegetables": {
    en: "Poha with Peanuts and Vegetables",
    ta: "வேர்க்கடலை மற்றும் காய்கறி அவல் உப்புமா",
    hi: "मूंगफली और सब्जियों वाला पोहा",
  },
  "grilled salmon with quinoa and steamed broccoli": {
    en: "Grilled Salmon with Quinoa and Steamed Broccoli",
    ta: "கிரில்டு சால்மன் மீன், கினோவா மற்றும் பிரக்கோலி",
    hi: "ग्रिल्ड सैल्मन, क्विनोआ और उबली ब्रोकली",
  },
  "brown rice with dal tadka and roasted bhindi": {
    en: "Brown Rice with Dal Tadka and Roasted Bhindi",
    ta: "கைக்குத்தல் அரிசி சாதம், தால் தட்கா மற்றும் வறுத்த வெண்டைக்காய்",
    hi: "ब्राउन राइस, दाल तड़का और भुनी भिंडी",
  },
  "grilled chicken breast with quinoa and sautéed vegetables": {
    en: "Grilled Chicken Breast with Quinoa and Sautéed Vegetables",
    ta: "கிரில்டு சிக்கன், கினோவா மற்றும் வதக்கிய காய்கறிகள்",
    hi: "ग्रिल्ड चिकन, क्विनोआ और तली हुई सब्जियां",
  },
  "paneer tikka with multigrain roti and cucumber salad": {
    en: "Paneer Tikka with Multigrain Roti and Cucumber Salad",
    ta: "பன்னீர் டிக்கா, மல்டிகிரைன் ரொட்டி மற்றும் வெள்ளரி சாலட்",
    hi: "पनीर टिक्का, मल्टीग्रेन रोटी और खीरा सलाद",
  },
  "mediterranean chickpea and olive salad": {
    en: "Mediterranean Chickpea and Olive Salad",
    ta: "கொண்டைக்கடலை மற்றும் ஆலிவ் சாலட்",
    hi: "काबुली चना और जैतून का सलाद",
  },
  "millet khichdi with mixed vegetables and curd": {
    en: "Millet Khichdi with Mixed Vegetables and Curd",
    ta: "சிறுதானிய காய்கறி கிச்சடி மற்றும் தயிர்",
    hi: "बाजरा/मिलेट खिचड़ी और दही",
  },
  "grilled tofu stir fry with garlic, mushrooms and bok choy": {
    en: "Grilled Tofu Stir Fry with Garlic, Mushrooms and Bok Choy",
    ta: "பூண்டு, காளான் மற்றும் டோஃபு வறுவல்",
    hi: "लहसुन और मशरूम के साथ टोफू स्टिर फ्राई",
  },
  "vegetable clear soup with baked fish fillet": {
    en: "Vegetable Clear Soup with Baked Fish Fillet",
    ta: "காய்கறி சூப் மற்றும் வேகவைத்த மீன் துண்டு",
    hi: "सब्जी का सूप और बेक्ड फिश फ़िल्टर",
  },
  "steamed ragi mudde with sprouted bean curry": {
    en: "Steamed Ragi Mudde with Sprouted Bean Curry",
    ta: "ராகி களி மற்றும் முளைகட்டிய பயறு குழம்பு",
    hi: "रागी मुड्डे और अंकुरित दाल करी",
  },
  "lentil vegetable soup with toasted pumpkin seeds": {
    en: "Lentil Vegetable Soup with Toasted Pumpkin Seeds",
    ta: "பருப்பு காய்கறி சூப் மற்றும் பூசணி விதைகள்",
    hi: "दाल-सब्जी सूप और भुने कद्दू के बीज",
  },
  "green tea with handful of roasted walnuts & almonds": {
    en: "Green Tea with Handful of Roasted Walnuts & Almonds",
    ta: "கிரீன் டீ மற்றும் வறுத்த அக்ரூட், பாதாம் பருப்புகள்",
    hi: "ग्रीन टी और भुने हुए अखरोट व बादाम",
  },
  "apple slices with 1 tbsp peanut butter": {
    en: "Apple Slices with Peanut Butter",
    ta: "ஆப்பிள் துண்டுகள் மற்றும் கடலை வெண்ணெய்",
    hi: "सेब के टुकड़े और पीनट बटर",
  },
  "roasted makhana (fox nuts) with turmeric and black pepper": {
    en: "Roasted Makhana (Fox Nuts) with Turmeric & Pepper",
    ta: "மஞ்சள் மற்றும் மிளகு வறுத்த மக்கானா (தாமரை விதை)",
    hi: "हल्दी और काली मिर्च वाला भुना मखाना",
  },
  "fresh carrot and beetroot sticks with hummus": {
    en: "Fresh Carrot and Beetroot Sticks with Hummus",
    ta: "கேரட், பீட்ரூட் துண்டுகள் மற்றும் ஹம்முஸ்",
    hi: "गाजर, चुकंदर के टुकड़े और हम्मस",
  },
  "quinoa vegetable upma with curry leaves": {
    en: "Quinoa Vegetable Upma with Curry Leaves",
    ta: "கினோவா காய்கறி உப்புமா மற்றும் கறிவேப்பிலை",
    hi: "कढ़ी पत्ते वाला क्विनोआ वेज उपमा",
  },
  "steamed fish curry with red rice": {
    en: "Steamed Fish Curry with Red Rice",
    ta: "சிவப்பு அரிசி சாதம் மற்றும் மீன் குழம்பு",
    hi: "रेड राइस और फिश करी",
  },
  "sprouted moong salad with lime and pomegranate": {
    en: "Sprouted Moong Salad with Lime and Pomegranate",
    ta: "முளைகட்டிய பாசிப்பயறு மற்றும் மாதுளை சாலட்",
    hi: "अंकुरित मूंग, नींबू और अनार का सलाद",
  },
  "vegetable daliya khichdi with mint raita": {
    en: "Vegetable Daliya Khichdi with Mint Raita",
    ta: "காய்கறி தலியா கிச்சடி மற்றும் புதினா பச்சடி",
    hi: "सब्जियों वाली दलिया खिचड़ी और पुदीना रायता",
  },
};

// 2. Meal Slots Dictionary
export const MEAL_SLOT_TRANSLATIONS: Record<string, TranslationItem> = {
  breakfast: {
    en: "Breakfast",
    ta: "காலை உணவு",
    hi: "सुबह का नाश्ता",
  },
  lunch: {
    en: "Lunch",
    ta: "மதிய உணவு",
    hi: "दोपहर का खाना",
  },
  "evening snack": {
    en: "Evening Snack",
    ta: "மாலை சிற்றுண்டி",
    hi: "शाम का नाश्ता",
  },
  snack: {
    en: "Evening Snack",
    ta: "மாலை சிற்றுண்டி",
    hi: "शाम का नाश्ता",
  },
  dinner: {
    en: "Dinner",
    ta: "இரவு உணவு",
    hi: "रात का खाना",
  },
};

// 3. Serving Size Dictionary
export const SERVING_TRANSLATIONS: Record<string, TranslationItem> = {
  "2 idlis + 1 cup sambar": {
    en: "2 idlis + 1 cup sambar",
    ta: "2 இட்லி + 1 கப் சாம்பார்",
    hi: "2 इडली + 1 कप सांभर",
  },
  "2 eggs + 1 slice toast + 1/4 avocado": {
    en: "2 eggs + 1 slice toast + 1/4 avocado",
    ta: "2 முட்டைகள் + 1 துண்டு டோஸ்ட் + 1/4 அவகேடோ",
    hi: "2 अंडे + 1 ब्रेड टोस्ट + 1/4 एवोकाडो",
  },
  "100g paneer + 2 rotis + salad": {
    en: "100g paneer + 2 rotis + salad",
    ta: "100 கிராம் பன்னீர் + 2 ரொட்டிகள் + சாலட்",
    hi: "100 ग्राम पनीर + 2 रोटी + सलाद",
  },
  "1 large bowl (300ml)": {
    en: "1 large bowl (300ml)",
    ta: "1 பெரிய கிண்ணம் (300 மி.லி)",
    hi: "1 बड़ा कटोरा (300 मिली)",
  },
  "1 cup brown rice + 1 cup dal + 1 cup okra": {
    en: "1 cup brown rice + 1 cup dal + 1 cup okra",
    ta: "1 கப் கைக்குத்தல் சாதம் + 1 கப் தால் + 1 கப் வெண்டைக்காய்",
    hi: "1 कप ब्राउन राइस + 1 कप दाल + 1 कप भिंडी",
  },
  "1 bowl soup + 150g white fish": {
    en: "1 bowl soup + 150g white fish",
    ta: "1 கிண்ணம் சூப் + 150 கிராம் மீன்",
    hi: "1 कटोरी सूप + 150 ग्राम मछली",
  },
  "1 bowl (180g)": {
    en: "1 bowl (180g)",
    ta: "1 கிண்ணம் (180 கிராம்)",
    hi: "1 कटोरी (180 ग्राम)",
  },
  "1 large bowl (300g)": {
    en: "1 large bowl (300g)",
    ta: "1 பெரிய கிண்ணம் (300 கிராம்)",
    hi: "1 बड़ा कटोरा (300 ग्राम)",
  },
  "1 medium apple + 1 tbsp peanut butter": {
    en: "1 medium apple + 1 tbsp peanut butter",
    ta: "1 ஆப்பிள் + 1 தேக்கரண்டி கடலை வெண்ணெய்",
    hi: "1 सेब + 1 चम्मच पीनट बटर",
  },
  "150g salmon + 1/2 cup quinoa + 1 cup broccoli": {
    en: "150g salmon + 1/2 cup quinoa + 1 cup broccoli",
    ta: "150 கிராம் சால்மன் + 1/2 கப் கினோவா + 1 கப் பிரக்கோலி",
    hi: "150 ग्राम सैल्मन + 1/2 कप क्विनोआ + 1 कप ब्रोकली",
  },
  "1 ragi ball + 1 cup sprouted usli": {
    en: "1 ragi ball + 1 cup sprouted usli",
    ta: "1 ராகி உருண்டை + 1 கப் பயறு உசிலி",
    hi: "1 रागी बॉल + 1 कप अंकुरित उसली",
  },
  "1 bowl khichdi + 1/2 cup low fat curd": {
    en: "1 bowl khichdi + 1/2 cup low fat curd",
    ta: "1 கிண்ணம் கிச்சடி + 1/2 கப் தயிர்",
    hi: "1 कटोरी खिचड़ी + 1/2 कप दही",
  },
  "1 cup red rice + 150g white fish curry": {
    en: "1 cup red rice + 150g white fish curry",
    ta: "1 கப் சிவப்பு அரிசி சாதம் + 150 கிராம் மீன் குழம்பு",
    hi: "1 कप रेड राइस + 150 ग्राम फिश करी",
  },
  "1 bowl (250g)": {
    en: "1 bowl (250g)",
    ta: "1 கிண்ணம் (250 கிராம்)",
    hi: "1 कटोरी (250 ग्राम)",
  },
  "1 cup veggies + 2 tbsp hummus": {
    en: "1 cup veggies + 2 tbsp hummus",
    ta: "1 கப் காய்கறிகள் + 2 தேக்கரண்டி ஹம்முஸ்",
    hi: "1 कप सब्जियां + 2 चम्मच हम्मस",
  },
  "2 chillas": {
    en: "2 chillas",
    ta: "2 தோசைகள்",
    hi: "2 चीले",
  },
  "1 cup tea + 25g mixed nuts": {
    en: "1 cup tea + 25g mixed nuts",
    ta: "1 கப் டீ + 25 கிராம் பருப்புகள்",
    hi: "1 कप चाय + 25 ग्राम मेवे",
  },
  "1 bowl (220g)": {
    en: "1 bowl (220g)",
    ta: "1 கிண்ணம் (220 கிராம்)",
    hi: "1 कटोरी (220 ग्राम)",
  },
  "1 plate (200g)": {
    en: "1 plate (200g)",
    ta: "1 தட்டு (200 கிராம்)",
    hi: "1 प्लेट (200 ग्राम)",
  },
  "250g stir-fry": {
    en: "250g stir-fry",
    ta: "250 கிராம் வறுவல்",
    hi: "250 ग्राम स्टिर-फ्राई",
  },
  "150g chicken + 1/2 cup quinoa + mixed greens": {
    en: "150g chicken + 1/2 cup quinoa + mixed greens",
    ta: "150 கிராம் சிக்கன் + 1/2 கப் கினோவா + கீரைகள்",
    hi: "150 ग्राम चिकन + 1/2 कप क्विनोआ + हरी सब्जियां",
  },
  "1 bowl (200g)": {
    en: "1 bowl (200g)",
    ta: "1 கிண்ணம் (200 கிராம்)",
    hi: "1 कटोरी (200 ग्राम)",
  },
  "1 bowl daliya + 1/2 cup raita": {
    en: "1 bowl daliya + 1/2 cup raita",
    ta: "1 கிண்ணம் தலியா + 1/2 கப் பச்சடி",
    hi: "1 कटोरी दलिया + 1/2 कप रायता",
  },
  "1 cup (30g)": {
    en: "1 cup (30g)",
    ta: "1 கப் (30 கிராம்)",
    hi: "1 कप (30 ग्राम)",
  },
};

// 4. Exercise Names Dictionary
export const EXERCISE_TRANSLATIONS: Record<string, TranslationItem> = {
  "Box Breathing (4-4-4-4)": {
    en: "Box Breathing (4-4-4-4)",
    ta: "சதுர மூச்சுப் பயிற்சி (4-4-4-4)",
    hi: "बॉक्स ब्रीदिंग (4-4-4-4)",
  },
  "Gentle Walking": {
    en: "Gentle Walking",
    ta: "மெதுவான நடைப்பயிற்சி",
    hi: "हल्की सैर",
  },
  "Hamstring & Spinal Twist Stretch": {
    en: "Hamstring & Spinal Twist Stretch",
    ta: "தொடை மற்றும் முதுகுத்தண்டு நீட்சி",
    hi: "हैमस्ट्रिंग और रीढ़ की हड्डी का खिंचाव",
  },
  "Arm Circles & Hip Openers": {
    en: "Arm Circles & Hip Openers",
    ta: "தோள்பட்டை மற்றும் இடுப்பு சுழற்சி",
    hi: "हाथ और कूल्हे का वार्म-अप व्यायाम",
  },
  "Brisk Walking / Step-ups": {
    en: "Brisk Walking / Step-ups",
    ta: "வேக நடை மற்றும் படி ஏறுதல்",
    hi: "तेज चाल / स्टेप-अप्स",
  },
  "Assisted Chair Squats": {
    en: "Assisted Chair Squats",
    ta: "நாற்காலி ஆதரவு குந்துகை பயிற்சி",
    hi: "कुर्सी के सहारे चेयर स्क्वाट्स",
  },
  "Bodyweight Squats": {
    en: "Bodyweight Squats",
    ta: "உடல் எடை குந்துகை பயிற்சி",
    hi: "बॉडीवेट स्क्वाट्स",
  },
  "Standing Calf Stretch": {
    en: "Standing Calf Stretch",
    ta: "நின்ற நிலை கெண்டைக்கால் நீட்சி",
    hi: "खड़े होकर काफ स्ट्रेच",
  },
  "Incline Treadmill Walk": {
    en: "Incline Treadmill Walk",
    ta: "சாய்வு டிரெட்மில் நடைப்பயிற்சி",
    hi: "इनक्लाइन ट्रेडमिल वॉक",
  },
  "Seated Cable Lat Pulldown": {
    en: "Seated Cable Lat Pulldown",
    ta: "அமர்ந்த நிலை புல்டவுன் பயிற்சி",
    hi: "सीटेड लैट पुलडाउन",
  },
  "Dumbbell Goblet Squat": {
    en: "Dumbbell Goblet Squat",
    ta: "டம்பல் காப்லெட் குந்துகை பயிற்சி",
    hi: "डंबल गॉब्लेट स्क्वाट",
  },
  "Static Stretches & Foam Roll": {
    en: "Static Stretches & Foam Roll",
    ta: "உடல் நீட்சி மற்றும் ஃபோம் ரோல்",
    hi: "स्टैटिक स्ट्रेचिंग और फोम रोल",
  },
  "Cat-Cow Spine Flow": {
    en: "Cat-Cow Spine Flow",
    ta: "பூனை-பசு முதுகுத்தண்டு பயிற்சி",
    hi: "कैट-काउ स्पाइन फ्लो",
  },
  "Zone-2 Steady Walking/Cycling": {
    en: "Zone-2 Steady Walking/Cycling",
    ta: "மண்டலம்-2 சீரான நடை அல்லது சைக்கிளிங்",
    hi: "ज़ोन-2 मध्यम गति से चलना/साइकिल चलाना",
  },
  "Child's Pose & Deep Breathing": {
    en: "Child's Pose & Deep Breathing",
    ta: "குழந்தை ஆசனம் மற்றும் ஆழ்ந்த சுவாசம்",
    hi: "बालासन और गहरी सांस",
  },
};

// 5. Exercise Category Dictionary
export const CATEGORY_TRANSLATIONS: Record<string, TranslationItem> = {
  Mobility: {
    en: "Mobility",
    ta: "நெகிழ்வுத்தன்மை",
    hi: "लचीलापन",
  },
  Cardio: {
    en: "Cardio",
    ta: "இதய-சுவாசப் பயிற்சி",
    hi: "कार्डियो",
  },
  Strength: {
    en: "Strength",
    ta: "தசை வலிமை",
    hi: "स्ट्रेंथ",
  },
  "Cool-down": {
    en: "Cool-down",
    ta: "முடிவுப் பயிற்சி",
    hi: "कूल-डाउन",
  },
  "Warm-Up": {
    en: "Warm-Up",
    ta: "ஆரம்பப் பயிற்சி",
    hi: "वार्म-अप",
  },
  Aerobic: {
    en: "Aerobic",
    ta: "ஏரோபிக்",
    hi: "एरोबिक",
  },
};

// In-Memory Translation Cache
const MEMORY_CACHE = new Map<string, string>();

/**
 * Translates a dynamic string using cache.
 */
export function getCachedTranslation(
  englishText: string,
  targetLang: "en" | "ta" | "hi"
): string {
  if (!englishText) return "";
  if (targetLang === "en") return englishText;

  const cacheKey = `trans_${targetLang}_${englishText.trim().toLowerCase()}`;
  if (MEMORY_CACHE.has(cacheKey)) {
    return MEMORY_CACHE.get(cacheKey)!;
  }

  // Check localStorage if available
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem(cacheKey);
      if (stored) {
        MEMORY_CACHE.set(cacheKey, stored);
        return stored;
      }
    } catch {}
  }

  return englishText;
}

export function setCachedTranslation(
  englishText: string,
  targetLang: "en" | "ta" | "hi",
  translatedText: string
): void {
  if (!englishText || !translatedText) return;
  const cacheKey = `trans_${targetLang}_${englishText.trim().toLowerCase()}`;
  MEMORY_CACHE.set(cacheKey, translatedText);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(cacheKey, translatedText);
    } catch {}
  }
}

/**
 * Get localized dish name
 */
export function getTranslatedDishName(
  dishName: string,
  lang: "en" | "ta" | "hi"
): string {
  if (!dishName) return "";
  if (lang === "en") return dishName;

  const key = dishName.trim().toLowerCase();
  if (DISH_TRANSLATIONS[key] && DISH_TRANSLATIONS[key][lang]) {
    return DISH_TRANSLATIONS[key][lang];
  }

  // Partial match search
  for (const [dictKey, dictVal] of Object.entries(DISH_TRANSLATIONS)) {
    if (key.includes(dictKey) || dictKey.includes(key)) {
      return dictVal[lang];
    }
  }

  return getCachedTranslation(dishName, lang);
}

/**
 * Get localized meal slot
 */
export function getTranslatedMealSlot(
  slot: string,
  lang: "en" | "ta" | "hi"
): string {
  if (!slot) return "";
  if (lang === "en") return slot;

  const key = slot.trim().toLowerCase();
  if (MEAL_SLOT_TRANSLATIONS[key] && MEAL_SLOT_TRANSLATIONS[key][lang]) {
    return MEAL_SLOT_TRANSLATIONS[key][lang];
  }

  return slot;
}

/**
 * Get localized serving size
 */
export function getTranslatedServing(
  serving: string,
  lang: "en" | "ta" | "hi"
): string {
  if (!serving) return "";
  if (lang === "en") return serving;

  const key = serving.trim().toLowerCase();
  if (SERVING_TRANSLATIONS[key] && SERVING_TRANSLATIONS[key][lang]) {
    return SERVING_TRANSLATIONS[key][lang];
  }

  // Common replacements for grams/cups/bowls
  let result = serving;
  if (lang === "ta") {
    result = result
      .replace(/(\d+)\s*bowl[s]?/gi, "$1 கிண்ணம்")
      .replace(/(\d+)\s*cup[s]?/gi, "$1 கப்")
      .replace(/(\d+)\s*plate[s]?/gi, "$1 தட்டு")
      .replace(/(\d+)\s*g\b/gi, "$1 கிராம்")
      .replace(/(\d+)\s*ml\b/gi, "$1 மி.லி")
      .replace(/\band\b/gi, "மற்றும்")
      .replace(/\bwith\b/gi, "உடன்");
  } else if (lang === "hi") {
    result = result
      .replace(/(\d+)\s*bowl[s]?/gi, "$1 कटोरी")
      .replace(/(\d+)\s*cup[s]?/gi, "$1 कप")
      .replace(/(\d+)\s*plate[s]?/gi, "$1 प्लेट")
      .replace(/(\d+)\s*g\b/gi, "$1 ग्राम")
      .replace(/(\d+)\s*ml\b/gi, "$1 मिली")
      .replace(/\band\b/gi, "और")
      .replace(/\bwith\b/gi, "के साथ");
  }

  return result;
}

/**
 * Get localized exercise name
 */
export function getTranslatedExerciseName(
  name: string,
  lang: "en" | "ta" | "hi"
): string {
  if (!name) return "";
  if (lang === "en") return name;

  const key = name.trim();
  if (EXERCISE_TRANSLATIONS[key] && EXERCISE_TRANSLATIONS[key][lang]) {
    return EXERCISE_TRANSLATIONS[key][lang];
  }

  // Case-insensitive fallback
  for (const [dictKey, dictVal] of Object.entries(EXERCISE_TRANSLATIONS)) {
    if (dictKey.toLowerCase() === key.toLowerCase()) {
      return dictVal[lang];
    }
  }

  return getCachedTranslation(name, lang);
}

/**
 * Get localized exercise category
 */
export function getTranslatedCategory(
  category: string,
  lang: "en" | "ta" | "hi"
): string {
  if (!category) return "";
  if (lang === "en") return category;

  const key = category.trim();
  if (CATEGORY_TRANSLATIONS[key] && CATEGORY_TRANSLATIONS[key][lang]) {
    return CATEGORY_TRANSLATIONS[key][lang];
  }

  return category;
}

/**
 * Get localized reps or time
 */
export function getTranslatedRepsOrTime(
  repsOrTime: string,
  lang: "en" | "ta" | "hi"
): string {
  if (!repsOrTime) return "";
  if (lang === "en") return repsOrTime;

  let text = repsOrTime;
  if (lang === "ta") {
    text = text
      .replace(/(\d+)\s*mins?/gi, "$1 நிமிடங்கள்")
      .replace(/(\d+)\s*reps?/gi, "$1 முறைகள்")
      .replace(/(\d+)\s*sets?/gi, "$1 சுற்றுகள்")
      .replace(/each\s*side/gi, "ஒவ்வொரு பக்கமும்")
      .replace(/seconds?/gi, "நொடிகள்");
  } else if (lang === "hi") {
    text = text
      .replace(/(\d+)\s*mins?/gi, "$1 मिनट")
      .replace(/(\d+)\s*reps?/gi, "$1 रेप्स")
      .replace(/(\d+)\s*sets?/gi, "$1 सेट")
      .replace(/each\s*side/gi, "प्रत्येक तरफ")
      .replace(/seconds?/gi, "सेकंड");
  }
  return text;
}

/**
 * Get localized timing string (e.g. "07:30 AM – 08:30 AM")
 */
export function getTranslatedTiming(
  timeStr: string,
  lang: "en" | "ta" | "hi"
): string {
  if (!timeStr) return "";
  if (lang === "en") return timeStr;

  if (lang === "ta") {
    return timeStr
      .replace(/AM/g, "காலை")
      .replace(/PM/g, "மாலை/இரவு")
      .replace(/–|-/g, "முதல்") + " வரை";
  } else if (lang === "hi") {
    return timeStr
      .replace(/AM/g, "सुबह")
      .replace(/PM/g, "दोपहर/रात")
      .replace(/–|-/g, "से");
  }
  return timeStr;
}
