import os
import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
blank_layout = prs.slide_layouts[6]

# Theme Colors
NAVY = RGBColor(10, 25, 47)         # #0A192F
SLATE_DARK = RGBColor(15, 23, 42)   # #0F172A
SLATE_CARD = RGBColor(30, 41, 59)   # #1E293B
TEAL = RGBColor(13, 148, 136)       # #0D9488
TEAL_LIGHT = RGBColor(20, 184, 166) # #14B8A6
BG_LIGHT = RGBColor(248, 250, 252)  # #F8FAFC
CARD_BG = RGBColor(255, 255, 255)   # #FFFFFF
BORDER_COLOR = RGBColor(203, 213, 225) # #CBD5E1
TEXT_PRIMARY = RGBColor(15, 23, 42) # #0F172A
TEXT_MUTED = RGBColor(100, 116, 139) # #64748B
WHITE = RGBColor(255, 255, 255)
AMBER = RGBColor(245, 158, 11)      # #F59E0B
CRIMSON = RGBColor(239, 68, 68)     # #EF4444
EMERALD = RGBColor(16, 185, 129)    # #10B981

def add_header(slide, title_text, category_text="LIVERCARE AI RESEARCH"):
    header_box = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(1.15))
    header_box.fill.solid()
    header_box.fill.fore_color.rgb = NAVY
    header_box.line.color.rgb = NAVY
    
    pill = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(0.18), Inches(3.2), Inches(0.3))
    pill.fill.solid()
    pill.fill.fore_color.rgb = TEAL
    pill.line.color.rgb = TEAL
    p_pill = pill.text_frame.paragraphs[0]
    p_pill.text = category_text.upper()
    p_pill.font.name = "Calibri"
    p_pill.font.size = Pt(9.5)
    p_pill.font.bold = True
    p_pill.font.color.rgb = WHITE
    p_pill.alignment = PP_ALIGN.CENTER
    
    tx_box = slide.shapes.add_textbox(Inches(0.75), Inches(0.48), Inches(11.8), Inches(0.6))
    tf = tx_box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = title_text
    p.font.name = "Calibri"
    p.font.size = Pt(20)
    p.font.bold = True
    p.font.color.rgb = WHITE
    p.alignment = PP_ALIGN.LEFT

def add_card(slide, left, top, width, height, title="", subtitle="", bg_color=CARD_BG, border_color=BORDER_COLOR):
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    card.fill.solid()
    card.fill.fore_color.rgb = bg_color
    card.line.color.rgb = border_color
    card.line.width = Pt(1.5)
    
    tf = card.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.2)
    tf.margin_right = Inches(0.2)
    tf.margin_top = Inches(0.2)
    tf.margin_bottom = Inches(0.2)
    
    if title:
        p_title = tf.paragraphs[0]
        p_title.text = title
        p_title.font.name = "Calibri"
        p_title.font.size = Pt(14)
        p_title.font.bold = True
        p_title.font.color.rgb = NAVY if bg_color == CARD_BG else WHITE
        p_title.alignment = PP_ALIGN.LEFT
        
        if subtitle:
            p_sub = tf.add_paragraph()
            p_sub.text = subtitle
            p_sub.font.name = "Calibri"
            p_sub.font.size = Pt(10)
            p_sub.font.italic = True
            p_sub.font.color.rgb = TEAL if bg_color == CARD_BG else TEAL_LIGHT
            p_sub.space_after = Pt(8)
    return card

def add_bullet(tf, bold_prefix, text, bold_color=NAVY, text_color=TEXT_PRIMARY, prefix_pt=10.5, text_pt=10, space_after=6):
    p = tf.add_paragraph()
    r1 = p.add_run()
    r1.text = bold_prefix + " "
    r1.font.name = "Calibri"
    r1.font.bold = True
    r1.font.size = Pt(prefix_pt)
    r1.font.color.rgb = bold_color
    
    r2 = p.add_run()
    r2.text = text
    r2.font.name = "Calibri"
    r2.font.size = Pt(text_pt)
    r2.font.color.rgb = text_color
    p.space_after = Pt(space_after)

def add_speaker_note(slide, text):
    notes_slide = slide.notes_slide
    tf = notes_slide.notes_text_frame
    tf.text = text

# ==============================================================================
# SLIDE 1: Title & Academic Project Overview (Dark Theme)
# ==============================================================================
s1 = prs.slides.add_slide(blank_layout)
bg1 = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(7.5))
bg1.fill.solid()
bg1.fill.fore_color.rgb = NAVY
bg1.line.color.rgb = NAVY

t_badge = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.0), Inches(1.0), Inches(4.5), Inches(0.36))
t_badge.fill.solid()
t_badge.fill.fore_color.rgb = TEAL
t_badge.line.color.rgb = TEAL
p = t_badge.text_frame.paragraphs[0]
p.text = "COLLEGE CONFERENCE PROJECT REVIEW 2026"
p.font.name = "Calibri"; p.font.size = Pt(10); p.font.bold = True; p.font.color.rgb = WHITE
p.alignment = PP_ALIGN.CENTER

tb = s1.shapes.add_textbox(Inches(1.0), Inches(1.5), Inches(11.3), Inches(2.2))
tf = tb.text_frame
tf.word_wrap = True
p1 = tf.paragraphs[0]
p1.text = "LIVERCARE AI"
p1.font.name = "Calibri"; p1.font.size = Pt(44); p1.font.bold = True; p1.font.color.rgb = WHITE

p2 = tf.add_paragraph()
p2.text = "Intelligent Liver Health Monitoring, Clinical Risk Prediction, and Personalized Lifestyle Companion"
p2.font.name = "Calibri"; p2.font.size = Pt(19); p2.font.bold = True; p2.font.color.rgb = TEAL_LIGHT
p2.space_before = Pt(4)

p3 = tf.add_paragraph()
p3.text = "An Integrated Medical AI Ecosystem: Machine Learning Risk Stratification · Non-Invasive Fibrosis Staging · 3D Anatomical Digital Twin · Multilingual Guardrailed Assistant"
p3.font.name = "Calibri"; p3.font.size = Pt(11.5); p3.font.color.rgb = RGBColor(226, 232, 240)
p3.space_before = Pt(6)

c1 = add_card(s1, Inches(1.0), Inches(4.5), Inches(3.6), Inches(2.3), "Multimodal Clinical AI", "Bridging Diagnostics & Daily Habits", bg_color=SLATE_CARD, border_color=TEAL)
p = c1.text_frame.add_paragraph()
p.text = "• 17-feature Random Forest transaminase risk model\n• Validated FIB-4, APRI, and De Ritis scoring\n• Automated LFT report OCR & fuzzy parser"
p.font.name = "Calibri"; p.font.size = Pt(10); p.font.color.rgb = RGBColor(226, 232, 240)

c2 = add_card(s1, Inches(4.85), Inches(4.5), Inches(3.6), Inches(2.3), "Interactive 3D Digital Twin", "Dynamic Patient Physiology in WebGL", bg_color=SLATE_CARD, border_color=TEAL)
p = c2.text_frame.add_paragraph()
p.text = "• Anatomical procedural dual-lobe liver & vessels\n• Shaders bound directly to patient ALT (85 U/L)\n• Real-time perfusion pulse (1.1 - 2.4 Hz)"
p.font.name = "Calibri"; p.font.size = Pt(10); p.font.color.rgb = RGBColor(226, 232, 240)

