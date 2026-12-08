"""
Workout Planner & Daily Routine Generator.

Features:
1. Rule-based weekly workout plan generator customized for Gym or Home-only with safety overrides.
2. Chronological Daily Routine generator merging Wake, Hydration, Meals, Medications, Workouts, and Sleep.
"""

import logging

from typing import Optional

logger = logging.getLogger(__name__)

EXERCISE_METADATA_DATABASE = {
    "Box Breathing (4-4-4-4)": {
        "image_url": "/images/workouts/box_breathing.jpg",
        "spoken_explanation": {
            "en": "Sit comfortably with your back straight. Inhale through your nose for 4 counts, hold your breath for 4 counts, exhale gently through your mouth for 4 counts, and hold empty for 4 counts. Practice this for 5 minutes. This slow rhythmic breathing calms your nervous system and lowers stress hormones like cortisol, which helps reduce liver inflammation and promotes cell repair.",
            "ta": "முதுகை நேராக வைத்து அமைதியாக உட்காருங்கள். 4 நொடிகள் மூச்சை உள்ளே இழுங்கள், 4 நொடிகள் பிடித்து வையுங்கள், 4 நொடிகள் மெதுவாக வெளியே விடுங்கள், மீண்டும் 4 நொடிகள் நிறுத்துங்கள். இதை 5 நிமிடங்கள் செய்யுங்கள். இது மன அழுத்தத்தைக் குறைத்து கார்டிசோல் அளவை சமநிலைப்படுத்துகிறது, இதனால் கல்லீரல் அழற்சி குறைந்து செல்கள் புத்துயிர் பெறுகின்றன.",
            "hi": "पीठ सीधी करके आराम से बैठें। 4 सेकंड तक नाक से गहरी सांस लें, 4 सेकंड सांस रोकें, 4 सेकंड में मुंह से धीरे-धीरे सांस छोड़ें और 4 सेकंड खाली रुकें। इसे 5 मिनट तक करें। यह शांत श्वास प्रणाली तनाव हार्मोन कोर्टिसोल को कम करती है, जिससे लिवर की सूजन घटती है और कोशिकाएं तेजी से ठीक होती हैं।",
        },
        "instructions": {
            "en": "Inhale 4s, hold 4s, exhale 4s, hold 4s. Repeat calmly for 5 minutes.",
            "ta": "4 நொடிகள் மூச்சிழுக்கவும், 4 நொடிகள் நிறுத்தவும், 4 நொடிகள் வெளியிடவும், 4 நொடிகள் காத்திருக்கவும். 5 நிமிடங்கள் தொடரவும்.",
            "hi": "4 सेकंड सांस लें, 4 सेकंड रोकें, 4 सेकंड छोड़ें, 4 सेकंड रुकें। 5 मिनट तक दोहराएं।",
        },
        "why_included": {
            "en": "Regulates autonomic nervous system and dampens hepatic inflammatory stress.",
            "ta": "நரம்பு மண்டலத்தை அமைதிப்படுத்தி கல்லீரல் அழற்சி அழுத்தத்தைக் குறைக்கிறது.",
            "hi": "तंत्रिका तंत्र को शांत कर लिवर की सूजन और तनाव को घटाता है।",
        },
    },
    "Gentle Walking": {
        "image_url": "/images/workouts/gentle_walking.jpg",
        "spoken_explanation": {
            "en": "Take a steady, relaxed stroll outdoors or on a flat pathway for 10 minutes at an easy conversational pace. Do not rush. Gentle walking improves blood flow through your portal vein, encourages natural fat clearance from liver tissue, and aids post-meal glucose absorption without joint stress.",
            "ta": "10 நிமிடங்களுக்கு சமமான பாதையில் அல்லது திறந்த வெளியில் நிதானமாக நடைப்பயிற்சி செய்யுங்கள். வேகம் தேவையில்லை. இந்த மெதுவான நடை கல்லீரலுக்கு இரத்த ஓட்டத்தை அதிகரித்து, கல்லீரலில் உள்ள கொழுப்பை மெதுவாகக் கரைக்கவும் மூட்டுகளுக்கு அழுத்தம் இல்லாமல் சர்க்கரை அளவை சீராக்கவும் உதவுகிறது.",
            "hi": "10 मिनट के लिए खुली हवा या समतल जगह पर आराम से टहलें। तेज भागने की जरूरत नहीं है। यह हल्का चलना लिवर में रक्त प्रवाह बढ़ाता है, जमा चर्बी को धीरे-धीरे घटाता है और जोड़ों पर बिना दबाव डाले ब्लड शुगर नियंत्रित करता है।",
        },
        "instructions": {
            "en": "Walk at an easy, comfortable pace for 10 minutes. Swing arms gently.",
            "ta": "10 நிமிடங்களுக்கு எளிய வேகத்தில் நிதானமாக நடக்கவும்.",
            "hi": "10 मिनट तक सामान्य गति से आरामदायक तरीके से टहलें।",
        },
        "why_included": {
            "en": "Stimulates portal circulation and mobilizes hepatic triglycerides safely.",
            "ta": "கல்லீரல் இரத்த ஓட்டத்தை தூண்டி கொழுப்பை பாதுகாப்பாக வெளியேற்றுகிறது.",
            "hi": "लिवर में रक्त संचार बढ़ाता है और ट्राइग्लिसराइड्स को सुरक्षित रूप से कम करता है।",
        },
    },
    "Hamstring & Spinal Twist Stretch": {
        "image_url": "/images/workouts/hamstring_spinal_stretch.jpg",
        "spoken_explanation": {
            "en": "Sit on a yoga mat or firm bed with one leg straight and fold forward to stretch the back of your leg for 30 seconds. Then gently twist your torso to look over your shoulder and hold for 20 seconds. Repeat on both sides for 5 minutes. This releases lower back tension and stimulates abdominal organs, helping optimize hepatic circulation.",
            "ta": "தரையில் அமர்ந்து ஒரு காலை நீட்டி முன்னால் குனிந்து பின்னங்கால் தசையை 30 நொடிகள் நீட்டவும். பின் உடலை மெதுவாகப் பக்கவாட்டில் திருப்பி தோள்பட்டை வழியே பார்க்கவும். இரு பக்கங்களிலும் 5 நிமிடங்கள் செய்யவும். இது முதுகு இறுக்கத்தை நீக்கி வயிற்று உறுப்புகளுக்கு இரத்த ஓட்டத்தை அதிகரிக்கிறது.",
            "hi": "चटाई पर बैठकर एक पैर सीधा फैलाएं और आगे झुककर 30 सेकंड तक खिंचाव महसूस करें। फिर हल्के से कमर मोड़कर कंधे की तरफ देखें। दोनों तरफ 5 मिनट तक दोहराएं। यह पीठ का तनाव कम करता है और पेट के अंगों में रक्त संचार सुधारता है।",
        },
        "instructions": {
            "en": "Hold hamstring reach 30s each side, followed by gentle torso twist 20s each side.",
            "ta": "ஒவ்வொரு பக்கமும் 30 நொடிகள் தொடை நீட்டல் மற்றும் 20 நொடிகள் உடல் திருப்பம்.",
            "hi": "प्रत्येक तरफ 30 सेकंड पैर का खिंचाव और 20 सेकंड कमर का मोड़ करें।",
        },
        "why_included": {
            "en": "Improves spinal mobility and reduces myofascial tension around abdominal viscera.",
            "ta": "முதுகுத்தண்டு வளைவுத்தன்மையை மேம்படுத்தி உள் உறுப்புகளின் அழுத்தத்தைக் குறைக்கிறது.",
            "hi": "रीढ़ की हड्डी को लचीला बनाकर आंतरिक अंगों का तनाव कम करता है।",
        },
    },
    "Arm Circles & Hip Openers": {
        "image_url": "/images/workouts/arm_circles_hip_openers.jpg",
        "spoken_explanation": {
            "en": "Stand tall with feet hip-width apart. Extend your arms and make 10 slow forward circles, then 10 backward circles. Next, place hands on hips and gently rotate your pelvis in smooth circles for 5 minutes total. This warms up your synovial joint fluid, increases core body temperature, and prepares your cardiovascular system safely.",
            "ta": "கால்களை அகற்றி நேராக நில்லுங்கள். கைகளை விரித்து 10 முறை முன்னோக்கியும் 10 முறை பின்னோக்கியும் வட்டமாகச் சுழற்றுங்கள். பின் இடுப்பில் கை வைத்து மெதுவாக இடுப்பை வட்டமாகச் சுழற்றுங்கள். மொத்தம் 5 நிமிடங்கள் செய்யுங்கள். இது மூட்டுகளுக்கு உயவு தந்து உடற்பயிற்சிக்கு உடலை பாதுகாப்பாக தயார்படுத்துகிறது.",
            "hi": "पैरों के बीच दूरी रखकर सीधे खड़े हों। हाथों को फैलाकर 10 बार आगे और 10 बार पीछे गोल घुमाएं। फिर कमर पर हाथ रखकर हल्के गोल चक्कर में घुमाएं। कुल 5 मिनट तक करें। यह जोड़ों को सक्रिय करता है और शरीर को सुरक्षित वर्कआउट के लिए तैयार करता है।",
        },
        "instructions": {
            "en": "10 slow arm circles forward and backward, followed by gentle hip rotations for 5 mins.",
            "ta": "முன்னும் பின்னும் 10 கை சுழற்சிகள், பின்னர் 5 நிமிட மெதுவான இடுப்பு சுழற்சிகள்.",
            "hi": "10 बार हाथ आगे-पीछे घुमाएं और 5 मिनट तक कमर की गति करें।",
        },
        "why_included": {
            "en": "Lubricates major joints and safely elevates core temperature.",
            "ta": "முக்கிய மூட்டுகளுக்கு வளைவுத்தன்மை தந்து இரத்த ஓட்டத்தை அதிகரிக்கிறது.",
            "hi": "जोड़ों को चिकनाहट देता है और शरीर का तापमान सुरक्षित रूप से बढ़ाता है।",
        },
    },
    "Brisk Walking / Step-ups": {
        "image_url": "/images/workouts/brisk_walking_stepups.jpg",
        "spoken_explanation": {
            "en": "Walk at an energetic, brisk pace where you can still talk but feel slightly warm, or step up and down a low aerobic step for 15 to 20 minutes. Keep your posture upright and swing your arms rhythmically. This sustained aerobic activity prompts your working muscles to burn circulating fatty acids, reducing steatosis in the liver.",
            "ta": "பேசக்கூடிய ஆனால் லேசான வியர்வை வரும் வேகத்தில் 15 முதல் 20 நிமிடங்கள் விறுவிறுப்பாக நடக்கவும் அல்லது படிக்கட்டில் ஏறி இறங்கவும். உடலை நேராக வைத்து கைகளை வீசி நடக்கவும். இந்த ஏரோபிக் பயிற்சி தசைகள் கொழுப்பை எரிக்கத் தூண்டி, கல்லீரலில் உள்ள கொழுப்புப் படிவைக் குறைக்க உதவுகிறது.",
            "hi": "15 से 20 मिनट तक तेज गति से चलें या किसी नीची सीढ़ी पर चढ़ें-उतरें। पीठ सीधी रखें और हाथों को हिलाएं। यह मध्यम एरोबिक गतिविधि मांसपेशियों में जमा वसा को जलाती है और फैटी लिवर को तेजी से कम करती है।",
        },
        "instructions": {
            "en": "Maintain a purposeful brisk pace for 15-20 mins. Breathe steadily.",
            "ta": "15-20 நிமிடங்களுக்கு விறுவிறுப்பான வேகத்தில் சீராக மூச்சுவிட்டு நடக்கவும்.",
            "hi": "15-20 मिनट तक तेज गति से कदम ताल बनाए रखें।",
        },
        "why_included": {
            "en": "Drives systemic fat oxidation and lowers intrahepatic lipid accumulation.",
            "ta": "உடலின் கொழுப்பை எரித்து கல்லீரலில் கொழுப்பு சேர்வதைத் தடுக்கிறது.",
            "hi": "शरीर की अतिरिक्त चर्बी जलाकर लिवर में वसा का संचय रोकता है।",
        },
    },
    "Assisted Chair Squats": {
        "image_url": "/images/workouts/assisted_chair_squats.jpg",
        "spoken_explanation": {
            "en": "Stand directly in front of a sturdy chair with feet shoulder-width apart. Push your hips back and lower down until your thighs touch the chair seat, then press through your heels to stand back up. Perform 3 sets of 12 reps with 45 seconds rest. This safely strengthens your thigh and glute muscles, which act as a prime storage sponge for glucose, preventing fatty liver progression.",
            "ta": "உறுதியான நாற்காலியின் முன் நில்லுங்கள். இடுப்பைப் பின்னோக்கி நகர்த்தி மெதுவாக நாற்காலியில் அமர்வது போல் அமர்ந்து மீண்டும் நேராக எழவும். 12 முறை வீதம் 3 சுற்றுகள் செய்யுங்கள். இது தொடை தசைகளை வலுப்படுத்தி இரத்தத்தில் உள்ள சர்க்கரையை உறிஞ்ச உதவுகிறது, இதனால் கல்லீரலில் கொழுப்பு படிவது தடுக்கப்படுகிறது.",
            "hi": "मजबूत कुर्सी के आगे खड़े हों। कूल्हों को पीछे धकेलते हुए धीरे-धीरे कुर्सी को छूने तक बैठें और एड़ियों पर जोर देकर खड़े हों। 12 बार के 3 सेट करें। यह पैरों की बड़ी मांसपेशियों को मजबूत करता है, जो अतिरिक्त शुगर को सोखकर फैटी लिवर से बचाती हैं।",
        },
        "instructions": {
            "en": "Stand in front of a chair, sit back to tap the seat, stand up. 3 sets x 12 reps.",
            "ta": "நாற்காலியில் தொட்டு அமர்ந்து எழவும். 3 சுற்றுகள் x 12 முறை.",
            "hi": "कुर्सी पर हल्का बैठकर वापस खड़े हों। 3 सेट x 12 बार।",
        },
        "why_included": {
            "en": "Low-impact leg hypertrophy provides a massive metabolic sink for excess glucose.",
            "ta": "மூட்டுகளைப் பாதுகாத்து தொடை தசைகளை வலுவாக்கி சர்க்கரை பயன்பாட்டை கூட்டுகிறது.",
            "hi": "घुटनों पर बिना जोर डाले पैरों को मजबूत कर ग्लूकोज नियंत्रण सुधारता है।",
        },
    },
    "Bodyweight Squats": {
        "image_url": "/images/workouts/bodyweight_squats.jpg",
        "spoken_explanation": {
            "en": "Stand with feet shoulder-width apart and toes pointing slightly outward. Lower your hips down and back as if sitting into an imaginary chair until thighs are parallel to the ground, keeping your chest proud. Press through your feet to return to standing. Complete 3 sets of 12 reps. Building leg strength improves insulin sensitivity and prevents hepatic insulin resistance.",
            "ta": "தோள்பட்டை அகலத்தில் கால்களை வைத்து நிற்கவும். மார்பை நிமிர்த்தி நாற்காலியில் அமர்வது போல முழங்கால்களை மடித்து இறங்கி மீண்டும் மேலே வரவும். 12 முறை வீதம் 3 சுற்றுகள் செய்யுங்கள். இது இன்சுலின் உணர்திறனை அதிகரித்து, கல்லீரலில் இன்சுலின் எதிர்ப்பைக் குறைக்க உதவுகிறது.",
            "hi": "कंधों की चौड़ाई पर पैर रखकर खड़े हों। सीना सीधा रखकर बैठने की मुद्रा में नीचे जाएं और वापस ऊपर उठें। 12 बार के 3 सेट करें। पैरों की मांसपेशियों का यह व्यायाम इंसुलिन संवेदनशीलता सुधारता है और लिवर को स्वस्थ रखता है।",
        },
        "instructions": {
            "en": "Squat with chest high to parallel depth, press up through midfoot. 3 sets x 12 reps.",
            "ta": "மார்பை நிமிர்த்தி உட்கார்ந்து எழவும். 3 சுற்றுகள் x 12 முறை.",
            "hi": "सीना सीधा रखकर नीचे झुकें और ऊपर आएं। 3 सेट x 12 बार।",
        },
        "why_included": {
            "en": "Stimulates GLUT4 translocation and combats hepatic insulin resistance.",
            "ta": "தசைகளில் இன்சுலின் ஏற்புத்தன்மையை உயர்த்தி கல்லீரல் பாதுகாப்பை உறுதி செய்கிறது.",
            "hi": "इंसुलिन संवेदनशीलता को बढ़ाकर लिवर में फैट जमाव को कम करता है।",
        },
    },
    "Standing Calf Stretch": {
        "image_url": "/images/workouts/standing_calf_stretch.jpg",
        "spoken_explanation": {
            "en": "Place your hands against a wall at shoulder height. Step one leg back, keeping the heel pressed firmly flat to the floor and the rear leg straight. Lean forward gently until you feel a pleasant stretch in your calf muscle. Hold for 30 seconds, then switch legs. Spend 5 minutes total. This promotes healthy lower limb circulation and aids systemic venous return.",
            "ta": "சுவரில் இரு கைகளையும் வைக்கவும். ஒரு காலை பின்னோக்கி வைத்து குதிகால் தரையில் படும்படி நேராக வைக்கவும். கணுக்கால் தசையில் நல்ல நீட்சி ஏற்படும் வரை மெதுவாக முன்னோக்கி சாயவும். 30 நொடிகள் பிடித்து மாற்றி செய்யவும். மொத்தம் 5 நிமிடங்கள். இது கீழ் மூட்டுகளில் இரத்த தேக்கத்தை நீக்கி இதயத்திற்கு இரத்த ஓட்டத்தை சீராக்குகிறது.",
            "hi": "दीवार पर दोनों हाथ रखें। एक पैर पीछे ले जाकर एड़ी को फर्श पर टिकाएं। पिंडली में खिंचाव महसूस होने तक आगे झुकें। 30 सेकंड रोकें और फिर दूसरा पैर करें। कुल 5 मिनट करें। यह पैरों में रक्त संचार सुधारता है और थकावट दूर करता है।",
        },
        "instructions": {
            "en": "Press back heel to floor against wall. Hold 30s each leg. Repeat for 5 mins.",
            "ta": "சுவரில் கை வைத்து குதிகாலை தரையில் அழுத்தவும். ஒவ்வொரு காலுக்கும் 30 நொடிகள்.",
            "hi": "दीवार के सहारे एड़ी फर्श पर रखें। प्रत्येक पैर को 30 सेकंड तक खींचे।",
        },
        "why_included": {
            "en": "Enhances venous return and decompresses lower extremity vascular tension.",
            "ta": "கால் நாளங்களில் இரத்த ஓட்டத்தை அதிகரித்து நரம்பு அழுத்தத்தை தணிக்கிறது.",
            "hi": "पैरों की नसों में रक्त प्रवाह तेज करता है और तनाव घटाता है।",
        },
    },
    "Incline Treadmill Walk": {
        "image_url": "/images/workouts/incline_treadmill_walk.jpg",
        "spoken_explanation": {
            "en": "Step onto the treadmill, set a gentle incline between 2 to 4 percent, and walk at a comfortable pace around 3 to 4 miles per hour for 10 minutes. Stand tall without gripping the handrails tightly. The light incline raises your heart rate into the fat-burning zone without harsh impact on your knees, helping clear liver lipids.",
            "ta": "டிரெட்மில்லில் 2 முதல் 4 சதவீத சரிவை அமைத்து, மணிக்கு 4 கி.மீ வேகத்தில் 10 நிமிடங்கள் நடக்கவும். கைப்பிடிகளை இறுக்கமாகப் பிடிக்காமல் இயல்பாக நடக்கவும். இந்த லேசான சாய்வு முழங்கால்களைப் பாதிப்படையாமல் இதயத் துடிப்பை சீராக்கி கல்லீரல் கொழுப்பை எரிக்க உதவுகிறது.",
            "hi": "ट्रेडमिल पर 2 से 4 प्रतिशत की हल्की ढलान सेट करें और 10 मिनट तक सामान्य गति से चलें। हैंडरेल को ज्यादा कसकर न पकड़ें। यह हल्की ढलान घुटनों पर जोर डाले बिना फैट बर्निंग बढ़ाती है और लिवर की चर्बी पिघलाती है।",
        },
        "instructions": {
            "en": "Set treadmill to 2-4% incline, walk at moderate pace for 10 mins. Keep shoulders relaxed.",
            "ta": "2-4% சாய்வில் 10 நிமிடங்கள் மிதமான வேகத்தில் நடக்கவும்.",
            "hi": "2-4% ढलान पर 10 मिनट तक मध्यम गति से चलें।",
        },
        "why_included": {
            "en": "Zone-2 cardio intensity maximizes beta-oxidation of visceral and hepatic lipids.",
            "ta": "முட்டுகளுக்கு சுமையின்றி கல்லீரல் உள் கொழுப்பை எரிக்க உதவுகிறது.",
            "hi": "बिना झटके के सुरक्षित रूप से लिवर की अंदरूनी चर्बी को बर्न करता है।",
        },
    },
    "Seated Cable Lat Pulldown": {
        "image_url": "/images/workouts/seated_lat_pulldown.jpg",
        "spoken_explanation": {
            "en": "Sit at the lat pulldown station with thighs secured under the pads. Grasp the wide bar, draw your shoulder blades back and down, and pull the bar smoothly toward your upper chest. Pause for one second, then slowly let the bar return overhead. Complete 3 sets of 10 reps. Strengthening your back muscles supports posture, enhances ribcage expansion, and balances metabolism.",
            "ta": "இயந்திரத்தில் அமர்ந்து தொடைகளை கம்பியின் கீழ் பொருத்தவும். பட்டையை அகலமாகப் பிடித்து தோள்களை பின்னோக்கி இழுத்து நெஞ்சை நோக்கி கொண்டு வாருங்கள். ஒரு நொடி நிறுத்தி மெதுவாக மேலே விடவும். 10 முறை வீதம் 3 சுற்றுகள் செய்யவும். இது முதுகு தசைகளை வலுப்படுத்தி நல்ல உடல் தோரணையைத் தந்து வளர்சிதை மாற்றத்தை மேம்படுத்துகிறது.",
            "hi": "मशीन पर बैठकर बार को दोनों हाथों से पकड़ें। कंधों को पीछे खींचते हुए बार को सीने के ऊपरी हिस्से तक नीचे लाएं और धीरे-धीरे वापस ऊपर जाने दें। 10 बार के 3 सेट करें। यह पीठ की मांसपेशियों को मजबूत कर शरीर का संतुलन और मेटाबॉलिज्म सुधारता है।",
        },
        "instructions": {
            "en": "Pull bar to upper chest, retracting shoulder blades. 3 sets x 10 reps with controlled tempo.",
            "ta": "பட்டையை நெஞ்சுக்கு இழுத்து தோள்களை சுருக்கவும். 3 சுற்றுகள் x 10 முறை.",
            "hi": "बार को सीने तक खींचे और धीरे-धीरे छोड़ें। 3 सेट x 10 बार।",
        },
        "why_included": {
            "en": "Builds upper posterior chain musculature to increase resting metabolic rate.",
            "ta": "முதுகுத் தசைகளை வலுப்படுத்தி அன்றாட ஆற்றல் எரிப்பை அதிகரிக்கிறது.",
            "hi": "पीठ को मजबूत बनाकर शरीर की कैलोरी बर्न करने की क्षमता बढ़ाता है।",
        },
    },
    "Dumbbell Goblet Squat": {
        "image_url": "/images/workouts/dumbbell_goblet_squat.jpg",
        "spoken_explanation": {
            "en": "Hold a light dumbbell vertically against your chest like a goblet, with elbows tucked. Set your feet shoulder-width apart, sink your hips back and down into a controlled squat, keeping your torso upright, then drive through your feet to stand. Complete 3 sets of 10 reps. This builds whole-body functional strength and uses large muscle groups to dispose of excess blood sugar.",
            "ta": "ஒரு லேசான எடையை இரு கைகளாலும் நெஞ்சுக்கு அருகில் பிடித்துக்கொள்ளுங்கள். கால்களை அகற்றி நேராக நின்று முழங்கால்களை மடித்து கீழே அமர்ந்து எழவும். 10 முறை வீதம் 3 சுற்றுகள் செய்யவும். இது முழு உடலுக்கும் வலிமை தந்து இரத்தத்தில் உள்ள அதிகப்படியான சர்க்கரையை தசைகள் உறிஞ்சி பயன்படுத்த உதவுகிறது.",
            "hi": "एक हल्का डंबल दोनों हाथों से सीने के पास पकड़ें। कंधों की चौड़ाई पर पैर रखकर बैठने की मुद्रा में नीचे जाएं और फिर सीधे खड़े हों। 10 बार के 3 सेट करें। यह पूरे शरीर की ताकत बढ़ाता है और ब्लड शुगर को नियंत्रित करने में मदद करता है।",
        },
        "instructions": {
            "en": "Hold dumbbell at chest, descend smoothly, press through heels. 3 sets x 10 reps.",
            "ta": "எடையை நெஞ்சில் பிடித்து மெதுவாக அமர்ந்து எழவும். 3 சுற்றுகள் x 10 முறை.",
            "hi": "डंबल को सीने से लगाकर धीरे-धीरे उठक-बैठक करें। 3 सेट x 10 बार।",
        },
        "why_included": {
            "en": "Compound resistance recruitment optimizes glycogen replenishment and insulin sensitivity.",
            "ta": "பெரிய தசைகளை இயக்கி குளுக்கோஸ் பயன்பாட்டை அதிகரித்து கல்லீரல் சுமையைக் குறைக்கிறது.",
            "hi": "बड़ी मांसपेशियों को सक्रिय कर इंसुलिन प्रभाव को बढ़ाता है।",
        },
    },
    "Static Stretches & Foam Roll": {
        "image_url": "/images/workouts/static_stretches_foam_roll.jpg",
        "spoken_explanation": {
            "en": "Lie or sit on a mat and gently roll your thighs and upper back across a foam roller, then perform static hamstring and chest stretches for 5 minutes. Breathe deeply and let your muscles release tension. This accelerates metabolic waste clearance, reduces soreness, and activates parasympathetic recovery for your liver.",
            "ta": "பாய் மீது அமர்ந்து உருளை மூலம் தொடை மற்றும் முதுகுத் தசைகளை மெதுவாக மசாஜ் செய்யவும், பின் கைகளையும் கால்களையும் நீட்டி 5 நிமிடங்கள் தளர்வடையுங்கள். ஆழமாக மூச்சு விடுங்கள். இது தசை வலியைப் போக்கி, கல்லீரல் புத்துணர்ச்சி பெற தேவையான அமைதியை அளிக்கிறது.",
            "hi": "मैट पर बैठकर फोम रोलर से जांघों और पीठ की हल्की मालिश करें और 5 मिनट तक मांसपेशियों में खिंचाव दें। गहरी सांस लें। यह मांसपेशियों का दर्द दूर करता है और लिवर को आराम देकर रिकवरी तेज करता है।",
        },
        "instructions": {
            "en": "Foam roll major muscle groups gently, hold static stretches for 30s. 5 mins total.",
            "ta": "முக்கிய தசைகளை மெதுவாக உருட்டி 30 நொடிகள் நீட்டவும். மொத்தம் 5 நிமிடங்கள்.",
            "hi": "मांसपेशियों पर हल्के से रोलर चलाएं और 30 सेकंड तक खिंचाव बनाए रखें।",
        },
        "why_included": {
            "en": "Facilitates lymphatic clearance of lactic acid and initiates parasympathetic recovery.",
            "ta": "தசை கழிவுகளை நீக்கி உடலை விரைவாக பழைய நிலைக்கு மீட்டெடுக்கிறது.",
            "hi": "मांसपेशियों की थकान दूर कर शरीर की प्राकृतिक रिकवरी शुरू करता है।",
        },
    },
    "Cat-Cow Spine Flow": {
        "image_url": "/images/workouts/cat_cow_flow.jpg",
        "spoken_explanation": {
            "en": "Start on your hands and knees on a mat. As you inhale, drop your belly toward the floor and gently look up into Cow pose. As you exhale, round your spine upward toward the ceiling and tuck your chin into Cat pose. Flow slowly between these positions for 5 minutes. This gently massages internal abdominal organs and stimulates bile flow.",
            "ta": "தரையில் நான்கு கால்களில் பூனை போல் நிற்கவும். மூச்சை உள்ளே இழுக்கும்போது வயிற்றை கீழே தள்ளி தலையை மேலே தூக்குங்கள். மூச்சை வெளியே விடும்போது முதுகை வளைத்து தலையை கீழே இறக்குங்கள். 5 நிமிடங்கள் மெதுவாகச் செய்யுங்கள். இது வயிற்று உறுப்புகளுக்கு மென்மையான அழுத்தத்தை அளித்து பித்த ஓட்டத்தை சீராக்குகிறது.",
            "hi": "चटाई पर दोनों हाथों और घुटनों के बल आएं। सांस लेते हुए पेट को नीचे करें और सिर ऊपर उठाएं (गाय मुद्रा)। सांस छोड़ते हुए पीठ को ऊपर की ओर मोड़ें (बिल्ली मुद्रा)। 5 मिनट तक इसे धीरे-धीरे करें। यह आंतरिक अंगों की मालिश करता है और पित्त प्रवाह को सुगम बनाता है।",
        },
        "instructions": {
            "en": "Inhale belly down (Cow), exhale spine curved up (Cat). Synchronize with slow breath for 5 mins.",
            "ta": "மூச்சிழுத்து வயிற்றைத் தாழ்த்தவும், மூச்சுவிட்டு முதுகை உயர்த்தவும். 5 நிமிடங்கள்.",
            "hi": "सांस लेते हुए पेट नीचे और छोड़ते हुए पीठ ऊपर करें। 5 मिनट तक करें।",
        },
        "why_included": {
            "en": "Decompresses abdominal organs and promotes visceral circulation.",
            "ta": "வயிற்று உறுப்புகளின் அழுத்தத்தைக் குறைத்து இரத்த மற்றும் பித்த ஓட்டத்தை தூண்டுகிறது.",
            "hi": "पेट के अंगों का दबाव हटाकर रक्त और पित्त संचार को बढ़ावा देता है।",
        },
    },
    "Zone-2 Steady Walking/Cycling": {
        "image_url": "/images/workouts/zone2_walking_cycling.jpg",
        "spoken_explanation": {
            "en": "Pedal on a stationary bicycle or walk at a consistent, moderate pace where you could comfortably hold a conversation for 20 to 25 minutes. Keep your effort level around 5 out of 10. This Zone 2 aerobic intensity stimulates mitochondrial growth in liver cells and burns fat directly for fuel without stressing your heart.",
            "ta": "நிலையான மிதிவண்டியில் அல்லது சீரான வேகத்தில் 20 முதல் 25 நிமிடங்கள் மிதிக்கவும் அல்லது நடக்கவும். எளிதாகப் பேசக்கூடிய மிதமான வேகத்தில் இருக்கட்டும். இது கல்லீரல் செல்களில் ஆற்றல் உற்பத்தி மையங்களை பலப்படுத்தி, இதயத்திற்கு அதிக அழுத்தம் தராமல் கொழுப்பை நேரடியாக எரிக்கிறது.",
            "hi": "स्थिर साइकिल पर या पैदल 20 से 25 मिनट तक ऐसी मध्यम गति बनाए रखें जिसमें आप बातचीत कर सकें। 10 में से लगभग 5 का प्रयास रखें। यह गति लिवर की कोशिकाओं में ऊर्जा केंद्रों को सक्रिय करती है और बिना तनाव के सीधे चर्बी जलाती है।",
        },
        "instructions": {
            "en": "Maintain conversational aerobic pace on bike or walking for 20-25 mins. Effort 5/10.",
            "ta": "20-25 நிமிடங்களுக்கு மிதமான வேகத்தில் மிதிவண்டி அல்லது நடைபயிற்சி.",
            "hi": "20-25 मिनट तक स्थिर गति से साइकिल चलाएं या टहलें।",
        },
        "why_included": {
            "en": "Triggers hepatic mitochondrial biogenesis and long-term lipid clearance.",
            "ta": "கல்லீரல் செல்களின் ஆற்றலை அதிகரித்து கொழுப்பை நிரந்தரமாக குறைக்க உதவுகிறது.",
            "hi": "लिवर कोशिकाओं की कार्यक्षमता बढ़ाकर लंबे समय तक चर्बी घटाता है।",
        },
    },
    "Child's Pose & Deep Breathing": {
        "image_url": "/images/workouts/childs_pose_breathing.jpg",
        "spoken_explanation": {
            "en": "Kneel on your mat, sit back on your heels, and fold your torso forward, resting your forehead on the floor with arms extended ahead. Close your eyes and breathe deeply into your lower belly for 5 minutes. This resting pose shuts off fight-or-flight signals, lowering liver-damaging inflammation and inducing physical calm.",
            "ta": "தரையில் மண்டியிட்டு குதிகாலில் அமர்ந்து உடலை முன்னோக்கி சாய்த்து நெற்றியை தரையில் வையுங்கள். கைகளை முன்னால் நீட்டி கண்களை மூடி 5 நிமிடங்கள் அடிவயிற்றில் ஆழமாக மூச்சு விடுங்கள். இந்த ஓய்வு நிலை மன அமைதியை தந்து கல்லீரலை பாதிக்கும் வீக்கங்களைக் குறைக்கிறது.",
            "hi": "घुटनों के बल बैठकर एड़ियों पर टिकें और आगे झुककर माथा जमीन पर टिकाएं। हाथ आगे फैलाएं और 5 मिनट तक पेट से गहरी सांस लें। यह विश्राम मुद्रा तनाव कम करती है और लिवर की सूजन को घटाकर शांति प्रदान करती है।",
        },
        "instructions": {
            "en": "Rest forehead on mat with arms outstretched. Breathe deeply into abdomen for 5 mins.",
            "ta": "நெற்றியை தரையில் வைத்து கைகளை நீட்டி ஆழமாக மூச்சுவிடவும். 5 நிமிடங்கள்.",
            "hi": "माथा जमीन पर रखें, हाथ आगे फैलाएं और गहरी सांस लें। 5 मिनट तक करें।",
        },
        "why_included": {
            "en": "Reduces systemic cortisol and activates restorative hepatocyte sleep-readiness.",
            "ta": "மன அழுத்தத்தைக் குறைத்து கல்லீரல் செல்கள் புதுப்பிக்கப்பட உதவுகிறது.",
            "hi": "तनाव हार्मोन घटाकर लिवर कोशिकाओं के पुनर्जनन में सहायता करता है।",
        },
    },
}


