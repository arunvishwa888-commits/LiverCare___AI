export type RiskLanguage = "en" | "ta" | "hi";

export interface LiverRiskTranslations {
  sectionTitle: string;
  badge: string;
  subtitle: string;
  langSelectLabel: string;
  
  // Section 1: What it is
  whatItIsTitle: string;
  whatItIsDesc: string;
  whatItIsNote: string;
  
  // Section 2: Assessed Factors
  factorsTitle: string;
  factorsSubtitle: string;
  factors: Array<{
    name: string;
    code: string;
    desc: string;
    category: string;
    icon: string;
  }>;
  
  // Section 3: Risk Levels
  riskLevelsTitle: string;
  riskLevelsSubtitle: string;
  riskLevels: {
    low: {
      label: string;
      range: string;
      badge: string;
      message: string;
      action: string;
    };
    moderate: {
      label: string;
      range: string;
      badge: string;
      message: string;
      action: string;
    };
    high: {
      label: string;
      range: string;
      badge: string;
      message: string;
      action: string;
    };
  };
  
  // Section 4: FIB-4 Formula
  fib4Title: string;
  fib4Subtitle: string;
  fib4Formula: string;
  fib4Description: string;
  fib4Cutoffs: {
    low: string;
    moderate: string;
    high: string;
  };
  
  // Section 5: Interactive Calculator
  calculatorTitle: string;
  calculatorSubtitle: string;
  ageLabel: string;
  agePlaceholder: string;
  astLabel: string;
  astPlaceholder: string;
  altLabel: string;
  altPlaceholder: string;
  plateletsLabel: string;
  plateletsPlaceholder: string;
  calculateButton: string;
  resetButton: string;
  validationError: string;
  resultTitle: string;
  resultScoreLabel: string;
  resultInterpretationLabel: string;
  
  // Section 6: Ways to Lower Risk
  waysToLowerTitle: string;
  waysToLowerSubtitle: string;
  waysToLower: Array<{
    title: string;
    desc: string;
    icon: string;
  }>;
  
  // Section 7: Urgent Warning Signs
  warningSignsTitle: string;
  warningSignsSubtitle: string;
  warningSignsAlert: string;
  warningSigns: Array<{
    sign: string;
    desc: string;
    icon: string;
  }>;
  
  // AI Diagnostic Section (when profile data is available)
  aiOverviewTitle: string;
  aiConfidenceLabel: string;
  aiExplanationLabel: string;
  topFactorsLabel: string;
  importanceWeightLabel: string;
  
  // Safety Disclaimer (MANDATORY)
  disclaimerPrefix: string;
  disclaimerText: string;
}