c3 = add_card(s1, Inches(8.7), Inches(4.5), Inches(3.6), Inches(2.3), "Connected Healthcare", "Physician, Patient & Caregiver Continuum", bg_color=SLATE_CARD, border_color=TEAL)
p = c3.text_frame.add_paragraph()
p.text = "• Clinical prescription safety & DDI engine\n• Multilingual voice & chat (Tamil, Hindi, English)\n• Dockerized full-stack deployment"
p.font.name = "Calibri"; p.font.size = Pt(10); p.font.color.rgb = RGBColor(226, 232, 240)

add_speaker_note(s1, "Good morning respected professors and reviewers. Today we present LiverCare AI, an intelligent liver health monitoring, clinical risk prediction, and personalized digital health companion. Unlike legacy systems that focus purely on static offline classification, our platform establishes a continuous, evidence-grounded therapeutic continuum connecting patients, physicians, and caregivers through machine learning, non-invasive fibrosis staging, an emergency-guardrailed assistant, and a real-time 3D anatomical organ digital twin.")

# ==============================================================================
# SLIDE 2: Real-World Clinical Problem Statement
# ==============================================================================
s2 = prs.slides.add_slide(blank_layout)
add_header(s2, "Real-World Clinical Problem: The Silent Hepatic Epidemic", "1. Problem Statement")

c2_1 = add_card(s2, Inches(0.8), Inches(1.5), Inches(3.7), Inches(5.3), "The Silent Disease Progression", "Epidemiological Crisis")
add_bullet(c2_1.text_frame, "• Global Prevalence:", "Metabolic dysfunction-associated steatotic liver disease (MASLD / NAFLD) affects over 30% of adults worldwide.")
add_bullet(c2_1.text_frame, "• Asymptomatic Progression:", "Liver tissue lacks sensory pain fibers in the parenchyma; patients advance from steatosis to advanced fibrosis without pain.")
add_bullet(c2_1.text_frame, "• Late-Stage Diagnosis:", "Most cases are discovered incidentally during late-stage cirrhosis, liver failure, or hepatocellular carcinoma.")
add_bullet(c2_1.text_frame, "• Clinical Urgency:", "Early detection at Stage F0-F1 is reversible through diet and weight loss of 5-10%, but early intervention systems are missing.")

c2_2 = add_card(s2, Inches(4.8), Inches(1.5), Inches(3.7), Inches(5.3), "Limitations of Existing Care", "Healthcare Pathway Breakdowns")
add_bullet(c2_2.text_frame, "• Report Confusion:", "Patients receive complex Liver Function Test (LFT) reports with values like ALT, AST, GGT, and Bilirubin with zero actionable guidance.")
add_bullet(c2_2.text_frame, "• Episodic Consultations:", "Specialist visits occur once every 3 to 6 months; daily diet, exercise, and medication adherence remain unmonitored.")
add_bullet(c2_2.text_frame, "• Fragmented Portals:", "No unified bridge exists connecting the patient's daily habits, the caregiver's adherence oversight, and the doctor's prescription workflow.")
add_bullet(c2_2.text_frame, "• Language Inequity:", "Non-English speakers in rural and regional India face severe comprehension barriers regarding critical liver health instructions.")

c2_3 = add_card(s2, Inches(8.8), Inches(1.5), Inches(3.7), Inches(5.3), "The Digital AI Opportunity", "Why LiverCare AI is Needed")
add_bullet(c2_3.text_frame, "• Continuous Monitoring:", "Transforms static blood test values into an interactive, real-time longitudinal health index.")
add_bullet(c2_3.text_frame, "• Automated Ingestion:", "Extracts LFT parameters from laboratory PDFs and phone captures via OCR and fuzzy entity parsing.")
add_bullet(c2_3.text_frame, "• Evidence-Grounded Advice:", "Replaces unsafe generic search engine advice with AASLD/EASL clinical guidance restricted to non-diagnostic boundaries.")
add_bullet(c2_3.text_frame, "• Engaging Gamification:", "Improves patient dietary literacy and habit sustainability through interactive games like Plate Builder and daily adherence quests.")

add_speaker_note(s2, "Slide 2 outlines the clinical necessity of our project. Over 30% of adults suffer from fatty liver, yet it progresses silently because hepatocytes lack sensory pain fibers. Patients receive blood test reports with transaminases like ALT and AST that they cannot decipher. By the time symptoms appear, irreversible cirrhosis has often set in. Existing care is episodic, occurring every 3-6 months with no daily habit support. LiverCare AI bridges this gap with automated OCR extraction, evidence-grounded risk indices, and daily lifestyle coaching.")

# ==============================================================================
# SLIDE 3: Research Motivation, Gaps & Proposed Solution
# ==============================================================================
s3 = prs.slides.add_slide(blank_layout)
add_header(s3, "Research Motivation, Identified Gaps & Technical Contribution", "1. Problem Statement")

c3_1 = add_card(s3, Inches(0.8), Inches(1.5), Inches(5.6), Inches(5.3), "Identified Research Gaps in Literature", "Limitations of Current Academic Studies")
add_bullet(c3_1.text_frame, "Gap 1: The 'Prediction-Only' Bottleneck\n", "Published studies (e.g., Lin et al., 2020 on ILPD; Hu et al., 2024 on Beijing Cohort) focus almost entirely on static tabular classification accuracy without providing patient self-management tools, actionable dietary rules, or daily routine support.", bold_color=CRIMSON, prefix_pt=11, space_after=8)
add_bullet(c3_1.text_frame, "Gap 2: Lack of Longitudinal Therapeutic Integration\n", "Existing diagnostic algorithms operate in isolation from patient daily nutrition and physical fitness. No closed-loop mechanism translates calculated fibrosis risk into stage-appropriate sodium, protein, or exercise boundaries.", bold_color=CRIMSON, prefix_pt=11, space_after=8)
add_bullet(c3_1.text_frame, "Gap 3: Unsafe Hallucinations in Medical Chatbots\n", "Commercial LLMs without retrieval constraints hallucinate drug dosages and suggest unvalidated remedies. Clinical AI requires deterministic non-diagnostic boundaries and automated emergency symptom triage.", bold_color=CRIMSON, prefix_pt=11, space_after=8)
add_bullet(c3_1.text_frame, "Gap 4: Absence of Vernacular Language Telemetry\n", "Existing digital liver applications operate solely in English, creating a massive digital divide for rural and regional populations speaking Tamil or Hindi.", bold_color=CRIMSON, prefix_pt=11, space_after=8)

