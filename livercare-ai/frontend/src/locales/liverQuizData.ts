export type QuizLanguage = "en" | "ta" | "hi";

export interface QuizOption {
  id: string; // "opt1", "opt2", "opt3", "opt4"
  text: Record<QuizLanguage, string>;
}

export interface QuizQuestionItem {
  id: number;
  question: Record<QuizLanguage, string>;
  options: QuizOption[];
  correctOptionId: string;
  explanation: Record<QuizLanguage, string>;
}

export interface QuizUIRecord {
  badge: string;
  title: string;
  subtitle: string;
  questionProgress: string; // e.g., "Question {current} of {total}"
  streakLabel: string;
  bestStreakLabel: string;
  timerLabel: string;
  timerOn: string;
  timerOff: string;
  secondsSuffix: string;
  timeOutNotice: string;
  clinicalExplanationHeader: string;
  correctBadge: string;
  incorrectBadge: string;
  nextButton: string;
  finishButton: string;
  recordingXP: string;
  
  // Results
  resultTitle: string;
  resultScoreSummary: string; // "You answered {score} out of {total} correctly."
  championBadge: string;
  championMessage: string;
  awareBadge: string;
  awareMessage: string;
  needsCareBadge: string;
  needsCareMessage: string;
  playAgainButton: string;
  reviewAnswersButton: string;
  hideReviewButton: string;
  returnToGames: string;
  allGamesLink: string;
  
  // Review Mode
  reviewTitle: string;
  yourAnswerLabel: string;
  correctAnswerLabel: string;
  explanationLabel: string;
  unansweredLabel: string;
  
  // Safety Note
  safetyNote: string;
}