def generate_weekly_workout_plan(patient: dict, modality_override: Optional[str] = None) -> dict:
    """
    Generate a transparent, rule-based 7-day workout plan
    based on fitness level, gym access, time availability, and limitations.
    Supports modality_override ('home' or 'gym').
    """
    fitness_level = patient.get("fitness_level", "Intermediate")
    gym_access = patient.get("gym_access", False)
    home_only = patient.get("home_workout_only", True)

    # Apply modality override if provided
    if modality_override:
        if modality_override.lower() == "gym":
            gym_access = True
            home_only = False
        elif modality_override.lower() == "home":
            gym_access = False
            home_only = True

    minutes = max(15, min(120, patient.get("available_minutes_per_day", 30)))
    limitations = patient.get("exercise_limitations", "").strip()
    doctor_restrictions = patient.get("doctor_restrictions", "").strip()
    liver_condition = patient.get("existing_liver_disease", False)

    has_restrictions = bool(limitations or doctor_restrictions or liver_condition)

    # Determine workout modality & intensity
    if has_restrictions:
        intensity = "Low-Impact Therapeutic"
        modality = "Gentle Home Walking & Mobility" if home_only or not gym_access else "Low-Resistance Gym & Cardio"
        safety_notes = (
            f"Medical/Mobility Safety Notice: Active restrictions detected ({limitations or doctor_restrictions or 'Liver condition'}). "
            "High-intensity lifts and heavy valsalva maneuvers are omitted. Focus on steady aerobic fat oxidation and joint mobility. "
            "Consult your physician before attempting higher exertion."
        )
    else:
        intensity = "Moderate" if fitness_level in ["Beginner", "Intermediate"] else "Progressive"
        modality = "Home Calisthenics & Cardio" if home_only or not gym_access else "Comprehensive Gym Strength & Conditioning"
        safety_notes = "Standard exertion guidelines apply. Hydrate adequately before and during sessions."

    days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

    weekly_schedule = {}

    for i, day in enumerate(days):
        if i == 6:  # Sunday: Active Recovery
            weekly_schedule[day.lower()] = {
                "day": day,
                "focus": "Active Recovery & Deep Breathing",
                "duration_mins": 20,
                "intensity": "Very Low",
                "sections": {
                    "warmup": "Diaphragmatic deep breathing (5 mins)",
                    "main": "Gentle outdoor stroll or restorative yoga (10 mins)",
                    "cooldown": "Full-body passive stretches (5 mins)",
                },
                "exercises": [
                    {"name": "Box Breathing (4-4-4-4)", "reps_or_time": "5 mins", "category": "Breathing"},
                    {"name": "Gentle Walking", "reps_or_time": "10 mins", "category": "Cardio"},
                    {"name": "Hamstring & Spinal Twist Stretch", "reps_or_time": "5 mins", "category": "Stretching"},
                ],
            }
        elif i % 2 == 0:  # Mon, Wed, Fri
            if home_only or not gym_access:
                weekly_schedule[day.lower()] = {
                    "day": day,
                    "focus": "Aerobic Walking, Core & Mobility" if has_restrictions else "Home Bodyweight & Cardio Circuit",
                    "duration_mins": minutes,
                    "intensity": intensity,
                    "sections": {
                        "warmup": "Joint rotations & arm circles (5 mins)",
                        "main": f"{'Brisk Walking & Bodyweight Squats' if has_restrictions else 'Bodyweight squats, push-ups, mountain climbers'} ({minutes - 10} mins)",
                        "cooldown": "Calf & quad stretches (5 mins)",
                    },
                    "exercises": [
                        {"name": "Arm Circles & Hip Openers", "reps_or_time": "5 mins", "category": "Warm-up"},
                        {"name": "Brisk Walking / Step-ups", "reps_or_time": f"{max(10, minutes - 15)} mins", "category": "Cardio"},
                        {"name": "Assisted Chair Squats" if has_restrictions else "Bodyweight Squats", "reps_or_time": "3 sets x 12 reps", "category": "Strength"},
                        {"name": "Standing Calf Stretch", "reps_or_time": "5 mins", "category": "Cool-down"},
                    ],
                }
            else:  # Gym access
                weekly_schedule[day.lower()] = {
                    "day": day,
                    "focus": "Low-Impact Treadmill & Light Resistance" if has_restrictions else "Gym Hypertrophy & Zone-2 Cardio",
                    "duration_mins": minutes,
                    "intensity": intensity,
                    "sections": {
                        "warmup": "Treadmill incline walk (5 mins)",
                        "main": f"{'Seated leg press & lat pulldowns' if has_restrictions else 'Dumbbell bench press, goblet squats, rowing'} ({minutes - 10} mins)",
                        "cooldown": "Light cycling & foam rolling (5 mins)",
                    },
                    "exercises": [
                        {"name": "Incline Treadmill Walk", "reps_or_time": "10 mins", "category": "Cardio"},
                        {"name": "Seated Cable Lat Pulldown", "reps_or_time": "3 sets x 10 reps", "category": "Strength"},
                        {"name": "Dumbbell Goblet Squat", "reps_or_time": "3 sets x 10 reps", "category": "Strength"},
                        {"name": "Static Stretches & Foam Roll", "reps_or_time": "5 mins", "category": "Cool-down"},
                    ],
                }
        else:  # Tue, Thu, Sat
            weekly_schedule[day.lower()] = {
                "day": day,
                "focus": "Zone-2 Hepatic Fat Oxidation & Flexibility",
                "duration_mins": min(minutes, 35),
                "intensity": "Moderate-Low",
                "sections": {
                    "warmup": "Cat-cow & dynamic mobility (5 mins)",
                    "main": f"Steady-state walking or stationary cycling ({min(minutes, 35) - 10} mins)",
                    "cooldown": "Cobra stretch & child pose (5 mins)",
                },
                "exercises": [
                    {"name": "Cat-Cow Spine Flow", "reps_or_time": "5 mins", "category": "Mobility"},
                    {"name": "Zone-2 Steady Walking/Cycling", "reps_or_time": f"{min(minutes, 35) - 10} mins", "category": "Cardio"},
                    {"name": "Child's Pose & Deep Breathing", "reps_or_time": "5 mins", "category": "Cool-down"},
                ],
            }

    # Enrich all exercises with images and multilingual voice explanations
    for day_key, day_data in weekly_schedule.items():
        enriched = []
        for ex in day_data.get("exercises", []):
            meta = EXERCISE_METADATA_DATABASE.get(ex["name"], {})
            enriched.append({
                **ex,
                "image_url": meta.get("image_url", "/images/workouts/gentle_walking.jpg"),
                "spoken_explanation": meta.get("spoken_explanation", {}),
                "instructions": meta.get("instructions", {}),
                "why_included": meta.get("why_included", {}),
            })
        day_data["exercises"] = enriched

    explanation = (
        f"Customized for {fitness_level} level with {minutes} minutes/day availability and "
        f"{'gym workout access' if gym_access and not home_only else 'home workout access'}. "
        f"{'Low-impact safety protocols applied due to restrictions.' if has_restrictions else 'Structured with balanced resistance and aerobic fat oxidation.'}"
    )

    return {
        "fitness_level": fitness_level,
        "modality": modality,
        "available_minutes_per_day": minutes,
        "safety_notes": safety_notes,
        "explanation": explanation,
        "weekly_schedule": weekly_schedule,
    }