c3_2 = add_card(s3, Inches(6.8), Inches(1.5), Inches(5.7), Inches(5.3), "Specific Technical Contributions of LiverCare AI", "Genuine Novelty & Engineering Integration")
add_bullet(c3_2.text_frame, "1. Multi-Stage Pipeline Integration (System Novelty)\n", "First platform to unite ML risk classification, validated non-invasive fibrosis calculators (FIB-4/APRI), automated OCR report ingestion, and real-time 3D WebGL organ reflection into a single unified patient profile.", bold_color=TEAL, prefix_pt=11, space_after=8)
add_bullet(c3_2.text_frame, "2. 5-Level Dynamic Care-Gating Engine\n", "Novel algorithmic engine that translates clinical transaminase and fibrosis indices into personalized macronutrient limits (sodium, protein) and fitness exertion scaling (Levels 0 through 4).", bold_color=TEAL, prefix_pt=11, space_after=8)
add_bullet(c3_2.text_frame, "3. Evidence-Grounded Multi-Lingual RAG Assistant\n", "A strict 5-tier safety-guardrailed conversational assistant grounded exclusively in 11 curated AASLD/EASL passages, supporting English, Tamil (தமிழ்), and Hindi (हिन्दी) with emergency triage interception.", bold_color=TEAL, prefix_pt=11, space_after=8)
add_bullet(c3_2.text_frame, "4. Biomarker-Bound 3D Anatomical Digital Twin\n", "A procedural WebGL Three.js dual-lobe organ mesh with hepatic vascular trees that dynamically changes tissue coloration (#9e3b24), lipid bump textures, and perfusion pulse frequency (1.1 - 2.4 Hz) based on live patient ALT/AST levels.", bold_color=TEAL, prefix_pt=11, space_after=8)

add_speaker_note(s3, "On Slide 3, we emphasize our research gap and novelty. Prior research published in IEEE and Elsevier focuses exclusively on offline model training—achieving 75-85% accuracy on datasets like ILPD, but stopping there. No study translated these predictions into actionable patient nutrition, doctor prescription safety, or 3D organ reflection. LiverCare AI's core novelty is an end-to-end, closed-loop clinical architecture that links OCR report parsing, ML risk prediction, 5-stage care gating, and multilingual voice interaction.")

# ==============================================================================
# SLIDE 4: End-to-End System Architecture
# ==============================================================================
s4 = prs.slides.add_slide(blank_layout)
add_header(s4, "End-to-End System Architecture & Microservice Infrastructure", "2. System Architecture")

flowchart_path = "/Users/arunvishwa/DEEP LEARNING project /presentation_deliverables/Methodology_Flowchart.png"
if os.path.exists(flowchart_path):
    s4.shapes.add_picture(flowchart_path, Inches(0.8), Inches(1.4), Inches(7.2), Inches(5.5))

c4 = add_card(s4, Inches(8.2), Inches(1.4), Inches(4.3), Inches(5.5), "Architecture Specifications", "Microservice Ecosystem")
add_bullet(c4.text_frame, "• Frontend Layer (Next.js 14):", "React 18, TypeScript, Tailwind CSS, Three.js WebGL 3D chamber, Recharts biomarker waveforms, multi-language context.")
add_bullet(c4.text_frame, "• Backend API Layer (FastAPI):", "Python 3.11 asynchronous ASGI web framework with Pydantic v2 schemas and modular clinical routers.")
add_bullet(c4.text_frame, "• Database & ORM Layer:", "PostgreSQL 16 relational database with SQLAlchemy ORM and Alembic database versioning (11 migration revisions).")
add_bullet(c4.text_frame, "• Caching & Telemetry:", "Redis 7 for high-speed session management, pub/sub telemetry, and patient adherence caching.")
add_bullet(c4.text_frame, "• AI & Analytics Engines:", "Scikit-learn RandomForestClassifier, Google Gemini API for RAG, pytesseract OCR, and custom WebGL shaders.")
add_bullet(c4.text_frame, "• Tri-Portal Connectivity:", "Three distinct role-based interfaces: Patient Health Portal, Physician Clinical CDS Portal, and Caregiver Adherence Monitor.")

add_speaker_note(s4, "Slide 4 presents our complete system architecture. Our application is engineered as an enterprise-grade microservice architecture: Next.js 14 App Router for a responsive frontend with 3D WebGL rendering, FastAPI async backend in Python for microsecond API responses, PostgreSQL 16 managed through Alembic migrations, and Redis 7 for caching. On the left, our methodology flowchart visualizes the pipeline from raw patient LFT reports, through OCR, to our four core analytical models, terminating in our 3D organ twin and tri-portal system.")

# ==============================================================================
# SLIDE 5: Model 1 — Clinical Risk Prediction (Random Forest)
# ==============================================================================
s5 = prs.slides.add_slide(blank_layout)
add_header(s5, "Methodology — Model 1: Clinical Risk Prediction (Random Forest)", "2. Proposed Methodology")

c5_1 = add_card(s5, Inches(0.8), Inches(1.5), Inches(5.6), Inches(5.3), "Model Architecture & 17 Features", "Implementation: risk_indicator.py")
add_bullet(c5_1.text_frame, "• Algorithm:", "RandomForestClassifier with 100 decision trees, constrained max depth of 8, and balanced class weights to mitigate skew.")
add_bullet(c5_1.text_frame, "• 17 Input Features:", "Demographics (Age, BMI), Lifestyle indicators (Alcohol 0-2, Smoking 0-2, Exercise 0-3, Sleep hours, Water intake), Serum Transaminases (ALT, AST, GGT, Total Bilirubin, Albumin, Platelet count, Fasting Glucose, Triglycerides).")
add_bullet(c5_1.text_frame, "• Target Classification:", "3-Tier Stratification: Low Risk (0), Moderate Concern (1), Elevated Metabolic Risk (2).")
add_bullet(c5_1.text_frame, "• Feature Preprocessing:", "Min-max normalization, realistic medical noise injection, clipping to physiological bounds, and stratified 80/20 train/test split.")
add_bullet(c5_1.text_frame, "• Clinical Interpretability:", "Outputs global and local Gini impurity feature importances, pinpointing transaminases (ALT/AST) and Platelet Count as key drivers.")

c5_2 = add_card(s5, Inches(6.8), Inches(1.5), Inches(5.7), Inches(5.3), "Feature Weighting & Medical Logic", "Physiological Boundary Rules")
add_bullet(c5_2.text_frame, "• ALT (SGPT) > 56 U/L:", "+2 Risk Points — Direct indicator of hepatocellular transaminase injury and steatohepatitis.", bold_color=TEAL)
add_bullet(c5_2.text_frame, "• Albumin < 3.5 g/dL:", "+2 Risk Points — Marker of impaired protein synthesis and chronic parenchymal decompensation.", bold_color=TEAL)
add_bullet(c5_2.text_frame, "• Frequent Alcohol (Flag = 2):", "+2 Risk Points — Synergistic exacerbation of steatosis and metabolic progression.", bold_color=TEAL)
add_bullet(c5_2.text_frame, "• Platelet Count < 150 × 10³/µL:", "+1 Risk Point — Early hematologic signal of portal hypertension or splenic sequestration.", bold_color=TEAL)
add_bullet(c5_2.text_frame, "• Fasting Glucose > 126 / Obese BMI > 30:", "+1 Risk Point each — Core drivers of insulin resistance in MASLD etiology.", bold_color=TEAL)
add_bullet(c5_2.text_frame, "• Evaluation Performance:", "66.8% accuracy on noise-injected synthetic benchmark; model is wrapped with non-diagnostic legal and medical disclaimers.", bold_color=NAVY)