export const QUIZ_UI_TEXT: Record<QuizLanguage, QuizUIRecord> = {
  en: {
    badge: "Interactive Health Challenge",
    title: "Liver Health Quiz Challenge",
    subtitle: "Test your liver knowledge, learn essential self-care facts, and earn health XP!",
    questionProgress: "Question",
    streakLabel: "Streak",
    bestStreakLabel: "Best",
    timerLabel: "20s Timer",
    timerOn: "ON",
    timerOff: "OFF",
    secondsSuffix: "s",
    timeOutNotice: "⏰ Time's up! Here is the correct answer and explanation.",
    clinicalExplanationHeader: "💡 Why this matters:",
    correctBadge: "✓ Correct",
    incorrectBadge: "✗ Incorrect",
    nextButton: "Next Question →",
    finishButton: "Finish Quiz & View Results 🏆",
    recordingXP: "Recording XP...",

    resultTitle: "Quiz Challenge Completed!",
    resultScoreSummary: "You answered {score} out of {total} questions correctly.",
    championBadge: "Liver Champion 🏆",
    championMessage: "Outstanding! You have excellent knowledge of liver health and protective habits. Keep maintaining your healthy routine!",
    awareBadge: "Liver Aware 🌟",
    awareMessage: "Good job! You understand key facts about liver wellness. Review the explanations below to master your liver care.",
    needsCareBadge: "Needs Care 💡",
    needsCareMessage: "Your liver health journey begins now. We strongly suggest reading the self-care tips below to protect your liver.",
    playAgainButton: "🔄 Play Again",
    reviewAnswersButton: "📋 Review Answers",
    hideReviewButton: "▲ Hide Review",
    returnToGames: "Return to Game Center 🎮",
    allGamesLink: "← All Games",

    reviewTitle: "Question-by-Question Review",
    yourAnswerLabel: "Your Answer:",
    correctAnswerLabel: "Correct Answer:",
    explanationLabel: "Clinical Fact:",
    unansweredLabel: "Time Out / Unanswered",

    safetyNote: "This quiz is for learning only. It is not medical advice. Please consult a doctor for health concerns.",
  },

  ta: {
    badge: "ஊடாடும் நல சவால்",
    title: "கல்லீரல் நல வினாடி வினா சவால்",
    subtitle: "உங்கள் கல்லீரல் அறிவைச் சோதித்து, அத்தியாவசிய நலம் காக்கும் உண்மைகளைக் கற்று XP புள்ளிகளைப் பெறுங்கள்!",
    questionProgress: "கேள்வி",
    streakLabel: "தொடர் வெற்றி",
    bestStreakLabel: "அதிகபட்சம்",
    timerLabel: "20 வினாடி டைமர்",
    timerOn: "இயக்கத்தில்",
    timerOff: "நிறுத்தப்பட்டது",
    secondsSuffix: "வி",
    timeOutNotice: "⏰ நேரம் முடிந்தது! இதோ சரியான பதிலும் விளக்கமும்.",
    clinicalExplanationHeader: "💡 மருத்துவ உண்மை விளக்கம்:",
    correctBadge: "✓ சரி",
    incorrectBadge: "✗ தவறு",
    nextButton: "அடுத்த கேள்வி →",
    finishButton: "முடிவுகளைக் காணவும் 🏆",
    recordingXP: "புள்ளிகள் பதிவாகிறது...",

    resultTitle: "வினாடி வினா சவால் நிறைவடைந்தது!",
    resultScoreSummary: "நீங்கள் {total} கேள்விகளுக்கு {score} கேள்விகளுக்குச் சரியாகப் பதிலளித்துள்ளீர்கள்.",
    championBadge: "கல்லீரல் சாம்பியன்! 🏆",
    championMessage: "மிகச் சிறப்பு! கல்லீரல் ஆரோக்கியம் மற்றும் பாதுகாப்பு முறைகள் பற்றி நீங்கள் சிறப்பான அறிவைப் பெற்றுள்ளீர்கள். இந்த நல்ல பழக்கங்களைத் தொடருங்கள்!",
    awareBadge: "கல்லீரல் விழிப்புணர்வு பெற்றவர்! 🌟",
    awareMessage: "நன்று! கல்லீரல் நலன் பற்றிய முக்கிய அடிப்படைகளை நீங்கள் நன்கு புரிந்து வைத்துள்ளீர்கள். கீழே உள்ள விளக்கங்களை வாசித்து மேலும் தெளிவு பெறுங்கள்.",
    needsCareBadge: "கூடுதல் கவனம் தேவை! 💡",
    needsCareMessage: "கல்லீரல் பற்றிய விழிப்புணர்வை வளர்த்துக்கொள்ள இது நல்ல தொடக்கம். உங்கள் கல்லீரலைப் பாதுகாக்க கீழே உள்ள ஆலோசனைகளையும் பதில்களையும் வாசித்துப் பார்க்கவும்.",
    playAgainButton: "🔄 மீண்டும் விளையாட",
    reviewAnswersButton: "📋 பதில்களை மீளாய்வு செய்",
    hideReviewButton: "▲ மீளாய்வை மறை",
    returnToGames: "விளையாட்டு மையத்திற்குச் செல் 🎮",
    allGamesLink: "← அனைத்து விளையாட்டுகள்",

    reviewTitle: "அனைத்து வினாக்களின் மீளாய்வு",
    yourAnswerLabel: "உங்கள் பதில்:",
    correctAnswerLabel: "சரியான பதில்:",
    explanationLabel: "மருத்துவ உண்மை:",
    unansweredLabel: "நேரம் கடந்தது / பதிலளிக்கவில்லை",

    safetyNote: "இந்த வினாடி வினா விழிப்புணர்வு மற்றும் கற்றலுக்கு மட்டுமே. இது மருத்துவ ஆலோசனை அல்ல. உடல்நலப் பிரச்சனைகளுக்கு தயவுசெய்து மருத்துவரை அணுகவும்.",
  },

  hi: {
    badge: "इंटरैक्टिव स्वास्थ्य चुनौती",
    title: "लिवर हेल्थ क्विज़ चैलेंज",
    subtitle: "लिवर स्वास्थ्य से जुड़े अपने ज्ञान को परखें, जरूरी स्वास्थ्य नियम सीखें और XP पॉइंट्स कमाएं!",
    questionProgress: "प्रश्न",
    streakLabel: "लगातार सही",
    bestStreakLabel: "सर्वश्रेष्ठ",
    timerLabel: "20s टाइमर",
    timerOn: "चालू",
    timerOff: "बंद",
    secondsSuffix: "से",
    timeOutNotice: "⏰ समय समाप्त! सही उत्तर और उसका विवरण नीचे देखें।",
    clinicalExplanationHeader: "💡 चिकित्सीय तथ्य और विवरण:",
    correctBadge: "✓ सही",
    incorrectBadge: "✗ गलत",
    nextButton: "अगला प्रश्न →",
    finishButton: "क्विज़ समाप्त व परिणाम देखें 🏆",
    recordingXP: "स्कोर दर्ज हो रहा है...",

    resultTitle: "क्विज़ चैलेंज पूरा हुआ!",
    resultScoreSummary: "आपने {total} में से {score} प्रश्नों के सही उत्तर दिए हैं।",
    championBadge: "लिवर चैंपियन 🏆",
    championMessage: "शानदार! आपको लिवर स्वास्थ्य और उसकी सुरक्षा के बारे में बेहतरीन जानकारी है। इन स्वस्थ आदतों को हमेशा बनाए रखें!",
    awareBadge: "लिवर के प्रति जागरूक 🌟",
    awareMessage: "बहुत अच्छा! आप लिवर की सेहत से जुड़ी मुख्य बातें अच्छी तरह समझते हैं। नीचे दिए गए सुझावों को देखकर अपनी जानकारी और मजबूत करें।",
    needsCareBadge: "अधिक ध्यान देने की जरूरत 💡",
    needsCareMessage: "लिवर की सेहत के प्रति जागरूक होने का यह सही समय है। अपने लिवर की सुरक्षा के लिए नीचे दिए गए उत्तरों और स्वास्थ्य सुझावों को जरूर पढ़ें।",
    playAgainButton: "🔄 दोबारा खेलें",
    reviewAnswersButton: "📋 उत्तरों की समीक्षा करें",
    hideReviewButton: "▲ समीक्षा छुपाएं",
    returnToGames: "गेम सेंटर पर लौटें 🎮",
    allGamesLink: "← सभी गेम्स",

    reviewTitle: "प्रश्नोत्तर समीक्षा",
    yourAnswerLabel: "आपका उत्तर:",
    correctAnswerLabel: "सही उत्तर:",
    explanationLabel: "चिकित्सीय तथ्य:",
    unansweredLabel: "समय समाप्त / अनुत्तरित",

    safetyNote: "यह क्विज़ केवल सीखने और जागरूकता के लिए है। यह कोई चिकित्सीय सलाह नहीं है। स्वास्थ्य संबंधी समस्याओं के लिए कृपया डॉक्टर से परामर्श लें।",
  },
};