export const liverRiskTranslations: Record<RiskLanguage, LiverRiskTranslations> = {
  en: {
    sectionTitle: "Liver Health Risk Indicator",
    badge: "Screening & Risk Assessment",
    subtitle: "Evidence-based liver fibrosis screening, key biomarker checks, and interactive FIB-4 risk calculator.",
    langSelectLabel: "Choose Language / மொழி / भाषा:",

    // What it is
    whatItIsTitle: "What is this Liver Risk Indicator?",
    whatItIsDesc: "This is a preventive screening and awareness tool, not a definitive clinical medical diagnosis. It helps evaluate the likelihood of liver inflammation and early scarring (fibrosis) by analyzing clinical risk factors, liver enzymes, and lifestyle habits so you can take timely, proactive steps.",
    whatItIsNote: "Screening tools highlight areas that need medical attention early, allowing lifestyle adjustments before irreversible damage occurs.",

    // Factors checked
    factorsTitle: "10 Key Health Factors Checked",
    factorsSubtitle: "Clinical hepatology parameters evaluated to assess liver cell integrity and metabolic stress:",
    factors: [
      {
        name: "ALT (SGPT)",
        code: "Alanine Aminotransferase",
        desc: "A liver-specific enzyme released directly into the bloodstream when liver cells are damaged, inflamed, or stressed.",
        category: "Liver Enzymes",
        icon: "🧪",
      },
      {
        name: "AST (SGOT)",
        code: "Aspartate Aminotransferase",
        desc: "Found in liver, heart, and muscle tissue; elevated levels paired with high ALT signal hepatocellular strain or active injury.",
        category: "Liver Enzymes",
        icon: "🔬",
      },
      {
        name: "ALP",
        code: "Alkaline Phosphatase",
        desc: "Reflects biliary health and bile flow. Elevated levels may indicate bile duct irritation, blockage, or gallbladder stress.",
        category: "Biliary Health",
        icon: "🧬",
      },
      {
        name: "GGT",
        code: "Gamma-Glutamyl Transferase",
        desc: "A highly sensitive marker for biliary duct irritation, metabolic fatty liver, and alcohol-induced liver toxicity.",
        category: "Biliary Health",
        icon: "🩸",
      },
      {
        name: "Total Bilirubin",
        code: "Serum Bilirubin",
        desc: "Yellow pigment produced during red blood cell breakdown. Inability to clear it causes jaundice (yellowing of eyes and skin).",
        category: "Metabolic Function",
        icon: "🟡",
      },
      {
        name: "Albumin",
        code: "Serum Protein",
        desc: "The primary protein produced by healthy liver tissue. Low levels indicate reduced functional liver capacity.",
        category: "Synthetic Function",
        icon: "🧫",
      },
      {
        name: "Platelets (PLT)",
        code: "Blood Platelet Count",
        desc: "Crucial for blood clotting. Declining platelet counts are a primary clinical warning sign of portal hypertension and liver fibrosis.",
        category: "Hematology",
        icon: "🩺",
      },
      {
        name: "BMI & Waist Circumference",
        code: "Body Composition",
        desc: "Excess body weight and abdominal visceral fat are leading risk drivers for Non-Alcoholic Fatty Liver Disease (NAFLD / MASLD).",
        category: "Metabolic Risk",
        icon: "⚖️",
      },
      {
        name: "Diabetes & Blood Sugar",
        code: "Metabolic Control",
        desc: "Insulin resistance and high blood glucose accelerate fat accumulation, oxidative stress, and fibrosis progression in hepatocytes.",
        category: "Metabolic Risk",
        icon: "📈",
      },
      {
        name: "Alcohol, Meds & Hepatitis History",
        code: "Toxin & Viral Exposure",
        desc: "Alcohol consumption, frequent unmonitored painkillers/medications, and history of viral Hepatitis (B or C) compound liver stress.",
        category: "Clinical History",
        icon: "🛡️",
      },
    ],

    // Risk Levels
    riskLevelsTitle: "Risk Classification & Action Guide",
    riskLevelsSubtitle: "Understanding the three risk tiers and recommended immediate actions:",
    riskLevels: {
      low: {
        label: "Low Risk",
        range: "FIB-4 < 1.30",
        badge: "Low Risk (Green)",
        message: "Liver biomarker profile and fibrosis score are in a healthy, reassuring range.",
        action: "Keep maintaining healthy habits with balanced whole-food nutrition, regular physical activity, and routine annual checkups.",
      },
      moderate: {
        label: "Moderate / Uncertain Risk",
        range: "FIB-4 1.30 – 2.67",
        badge: "Moderate Risk (Yellow)",
        message: "Indeterminate score zone indicating metabolic strain or potential mild-to-moderate liver stiffness.",
        action: "Lifestyle changes recommended; consult a doctor for further clinical evaluation, repeat testing, or liver elastography.",
      },
      high: {
        label: "High Risk",
        range: "FIB-4 > 2.67",
        badge: "High Risk (Red)",
        message: "Elevated score suggesting significant likelihood of advanced liver fibrosis or active hepatocellular stress.",
        action: "Prompt medical evaluation by a hepatologist or physician is strongly recommended for comprehensive diagnosis and tailored care.",
      },
    },

    // FIB-4 Formula
    fib4Title: "FIB-4 Liver Fibrosis Index",
    fib4Subtitle: "The gold-standard non-invasive scoring formula recognized by global hepatology guidelines:",
    fib4Formula: "FIB-4 = (Age × AST) / (Platelets × √ALT)",
    fib4Description: "The FIB-4 Index combines your age, liver enzymes (AST and ALT), and platelet count into a single validated score to assess the likelihood of liver scarring (fibrosis) without requiring a biopsy.",
    fib4Cutoffs: {
      low: "Below 1.30: Low risk — Advanced fibrosis is unlikely (high negative predictive value > 90%).",
      moderate: "1.30 to 2.67: Uncertain / Indeterminate risk — Requires physician follow-up and monitoring.",
      high: "Above 2.67: High risk — Substantial probability of advanced fibrosis; specialist review advised.",
    },

    // Interactive Calculator
    calculatorTitle: "Interactive FIB-4 Calculator",
    calculatorSubtitle: "Enter your age and lab values below to instantly calculate your FIB-4 score and risk level:",
    ageLabel: "Age (Years)",
    agePlaceholder: "e.g. 45",
    astLabel: "AST / SGOT (U/L)",
    astPlaceholder: "e.g. 35",
    altLabel: "ALT / SGPT (U/L)",
    altPlaceholder: "e.g. 32",
    plateletsLabel: "Platelet Count (× 10⁹/L)",
    plateletsPlaceholder: "e.g. 240",
    calculateButton: "Calculate FIB-4 Score",
    resetButton: "Reset Values",
    validationError: "Please enter valid positive numbers greater than 0 for all fields (Age, AST, ALT, and Platelets).",
    resultTitle: "Your Calculated FIB-4 Result",
    resultScoreLabel: "FIB-4 Score:",
    resultInterpretationLabel: "Risk Assessment & Guidance:",

    // Ways to lower risk
    waysToLowerTitle: "7 Ways to Lower Your Liver Risk",
    waysToLowerSubtitle: "Practical, scientifically proven steps to protect and rejuvenate your liver:",
    waysToLower: [
      {
        title: "Avoid or Strictly Limit Alcohol",
        desc: "Alcohol is metabolized directly by the liver. Eliminating or cutting back on alcohol stops toxic byproduct buildup and allows liver cells to regenerate.",
        icon: "🚫",
      },
      {
        title: "Maintain a Healthy Weight & Belly Fat",
        desc: "Losing just 5% to 10% of body weight significantly reduces liver fat, inflammation, and fibrosis progression in fatty liver disease.",
        icon: "⚖️",
      },
      {
        title: "Eat a Liver-Friendly Balanced Diet",
        desc: "Prioritize green leafy vegetables, legumes, whole grains, nuts, and healthy fats (olive oil). Avoid ultra-processed foods, deep-fried snacks, and added sugars/HFCS.",
        icon: "🥗",
      },
      {
        title: "Engage in Regular Exercise",
        desc: "Aim for at least 150 minutes of moderate aerobic exercise (brisk walking, cycling, swimming) or resistance training per week to enhance insulin sensitivity.",
        icon: "🏃‍♂️",
      },
      {
        title: "Control Diabetes & Blood Sugar",
        desc: "Keep your blood glucose and HbA1c in optimal target ranges. Good glycemic control directly protects liver hepatocytes from lipid overload.",
        icon: "🩸",
      },
      {
        title: "Get Vaccinated for Hepatitis A & B",
        desc: "Viral hepatitis causes acute and chronic liver damage. Ensure you are fully immunized against Hepatitis A and Hepatitis B viruses.",
        icon: "💉",
      },
      {
        title: "Avoid Self-Medication & Painkiller Overuse",
        desc: "Never exceed recommended doses of paracetamol/acetaminophen or NSAIDs. Always consult your doctor before starting herbal supplements or over-the-counter pills.",
        icon: "💊",
      },
    ],

    // Warning signs
    warningSignsTitle: "Warning Signs Needing Urgent Medical Care",
    warningSignsSubtitle: "If you or a loved one experience any of these red-flag symptoms, seek emergency medical care immediately:",
    warningSignsAlert: "Red-Flag Symptoms: Do not delay seeking medical attention if any of these are present.",
    warningSigns: [
      {
        sign: "Yellow Eyes or Skin (Jaundice)",
        desc: "A visible yellow tint in the whites of the eyes or skin caused by bilirubin buildup, indicating acute liver strain or bile blockage.",
        icon: "👁️",
      },
      {
        sign: "Dark, Tea-Colored Urine",
        desc: "Unusually dark yellow or brownish urine despite drinking adequate amounts of water.",
        icon: "🫗",
      },
      {
        sign: "Pale or Clay-Colored Stools",
        desc: "Light gray or clay-colored bowel movements signaling that bile is blocked from reaching the digestive tract.",
        icon: "⚠️",
      },
      {
        sign: "Abdominal Swelling (Ascites)",
        desc: "Rapid fluid accumulation causing a tight, swollen, or painful belly, often accompanied by swollen ankles or legs.",
        icon: "🩺",
      },
      {
        sign: "Vomiting Blood or Black Tarry Stools",
        desc: "A critical emergency signaling internal bleeding from enlarged veins (varices) in the esophagus or stomach.",
        icon: "🚨",
      },
      {
        sign: "Severe Tiredness or Confusion",
        desc: "Extreme mental confusion, sleep cycle reversal, memory disorientation (hepatic encephalopathy), or debilitating fatigue.",
        icon: "🧠",
      },
    ],

    // AI Overview
    aiOverviewTitle: "AI Clinical Prediction Summary",
    aiConfidenceLabel: "Model Confidence",
    aiExplanationLabel: "Clinical Rationale",
    topFactorsLabel: "Top Contributing Biomarker Drivers",
    importanceWeightLabel: "Weight",

    // Safety disclaimer
    disclaimerPrefix: "⚠️ Mandatory Medical Notice:",
    disclaimerText: "This is general information, not a medical diagnosis. Please consult a doctor.",
  },

  ta: {
    sectionTitle: "கல்லீரல் ஆரோக்கிய அபாய மதிப்பீடு",
    badge: "ஆரம்ப நிலை விழிப்புணர்வுக் கருவி",
    subtitle: "உங்கள் கல்லீரல் ஆரோக்கிய நிலையை எளிதாகப் புரிந்து கொள்ளவும், FIB-4 கணக்கீடு செய்யவும் உதவும் வழிகாட்டி.",
    langSelectLabel: "மொழியைத் தேர்ந்தெடுக்கவும் / Choose Language:",

    // What it is
    whatItIsTitle: "இந்த கல்லீரல் அபாய மதிப்பீட்டுக் கருவி என்றால் என்ன?",
    whatItIsDesc: "இது ஒரு ஆரம்ப நிலை பரிசோதனை மற்றும் விழிப்புணர்வுக் கருவி மட்டுமே; நேரடி மருத்துவப் பரிசோதனை அல்லது இறுதி நோய் கண்டறிதல் அல்ல. உங்கள் கல்லீரலில் ஏதேனும் பாதிப்பு அல்லது ஆரம்ப வடுக்கள் (ஃபைப்ரோஸிஸ்) உருவாகிறதா என்பதை இரத்தப் பரிசோதனை முடிவுகள் மற்றும் வாழ்க்கை முறை மூலம் முன்கூட்டியே அறிந்து எச்சரிக்கையுடன் இருக்க இது உதவுகிறது.",
    whatItIsNote: "ஆரம்பத்திலேயே கல்லீரல் அழுத்தத்தைக் கண்டறிவது, வாழ்க்கை முறையை மாற்றி கல்லீரலை முழுமையாகக் குணப்படுத்த உதவும்.",

    // Factors checked
    factorsTitle: "கவனிக்கப்படும் 10 முக்கிய ஆரோக்கியக் காரணிகள்",
    factorsSubtitle: "உங்கள் கல்லீரல் செல்கள் மற்றும் செயல்பாடுகளை அறிய சோதிக்கப்படும் முக்கிய மருத்துவ அளவீடுகள்:",
    factors: [
      {
        name: "ALT (SGPT)",
        code: "அலனைன் அமினோட்ரான்ஸ்ஃபெரேஸ்",
        desc: "கல்லீரல் செல்கள் சேதமடையும் போது அல்லது வீக்கமடையும் போது இந்த என்சைம் இரத்தத்தில் அதிகமாகக் கசியும்.",
        category: "கல்லீரல் என்சைம்கள்",
        icon: "🧪",
      },
      {
        name: "AST (SGOT)",
        code: "அஸ்பார்டேட் அமினோட்ரான்ஸ்ஃபெரேஸ்",
        desc: "கல்லீரல் மற்றும் தசை செல்களில் உள்ள என்சைம்; இது கல்லீரலில் ஏற்படும் அழுத்தத்தை நேரடியாகக் காட்டும்.",
        category: "கல்லீரல் என்சைம்கள்",
        icon: "🔬",
      },
      {
        name: "ALP",
        code: "ஆல்கலைன் பாஸ்பேடேஸ்",
        desc: "பித்த நாளங்கள் மற்றும் பித்தப்பை ஆரோக்கியத்தை அறிய உதவும் என்சைம். பித்தப்பாதை அடைப்பைக் குறிக்கலாம்.",
        category: "பித்தப்பாதை நலம்",
        icon: "🧬",
      },
      {
        name: "GGT",
        code: "காமா-குளுட்டமைல் டிரான்ஸ்ஃபெரேஸ்",
        desc: "பித்த நாளப் பாதிப்பு, கொழுப்பு கல்லீரல் மற்றும் மது அருந்துவதால் ஏற்படும் கல்லீரல் பாதிப்பை முன்கூட்டியே காட்டும்.",
        category: "பித்தப்பாதை நலம்",
        icon: "🩸",
      },
      {
        name: "பிலிரூபின் (Bilirubin)",
        code: "மஞ்சள் நிறமி",
        desc: "இரத்த சிவப்பு அணுக்கள் உடையும் போது உருவாகும் மஞ்சள் நிற நிறமி; அளவு கூடினால் மஞ்சள் காமாலை ஏற்படும்.",
        category: "வளர்சிதை மாற்ற செயல்பாடு",
        icon: "🟡",
      },
      {
        name: "அல்புமின் (Albumin)",
        code: "சீரம் புரதம்",
        desc: "ஆரோக்கியமான கல்லீரலால் உற்பத்தி செய்யப்படும் முக்கிய புரதம்; இரத்த ஓட்டத்தில் நீர் சமநிலையைப் பாதுகாக்கும்.",
        category: "கல்லீரல் உற்பத்தி திறன்",
        icon: "🧫",
      },
      {
        name: "இரத்த தட்டணுக்கள் (Platelets)",
        code: "பிளேட்லெட் எண்ணிக்கை",
        desc: "இரத்தம் உறைவதற்குத் தேவைப்படும் அணுக்கள்; கல்லீரல் சுருக்கத்தைக் (ஃபைப்ரோஸிஸ்) கண்டறிய இது மிக முக்கியம்.",
        category: "இரத்த அணுக்கள்",
        icon: "🩺",
      },
      {
        name: "BMI & இடுப்பு சுற்றளவு",
        code: "உடல் பருமன் அளவு",
        desc: "அதிக உடல் எடை மற்றும் வயிற்றுக் கொழுப்பு ஆகியவை கொழுப்பு கல்லீரல் (Fatty Liver) அபாயத்தை மிக வேகமாக அதிகரிக்கும்.",
        category: "உடல் நலம்",
        icon: "⚖️",
      },
      {
        name: "சர்க்கரை நோய் (Diabetes)",
        code: "இரத்த சர்க்கரை அளவு",
        desc: "இரத்தத்தில் சர்க்கரை அளவு கட்டுப்பாடில்லாமல் இருந்தால் கல்லீரலில் கொழுப்பு படிந்து வீக்கம் உருவாகும்.",
        category: "வளர்சிதை மாற்றம்",
        icon: "📈",
      },
      {
        name: "மது, மருந்துகள் & ஹெபடைடிஸ்",
        code: "முந்தைய மருத்துவ வரலாறு",
        desc: "மது அருந்துதல், மருத்துவ ஆலோசனையின்றி வலி மாத்திரைகள் எடுப்பது மற்றும் முந்தைய ஹெபடைடிஸ் கிருமித்தொற்று.",
        category: "மருத்துவ வரலாறு",
        icon: "🛡️",
      },
    ],

    // Risk Levels
    riskLevelsTitle: "அபாய நிலைகளும் செய்ய வேண்டியவையும்",
    riskLevelsSubtitle: "மூன்று நிலைகள் மற்றும் அதற்கான எளிய மருத்துவ வழிகாட்டுதல்:",
    riskLevels: {
      low: {
        label: "குறைந்த அபாயம்",
        range: "FIB-4 < 1.30",
        badge: "குறைந்த அபாயம் (பச்சை)",
        message: "உங்கள் கல்லீரல் பரிசோதனை அளவுகள் நல்ல ஆரோக்கியமான வரம்பில் உள்ளன.",
        action: "குறைந்த அபாயம் — சத்தான உணவு, உடற்பயிற்சி மற்றும் வழக்கமான மருத்துவ ஆலோசனையுடன் ஆரோக்கியமான பழக்கங்களைத் தொடருங்கள்.",
      },
      moderate: {
        label: "நடுத்தர / நிச்சயமற்ற அபாயம்",
        range: "FIB-4 1.30 முதல் 2.67 வரை",
        badge: "நடுத்தர அபாயம் (மஞ்சள்)",
        message: "கல்லீரலில் லேசான அழுத்தம் அல்லது ஆரம்பக்கட்ட வடுக்கள் இருப்பதற்கான சாத்தியம் உள்ளது.",
        action: "நடுத்தர அபாயம் — வாழ்க்கை முறை மாற்றங்களைச் செய்யுங்கள்; மேலும் பரிசோதனை மற்றும் மருத்துவ ஆலோசனையைப் பெறவும்.",
      },
      high: {
        label: "அதிக அபாயம்",
        range: "FIB-4 > 2.67",
        badge: "அதிக அபாயம் (சிவப்பு)",
        message: "கல்லீரலில் தீவிர பாதிப்பு அல்லது குறிப்பிடத்தக்க வடுக்கள் உருவாக வாய்ப்புள்ளது.",
        action: "அதிக அபாயம் — உடனடியாக கல்லீரல் சிறப்பு மருத்துவர் அல்லது பொது மருத்துவரை அணுகி முழு பரிசோதனை செய்து கொள்ளவும்.",
      },
    },

    // FIB-4 Formula
    fib4Title: "FIB-4 கல்லீரல் குறியீடு பார்முலா",
    fib4Subtitle: "உலகளாவிய கல்லீரல் மருத்துவர்களால் அங்கீகரிக்கப்பட்ட எளிய மருத்துவக் கணக்கீடு:",
    fib4Formula: "FIB-4 = (வயது × AST) / (தட்டணுக்கள் × √ALT)",
    fib4Description: "FIB-4 குறியீடு என்பது உங்கள் வயது, கல்லீரல் என்சைம்கள் (AST, ALT) மற்றும் இரத்த தட்டணுக்கள் எண்ணிக்கையைக் கொண்டு கல்லீரலில் வடுக்கள் (ஃபைப்ரோஸிஸ்) ஏற்படும் அபாயத்தை முன்கூட்டியே கணிக்கப் பயன்படும் எளிய சூத்திரம் ஆகும்.",
    fib4Cutoffs: {
      low: "1.30-க்குக் கீழே: குறைந்த அபாயம் — கல்லீரலில் பெரிய பாதிப்பு இருக்க வாய்ப்பில்லை.",
      moderate: "1.30 முதல் 2.67 வரை: நிச்சயமற்ற நிலை — மருத்துவரின் நேரடி கண்காணிப்பும் கூடுதல் சோதனைகளும் தேவை.",
      high: "2.67-க்கு மேல்: அதிக அபாயம் — கல்லீரல் பாதிப்பு ஏற்பட வாய்ப்பு அதிகம்; உடனே சிறப்பு மருத்துவரை அணுகவும்.",
    },

    // Interactive Calculator
    calculatorTitle: "சுய FIB-4 கால்குலேட்டர் (கணக்கீடு)",
    calculatorSubtitle: "உங்கள் வயது மற்றும் இரத்தப் பரிசோதனை எண்களைக் கீழே பதிவிட்டு உங்கள் நிலையை உடனடியாகத் தெரிந்து கொள்ளுங்கள்:",
    ageLabel: "வயது (ஆண்டுகள்)",
    agePlaceholder: "எ.கா. 45",
    astLabel: "AST / SGOT (U/L)",
    astPlaceholder: "எ.கா. 35",
    altLabel: "ALT / SGPT (U/L)",
    altPlaceholder: "எ.கா. 32",
    plateletsLabel: "இரத்த தட்டணுக்கள் (Platelets × 10⁹/L)",
    plateletsPlaceholder: "எ.கா. 240",
    calculateButton: "FIB-4 மதிப்பை கணக்கிடு",
    resetButton: "மீட்டமைக்க",
    validationError: "தயவுசெய்து அனைத்துப் பெட்டிகளிலும் 0-வை விட அதிகமான சரியான எண்களை உள்ளிடவும்.",
    resultTitle: "உங்கள் கணக்கீட்டு முடிவு",
    resultScoreLabel: "FIB-4 மதிப்பு:",
    resultInterpretationLabel: "அபாய நிலை மற்றும் மருத்துவ ஆலோசனை:",

    // Ways to lower risk
    waysToLowerTitle: "கல்லீரல் அபாயத்தைக் குறைக்க 7 எளிய வழிகள்",
    waysToLowerSubtitle: "உங்கள் கல்லீரலை ஆரோக்கியமாகவும் புத்துணர்ச்சியுடனும் வைத்திருக்க உதவும் பழக்கங்கள்:",
    waysToLower: [
      {
        title: "மது அருந்துவதைத் தவிர்த்தல்",
        desc: "மது அருந்துவதை முற்றிலும் தவிர்க்கவும் அல்லது வெகுவாகக் குறைக்கவும்; இது கல்லீரல் செல்கள் மீண்டும் புத்துயிர் பெற உதவும்.",
        icon: "🚫",
      },
      {
        title: "உடல் எடை & தொப்பையைக் குறைத்தல்",
        desc: "ஆரோக்கியமான உடல் எடையைப் பராமரித்து, வயிற்றுப் பகுதியில் உள்ள தொப்பைக் கொழுப்பைக் குறைக்க முயற்சி செய்யுங்கள்.",
        icon: "⚖️",
      },
      {
        title: "கல்லீரலுக்கு உகந்த சமச்சீர் உணவு",
        desc: "பச்சை காய்கறிகள், கீரைகள், பயறு வகைகள் மற்றும் முழு தானியங்களை உண்ணுங்கள்; எண்ணெய், வறுத்த உணவுகள் மற்றும் சர்க்கரையைத் தவிர்க்கவும்.",
        icon: "🥗",
      },
      {
        title: "தினசரி உடற்பயிற்சி",
        desc: "தினமும் குறைந்தது 30 நிமிடங்கள் நடைப்பயிற்சி அல்லது மிதமான உடற்பயிற்சி செய்து உடலை சுறுசுறுப்பாக வைத்திருங்கள்.",
        icon: "🏃‍♂️",
      },
      {
        title: "சர்க்கரை அளவைக் கட்டுப்பாட்டில் வைத்தல்",
        desc: "இரத்த சர்க்கரை மற்றும் HbA1c அளவை எப்போதும் மருத்துவர் பரிந்துரைத்த சரியான கட்டுப்பாட்டில் வைத்திருக்கவும்.",
        icon: "🩸",
      },
      {
        title: "ஹெபடைடிஸ் A மற்றும் B தடுப்பூசி",
        desc: "ஹெபடைடிஸ் ஏ மற்றும் பி தடுப்பூசிகளைப் போட்டு கல்லீரலை வைரஸ் தொற்றுக்களிலிருந்து முழுமையாகப் பாதுகாக்கவும்.",
        icon: "💉",
      },
      {
        title: "சுயமாக மருந்து எடுப்பதைத் தவிர்த்தல்",
        desc: "மருத்துவர் பரிந்துரையின்றி மருந்துக் கடைகளில் வலி நிவாரணி மாத்திரைகளை சுயமாக வாங்கி சாப்பிடுவதைத் தவிர்க்கவும்.",
        icon: "💊",
      },
    ],

    // Warning signs
    warningSignsTitle: "உடனடி மருத்துவ உதவி தேவைப்படும் எச்சரிக்கை அறிகுறிகள்",
    warningSignsSubtitle: "கீழ்க்கண்ட அறிகுறிகளில் ஏதேனும் தென்பட்டால் தாமதிக்காமல் உடனே அவசர மருத்துவ சிகிச்சை பெறவும்:",
    warningSignsAlert: "முக்கிய எச்சரிக்கை: இந்த அறிகுறிகள் தீவிர கல்லீரல் அழுத்தத்தைக் குறிக்கலாம். தாமதிக்க வேண்டாம்.",
    warningSigns: [
      {
        sign: "கண்கள் அல்லது தோல் மஞ்சள் நிறமாதல்",
        desc: "மஞ்சள் காமாலை அறிகுறி; உடலில் பிலிரூபின் அளவு வேகமாக அதிகரிப்பதைக் குறிக்கிறது.",
        icon: "👁️",
      },
      {
        sign: "அடர் மஞ்சள் அல்லது தேநீர் போன்ற சிறுநீர்",
        desc: "போதுமான தண்ணீர் குடித்த பிறகும் சிறுநீர் அடர் மஞ்சள் அல்லது பிரவுன் நிறத்தில் வெளியேறுவது.",
        icon: "🫗",
      },
      {
        sign: "வெளிறிய அல்லது களிமண் நிற மலம்",
        desc: "பித்த நீர் செரிமானப் பாதைக்குச் சரியாகச் செல்லாமல் அடைப்பு ஏற்படுவதன் அறிகுறி.",
        icon: "⚠️",
      },
      {
        sign: "வயிற்றுப் பகுதியில் திடீர் வீக்கம் (அசைட்டீஸ்)",
        desc: "வயிற்றில் அசாதாரணமாக நீர் கோர்த்து வயிறு வீங்கிப் பெருத்து இறுக்கமாக மாறுவது.",
        icon: "🩺",
      },
      {
        sign: "இரத்த வாந்தி அல்லது கருப்பு நிற மலம்",
        desc: "செரிமான மண்டல நாளங்களில் உள் இரத்தக் கசிவுக்கான எச்சரிக்கை; உடனே அவசர சிகிச்சை தேவை.",
        icon: "🚨",
      },
      {
        sign: "கடுமையான சோர்வு அல்லது குழப்பம்",
        desc: "அதிகப்படியான உடற்சோர்வு, பகலில் தூக்கம், நினைவாற்றல் மங்குதல் அல்லது கடுமையான தலைசுற்றல்.",
        icon: "🧠",
      },
    ],

    // AI Overview
    aiOverviewTitle: "AI கணிப்பு சுருக்கம்",
    aiConfidenceLabel: "AI துல்லிய நம்பிக்கை",
    aiExplanationLabel: "மருத்துவ விளக்கம்",
    topFactorsLabel: "முக்கிய காரணிகள்",
    importanceWeightLabel: "தாக்கம்",

    // Safety disclaimer
    disclaimerPrefix: "⚠️ எச்சரிக்கை அறிவிப்பு:",
    disclaimerText: "இது பொதுவான தகவல் மட்டுமே, மருத்துவப் பரிசோதனை அல்ல. தயவுசெய்து மருத்துவரை அணுகவும்.",
  },

  hi: {
    sectionTitle: "लिवर स्वास्थ्य जोखिम संकेतक",
    badge: "स्क्रीनिंग व जोखिम मूल्यांकन टूल",
    subtitle: "लिवर फाइब्रोसिस की प्रारंभिक जांच, प्रमुख बायोमार्कर और इंटरैक्टिव FIB-4 कैलकुलेटर।",
    langSelectLabel: "भाषा चुनें / Choose Language / மொழியைத் தேர்ந்தெடுக்கவும்:",

    // What it is
    whatItIsTitle: "यह लिवर रिस्क इंडिकेटर क्या है?",
    whatItIsDesc: "यह एक प्रारंभिक स्क्रीनिंग और स्वास्थ्य जागरूकता टूल है, कोई चिकित्सीय निदान (डायग्नोसिस) नहीं। यह आपके लैब टेस्ट, लिवर एंजाइम और जीवनशैली के आधार पर लिवर में सूजन या फाइब्रोसिस (घाव/कड़ापन) के संभावित खतरे को समझने और समय रहते सतर्क होने में मदद करता है।",
    whatItIsNote: "शुरुआती दौर में लिवर के दबाव को पहचानकर जीवनशैली में बदलाव करने से लिवर को पूरी तरह स्वस्थ रखा जा सकता है।",

    // Factors checked
    factorsTitle: "जांचे जाने वाले 10 प्रमुख स्वास्थ्य कारक",
    factorsSubtitle: "लिवर कोशिकाओं की स्थिति और मेटाबॉलिक दबाव को मापने वाले मुख्य पैरामीटर:",
    factors: [
      {
        name: "ALT (SGPT)",
        code: "एलानिन एमिनोट्रांसफेरेज़",
        desc: "लिवर कोशिकाओं को नुकसान या सूजन होने पर यह एंजाइम सीधे खून में रिसने लगता है।",
        category: "लिवर एंजाइम",
        icon: "🧪",
      },
      {
        name: "AST (SGOT)",
        code: "एस्पार्टेट एमिनोट्रांसफेरेज़",
        desc: "लिवर और मांसपेशियों में पाया जाने वाला एंजाइम; इसके बढ़ने से लिवर पर गंभीर दबाव का संकेत मिलता है।",
        category: "लिवर एंजाइम",
        icon: "🔬",
      },
      {
        name: "ALP",
        code: "अल्कलाइन फॉस्फेटेज़",
        desc: "पित्त नलियों और पित्ताशय के स्वास्थ्य को दर्शाता है। पित्त नली में रुकावट होने पर यह बढ़ जाता है।",
        category: "पित्त नली स्वास्थ्य",
        icon: "🧬",
      },
      {
        name: "GGT",
        code: "गामा-ग्लूटामिल ट्रांसफेरेज़",
        desc: "पित्त नली की जलन, फैटी लिवर और शराब से लिवर पर पड़ने वाले असर की जांच करने वाला संवेदनशील मार्कर।",
        category: "पित्त नली स्वास्थ्य",
        icon: "🩸",
      },
      {
        name: "कुल बिलीरुबिन (Bilirubin)",
        code: "सीरम बिलीरुबिन",
        desc: "लाल रक्त कोशिकाओं के टूटने से बनने वाला पीला रंगद्रव्य; बढ़ने पर पीलिया (Jaundice) हो जाता है।",
        category: "मेटाबॉलिक कार्य",
        icon: "🟡",
      },
      {
        name: "एल्ब्यूमिन (Albumin)",
        code: "सीरम प्रोटीन",
        desc: "स्वस्थ लिवर द्वारा बनाया जाने वाला मुख्य प्रोटीन, जो शरीर में तरल पदार्थों का संतुलन बनाए रखता है।",
        category: "लिवर निर्माण क्षमता",
        icon: "🧫",
      },
      {
        name: "प्लेटलेट्स (Platelets)",
        code: "रक्त प्लेटलेट काउंट",
        desc: "रक्त का थक्का जमाने वाली कोशिकाएं; लिवर फाइब्रोसिस (कड़ापन) की जांच में इनका घटना एक मुख्य संकेत है।",
        category: "रक्त कोशिकाएं",
        icon: "🩺",
      },
      {
        name: "BMI और कमर का घेरा",
        code: "शारीरिक संरचना",
        desc: "अधिक वजन और पेट की चर्बी नॉन-अल्कोहलिक फैटी लिवर (NAFLD / MASLD) के खतरे को तेजी से बढ़ाती है।",
        category: "मेटाबॉलिक जोखिम",
        icon: "⚖️",
      },
      {
        name: "डायबिटीज (मधुमेह)",
        code: "ब्लड शुगर नियंत्रण",
        desc: "हाई ब्लड शुगर और इंसुलिन रेजिस्टेंस से लिवर कोशिकाओं में फैट जमा होकर सूजन पैदा होती है।",
        category: "मेटाबॉलिक जोखिम",
        icon: "📈",
      },
      {
        name: "शराब, दवाएं व हेपेटाइटिस",
        code: "चिकित्सीय इतिहास",
        desc: "शराब का सेवन, बिना डॉक्टरी सलाह के ली गई पेनकिलर दवाएं और हेपेटाइटिस (B या C) का इतिहास।",
        category: "चिकित्सीय इतिहास",
        icon: "🛡️",
      },
    ],

    // Risk Levels
    riskLevelsTitle: "जोखिम स्तर और जरूरी कदम",
    riskLevelsSubtitle: "तीन श्रेणियां और उनके अनुसार अपनाए जाने वाले कदम:",
    riskLevels: {
      low: {
        label: "कम जोखिम",
        range: "FIB-4 < 1.30",
        badge: "कम जोखिम (हरा)",
        message: "आपके लिवर टेस्ट और फाइब्रोसिस स्कोर सामान्य और स्वस्थ सीमा में हैं।",
        action: "कम जोखिम — संतुलित आहार, व्यायाम और नियमित जांच के साथ अपनी स्वस्थ आदतें बनाए रखें।",
      },
      moderate: {
        label: "मध्यम / अनिश्चित जोखिम",
        range: "FIB-4 1.30 से 2.67",
        badge: "मध्यम जोखिम (पीला)",
        message: "यह मध्यम श्रेणी है जो लिवर पर दबाव या हल्के फाइब्रोसिस का संकेत दे सकती है।",
        action: "मध्यम जोखिम — जीवनशैली में सुधार की जरूरत है; अधिक जांच और सलाह के लिए डॉक्टर से संपर्क करें।",
      },
      high: {
        label: "उच्च जोखिम",
        range: "FIB-4 > 2.67",
        badge: "उच्च जोखिम (लाल)",
        message: "यह स्कोर लिवर में अधिक फाइब्रोसिस या गंभीर तनाव की संभावना दर्शाता है।",
        action: "उच्च जोखिम — तुरंत लिवर विशेषज्ञ (हेपेटोलॉजिस्ट) या डॉक्टर से मिलकर पूरी जांच करवाएं।",
      },
    },

    // FIB-4 Formula
    fib4Title: "FIB-4 लिवर फाइब्रोसिस फॉर्मूला",
    fib4Subtitle: "अंतरराष्ट्रीय लिवर विशेषज्ञों द्वारा मान्यता प्राप्त आसान चिकित्सीय स्कोर:",
    fib4Formula: "FIB-4 = (उम्र × AST) / (प्लेटलेट्स × √ALT)",
    fib4Description: "FIB-4 इंडेक्स आपकी उम्र, लिवर एंजाइम (AST और ALT) तथा प्लेटलेट्स की संख्या के आधार पर लिवर फाइब्रोसिस (घाव/कड़ापन) का बिना बायोप्सी के अनुमान लगाने का एक वैज्ञानिक फॉर्मूला है।",
    fib4Cutoffs: {
      low: "1.30 से कम: कम जोखिम — लिवर में गंभीर फाइब्रोसिस की संभावना नगण्य है।",
      moderate: "1.30 से 2.67: अनिश्चित स्थिति — डॉक्टर से मिलकर दोबारा जांच और निगरानी जरूरी है।",
      high: "2.67 से अधिक: उच्च जोखिम — उन्नत फाइब्रोसिस का अधिक खतरा; तुरंत विशेषज्ञ सलाह आवश्यक।",
    },

    // Interactive Calculator
    calculatorTitle: "इंटरैक्टिव FIB-4 कैलकुलेटर",
    calculatorSubtitle: "अपनी उम्र और टेस्ट वैल्यू नीचे दर्ज करके तुरंत अपना FIB-4 स्कोर और जोखिम स्तर जानें:",
    ageLabel: "उम्र (वर्ष)",
    agePlaceholder: "जैसे 45",
    astLabel: "AST / SGOT (U/L)",
    astPlaceholder: "जैसे 35",
    altLabel: "ALT / SGPT (U/L)",
    altPlaceholder: "जैसे 32",
    plateletsLabel: "प्लेटलेट्स काउंट (Platelets × 10⁹/L)",
    plateletsPlaceholder: "जैसे 240",
    calculateButton: "FIB-4 स्कोर की गणना करें",
    resetButton: "रीसेट करें",
    validationError: "कृपया सभी बॉक्सों में 0 से अधिक मान्य सकारात्मक संख्या दर्ज करें।",
    resultTitle: "आपका FIB-4 परिणाम",
    resultScoreLabel: "FIB-4 स्कोर:",
    resultInterpretationLabel: "जोखिम मूल्यांकन और डॉक्टरी सलाह:",

    // Ways to lower risk
    waysToLowerTitle: "लिवर का जोखिम घटाने के 7 आसान उपाय",
    waysToLowerSubtitle: "लिवर को स्वस्थ और मजबूत रखने के प्रमाणित कदम:",
    waysToLower: [
      {
        title: "शराब से पूरी तरह दूर रहें",
        desc: "शराब का सेवन तुरंत बंद करें या बेहद सीमित रखें ताकि लिवर कोशिकाओं को प्राकृतिक रूप से ठीक होने का समय मिले।",
        icon: "🚫",
      },
      {
        title: "वजन और पेट की चर्बी नियंत्रित करें",
        desc: "शरीर का वजन 5% से 10% घटाने से फैटी लिवर की सूजन और फाइब्रोसिस में जबरदस्त सुधार होता है।",
        icon: "⚖️",
      },
      {
        title: "लिवर के अनुकूल संतुलित आहार लें",
        desc: "हरी पत्तेदार सब्जियां, दालें, साबुत अनाज और फल खाएं; ज्यादा तला-भुना, बाहर का जंक फूड और मीठा बंद करें।",
        icon: "🥗",
      },
      {
        title: "रोजाना व्यायाम करें",
        desc: "हफ्ते में कम से कम 150 मिनट तेज गति से चलें (ब्रिस्क वॉक) या हल्का व्यायाम करें।",
        icon: "🏃‍♂️",
      },
      {
        title: "डायबिटीज (शुगर) को नियंत्रित रखें",
        desc: "ब्लड शुगर और HbA1c को हमेशा तय सीमा में रखें ताकि लिवर में अतिरिक्त फैट जमा न हो सके।",
        icon: "🩸",
      },
      {
        title: "हेपेटाइटिस A और B का टीका लगवाएं",
        desc: "हेपेटाइटिस A और B की वैक्सीन लगवाकर अपने लिवर को गंभीर वायरल संक्रमणों से सुरक्षित रखें।",
        icon: "💉",
      },
      {
        title: "बिना डॉक्टरी सलाह दवा न लें",
        desc: "दर्द निवारक (पेनकिलर) या अन्य दवाएं बिना डॉक्टर की पर्ची के खुद से न खाएं।",
        icon: "💊",
      },
    ],

    // Warning signs
    warningSignsTitle: "तत्काल चिकित्सीय देखभाल की आवश्यकता वाले चेतावनी लक्षण",
    warningSignsSubtitle: "यदि आपको इनमें से कोई भी लक्षण दिखाई दे, तो बिना देर किए तुरंत डॉक्टर या अस्पताल जाएं:",
    warningSignsAlert: "गंभीर चेतावनी: ये लक्षण लिवर पर गंभीर तनाव का संकेत हो सकते हैं। तुरंत डॉक्टर से संपर्क करें।",
    warningSigns: [
      {
        sign: "आँखें या त्वचा पीली पड़ना (पीलिया)",
        desc: "शरीर में बिलीरुबिन बढ़ने से आंखों और त्वचा का पीला होना, जो लिवर की शिथिलता का सीधा संकेत है।",
        icon: "👁️",
      },
      {
        sign: "गहरा पीला या चाय जैसा पेशाब",
        desc: "भरपूर पानी पीने के बाद भी गहरे भूरे या चाय जैसे रंग का पेशाब आना।",
        icon: "🫗",
      },
      {
        sign: "हल्के या मिट्टी जैसे रंग का मल",
        desc: "मल का रंग सफेद या मिट्टी जैसा होना, जो पित्त नली में रुकावट का संकेत देता है।",
        icon: "⚠️",
      },
      {
        sign: "पेट में असामान्य सूजन (जलोदर/Ascites)",
        desc: "पेट में पानी भरने से पेट का तेजी से फूलना, साथ में पैरों और टखनों में सूजन होना।",
        icon: "🩺",
      },
      {
        sign: "खून की उल्टी या काला मल आना",
        desc: "अंदरूनी नसों से रक्तस्राव का बहुत गंभीर आपातकालीन लक्षण; तुरंत इमरजेंसी वार्ड जाएं।",
        icon: "🚨",
      },
      {
        sign: "अत्यधिक कमजोरी, भ्रम या सुस्ती",
        desc: "मानसिक भ्रम, दिन में अत्यधिक नींद, एकाग्रता की कमी या अत्यधिक शारीरिक शिथिलता।",
        icon: "🧠",
      },
    ],

    // AI Overview
    aiOverviewTitle: "AI मॉडल पूर्वानुमान सारांश",
    aiConfidenceLabel: "मॉडल का विश्वास स्तर",
    aiExplanationLabel: "चिकित्सीय विवरण",
    topFactorsLabel: "मुख्य बायोमार्कर कारक",
    importanceWeightLabel: "महत्व",

    // Safety disclaimer
    disclaimerPrefix: "⚠️ आवश्यक चिकित्सीय सूचना:",
    disclaimerText: "यह केवल सामान्य जानकारी है, कोई चिकित्सीय निदान नहीं। कृपया डॉक्टर से सलाह लें।",
  },
};