add_speaker_note(s5, "Slide 5 breaks down our first core analytical model: the Random Forest Clinical Risk Classifier implemented in risk_indicator.py. We chose Random Forest because tabular medical data with correlated transaminases performs exceptionally well with tree ensembles while providing intrinsic Gini feature importances. We utilize 17 multimodal features. The model allocates points based on medical thresholds, such as elevated ALT exceeding 56 U/L or low albumin below 3.5 g/dL. On our noise-injected validation test set, the model achieves 66.8% accuracy.")

# ==============================================================================
# SLIDE 6: Model 2 — Evidence-Grounded Fibrosis Staging
# ==============================================================================
s6 = prs.slides.add_slide(blank_layout)
add_header(s6, "Methodology — Model 2: Non-Invasive Fibrosis Calculators & Care Levels", "2. Proposed Methodology")

c6_1 = add_card(s6, Inches(0.8), Inches(1.5), Inches(5.6), Inches(5.3), "Clinical Non-Invasive Indices", "Implementation: fibrosis_score_service.py")
add_bullet(c6_1.text_frame, "1. FIB-4 Index (Sterling et al., 2006):\n", "Formula: (Age [yrs] × AST [U/L]) / (Platelets [10³/µL] × √ALT [U/L])\nStandard Cutoffs (<65 yrs): < 1.30 (Low Risk, >90% NPV), > 2.67 (High Risk of Advanced Fibrosis F3-F4).\nAge-Adjusted Cutoff (>=65 yrs): Lower cutoff adjusted to < 2.00 to eliminate age-confounding false positives (McPherson et al., 2017; AASLD 2023).", bold_color=NAVY, prefix_pt=11, space_after=8)
add_bullet(c6_1.text_frame, "2. APRI (AST to Platelet Ratio Index):\n", "Formula: [(AST / AST_ULN) × 100] / Platelets\nSex-Specific AST ULN: 35.0 U/L for females, 40.0 U/L for males.\nCutoffs: < 0.50 (Low Risk), > 1.50 (Significant Fibrosis), > 2.00 (Cirrhosis F4).", bold_color=NAVY, prefix_pt=11, space_after=8)
add_bullet(c6_1.text_frame, "3. De Ritis Ratio (De Ritis et al., 1957):\n", "Formula: AST / ALT\nClinical Utility: Ratio > 1.0 alerts to advanced fibrotic remodeling, alcoholic etiology, or ischemic parenchymal distress.", bold_color=NAVY, prefix_pt=11, space_after=8)

c6_2 = add_card(s6, Inches(6.8), Inches(1.5), Inches(5.7), Inches(5.3), "5-Level Dynamic Care-Gating Engine", "Implementation: stage_assessment_service.py")
add_bullet(c6_2.text_frame, "• LEVEL 0: Risk / Prevention\n", "Normal biomarkers, metabolic risk present. Focus on primary prevention, caloric balance, and baseline LFT tracking.", bold_color=TEAL, prefix_pt=10.5, space_after=6)
add_bullet(c6_2.text_frame, "• LEVEL 1: Early / Lower-Risk (F0-F1)\n", "Confirmed steatosis, low FIB-4 (<1.30). Focus on steatosis reversal via 5-10% weight loss and moderate aerobic routine.", bold_color=TEAL, prefix_pt=10.5, space_after=6)
add_bullet(c6_2.text_frame, "• LEVEL 2: Elevated / Moderate Concern (F2)\n", "Intermediate FIB-4 (1.30-2.67) or ALT > 56 U/L. Gated to anti-inflammatory nutrition, joint-friendly workouts, and clinician review.", bold_color=TEAL, prefix_pt=10.5, space_after=6)
add_bullet(c6_2.text_frame, "• LEVEL 3: Advanced Fibrosis Concern (F3)\n", "FIB-4 > 2.67 or APRI > 1.5. Sodium restricted (<2000 mg/day), heavy exertion contraindicated, urgent hepatology referral.", bold_color=TEAL, prefix_pt=10.5, space_after=6)
add_bullet(c6_2.text_frame, "• LEVEL 4: Cirrhosis / Advanced Disease (F4)\n", "Decompensated liver injury. Strict clinical supervision, strict sodium control (<1500 mg), sarcopenia prevention, NSAID ban.", bold_color=TEAL, prefix_pt=10.5, space_after=6)

add_speaker_note(s6, "Slide 6 covers Model 2: Evidence-Grounded Non-Invasive Fibrosis Staging. Rather than guessing fibrosis through unvalidated neural networks, we implement the globally recognized FIB-4 index, APRI score, and De Ritis ratio. Crucially, we incorporate the AASLD 2023 age-adjusted cutoff: because age is in the numerator, patients over 65 have their threshold elevated from 1.30 to 2.00 to prevent false-positive panic. These scores drive our 5-Level Dynamic Care Engine, which automatically adjusts dietary sodium and workout intensity.")

# ==============================================================================
# SLIDE 7: Model 3 — Multimodal Lab Report Extraction (OCR + NLP)
# ==============================================================================
s7 = prs.slides.add_slide(blank_layout)
add_header(s7, "Methodology — Model 3: Multimodal Lab Report Extraction (OCR + NLP)", "2. Proposed Methodology")

c7_1 = add_card(s7, Inches(0.8), Inches(1.5), Inches(5.6), Inches(5.3), "Document Ingestion & Multi-Engine OCR", "Implementation: ocr_service.py")
add_bullet(c7_1.text_frame, "• Dual-Format Document Ingestion:", "Supports direct patient uploads of digital PDF lab reports and smartphone camera image captures (JPEG/PNG).")
add_bullet(c7_1.text_frame, "• pdfplumber Text Extraction:", "Direct extraction from native text-layer PDFs, preserving exact tabular column alignments and token positioning.")
add_bullet(c7_1.text_frame, "• pytesseract OCR Fallback:", "When processing scanned paper reports or photo uploads, images undergo automatic grayscale conversion (L-mode) and contrast normalization before Tesseract OCR inference.")
add_bullet(c7_1.text_frame, "• Noise & Artifact Filtering:", "Strips scanner artifacts, watermarks, and non-ASCII printer characters to generate clean token streams.")
add_bullet(c7_1.text_frame, "• Zero Guesswork Architecture:", "If OCR confidence is inadequate or extraction fails, the system safely halts and prompts manual user entry instead of fabricating values.")

c7_2 = add_card(s7, Inches(6.8), Inches(1.5), Inches(5.7), Inches(5.3), "Fuzzy NLP Parameter Matching Engine", "Implementation: lab_parser.py")
add_bullet(c7_2.text_frame, "• 11 Canonical LFT Biomarkers:", "ALT (SGPT), AST (SGOT), Alkaline Phosphatase (ALP), Gamma-GT (GGT), Total Bilirubin, Direct Bilirubin, Albumin, Total Protein, Platelet Count, Hemoglobin, and INR.", bold_color=TEAL)
add_bullet(c7_2.text_frame, "• Multi-Alias Dictionaries:", "Maps diverse hospital laboratory naming conventions (e.g. 'Alanine Aminotransferase', 'SGPT', 'ALT', 'S.G.P.T.') to standard clinical keys.", bold_color=TEAL)
add_bullet(c7_2.text_frame, "• SequenceMatcher Fuzzy Logic:", "Uses token-level similarity matching to tolerate OCR character misrecognitions (e.g., 'SGP7' -> 'SGPT', 'A1T' -> 'ALT').", bold_color=TEAL)
add_bullet(c7_2.text_frame, "• Regex Numerical Value Extraction:", "Captures decimal values, scientific notations, and handles bounding units (U/L, mg/dL, g/dL, x10³/µL).", bold_color=TEAL)
add_bullet(c7_2.text_frame, "• Confidence Scoring & Alerting:", "Calculates extraction confidence per parameter; alerts patients if values fall outside biological plausibility boundaries.", bold_color=TEAL)