/**
 * 10 Multiple-Choice Questions strictly based on the provided facts:
 * 1. The liver is the largest internal organ and filters blood, makes bile and proteins, and stores energy.
 * 2. Fatty liver is common and can be reversed in the early stage with weight loss, diet and exercise.
 * 3. Losing 5-10% of body weight helps fatty liver.
 * 4. Alcohol, sugary drinks, fried and processed foods harm the liver.
 * 5. ALT (SGPT) and AST (SGOT) are liver enzymes that rise when liver cells are injured.
 * 6. Yellow eyes or skin (jaundice) is a warning sign of liver problems.
 * 7. Hepatitis B and C spread through blood and unsafe needles; vaccines exist for Hepatitis A and B.
 * 8. Taking herbal remedies or painkillers without advice can damage the liver.
 * 9. About 150 minutes of exercise per week supports liver health.
 * 10. Diabetes and obesity increase the risk of fatty liver; the liver can regenerate, but long-term damage causes scarring (fibrosis).
 */
export const QUIZ_QUESTIONS_MASTER: QuizQuestionItem[] = [
  {
    id: 1,
    question: {
      en: "Which is the largest internal organ in the human body that filters blood, makes bile and proteins, and stores energy?",
      ta: "மனித உடலில் இரத்தத்தை வடிகட்டி, பித்தநீர் மற்றும் புரதங்களைத் தயாரித்து, ஆற்றலைச் சேமிக்கும் மிகப்பெரிய உள் உறுப்பு எது?",
      hi: "मानव शरीर का सबसे बड़ा आंतरिक अंग कौन सा है, जो खून को साफ करता है, पित्त व प्रोटीन बनाता है और ऊर्जा संचित करता है?",
    },
    options: [
      {
        id: "opt_liver",
        text: {
          en: "The Liver",
          ta: "கல்லீரல்",
          hi: "लिवर (यकृत)",
        },
      },
      {
        id: "opt_kidney",
        text: {
          en: "The Kidney",
          ta: "சிறுநீரகம்",
          hi: "किडनी (गुर्दा)",
        },
      },
      {
        id: "opt_stomach",
        text: {
          en: "The Stomach",
          ta: "இரைப்பை",
          hi: "पेट (आमाशय)",
        },
      },
      {
        id: "opt_lungs",
        text: {
          en: "The Lungs",
          ta: "நுரையீரல்",
          hi: "फेफड़े",
        },
      },
    ],
    correctOptionId: "opt_liver",
    explanation: {
      en: "The liver is the largest internal organ in the human body. It continuously filters blood, manufactures essential bile and proteins, and stores energy for the body.",
      ta: "கல்லீரலே மனித உடலின் மிகப்பெரிய உள் உறுப்பு. இது இரத்தத்தை வடிகட்டி, செரிமானத்திற்குத் தேவையான பித்தநீர் மற்றும் புரதங்களைத் தயாரித்து, ஆற்றலைச் சேமிக்கிறது.",
      hi: "लिवर मानव शरीर का सबसे बड़ा आंतरिक अंग है। यह रक्त को फिल्टर करता है, जरूरी पित्त और प्रोटीन बनाता है तथा शरीर के लिए ऊर्जा को संचित रखता है।",
    },
  },

  {
    id: 2,
    question: {
      en: "Can fatty liver disease be reversed in its early stages?",
      ta: "ஆரம்ப கட்டத்தில் இருக்கும் கொழுப்பு கல்லீரலை (Fatty Liver) மீண்டும் இயல்பு நிலைக்குக் கொண்டுவர முடியுமா?",
      hi: "क्या शुरुआती अवस्था में फैटी लिवर की समस्या को ठीक (रिवर्स) किया जा सकता है?",
    },
    options: [
      {
        id: "opt_reversible",
        text: {
          en: "Yes, with weight loss, healthy diet, and regular exercise",
          ta: "ஆம், எடை குறைப்பு, சத்தான உணவு மற்றும் வழக்கமான உடற்பயிற்சி மூலம் குணப்படுத்தலாம்",
          hi: "हाँ, वजन घटाकर, स्वस्थ खान-पान और नियमित व्यायाम से इसे ठीक किया जा सकता है",
        },
      },
      {
        id: "opt_never",
        text: {
          en: "No, liver damage can never be reversed once started",
          ta: "இல்லை, கல்லீரல் பாதிப்பை எப்போதுமே சரிசெய்ய முடியாது",
          hi: "नहीं, एक बार शुरू होने के बाद लिवर कभी ठीक नहीं हो सकता",
        },
      },
      {
        id: "opt_surgery",
        text: {
          en: "Only through emergency surgery and transplants",
          ta: "அவசர அறுவை சிகிச்சை மூலம் மட்டுமே சரிசெய்ய முடியும்",
          hi: "केवल आपातकालीन सर्जरी या ट्रांसप्लांट द्वारा ही संभव है",
        },
      },
      {
        id: "opt_juice",
        text: {
          en: "Only by drinking fruit juices for a month",
          ta: "ஒரு மாதம் பழச்சாறுகள் மட்டும் குடிப்பதன் மூலம் மட்டுமே",
          hi: "केवल एक महीने तक फलों का जूस पीकर ही ठीक हो सकता है",
        },
      },
    ],
    correctOptionId: "opt_reversible",
    explanation: {
      en: "Fatty liver is very common and can be completely reversed in its early stages with sustained weight loss, a balanced diet, and routine physical exercise.",
      ta: "கொழுப்பு கல்லீரல் மிகவும் பொதுவானது; ஆரம்பக் கட்டத்தில் உடல் எடையைக் குறைத்து, சத்தான உணவு மற்றும் உடற்பயிற்சி மேற்கொள்வதன் மூலம் இதை முழுமையாக மாற்றியமைக்கலாம்.",
      hi: "फैटी लिवर एक बेहद आम समस्या है और शुरुआती चरणों में वजन घटाकर, पौष्टिक आहार और नियमित व्यायाम से इसे पूरी तरह ठीक किया जा सकता है।",
    },
  },

  {
    id: 3,
    question: {
      en: "What percentage of body weight loss is scientifically recommended to help reverse fatty liver?",
      ta: "கொழுப்பு கல்லீரலைக் கணிசமாகக் குறைக்க உடல் எடையில் எத்தனை சதவீதம் குறைப்பது பெரிதும் உதவுகிறது?",
      hi: "फैटी लिवर को ठीक करने के लिए शरीर का कितना प्रतिशत वजन कम करना फायदेमंद होता है?",
    },
    options: [
      {
        id: "opt_5_10",
        text: {
          en: "Losing 5% to 10% of body weight",
          ta: "உடல் எடையில் 5% முதல் 10% வரை குறைப்பது",
          hi: "शरीर के कुल वजन का 5% से 10% कम करना",
        },
      },
      {
        id: "opt_1_2",
        text: {
          en: "Losing only 1% to 2% of body weight",
          ta: "1% முதல் 2% வரை மட்டுமே குறைப்பது",
          hi: "केवल 1% से 2% वजन कम करना",
        },
      },
      {
        id: "opt_50",
        text: {
          en: "Losing at least 50% of body weight",
          ta: "குறைந்தது 50% உடல் எடையைக் குறைக்க வேண்டும்",
          hi: "कम से कम 50% वजन घटाना जरूरी है",
        },
      },
      {
        id: "opt_none",
        text: {
          en: "Weight loss has no effect on fatty liver",
          ta: "எடை குறைப்பு கல்லீரலில் எந்த மாற்றத்தையும் ஏற்படுத்தாது",
          hi: "वजन घटाने का लिवर पर कोई असर नहीं पड़ता",
        },
      },
    ],
    correctOptionId: "opt_5_10",
    explanation: {
      en: "Losing 5% to 10% of your body weight significantly reduces liver fat content, calms cellular inflammation, and promotes liver healing.",
      ta: "உங்கள் உடல் எடையில் 5% முதல் 10% வரை குறைப்பது கல்லீரலில் தேங்கியுள்ள கொழுப்பைக் குறைத்து, வீக்கத்தைத் தணித்து கல்லீரலை விரைவாகக் குணப்படுத்த உதவும்.",
      hi: "शरीर के कुल वजन का 5% से 10% कम करने से लिवर में जमा फैट काफी कम हो जाता है, सूजन घटती है और लिवर स्वस्थ होता है।",
    },
  },

  {
    id: 4,
    question: {
      en: "Which of the following foods and beverages are known to harm liver health?",
      ta: "கீழ்க்கண்டவற்றில் எவை கல்லீரல் ஆரோக்கியத்திற்கு நேரடி பாதிப்பை ஏற்படுத்துகின்றன?",
      hi: "इनमें से कौन से खाद्य व पेय पदार्थ लिवर के स्वास्थ्य को नुकसान पहुंचाते हैं?",
    },
    options: [
      {
        id: "opt_harmful",
        text: {
          en: "Alcohol, sugary drinks, fried and ultra-processed foods",
          ta: "மது, இனிப்பு பானங்கள், பொரித்த மற்றும் பதப்படுத்திய உணவுகள்",
          hi: "शराब, मीठे पेय पदार्थ, तली-भुनी और प्रोसेस्ड चीजें",
        },
      },
      {
        id: "opt_greens",
        text: {
          en: "Fresh green vegetables and plain water",
          ta: "பச்சை காய்கறிகள் மற்றும் நல்ல குடிநீர்",
          hi: "ताजी हरी सब्जियां और सादा पानी",
        },
      },
      {
        id: "opt_lentils",
        text: {
          en: "Boiled lentils, whole grains, and nuts",
          ta: "வேகவைத்த பயறு வகைகள், முழு தானியங்கள்",
          hi: "उबली हुई दालें, साबुत अनाज और मेवे",
        },
      },
      {
        id: "opt_steamed",
        text: {
          en: "Steamed home-cooked meals",
          ta: "வீட்டில் ஆவியில் சமைத்த உணவுகள்",
          hi: "घर पर बना सादा उबला खाना",
        },
      },
    ],
    correctOptionId: "opt_harmful",
    explanation: {
      en: "Alcohol, sugary sodas, deep-fried snacks, and highly processed foods burden liver metabolic pathways and accelerate fat buildup.",
      ta: "மது அருந்துதல், சர்க்கரை அதிகமுள்ள பானங்கள் மற்றும் அதிக எண்ணெய், பொரித்த, பதப்படுத்திய உணவுகள் கல்லீரலுக்கு அதிக அழுத்தம் தந்து சேதப்படுத்துகின்றன.",
      hi: "शराब, मीठे सोडा व कोल्ड ड्रिंक्स और ज्यादा तली-भुनी प्रोसेस्ड चीजें लिवर पर गंभीर दबाव डालकर उसमें फैट और टॉक्सिन्स जमा करती हैं।",
    },
  },

  {
    id: 5,
    question: {
      en: "What does an elevation in ALT (SGPT) and AST (SGOT) enzyme levels in a blood report indicate?",
      ta: "இரத்தப் பரிசோதனையில் ALT (SGPT) மற்றும் AST (SGOT) என்சைம்கள் அதிகரிப்பது எதைக் காட்டுகிறது?",
      hi: "ब्लड टेस्ट में ALT (SGPT) और AST (SGOT) एंजाइम का बढ़ना क्या संकेत देता है?",
    },
    options: [
      {
        id: "opt_enzymes_injured",
        text: {
          en: "Liver cells are injured, stressed, or inflamed",
          ta: "கல்லீரல் செல்கள் சேதமடைந்துள்ளன அல்லது அழற்சியில் உள்ளன",
          hi: "लिवर कोशिकाओं को चोट पहुंची है या वे सूजन/तनाव में हैं",
        },
      },
      {
        id: "opt_bones_strong",
        text: {
          en: "Bones are absorbing more calcium and growing stronger",
          ta: "எலும்புகள் அதிக கால்சியத்தைப் பெற்று உறுதியாகின்றன",
          hi: "हड्डियां ज्यादा कैल्शियम सोखकर मजबूत हो रही हैं",
        },
      },
      {
        id: "opt_heart_rate",
        text: {
          en: "The heart rate is naturally slowing down",
          ta: "இதயத் துடிப்பு இயல்பாகக் குறைகிறது",
          hi: "हार्ट रेट सामान्य से धीमी हो रही है",
        },
      },
      {
        id: "opt_no_issue",
        text: {
          en: "The digestive system is completely resting",
          ta: "செரிமான மண்டலம் முழுமையாக ஓய்வெடுக்கிறது",
          hi: "पाचन तंत्र पूरी तरह आराम की स्थिति में है",
        },
      },
    ],
    correctOptionId: "opt_enzymes_injured",
    explanation: {
      en: "ALT and AST are specialized enzymes inside liver cells. When liver cells are injured or inflamed, these enzymes spill into the bloodstream.",
      ta: "ALT மற்றும் AST ஆகியவை கல்லீரல் செல்களுக்குள் இருக்கும் முக்கிய என்சைம்கள். கல்லீரல் செல்கள் பாதிக்கப்படும்போது இவை இரத்தத்தில் கசிந்து அவற்றின் அளவு கூடுகிறது.",
      hi: "ALT और AST लिवर कोशिकाओं के अंदर पाए जाने वाले एंजाइम हैं। जब लिवर कोशिकाएं क्षतिग्रस्त या सूज जाती हैं, तो ये एंजाइम खून में रिसकर बढ़ जाते हैं।",
    },
  },

  {
    id: 6,
    question: {
      en: "Yellow eyes or skin (jaundice) is an important warning sign of which organ's problem?",
      ta: "கண்கள் அல்லது தோல் மஞ்சள் நிறமாக மாறுவது (மஞ்சள் காமாலை) எந்த உறுப்பின் பாதிப்பிற்கான முக்கிய எச்சரிக்கை அறிகுறி?",
      hi: "आंखों या त्वचा का पीला पड़ना (पीलिया / Jaundice) किस अंग की समस्या का मुख्य चेतावनी संकेत है?",
    },
    options: [
      {
        id: "opt_jaundice_liver",
        text: {
          en: "The Liver (due to buildup of bilirubin)",
          ta: "கல்லீரல் (பிலிரூபின் உடலில் அதிகரிப்பதால்)",
          hi: "लिवर (शरीर में बिलीरुबिन जमा होने के कारण)",
        },
      },
      {
        id: "opt_jaundice_ears",
        text: {
          en: "The Ears and hearing canals",
          ta: "காதுகள் மற்றும் செவிப்பாதை",
          hi: "कान और सुनने की नलिकाएं",
        },
      },
      {
        id: "opt_jaundice_skin",
        text: {
          en: "Simple sunburn from sunlight exposure",
          ta: "வெயிலில் நிறம் மாறிய சாதாரண பாதிப்பு",
          hi: "धूप से त्वचा पर होने वाली सामान्य टैनिंग",
        },
      },
      {
        id: "opt_jaundice_teeth",
        text: {
          en: "Teeth enamel discoloration",
          ta: "பற்களின் எனாமல் நிறமாற்றம்",
          hi: "दांतों के इनेमल का पीला पड़ना",
        },
      },
    ],
    correctOptionId: "opt_jaundice_liver",
    explanation: {
      en: "Yellow eyes or skin (jaundice) occurs when an inflamed or impaired liver cannot clear bilirubin from the bloodstream, serving as a key warning sign.",
      ta: "கல்லீரலில் பாதிப்பு ஏற்படும்போது அது இரத்தத்தில் உள்ள பிலிரூபினைச் சரியாக வெளியேற்ற முடியாமல் தேங்குகிறது; இதனால் கண்கள் மற்றும் தோல் மஞ்சள் நிறமாக மாறுகின்றன.",
      hi: "जब लिवर में सूजन या रुकावट के कारण बिलीरुबिन खून से साफ नहीं हो पाता, तो आंखें और त्वचा पीली पड़ जाती हैं। यह लिवर रोग का प्रमुख संकेत है।",
    },
  },

  {
    id: 7,
    question: {
      en: "How do Hepatitis B and C spread, and for which hepatitis types do safe vaccines exist?",
      ta: "ஹெபடைடிஸ் பி மற்றும் சி எவ்வாறு பரவுகின்றன, மேலும் எந்த வகைகளுக்குத் தடுப்பூசிகள் உள்ளன?",
      hi: "हेपेटाइटिस B और C कैसे फैलते हैं, और किन हेपेटाइटिस प्रकारों के लिए टीके उपलब्ध हैं?",
    },
    options: [
      {
        id: "opt_hep_blood",
        text: {
          en: "Spread through blood and unsafe needles; vaccines exist for Hepatitis A and B",
          ta: "இரத்தம் மற்றும் பாதுகாப்பற்ற ஊசிகள் மூலம் பரவும்; ஹெபடைடிஸ் ஏ மற்றும் பி-க்கு தடுப்பூசிகள் உள்ளன",
          hi: "संक्रमित खून और असुरक्षित सुइयों से फैलते हैं; हेपेटाइटिस A और B के टीके उपलब्ध हैं",
        },
      },
      {
        id: "opt_hep_air",
        text: {
          en: "Spread through air coughing; no vaccines exist for any type",
          ta: "இருமல் மூலம் காற்றில் பரவும்; எந்த வகைக்கும் தடுப்பூசி இல்லை",
          hi: "हवा में खांसने से फैलते हैं; किसी भी प्रकार का कोई टीका नहीं है",
        },
      },
      {
        id: "opt_hep_touch",
        text: {
          en: "Spread by touching dry skin; vaccines exist only for Hepatitis C",
          ta: "தொடுதல் மூலம் பரவும்; ஹெபடைடிஸ் சி-க்கு மட்டுமே தடுப்பூசி உள்ளது",
          hi: "छूने से फैलते हैं; केवल हेपेटाइटिस C का टीका मौजूद है",
        },
      },
      {
        id: "opt_hep_water",
        text: {
          en: "Spread through sunlight; no treatment is needed",
          ta: "சூரிய ஒளி மூலம் பரவும்; எந்த சிகிச்சையும் தேவையில்லை",
          hi: "धूप से फैलते हैं; किसी इलाज की आवश्यकता नहीं होती",
        },
      },
    ],
    correctOptionId: "opt_hep_blood",
    explanation: {
      en: "Hepatitis B and C spread through infected blood and unsterile needles. Highly effective vaccines exist to protect against Hepatitis A and Hepatitis B.",
      ta: "ஹெபடைடிஸ் பி மற்றும் சி பாதிக்கப்பட்ட இரத்தம் மற்றும் தூய்மையற்ற ஊசிகள் மூலம் பரவுகின்றன. ஹெபடைடிஸ் ஏ மற்றும் பி தொற்றுகளைத் தடுக்க பாதுகாப்பான தடுப்பூசிகள் உள்ளன.",
      hi: "हेपेटाइटिस B और C संक्रमित रक्त और असुरक्षित सुइयों के इस्तेमाल से फैलते हैं। हेपेटाइटिस A और B से बचाव के लिए सुरक्षित टीके उपलब्ध हैं।",
    },
  },

  {
    id: 8,
    question: {
      en: "What can happen to the liver if you take painkillers or herbal remedies without medical advice?",
      ta: "மருத்துவர் ஆலோசனையின்றி வலி நிவாரணிகள் அல்லது மூலிகை மருந்துகளை சுயமாக உட்கொள்வதால் என்ன நிகழலாம்?",
      hi: "डॉक्टर की सलाह के बिना पेनकिलर (दर्द निवारक) या देसी जड़ी-बूटियां लेने से लिवर पर क्या प्रभाव पड़ सकता है?",
    },
    options: [
      {
        id: "opt_med_damage",
        text: {
          en: "It can cause toxic liver injury and damage hepatocytes",
          ta: "கல்லீரலில் நச்சுத்தன்மை ஏற்பட்டு கல்லீரல் செல்கள் சேதமடையலாம்",
          hi: "लिवर में टॉक्सिक इंजरी (विषाक्तता) हो सकती है और कोशिकाएं खराब हो सकती हैं",
        },
      },
      {
        id: "opt_med_cleanse",
        text: {
          en: "It permanently cleanses and detoxifies the liver",
          ta: "இது கல்லீரலில் உள்ள அனைத்து நச்சுக்களையும் நிரந்தரமாக நீக்கும்",
          hi: "यह लिवर को हमेशा के लिए पूरी तरह साफ कर देती हैं",
        },
      },
      {
        id: "opt_med_oxygen",
        text: {
          en: "It increases blood flow without any liver filtering",
          ta: "கல்லீரல் வடிகட்டல் இன்றி இரத்த ஓட்டத்தை மட்டும் அதிகரிக்கும்",
          hi: "यह बिना लिवर के काम किए सीधे रक्त संचार बढ़ाती हैं",
        },
      },
      {
        id: "opt_med_none",
        text: {
          en: "Over-the-counter pills never touch the liver",
          ta: "மாத்திரைகள் எப்போதுமே கல்லீரலை சென்றடையாது",
          hi: "दवाएं कभी भी लिवर पर कोई असर नहीं डालतीं",
        },
      },
    ],
    correctOptionId: "opt_med_damage",
    explanation: {
      en: "The liver filters all ingested medicines. Taking painkillers (like paracetamol/NSAIDs) or unsupervised herbal preparations can cause serious drug-induced liver injury.",
      ta: "நாம் உட்கொள்ளும் அனைத்து மருந்துகளையும் கல்லீரலே வடிகட்டுகிறது. மருத்துவர் ஆலோசனையின்றி அளவுக்கு அதிகமாக வலி மாத்திரைகள் அல்லது மூலிகைகள் எடுப்பது நச்சு கல்லீரல் பாதிப்பை உருவாக்கும்.",
      hi: "लिवर शरीर में जाने वाली हर दवा को प्रोसेस करता है। बिना डॉक्टरी सलाह के ली गई पेनकिलर या अप्रमाणित जड़ी-बूटियां लिवर को गंभीर नुकसान (ड्रग-इंड्यूस्ड लिवर इंजरी) पहुंचा सकती हैं।",
    },
  },

  {
    id: 9,
    question: {
      en: "About how many minutes of physical exercise per week is clinically recommended to support liver health?",
      ta: "கல்லீரல் ஆரோக்கியத்தைப் பாதுகாக்க வாரத்திற்கு எத்தனை நிமிடங்கள் உடற்பயிற்சி செய்வது பரிந்துரைக்கப்படுகிறது?",
      hi: "लिवर के स्वास्थ्य को बनाए रखने के लिए प्रति सप्ताह लगभग कितने मिनट व्यायाम की सलाह दी जाती है?",
    },
    options: [
      {
        id: "opt_150_mins",
        text: {
          en: "About 150 minutes of exercise per week",
          ta: "வாரத்திற்கு சுமார் 150 நிமிடங்கள் உடற்பயிற்சி",
          hi: "प्रति सप्ताह लगभग 150 मिनट का व्यायाम",
        },
      },
      {
        id: "opt_5_mins",
        text: {
          en: "Only 5 minutes per month",
          ta: "மாதத்திற்கு 5 நிமிடங்கள் மட்டுமே",
          hi: "महीने में केवल 5 मिनट",
        },
      },
      {
        id: "opt_40_hours",
        text: {
          en: "At least 40 hours per week",
          ta: "வாரத்திற்கு குறைந்தது 40 மணி நேரம்",
          hi: "हफ्ते में कम से कम 40 घंटे",
        },
      },
      {
        id: "opt_no_exercise",
        text: {
          en: "Zero minutes (exercise does not affect liver)",
          ta: "0 நிமிடங்கள் (உடற்பயிற்சி கல்லீரலுக்கு உதவாது)",
          hi: "शून्य मिनट (व्यायाम से लिवर पर कोई प्रभाव नहीं पड़ता)",
        },
      },
    ],
    correctOptionId: "opt_150_mins",
    explanation: {
      en: "Engaging in about 150 minutes of moderate physical exercise per week (like brisk walking or cycling) mobilizes intrahepatic fat and strengthens metabolic health.",
      ta: "வாரத்திற்கு சுமார் 150 நிமிடங்கள் வேக நடைப்பயிற்சி அல்லது மிதமான உடற்பயிற்சி செய்வது கல்லீரலில் உள்ள தேவையற்ற கொழுப்பைக் கரைக்கப் பெரிதும் உதவுகிறது.",
      hi: "हफ्ते में लगभग 150 मिनट मध्यम व्यायाम (जैसे तेज चाल या साइकिल चलाना) करने से लिवर का फैट घटता है और संपूर्ण मेटाबॉलिज्म मजबूत होता है।",
    },
  },

  {
    id: 10,
    question: {
      en: "The liver can regenerate, but what can long-term damage cause, and what conditions increase the risk of fatty liver?",
      ta: "கல்லீரல் தன்னைத்தானே புதுப்பித்துக் கொள்ளும் தன்மையுடையது; ஆனால் நீண்டகால பாதிப்பால் என்ன நிகழும், எவை கொழுப்பு கல்லீரல் அபாயத்தை அதிகரிக்கின்றன?",
      hi: "लिवर में पुनर्जीवित (regenerate) होने की क्षमता है, लेकिन लंबे समय तक नुकसान से क्या हो सकता है और कौन से कारक फैटी लिवर का खतरा बढ़ाते हैं?",
    },
    options: [
      {
        id: "opt_fibrosis_diabetes",
        text: {
          en: "Long-term damage causes scarring (fibrosis); diabetes and obesity increase fatty liver risk",
          ta: "நீண்டகால பாதிப்பால் வடுக்கள் (ஃபைப்ரோஸிஸ்) ஏற்படும்; சர்க்கரை நோய் மற்றும் உடல் பருமன் இந்த அபாயத்தை அதிகரிக்கும்",
          hi: "लंबे समय तक नुकसान से घाव/कड़ापन (फाइब्रोसिस) हो सकता है; डायबिटीज और मोटापा फैटी लिवर का खतरा बढ़ाते हैं",
        },
      },
      {
        id: "opt_bones",
        text: {
          en: "The liver turns into solid bone tissue over time",
          ta: "கல்லீரல் காலப்போக்கில் திடமான எலும்பாக மாறிவிடும்",
          hi: "समय के साथ लिवर कठोर हड्डी में बदल जाता है",
        },
      },
      {
        id: "opt_immune",
        text: {
          en: "The liver is immune to all forms of scarring or fibrosis",
          ta: "கல்லீரலில் எந்தவித வடுக்களும் வராமல் எப்போதும் பாதுகாப்பாக இருக்கும்",
          hi: "लिवर में कभी कोई फाइब्रोसिस या घाव नहीं हो सकता",
        },
      },
      {
        id: "opt_diabetes_cure",
        text: {
          en: "Diabetes and obesity automatically protect the liver",
          ta: "சர்க்கரை நோயும் பருமனும் கல்லீரலைத் தானாகப் பாதுகாக்கும்",
          hi: "डायबिटीज और मोटापा लिवर को सभी खतरों से बचाते हैं",
        },
      },
    ],
    correctOptionId: "opt_fibrosis_diabetes",
    explanation: {
      en: "While the liver has an extraordinary capacity to regenerate, sustained injury leads to irreversible scarring (fibrosis). Diabetes and obesity are major risk factors accelerating this process.",
      ta: "கல்லீரலுக்கு தன்னைத்தானே புதுப்பித்துக் கொள்ளும் அரிய ஆற்றல் உண்டு; ஆயினும் தொடர் காயங்களால் தழும்புகள் (ஃபைப்ரோஸிஸ்) உருவாகின்றன. நீரிழிவு மற்றும் உடல் பருமன் இந்நிலையை விரைவுபடுத்துகின்றன.",
      hi: "लिवर में खुद को ठीक करने की अद्भुत क्षमता है, लेकिन लंबे समय तक नुकसान से फाइब्रोसिस (कड़ापन) हो जाता है। डायबिटीज और मोटापा इस खतरे को बहुत तेजी से बढ़ाते हैं।",
    },
  },
];