def generate_daily_routine(patient: dict) -> dict:
    """
    Merge wake time, hydration, meals, medications, workouts, and sleep
    into an ordered chronological 24-hour routine.
    """
    sleep_hours = patient.get("sleep_hours", 7.5)
    meds = patient.get("current_medications", "").strip()
    water_goal = patient.get("water_intake_l", 2.5)

    # Base schedule
    timeline = [
        {
            "time": "06:30 AM",
            "type": "wake",
            "title": "Wake Up & Morning Hydration",
            "description": "Drink 500ml warm water with a slice of lemon to activate digestion.",
            "icon": "🌅",
            "completed": False,
        },
        {
            "time": "07:00 AM",
            "type": "workout",
            "title": "Scheduled Workout Slot",
            "description": f"Daily physical activity slot ({patient.get('available_minutes_per_day', 30)} mins) — Zone 2 cardio & mobility.",
            "icon": "🏋️",
            "completed": False,
        },
        {
            "time": "08:00 AM",
            "type": "meal",
            "title": "Breakfast Window",
            "description": "High-fiber breakfast with complex carbohydrates and lean protein.",
            "icon": "🥗",
            "completed": False,
        },
    ]

    morning_items = []
    evening_items = []
    if meds:
        delimiter = ";" if ";" in meds else ","
        med_items = [m.strip() for m in meds.split(delimiter) if m.strip()]
        morning_items = [
            m for m in med_items
            if any(t in m.lower() for t in ["morning", "breakfast", "am", "twice", "daily", "once"])
        ]
        evening_items = [
            m for m in med_items
            if any(t in m.lower() for t in ["night", "evening", "dinner", "pm", "twice", "bed"])
        ]
        if not morning_items and not evening_items:
            morning_items = med_items

    if morning_items:
        timeline.append(
            {
                "time": "08:30 AM",
                "type": "medication",
                "title": "Morning Medication / Prescriptions",
                "description": f"Prescribed: {', '.join(morning_items)}",
                "icon": "💊",
                "completed": False,
            }
        )

    timeline.extend(
        [
            {
                "time": "10:30 AM",
                "type": "hydration",
                "title": "Mid-Morning Hydration & Movement",
                "description": "Drink 350ml water + 2-minute standing stretch break to avoid prolonged sitting.",
                "icon": "💧",
                "completed": False,
            },
            {
                "time": "01:00 PM",
                "type": "meal",
                "title": "Lunch Window",
                "description": "Liver-supportive balanced lunch (vegetables + legumes/lean protein + whole grain).",
                "icon": "🍲",
                "completed": False,
            },
            {
                "time": "03:30 PM",
                "type": "hydration",
                "title": "Afternoon Hydration",
                "description": "Drink 350ml green tea or water with antioxidants.",
                "icon": "🍵",
                "completed": False,
            },
            {
                "time": "05:00 PM",
                "type": "snack",
                "title": "Evening Healthy Snack",
                "description": "Roasted makhana, fruit, or handful of walnuts.",
                "icon": "🥜",
                "completed": False,
            },
            {
                "time": "07:30 PM",
                "type": "meal",
                "title": "Light Dinner",
                "description": "Easily digestible dinner at least 2.5 hours before bed.",
                "icon": "🍽️",
                "completed": False,
            },
        ]
    )

    if evening_items:
        timeline.append(
            {
                "time": "08:30 PM",
                "type": "medication",
                "title": "Evening Medication / Prescriptions",
                "description": f"Prescribed: {', '.join(evening_items)}",
                "icon": "💊",
                "completed": False,
            }
        )

    timeline.extend(
        [
            {
                "time": "09:30 PM",
                "type": "winddown",
                "title": "Screen-Free Wind-Down",
                "description": "Dim lights, read, or perform diaphragmatic breathing to prepare for sleep.",
                "icon": "📖",
                "completed": False,
            },
            {
                "time": "10:30 PM",
                "type": "sleep",
                "title": "Sleep & Hepatocyte Regeneration",
                "description": f"Targeting {sleep_hours} hours of restorative sleep for liver cellular repair.",
                "icon": "🌙",
                "completed": False,
            },
        ]
    )

    return {
        "date_today": "Today's Schedule",
        "hydration_target_liters": water_goal,
        "sleep_target_hours": sleep_hours,
        "timeline": timeline,
    }