add_speaker_note(s7, "Slide 7 details our Multimodal Lab Report Extraction pipeline. In ocr_service.py and lab_parser.py, we implement a dual-engine architecture. For native PDFs, pdfplumber extracts clean text directly. For phone camera snapshots of paper reports, pytesseract executes OCR with grayscale preprocessing. Our parser uses SequenceMatcher fuzzy string matching across multiple aliases, mapping variants like 'SGPT' and 'Alanine Transaminase' to standard keys. Extraction confidence scores ensure that questionable readings are verified by the user rather than guessed.")

# ==============================================================================
# SLIDE 8: Model 4 — Guardrailed Multilingual RAG Assistant
# ==============================================================================
s8 = prs.slides.add_slide(blank_layout)
add_header(s8, "Methodology — Model 4: Guardrailed Multilingual RAG Health Assistant", "2. Proposed Methodology")

c8_1 = add_card(s8, Inches(0.8), Inches(1.5), Inches(5.6), Inches(5.3), "Retrieval-Augmented Architecture", "Implementation: rag_service.py")
add_bullet(c8_1.text_frame, "• Curated Clinical Knowledge Base:", "Indexed repository of 11 verified clinical passages derived directly from AASLD 2023, ACG, and EASL Clinical Practice Guidelines.")
add_bullet(c8_1.text_frame, "• Keyword & Semantic Retrieval:", "Maps patient queries to verified knowledge passages covering MASLD reversal, transaminase interpretation, fibrosis staging, and lifestyle.")
add_bullet(c8_1.text_frame, "• Ground-Truth Only Constraint:", "The generative model (Google Gemini AI) is strictly restricted to synthesize answers exclusively from retrieved knowledge passages.")
add_bullet(c8_1.text_frame, "• Deterministic Fallback Refusal:", "If no passage exceeds the retrieval confidence threshold, the model executes a deterministic refusal: 'I do not have reliable information on that. Please consult a doctor.'")
add_bullet(c8_1.text_frame, "• 150-Word Length Ceiling:", "Strict constraint preventing cognitive overload or speculative elaboration; maintains focused, concise patient education.")

c8_2 = add_card(s8, Inches(6.8), Inches(1.5), Inches(5.7), Inches(5.3), "5-Tier Medical Guardrails & Multilingual Engine", "Patient Safety & Vernacular AI")
add_bullet(c8_2.text_frame, "• Tier 1: Non-Diagnostic Enforcement:", "Explicitly refuses to output medical diagnoses, prescribe brand drugs, or modify ongoing clinical regimens.", bold_color=TEAL)
add_bullet(c8_2.text_frame, "• Tier 2: Emergency Symptom Interceptor:", "Regex interceptor triggers instantly on red-flag keywords (hematemesis, severe pain, jaundice with fever) and issues urgent hospital triage alerts.", bold_color=CRIMSON)
add_bullet(c8_2.text_frame, "• Tier 3: Localized Disclaimers:", "Appends mandatory legal/clinical disclaimers to every response in the patient's selected language.", bold_color=TEAL)
add_bullet(c8_2.text_frame, "• Tier 4: Vernacular Multi-Language (EN/TA/HI):", "Native prompt synthesis and audio generation in English, Tamil (தமிழ்), and Hindi (हिन्दी), incorporating localized cultural food vocabulary (e.g., idli, dal, millets).", bold_color=TEAL)
add_bullet(c8_2.text_frame, "• Tier 5: Multi-Modal Speech AI:", "Integrated with Web Speech API and backend gTTS/edge-tts pipelines for hands-free audio accessibility.", bold_color=TEAL)

add_speaker_note(s8, "Slide 8 showcases our Multilingual RAG Health Assistant. Generative AI in healthcare must be strictly bounded. In rag_service.py, answers are synthesized exclusively from 11 verified AASLD and EASL clinical guidelines. If a query is outside this domain, it refuses to guess. An emergency regex interceptor immediately overrides the AI if life-threatening symptoms are mentioned, directing patients to the nearest hospital. Crucially, the system operates seamlessly in English, Tamil, and Hindi, bringing accessible liver care to non-English speaking communities.")

# ==============================================================================
# SLIDE 9: Model 5 — 3D Anatomical Digital Twin & Live Telemetry
# ==============================================================================
s9 = prs.slides.add_slide(blank_layout)
add_header(s9, "Methodology — Model 5: 3D Anatomical Digital Twin & Real-Time Telemetry", "2. Proposed Methodology")

c9_1 = add_card(s9, Inches(0.8), Inches(1.5), Inches(5.6), Inches(5.3), "Procedural 3D Organ & Vascular Tree", "Implementation: LiverViewer3D.tsx")
add_bullet(c9_1.text_frame, "• Dual-Lobe Anatomical Mesh:", "Procedurally generated high-subdivision mesh modeling the broad Right Lobe (Segments V-VIII), tapered Left Lobe (Segments II-IV), and Caudate Lobe (Segment I).")
add_bullet(c9_1.text_frame, "• Anatomical Landmarks:", "Accurately represents the Falciform Ligament sagittal cleft and inferior Gallbladder with cystic duct.")
add_bullet(c9_1.text_frame, "• Branching Vascular Tree:", "Procedural CatmullRomCurve3 splines wrapped in TubeGeometry modeling the Hepatic Portal Vein, Proper Hepatic Artery, and retrohepatic IVC with hepatic veins.")
add_bullet(c9_1.text_frame, "• Zero-Latency In-Memory Geometry:", "Eliminates heavy 50MB external GLB files; builds organ geometry and procedural micro-textures instantly in WebGL under 150KB.")
add_bullet(c9_1.text_frame, "• Raycasting Interaction:", "Enables smooth 60 FPS user orbit rotation, zoom, segment hover detection, and detailed anatomical telemetry inspection.")

c9_2 = add_card(s9, Inches(6.8), Inches(1.5), Inches(5.7), Inches(5.3), "Biomarker-Bound Shaders & 4 Modes", "Dynamic Patient Physiology")
add_bullet(c9_2.text_frame, "• Steatosis Infiltration Shader (#9e3b24):", "Active for our patient (ALT 85 U/L, Score 71.5): Shifts tissue from healthy crimson (#7a1f1f) to yellowish-red with an inflammatory emissive glow (#4a1505) and lipid bump texture.", bold_color=TEAL)
add_bullet(c9_2.text_frame, "• Dynamic Perfusion Rhythm:", "Organ pulse frequency dynamically binds to clinical state: 1.1 Hz (Healthy) -> 1.7 Hz (Active Steatotic Stress) -> 2.4 Hz (Distressed Fibrotic).", bold_color=TEAL)
add_bullet(c9_2.text_frame, "• ALT Biomarker Particles:", "Generates 160 glowing amber particles drifting in the right lobe parenchyma proportional to transaminase elevation.", bold_color=TEAL)
add_bullet(c9_2.text_frame, "• 4 Interactive Chamber Modes:", "Anatomical (wet tissue + 3D pins), Functional (68% transmission + vascular flow), Risk Map (transaminase heatmap), and Health Status (anchored 3D HUD telemetry pins).", bold_color=NAVY)
add_bullet(c9_2.text_frame, "• Real-Time SVG Telemetry Logo:", "Replaces cartoon logos with an anatomical telemetry badge that pulses and shifts color across navbar and patient cards.", bold_color=TEAL)

