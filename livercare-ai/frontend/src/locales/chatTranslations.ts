export type ChatLanguage = "en" | "ta" | "hi";

export interface ChatTranslations {
  title: string;
  subtitle: string;
  badge: string;
  langSelectLabel: string;
  
  clinicalContextActive: string;
  evidenceGrounded: string;
  
  clearChat: string;
  clearConfirm: string;
  viewHealthScores: string;
  
  emptyTitle: string;
  emptyDesc: string;
  suggestedQuestions: string;
  suggestedQuestionsList: string[];
  
  you: string;
  assistant: string;
  typingIndicator: string;
  sourcesLabel: string;
  clinicalEvidence: string;
  suggestedFollowup: string;
  
  inputPlaceholder: string;
  send: string;
  thinking: string;
  
  errorFetch: string;
  errorRateLimit: string;
  errorClear: string;
  
  medicalNotice: string;
  disclaimerText: string;
}

export const chatTranslations: Record<ChatLanguage, ChatTranslations> = {
  en: {
    title: "Generative AI Health Assistant",
    subtitle: "Evidence-based hepatology decision support grounded in clinical guidelines and your personal biomarkers.",
    badge: "Clinical RAG Assistant",
    langSelectLabel: "Choose Language / மொழி / भाषा:",

    clinicalContextActive: "Clinical Context Active:",
    evidenceGrounded: "Evidence-Grounded RAG",

    clearChat: "🗑️ Clear Chat",
    clearConfirm: "Are you sure you want to clear your conversation messages?",
    viewHealthScores: "🫁 View Health Scores",

    emptyTitle: "Ask anything about your liver wellness & guidelines",
    emptyDesc: "Every response is strictly retrieved from validated hepatology clinical practice guidelines (AASLD, EASL, ACG) and tailored to your health profile.",
    suggestedQuestions: "Suggested Clinical Questions to Start:",
    suggestedQuestionsList: [
      "How can early fatty liver be reversed?",
      "What do ALT and AST enzyme levels mean?",
      "What diet and exercise best protect the liver?",
      "What are the common warning signs of liver issues?",
    ],

    you: "👤 You",
    assistant: "🤖 LiverCare Clinical AI",
    typingIndicator: "Searching guidelines & formulating response...",
    sourcesLabel: "Sources:",
    clinicalEvidence: "📚 Clinical Guidelines & Evidence:",
    suggestedFollowup: "Suggested Follow-Up:",

    inputPlaceholder: "Ask about fatty liver, ALT/AST, diet, coffee, exercise, jaundice...",
    send: "Send →",
    thinking: "Thinking...",

    errorFetch: "Could not retrieve response from AI Health Assistant. Please try again.",
    errorRateLimit: "Rate limit reached (max 10 questions per minute). Please wait a moment before sending another question.",
    errorClear: "Failed to clear chat.",

    medicalNotice: "Medical Notice:",
    disclaimerText: "This is general information, not medical advice. Please consult a doctor.",
  },

  ta: {
    title: "உருவாக்க AI நல உதவியாளர்",
    subtitle: "சர்வதேச கல்லீரல் மருத்துவ வழிகாட்டுதல்கள் மற்றும் உங்கள் நல அளவீடுகள் அடிப்படையிலான மருத்துவ AI வழிகாட்டி.",
    badge: "மருத்துவ RAG உதவியாளர்",
    langSelectLabel: "மொழியைத் தேர்ந்தெடுக்கவும்:",

    clinicalContextActive: "மருத்துவப் பின்னணி இணைக்கப்பட்டுள்ளது:",
    evidenceGrounded: "மருத்துவ ஆதார அடிப்படையிலானது",

    clearChat: "🗑️ உரையாடலை அழி",
    clearConfirm: "தற்போதைய உரையாடல் செய்திகளை அழிக்க விரும்புகிறீர்களா?",
    viewHealthScores: "🫁 நல மதிப்பீடுகளைக் காண்க",

    emptyTitle: "கல்லீரல் ஆரோக்கியம் பற்றி எதையும் கேளுங்கள்",
    emptyDesc: "ஒவ்வொரு பதிலும் உலகளாவிய கல்லீரல் மருத்துவ வழிகாட்டுதல்களின் (AASLD, EASL, ACG) அடிப்படையில் துல்லியமாகத் தொகுத்து வழங்கப்படும்.",
    suggestedQuestions: "தொடங்குவதற்கான 4 முக்கிய வினாக்கள்:",
    suggestedQuestionsList: [
      "ஆரம்ப கொழுப்பு கல்லீரலை எவ்வாறு சரிசெய்யலாம்?",
      "ALT மற்றும் AST என்சைம்கள் எதைக் குறிக்கின்றன?",
      "கல்லீரலைப் பாதுகாக்க எந்த உணவு மற்றும் உடற்பயிற்சி சிறந்தது?",
      "கல்லீரல் பாதிப்பின் முக்கிய எச்சரிக்கை அறிகுறிகள் யாவை?",
    ],

    you: "👤 நீங்கள்",
    assistant: "🤖 LiverCare மருத்துவ AI",
    typingIndicator: "வழிகாட்டுதல்களைத் தேடி பதிலை உருவாக்குகிறது...",
    sourcesLabel: "ஆதாரங்கள்:",
    clinicalEvidence: "📚 மருத்துவ வழிகாட்டுதல் ஆதாரங்கள்:",
    suggestedFollowup: "தொடர்புடைய கூடுதல் வினாக்கள்:",

    inputPlaceholder: "கொழுப்பு கல்லீரல், ALT/AST, உணவு, காபி, உடற்பயிற்சி பற்றிக் கேளுங்கள்...",
    send: "அனுப்பு →",
    thinking: "சிந்திக்கிறது...",

    errorFetch: "AI நல உதவியாளரிடமிருந்து பதில் பெற முடியவில்லை. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.",
    errorRateLimit: "அனுமதி வரம்பு முடிந்தது (நிமிடத்திற்கு அதிகபட்சம் 10 கேள்விகள்). சிறிது நேரம் காத்திருந்து மீண்டும் கேளுங்கள்.",
    errorClear: "உரையாடலை அழிக்க முடியவில்லை.",

    medicalNotice: "மருத்துவ அறிவிப்பு:",
    disclaimerText: "இது பொதுவான தகவல் மட்டுமே, மருத்துவ ஆலோசனை அல்ல. தயவுசெய்து மருத்துவரை அணுகவும்.",
  },

  hi: {
    title: "जेनरेटिव एआई हेल्थ असिस्टेंट",
    subtitle: "प्रमाणित हेपेटोलॉजी दिशानिर्देशों और आपके व्यक्तिगत बायोमार्कर पर आधारित क्लिनिकल एआई चैटबॉट।",
    badge: "क्लिनिकल RAG असिस्टेंट",
    langSelectLabel: "भाषा चुनें:",

    clinicalContextActive: "क्लिनिकल संदर्भ सक्रिय है:",
    evidenceGrounded: "प्रमाण-आधारित RAG",

    clearChat: "🗑️ चैट साफ करें",
    clearConfirm: "क्या आप वाकई अपनी वर्तमान बातचीत को हटाना चाहते हैं?",
    viewHealthScores: "🫁 हेल्थ स्कोर देखें",

    emptyTitle: "लिवर स्वास्थ्य और दिशानिर्देशों के बारे में कुछ भी पूछें",
    emptyDesc: "प्रत्येक उत्तर अंतरराष्ट्रीय लिवर स्वास्थ्य गाइडलाइंस (AASLD, EASL, ACG) के आधार पर सुरक्षित रूप से तैयार किया जाता है।",
    suggestedQuestions: "शुरुआत के लिए 4 प्रमुख सुझाव प्रश्न:",
    suggestedQuestionsList: [
      "शुरुआती फैटी लिवर को कैसे ठीक किया जा सकता है?",
      "ALT और AST एंजाइम स्तर का क्या मतलब होता है?",
      "लिवर की सुरक्षा के लिए कौन सा आहार और व्यायाम सबसे अच्छा है?",
      "लिवर की बीमारी के मुख्य चेतावनी लक्षण क्या हैं?",
    ],

    you: "👤 आप",
    assistant: "🤖 LiverCare क्लिनिकल एआई",
    typingIndicator: "गाइडलाइंस की खोज और उत्तर तैयार किया जा रहा है...",
    sourcesLabel: "स्रोत:",
    clinicalEvidence: "📚 चिकित्सीय दिशानिर्देश व स्रोत:",
    suggestedFollowup: "सुझाए गए संबंधित प्रश्न:",

    inputPlaceholder: "फैटी लिवर, ALT/AST, आहार, कॉफी, व्यायाम, पीलिया के बारे में पूछें...",
    send: "भेजें →",
    thinking: "सोच रहा है...",

    errorFetch: "एआई हेल्थ असिस्टेंट से उत्तर प्राप्त नहीं हो सका। कृपया पुनः प्रयास करें।",
    errorRateLimit: "सीमा समाप्त (प्रति मिनट अधिकतम 10 प्रश्न)। कृपया अगला प्रश्न पूछने से पहले थोड़ा इंतजार करें।",
    errorClear: "चैट साफ करने में विफल।",

    medicalNotice: "चिकित्सीय सूचना:",
    disclaimerText: "यह केवल सामान्य जानकारी है, कोई चिकित्सीय सलाह नहीं। कृपया डॉक्टर से सलाह लें।",
  },
};