add_speaker_note(s9, "Slide 9 presents our 3D Anatomical Digital Twin, engineered in Three.js and WebGL. Rather than loading an external 50MB 3D file, our code procedurally sculpts an anatomical dual-lobe liver, gallbladder, and branching vascular tree. Most impressively, the organ's MeshPhysicalMaterial dynamically binds to the patient's live biomarkers: with an elevated ALT of 85 U/L, the organ reflects a yellowish-red steatotic tint, inflammatory glow, procedural lipid bump mapping, and a 1.7 Hz stress pulse. Users can switch between Anatomical, Functional, Risk Map, and Health Status modes.")

# ==============================================================================
# SLIDE 10: Implementation — Comparison of Medical Research Papers
# ==============================================================================
s10 = prs.slides.add_slide(blank_layout)
add_header(s10, "Empirical Comparison with Seminal Published Research Papers", "3. Implementation & Literature")

rows, cols = 7, 6
table_shape = s10.shapes.add_table(rows, cols, Inches(0.8), Inches(1.4), Inches(11.7), Inches(5.5))
tbl = table_shape.table

tbl.columns[0].width = Inches(2.2)
tbl.columns[1].width = Inches(1.8)
tbl.columns[2].width = Inches(1.8)
tbl.columns[3].width = Inches(2.0)
tbl.columns[4].width = Inches(1.9)
tbl.columns[5].width = Inches(2.0)

col_headers = ["Paper Title & DOI", "Authors & Venue", "Dataset Used", "Core Methodology", "Reported Results", "LiverCare AI Advancement"]
for c_idx, h_text in enumerate(col_headers):
    cell = tbl.cell(0, c_idx)
    cell.fill.solid(); cell.fill.fore_color.rgb = TEAL
    p = cell.text_frame.paragraphs[0]
    p.text = h_text
    p.font.name = "Calibri"; p.font.size = Pt(10); p.font.bold = True; p.font.color.rgb = WHITE
    p.alignment = PP_ALIGN.CENTER

comp_data = [
    ("Classification & Staging of Chronic Liver Disease (10.1109/TBME.2012.2234117)", "Ribeiro et al. (IEEE TBME 2013)", "114 Hospital Patients (Ultrasound + Labs)", "Hierarchical Multimodal Classifiers (CBC/UBC)", "Sensitivity: 92.3%\nSpecificity: 94.6%", "Adds longitudinal tracking, 3D anatomical organ reflection, and habit coaching."),
    ("Virtual Assistant Using LLMs & RAG for Medical Clinic (10.3390/app16020701)", "Tanasă et al. (MDPI 2026)", "Clinic operational logs & general Q&A", "Multi-Agentic RAG with Vector Search", "Task Comp: 94.2%\n87% Hallucination Drop", "Grounded specifically in AASLD liver guidelines with Tamil/Hindi vernacular support."),
    ("Noninvasive Index to Predict Liver Fibrosis (10.1002/hep.21178)", "Sterling et al. (Hepatology 2006)", "HALT-C Trial Cohort (832 HCV/HIV)", "Logistic Regression deriving FIB-4 Index", "AUROC: 0.765\nNPV: 90% (<1.45)", "Implements age-adjusted cutoffs (<2.00 for >=65 yrs) linked to diet/exercise gating."),
    ("Simple Noninvasive Index for Liver Cirrhosis (10.1053/jhep.2003.50346)", "Wai et al. (Hepatology 2003)", "462 Hepatitis C Patients (Michigan)", "AST to Platelet Ratio Index (APRI)", "AUROC: 0.80 (Fibrosis)\nAUROC: 0.89 (Cirrhosis)", "Uses sex-specific ULN baselines (35/40 U/L) integrated into real-time health scores."),
    ("Liver Disease Prediction with ML (10.1016/j.procs.2020.03.226)", "Lin et al. (Procedia CS 2020)", "Indian Liver Patient Dataset (583 cases)", "Random Forest, Naive Bayes, KNN, J48", "RF Accuracy: 75.86%\nSensitivity: 72.1%", "Operationalized into full-stack web app with automated OCR and daily habit loops."),
    ("ML Predictive Model for NAFLD: Cohort Study (10.1016/j.numecd.2024.02.004)", "Hu et al. (NMCD 2024)", "Beijing Health Cohort (22,140 cases)", "XGBoost, Random Forest on metabolic data", "XGBoost AUROC: 0.884\nAccuracy: 81.2%", "Translates annual risk prediction into continuous daily nutrition and food scanning.")
]

for r_idx, row in enumerate(comp_data, 1):
    for c_idx, val in enumerate(row):
        cell = tbl.cell(r_idx, c_idx)
        cell.fill.solid()
        cell.fill.fore_color.rgb = RGBColor(241, 245, 249) if r_idx % 2 == 0 else WHITE
        p = cell.text_frame.paragraphs[0]
        p.text = val
        p.font.name = "Calibri"; p.font.size = Pt(8.5); p.font.color.rgb = TEXT_PRIMARY
        if c_idx == 0: p.font.bold = True; p.font.color.rgb = NAVY
        elif c_idx == 5: p.font.bold = True; p.font.color.rgb = TEAL

add_speaker_note(s10, "Slide 10 provides our systematic empirical comparison against published literature in IEEE, Hepatology, and MDPI. We evaluate our platform against Ribeiro et al. on multimodal staging, Tanasă et al. on clinical RAG, Sterling and Wai on non-invasive fibrosis, and Lin and Hu on machine learning prediction. The table demonstrates that while existing works excel in isolated mathematical tasks, LiverCare AI is the first to integrate these models into a continuous, multilingual digital therapeutic environment.")

# ==============================================================================
# SLIDE 11: Clinical Decision Support & Medication Safety Engine
# ==============================================================================
s11 = prs.slides.add_slide(blank_layout)
add_header(s11, "Clinical Decision Support & Prescription Safety Engine", "2. Proposed Methodology")

c11_1 = add_card(s11, Inches(0.8), Inches(1.5), Inches(5.6), Inches(5.3), "5-Tier Prescription Safety Verification", "Implementation: safety_engine_service.py")
add_bullet(c11_1.text_frame, "• 1. Patient Allergy Cross-Referencing (RED ALERT):\n  ", "Tokenizes patient reported allergies; instantly flags direct matches or class-level contraindications with high-severity red alerts.", bold_color=CRIMSON)
add_bullet(c11_1.text_frame, "• 2. Duplicate Active Therapy Detection (AMBER ALERT):\n  ", "Prevents redundant prescriptions across identical pharmacological classes (e.g., dual statin or dual beta-blocker therapy).", bold_color=AMBER)
add_bullet(c11_1.text_frame, "• 3. Drug-Drug Interaction Groups (DDI):\n  ", "Evaluates high-risk drug combinations commonly encountered in metabolic care (e.g., Statin + Gemfibrozil myopathy risk).", bold_color=AMBER)
add_bullet(c11_1.text_frame, "• 4. Hepatotoxicity & Liver Stage Gating (RED ALERT):\n  ", "Automatically checks proposed medications against patient active Liver Care Level. Bans hepatotoxic drugs and NSAIDs in Level 4 Cirrhosis.", bold_color=CRIMSON)
add_bullet(c11_1.text_frame, "• 5. Renal Impairment Dosage Dosing (AMBER ALERT):\n  ", "Flags nephrotoxic compounds and prompts dose reduction if patient eGFR is compromised (<60 mL/min/1.73m²).", bold_color=AMBER)

c11_2 = add_card(s11, Inches(6.8), Inches(1.5), Inches(5.7), Inches(5.3), "Physician Workflow & Patient Adherence", "Closing the Clinical Loop")
add_bullet(c11_2.text_frame, "• Standardized Patient Instructions:\n  ", "Automatically appends standardized administration instructions covering exact meal timing, hydration mandates (2.5L water daily), and alcohol prohibition.", bold_color=TEAL)
add_bullet(c11_2.text_frame, "• Mandatory Laboratory Monitoring Protocols:\n  ", "Triggers automated prompts for repeat Liver Function Tests in 4-8 weeks whenever transaminase-altering drugs are prescribed.", bold_color=TEAL)
add_bullet(c11_2.text_frame, "• Medication Adherence Logging:\n  ", "Patients log dose times with a single tap in the patient portal, building adherence streaks and health XP.", bold_color=TEAL)
add_bullet(c11_2.text_frame, "• Caregiver Missed-Dose Alerts:\n  ", "If high-risk doses are skipped beyond grace periods, the Caregiver portal receives push notifications to intervene.", bold_color=TEAL)
add_bullet(c11_2.text_frame, "• Physician Decision Support Audit:\n  ", "Maintains an immutable digital audit trail of all safety override reasons for medico-legal transparency.", bold_color=TEAL)

add_speaker_note(s11, "Slide 11 focuses on physician decision support and patient safety. Our Medication Safety Engine in safety_engine_service.py protects patients during electronic prescription generation. It checks proposed drugs across five dimensions: allergy matching, duplicate active therapy, drug-drug interactions, hepatotoxicity in advanced liver stages, and renal impairment. When verified, standardized instructions for meal timing and mandatory LFT re-checks are attached automatically, while the caregiver portal monitors adherence.")

# ==============================================================================
# SLIDE 12: Research Paper Stage & Experimental Evaluation Plan
# ==============================================================================
s12 = prs.slides.add_slide(blank_layout)
add_header(s12, "Research Paper Stage & Experimental Evaluation Roadmap", "4. Research Paper Stage")

c12_1 = add_card(s12, Inches(0.8), Inches(1.5), Inches(5.6), Inches(5.3), "Current Implementation & Verified Results", "Rigorous Scientific Accounting")
add_bullet(c12_1.text_frame, "• Code-Verified & Functional:", "\n• 17-feature Random Forest transaminase risk classifier\n• Validated FIB-4, APRI, and De Ritis non-invasive calculators\n• Dual-engine PDF/OCR laboratory report extractor\n• 5-tier safety-guardrailed RAG assistant in EN, TA, HI\n• WebGL 3D anatomical digital twin with dynamic shaders\n• Full-stack Next.js/FastAPI tri-portal microservice suite", bold_color=NAVY, space_after=8)
add_bullet(c12_1.text_frame, "• Empirical Baseline Results:", "\n• Random Forest Test Accuracy: 66.8% on noise-injected synthetic benchmark\n• Full-stack build compiled cleanly (31 Next.js routes, 0 errors)\n• Sub-50ms local API response times on FastAPI backend", bold_color=NAVY, space_after=8)
add_bullet(c12_1.text_frame, "• Scientific Integrity Principle:", "\nNo invented patient outcomes, clinical trial claims, or fabricated accuracy. The current implementation is strictly characterized as a functioning clinical decision-support prototype.", bold_color=CRIMSON, space_after=8)

c12_2 = add_card(s12, Inches(6.8), Inches(1.5), Inches(5.7), Inches(5.3), "Pending Experiments Required for Publication", "IEEE Conference Experimental Protocol")
add_bullet(c12_2.text_frame, "• Experiment 1: Real-World Clinical Benchmark Validation:\n  ", "Benchmark the Random Forest model against the Indian Liver Patient Dataset (ILPD, 583 patients) and NHANES cohorts, measuring ROC-AUC, Sensitivity, Specificity, and F1-Score.", bold_color=CRIMSON, prefix_pt=10, text_pt=9, space_after=5)
add_bullet(c12_2.text_frame, "• Experiment 2: OCR Extraction Accuracy & Error Rates:\n  ", "Evaluate lab report parameter extraction across 50 diverse hospital PDF and scanned formats, reporting Character Error Rate (CER), Word Error Rate (WER), and field extraction F1-score.", bold_color=CRIMSON, prefix_pt=10, text_pt=9, space_after=5)
add_bullet(c12_2.text_frame, "• Experiment 3: RAG Clinical Groundedness & Hallucination Audit:\n  ", "Conduct a blind review with medical professionals evaluating factual correctness, safety guardrail compliance, and emergency triage interception across 100 clinical prompts.", bold_color=CRIMSON, prefix_pt=10, text_pt=9, space_after=5)
add_bullet(c12_2.text_frame, "• Experiment 4: Multilingual Translation & Speech Quality:\n  ", "Measure BLEU/ROUGE translation metrics and Speech-to-Text Word Error Rate (WER) across regional Tamil and Hindi medical dialects.", bold_color=CRIMSON, prefix_pt=10, text_pt=9, space_after=5)
add_bullet(c12_2.text_frame, "• Experiment 5: Clinician Usability & Workload Study:\n  ", "Measure System Usability Scale (SUS) scores and NASA-TLX cognitive workload metrics among medical interns using the Physician Portal.", bold_color=CRIMSON, prefix_pt=10, text_pt=9, space_after=5)

add_speaker_note(s12, "Slide 12 outlines our research paper stage and experimental roadmap. We uphold the highest standards of academic integrity: we clearly distinguish code-verified features from future experimental goals. All analytical modules, the RAG pipeline, and the 3D twin are fully implemented and functional. Before conference submission, our experimental plan requires benchmarking on the real ILPD dataset, measuring OCR character error rates across 50 hospital formats, auditing RAG groundedness, and conducting usability evaluations with medical interns.")

# ==============================================================================
# SLIDE 13: Product Stage — Full-Stack Application & Live Walkthrough
# ==============================================================================
s13 = prs.slides.add_slide(blank_layout)
add_header(s13, "Product Stage: Deployed Application & Live Dashboard Walkthrough", "5. Product Stage")

img1_path = "/Users/arunvishwa/p1.jpeg"
img2_path = "/Users/arunvishwa/p2.jpeg"
if os.path.exists(img1_path) and os.path.exists(img2_path):
    s13.shapes.add_picture(img1_path, Inches(0.8), Inches(1.4), Inches(5.6), Inches(3.6))
    s13.shapes.add_picture(img2_path, Inches(6.8), Inches(1.4), Inches(5.7), Inches(3.6))
else:
    c13_dummy = add_card(s13, Inches(0.8), Inches(1.4), Inches(11.7), Inches(3.6), "Interactive Full-Stack Web Platform", "Running locally via Docker multi-containers")

c13_bottom = add_card(s13, Inches(0.8), Inches(5.2), Inches(11.7), Inches(1.8), "Live Production Ecosystem (Dockerized)", "Active URLs: Frontend http://localhost:3000 · Backend API http://localhost:8000/docs")
add_bullet(c13_bottom.text_frame, "• Patient Experience:", "Interactive 3D anatomical organ reflection, radial health score (71.5/100), LFT fluid metric cards, Bilirubin waveform chart, and daily habit tracking.", prefix_pt=9.5, text_pt=9, space_after=2)
add_bullet(c13_bottom.text_frame, "• Gamification Suite:", "Interactive Plate Builder nutrition game, Liver Quiz, Grocery selection mini-game, and daily health missions awarding XP.", prefix_pt=9.5, text_pt=9, space_after=2)
add_bullet(c13_bottom.text_frame, "• Physician Decision Support:", "Comprehensive patient overview, automated fibrosis calculation, and structured e-prescription writing with real-time contraindication alerts.", prefix_pt=9.5, text_pt=9, space_after=2)
add_bullet(c13_bottom.text_frame, "• Deployment Topology:", "4 active Docker containers: Next.js 14 Web, FastAPI Backend, PostgreSQL 16 DB, and Redis 7 Cache. Verified sub-50ms local API response times.", prefix_pt=9.5, text_pt=9, space_after=2)

add_speaker_note(s13, "Slide 13 demonstrates the working product stage. The application is completely built and running live locally across 4 Docker containers: Next.js on port 3000, FastAPI backend on port 8000, PostgreSQL on port 5432, and Redis on port 6379. The dashboard provides patients with a radial score gauge, 3D anatomical organ digital twin, Bilirubin waveform tracking, and gamified nutrition games like the Plate Builder. On the physician side, doctors can review lab histories and generate safe electronic prescriptions.")

# ==============================================================================
# SLIDE 14: Conclusion, Future Roadmap & Verified References (Dark Theme)
# ==============================================================================
s14 = prs.slides.add_slide(blank_layout)
bg14 = s14.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(7.5))
bg14.fill.solid()
bg14.fill.fore_color.rgb = NAVY
bg14.line.color.rgb = NAVY

add_header(s14, "Conclusion, Future Roadmap & Scholarly References", "6. Conclusion & References")

c14_1 = add_card(s14, Inches(0.8), Inches(1.4), Inches(5.6), Inches(5.5), "Project Conclusion & Future Roadmap", "Transforming Chronic Liver Care", bg_color=SLATE_CARD, border_color=TEAL)
add_bullet(c14_1.text_frame, "• Integrated Paradigm:", "LiverCare AI shifts liver healthcare from episodic, confusing laboratory visits to continuous, intelligent, evidence-grounded companion support.", bold_color=TEAL_LIGHT, text_color=RGBColor(226, 232, 240), space_after=8)
add_bullet(c14_1.text_frame, "• Clinical Soundness:", "Bridges machine learning non-linear risk classification with established medical guidelines (FIB-4, APRI, AASLD) to guarantee physician and patient trust.", bold_color=TEAL_LIGHT, text_color=RGBColor(226, 232, 240), space_after=8)
add_bullet(c14_1.text_frame, "• Patient Agency & Empowerment:", "Empowers patients to understand transaminases, adhere to medications, and adopt sustainable lifestyle modifications through 3D visualization and gamification.", bold_color=TEAL_LIGHT, text_color=RGBColor(226, 232, 240), space_after=8)
add_bullet(c14_1.text_frame, "• Future Technical Roadmap:", "\n• Mobile Edge Vision: Real-time on-device food calorie and nutrient recognition using YOLOv8.\n• Imaging Integration: Ingestion of transient elastography (FibroScan kPa) and abdominal ultrasound.\n• Prospective Clinical Pilots: Initiating IRB-approved usability and clinical outcome trials in collaborating university hospitals.", bold_color=TEAL_LIGHT, text_color=RGBColor(226, 232, 240), space_after=8)

c14_2 = add_card(s14, Inches(6.8), Inches(1.4), Inches(5.7), Inches(5.5), "Verified Scholarly References (IEEE Style)", "Key Foundation Citations", bg_color=SLATE_CARD, border_color=TEAL)
tf = c14_2.text_frame
refs = [
    "[1] R. T. Ribeiro, R. T. Marinho, and J. M. Sanches, 'Classification and Staging of Chronic Liver Disease From Multimodal Data,' IEEE Trans. Biomed. Eng., vol. 60, no. 5, pp. 1336–1344, 2013.",
    "[2] A.-M. Tanasă, S.-V. Oprea, and A. Bâra, 'Designing an Architecture of a Multi-Agentic AI Virtual Assistant Using LLMs and RAG for a Medical Clinic,' Appl. Sci., vol. 16, no. 2, art. 701, 2026.",
    "[3] R. K. Sterling et al., 'Development of a simple noninvasive index to predict significant fibrosis in HIV/HCV,' Hepatology, vol. 43, no. 6, pp. 1317–1325, 2006.",
    "[4] C. T. Wai et al., 'A simple noninvasive index can predict both significant fibrosis and cirrhosis in HCV,' Hepatology, vol. 38, no. 2, pp. 518–526, 2003.",
    "[5] S. Lin et al., 'Software-based Prediction of Liver Disease with Feature Selection and Classification Techniques,' Procedia Comput. Sci., vol. 167, pp. 1970–1977, 2020.",
    "[6] X. Hu et al., 'Establishment of a machine learning predictive model for NAFLD: A longitudinal cohort study,' Nutr. Metab. Cardiovasc. Dis., vol. 34, no. 6, pp. 1420–1428, 2024.",
    "[7] Q. Yang et al., 'Advancing NAFLD prediction: ML approach integrating SHAP interpretability,' Front. Endocrinol., vol. 15, art. 1450317, 2024.",
    "[8] M. E. Rinella et al., 'AASLD Practice Guidance on NAFLD,' Hepatology, vol. 77, no. 5, pp. 1797–1835, 2023."
]
for ref in refs:
    p = tf.add_paragraph()
    p.text = ref
    p.font.name = "Calibri"; p.font.size = Pt(8.5); p.font.color.rgb = RGBColor(203, 213, 225)
    p.space_after = Pt(4)

add_speaker_note(s14, "In conclusion, LiverCare AI demonstrates the feasibility of combining machine learning, evidence-grounded non-invasive scoring, multilingual conversational AI, and 3D organ reflection into an integrated clinical decision-support ecosystem. We bridge the critical gap between annual blood reports and daily patient habits. We thank our faculty guide and reviewers, and we now welcome any questions regarding our methodology, architecture, and evaluation plan.")

pptx_out = "/Users/arunvishwa/DEEP LEARNING project /presentation_deliverables/Medical_Project_Presentation.pptx"
prs.save(pptx_out)
print(f"Medical_Project_Presentation.pptx generated successfully ({len(prs.slides)} slides) at {pptx_out}")
