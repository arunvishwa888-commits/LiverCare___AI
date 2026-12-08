import os
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image as RLImage, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas

PDF_PATH = "/Users/arunvishwa/DEEP LEARNING project /presentation_deliverables/Medical_Project_Presentation.pdf"

# Page size: 16:9 Widescreen (13.333 x 7.5 inches = 960 x 540 points)
PAGE_WIDTH = 13.333 * inch
PAGE_HEIGHT = 7.5 * inch

# Color Palette
NAVY = colors.HexColor('#0A192F')
SLATE_DARK = colors.HexColor('#0F172A')
SLATE_CARD = colors.HexColor('#1E293B')
TEAL = colors.HexColor('#0D9488')
TEAL_LIGHT = colors.HexColor('#14B8A6')
BG_LIGHT = colors.HexColor('#F8FAFC')
CARD_BG = colors.HexColor('#FFFFFF')
BORDER_COLOR = colors.HexColor('#CBD5E1')
TEXT_PRIMARY = colors.HexColor('#0F172A')
TEXT_MUTED = colors.HexColor('#64748B')
WHITE = colors.HexColor('#FFFFFF')
AMBER = colors.HexColor('#F59E0B')
CRIMSON = colors.HexColor('#EF4444')
EMERALD = colors.HexColor('#10B981')

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        # Slide number in bottom right
        self.setFont("Helvetica-Bold", 8.5)
        self.setFillColor(TEAL_LIGHT if self._pageNumber in [1, 14] else TEXT_MUTED)
        self.drawRightString(PAGE_WIDTH - 0.7 * inch, 0.25 * inch, f"Slide {self._pageNumber} of {page_count}")
        
        # Bottom footer brand
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor('#94A3B8') if self._pageNumber in [1, 14] else TEXT_MUTED)
        self.drawString(0.7 * inch, 0.25 * inch, "LiverCare AI · Academic Project Review 2026 · Confidential & Non-Diagnostic Prototype")
        self.restoreState()

doc = SimpleDocTemplate(
    PDF_PATH,
    pagesize=(PAGE_WIDTH, PAGE_HEIGHT),
    leftMargin=0.7 * inch,
    rightMargin=0.7 * inch,
    topMargin=0.35 * inch,
    bottomMargin=0.45 * inch
)

styles = getSampleStyleSheet()

style_title_dark = ParagraphStyle('TitleDark', fontName='Helvetica-Bold', fontSize=32, leading=38, textColor=WHITE)
style_sub_dark = ParagraphStyle('SubDark', fontName='Helvetica-Bold', fontSize=15, leading=20, textColor=TEAL_LIGHT)
style_desc_dark = ParagraphStyle('DescDark', fontName='Helvetica', fontSize=10.5, leading=15, textColor=colors.HexColor('#E2E8F0'))

style_header_title = ParagraphStyle('HeaderTitle', fontName='Helvetica-Bold', fontSize=16, leading=20, textColor=WHITE)
style_pill = ParagraphStyle('Pill', fontName='Helvetica-Bold', fontSize=8.5, leading=10, textColor=WHITE, alignment=1)

style_card_title = ParagraphStyle('CardTitle', fontName='Helvetica-Bold', fontSize=11.5, leading=15, textColor=NAVY)
style_card_sub = ParagraphStyle('CardSub', fontName='Helvetica-Oblique', fontSize=9, leading=12, textColor=TEAL)
style_body = ParagraphStyle('Body', fontName='Helvetica', fontSize=8.5, leading=12, textColor=TEXT_PRIMARY)
style_bullet = ParagraphStyle('Bullet', fontName='Helvetica', fontSize=8, leading=11, textColor=TEXT_PRIMARY)

style_dark_card_title = ParagraphStyle('DarkCardTitle', fontName='Helvetica-Bold', fontSize=11.5, leading=15, textColor=WHITE)
style_dark_card_sub = ParagraphStyle('DarkCardSub', fontName='Helvetica-Oblique', fontSize=8.5, leading=11, textColor=TEAL_LIGHT)
style_dark_body = ParagraphStyle('DarkBody', fontName='Helvetica', fontSize=8.5, leading=12, textColor=colors.HexColor('#E2E8F0'))

def make_header_banner(title, category):
    p_pill = Paragraph(category.upper(), style_pill)
    p_title = Paragraph(title, style_header_title)
    
    t = Table([[p_pill], [p_title]], colWidths=[PAGE_WIDTH - 1.4 * inch], rowHeights=[0.2 * inch, 0.42 * inch])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), NAVY),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 1),
        ('TOPPADDING', (0,0), (-1,-1), 2),
        ('LEFTPADDING', (0,0), (-1,-1), 12),
        ('RIGHTPADDING', (0,0), (-1,-1), 12),
    ]))
    return t

def make_card(title, subtitle, paragraphs, width, bg_color=CARD_BG, border_color=BORDER_COLOR, is_dark=False):
    content = []
    if title:
        content.append(Paragraph(title, style_dark_card_title if is_dark else style_card_title))
    if subtitle:
        content.append(Paragraph(subtitle, style_dark_card_sub if is_dark else style_card_sub))
        content.append(Spacer(1, 3))
    
    for p_text in paragraphs:
        content.append(Paragraph(p_text, style_dark_body if is_dark else style_body))
        content.append(Spacer(1, 2.5))
            
    t = Table([[content]], colWidths=[width])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), bg_color),
        ('BOX', (0,0), (-1,-1), 1.2, border_color),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    return t

story = []

# ==============================================================================
# SLIDE 1: Title
# ==============================================================================
badge_p = Paragraph("COLLEGE CONFERENCE PROJECT REVIEW 2026", style_pill)
badge_table = Table([[badge_p]], colWidths=[3.2 * inch], rowHeights=[0.24 * inch])
badge_table.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,-1), TEAL),
    ('ALIGN', (0,0), (-1,-1), 'CENTER'),
    ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
]))

card_w = (PAGE_WIDTH - 1.4 * inch - 0.3 * inch) / 3

c1 = make_card(
    "Multimodal Clinical AI", "Bridging Diagnostics & Habits",
    ["• 17-feature Random Forest transaminase risk model",
     "• Validated FIB-4, APRI, and De Ritis scoring",
     "• Automated LFT report OCR & fuzzy parser"],
    card_w, bg_color=SLATE_CARD, border_color=TEAL, is_dark=True
)

c2 = make_card(
    "Interactive 3D Digital Twin", "Dynamic Patient Physiology",
    ["• Anatomical procedural dual-lobe liver & vessels",
     "• Shaders bound directly to patient ALT (85 U/L)",
     "• Real-time perfusion pulse (1.1 - 2.4 Hz)"],
    card_w, bg_color=SLATE_CARD, border_color=TEAL, is_dark=True
)

c3 = make_card(
    "Connected Healthcare", "Tri-Portal Clinical Continuum",
    ["• Clinical prescription safety & DDI engine",
     "• Multilingual voice & chat (Tamil, Hindi, English)",
     "• Dockerized full-stack deployment"],
    card_w, bg_color=SLATE_CARD, border_color=TEAL, is_dark=True
)

s1_bottom = Table([[c1, c2, c3]], colWidths=[card_w, card_w, card_w])
s1_bottom.setStyle(TableStyle([('VALIGN', (0,0), (-1,-1), 'TOP')]))

s1_content = [
    badge_table,
    Spacer(1, 10),
    Paragraph("LIVERCARE AI", style_title_dark),
    Paragraph("Intelligent Liver Health Monitoring, Clinical Risk Prediction & Personalized Lifestyle Companion", style_sub_dark),
    Spacer(1, 6),
    Paragraph("An Integrated Medical AI Ecosystem: Machine Learning Risk Stratification · Non-Invasive Fibrosis Staging · 3D Anatomical Digital Twin · Multilingual Guardrailed Assistant", style_desc_dark),
    Spacer(1, 16),
    s1_bottom
]

s1_wrapper = Table([[s1_content]], colWidths=[PAGE_WIDTH - 1.4 * inch])
s1_wrapper.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,-1), NAVY),
    ('TOPPADDING', (0,0), (-1,-1), 16),
    ('LEFTPADDING', (0,0), (-1,-1), 16),
    ('RIGHTPADDING', (0,0), (-1,-1), 16),
    ('BOTTOMPADDING', (0,0), (-1,-1), 16),
]))
story.append(s1_wrapper)
story.append(PageBreak())

# ==============================================================================
# SLIDE 2: Problem Statement
# ==============================================================================
col_w3 = (PAGE_WIDTH - 1.4 * inch - 0.3 * inch) / 3
s2_c1 = make_card(
    "The Silent Disease Progression", "Epidemiological Crisis",
    ["<b>• Global Prevalence:</b> Metabolic steatotic liver disease (MASLD) affects >30% of adults globally.",
     "<b>• Asymptomatic Progression:</b> Liver parenchyma lacks sensory pain fibers; patients progress silently.",
     "<b>• Late-Stage Diagnosis:</b> Most cases discovered during advanced cirrhosis or hepatocellular carcinoma.",
     "<b>• Clinical Urgency:</b> Early steatosis (F0-F1) is reversible through 5-10% weight loss, yet early detection tools are missing."],
    col_w3
)
s2_c2 = make_card(
    "Limitations of Existing Care", "Healthcare Pathway Breakdowns",
    ["<b>• Report Confusion:</b> Patients receive complex LFT reports with zero actionable interpretation.",
     "<b>• Episodic Consultations:</b> Specialist appointments happen every 3-6 months; daily habits remain unmonitored.",
     "<b>• Fragmented Portals:</b> No unified bridge connects patient daily habits, caregiver alerts, and doctor prescriptions.",
     "<b>• Language Inequity:</b> Rural and regional populations face severe barriers in non-English medical guidance."],
    col_w3
)
s2_c3 = make_card(
    "The Digital AI Opportunity", "Why LiverCare AI is Needed",
    ["<b>• Continuous Monitoring:</b> Converts static lab values into a real-time longitudinal health index.",
     "<b>• Automated Ingestion:</b> Extracts LFT parameters from laboratory PDFs and phone captures via OCR.",
     "<b>• Evidence-Grounded Advice:</b> Replaces dangerous internet search results with AASLD/EASL clinical guidance.",
     "<b>• Engaging Gamification:</b> Enhances dietary literacy through interactive games like Plate Builder."],
    col_w3
)

story.append(make_header_banner("Real-World Clinical Problem: The Silent Hepatic Epidemic", "1. Problem Statement"))
story.append(Spacer(1, 10))
story.append(Table([[s2_c1, s2_c2, s2_c3]], colWidths=[col_w3, col_w3, col_w3], style=[('VALIGN', (0,0), (-1,-1), 'TOP')]))
story.append(PageBreak())

# ==============================================================================
# SLIDE 3: Research Gaps & Contributions
# ==============================================================================
col_w2 = (PAGE_WIDTH - 1.4 * inch - 0.25 * inch) / 2
s3_c1 = make_card(
    "Identified Research Gaps in Literature", "Limitations of Current Academic Studies",
    ["<b><font color='#EF4444'>Gap 1: The 'Prediction-Only' Bottleneck</font></b><br/>Published studies (Lin et al. 2020, Hu et al. 2024) focus strictly on offline classification without providing patient self-management tools, diet plans, or habit tracking.",
     "<b><font color='#EF4444'>Gap 2: Lack of Longitudinal Therapeutic Integration</font></b><br/>No closed-loop mechanism translates calculated fibrosis risk into stage-appropriate sodium, protein, or exercise boundaries.",
     "<b><font color='#EF4444'>Gap 3: Unsafe Hallucinations in Medical Chatbots</font></b><br/>Commercial LLMs without retrieval constraints hallucinate drug dosages. Clinical AI requires deterministic non-diagnostic boundaries.",
     "<b><font color='#EF4444'>Gap 4: Absence of Vernacular Language Telemetry</font></b><br/>Existing digital liver tools operate solely in English, excluding millions speaking regional Indian languages."],
    col_w2
)
s3_c2 = make_card(
    "Specific Technical Contributions of LiverCare AI", "Genuine Novelty & Engineering Integration",
    ["<b><font color='#0D9488'>1. Multi-Stage Pipeline Integration (System Novelty)</font></b><br/>First platform uniting ML risk prediction, FIB-4/APRI calculators, automated OCR report ingestion, and 3D WebGL organ reflection.",
     "<b><font color='#0D9488'>2. 5-Level Dynamic Care-Gating Engine</font></b><br/>Novel algorithmic engine that translates transaminase/fibrosis indices into personalized macronutrient limits and exercise exertion levels.",
     "<b><font color='#0D9488'>3. Evidence-Grounded Multi-Lingual RAG Assistant</font></b><br/>Strict 5-tier safety-guardrailed conversational assistant grounded exclusively in 11 curated AASLD/EASL passages in English, Tamil, and Hindi.",
     "<b><font color='#0D9488'>4. Biomarker-Bound 3D Anatomical Digital Twin</font></b><br/>Procedural WebGL Three.js dual-lobe organ that dynamically changes tissue tint (#9e3b24), lipid bumps, and perfusion pulse (1.1-2.4 Hz)."],
    col_w2
)

story.append(make_header_banner("Research Motivation, Identified Gaps & Technical Contribution", "1. Problem Statement"))
story.append(Spacer(1, 10))
story.append(Table([[s3_c1, s3_c2]], colWidths=[col_w2, col_w2], style=[('VALIGN', (0,0), (-1,-1), 'TOP')]))
story.append(PageBreak())

# ==============================================================================
# SLIDE 4: Architecture
# ==============================================================================
flowchart_img = None
if os.path.exists("/Users/arunvishwa/DEEP LEARNING project /presentation_deliverables/Methodology_Flowchart.png"):
    flowchart_img = RLImage("/Users/arunvishwa/DEEP LEARNING project /presentation_deliverables/Methodology_Flowchart.png", width=6.8 * inch, height=5.0 * inch)

s4_card = make_card(
    "Architecture Specifications", "Microservice Ecosystem",
    ["<b>• Frontend Layer (Next.js 14):</b> React 18, TypeScript, Tailwind CSS, Three.js WebGL 3D chamber, Recharts waveforms.",
     "<b>• Backend API Layer (FastAPI):</b> Python 3.11 asynchronous ASGI web framework with Pydantic v2 validation.",
     "<b>• Database & ORM Layer:</b> PostgreSQL 16 relational database with SQLAlchemy ORM and Alembic versioning (11 revisions).",
     "<b>• Caching & Telemetry:</b> Redis 7 for high-speed session management, pub/sub telemetry, and adherence logs.",
     "<b>• AI & Analytics Engines:</b> Scikit-learn RandomForestClassifier, Google Gemini API for RAG, pytesseract OCR, custom shaders.",
     "<b>• Tri-Portal Connectivity:</b> Role-based portals: Patient Health Portal, Physician CDS Portal, and Caregiver Monitor."],
    4.7 * inch
)

story.append(make_header_banner("End-to-End System Architecture & Microservice Infrastructure", "2. System Architecture"))
story.append(Spacer(1, 10))
story.append(Table([[flowchart_img, s4_card]], colWidths=[7.0 * inch, 4.9 * inch], style=[('VALIGN', (0,0), (-1,-1), 'TOP')]))
story.append(PageBreak())

# ==============================================================================
# SLIDE 5: Model 1 — Random Forest
# ==============================================================================
s5_c1 = make_card(
    "Model Architecture & 17 Features", "Implementation: risk_indicator.py",
    ["<b>• Algorithm:</b> RandomForestClassifier with 100 decision trees, constrained max depth of 8, balanced class weights.",
     "<b>• 17 Input Features:</b> Demographics (Age, BMI), Lifestyle (Alcohol, Smoking, Exercise, Sleep, Water), Serum Transaminases (ALT, AST, GGT, Bilirubin, Albumin, Platelets, Glucose, Lipids).",
     "<b>• Target Classes:</b> 3-Tier Stratification: Low Risk (0), Moderate Concern (1), Elevated Metabolic Risk (2).",
     "<b>• Feature Preprocessing:</b> Min-max normalization, realistic medical noise injection, clipping to physiological bounds, stratified 80/20 train/test split.",
     "<b>• Clinical Interpretability:</b> Outputs Gini impurity feature importances, pinpointing transaminases (ALT/AST) and Platelets as key drivers."],
    col_w2
)
s5_c2 = make_card(
    "Feature Weighting & Medical Logic", "Physiological Boundary Rules",
    ["<b>• ALT (SGPT) > 56 U/L:</b> +2 Risk Points — Direct indicator of hepatocellular transaminase injury and steatohepatitis.",
     "<b>• Albumin < 3.5 g/dL:</b> +2 Risk Points — Marker of impaired protein synthesis and chronic parenchymal decompensation.",
     "<b>• Frequent Alcohol (Flag = 2):</b> +2 Risk Points — Synergistic exacerbation of steatosis and metabolic progression.",
     "<b>• Platelet Count < 150 × 10³/µL:</b> +1 Risk Point — Early hematologic signal of portal hypertension or splenic sequestration.",
     "<b>• Fasting Glucose > 126 / Obese BMI > 30:</b> +1 Risk Point each — Core drivers of insulin resistance in MASLD etiology.",
     "<b>• Evaluation Performance:</b> 66.8% accuracy on noise-injected synthetic benchmark; model wrapped with non-diagnostic disclaimers."],
    col_w2
)

story.append(make_header_banner("Methodology — Model 1: Clinical Risk Prediction (Random Forest)", "2. Proposed Methodology"))
story.append(Spacer(1, 10))
story.append(Table([[s5_c1, s5_c2]], colWidths=[col_w2, col_w2], style=[('VALIGN', (0,0), (-1,-1), 'TOP')]))
story.append(PageBreak())

# ==============================================================================
# SLIDE 6: Model 2 — Fibrosis Staging
# ==============================================================================
s6_c1 = make_card(
    "Clinical Non-Invasive Indices", "Implementation: fibrosis_score_service.py",
    ["<b>1. FIB-4 Index (Sterling et al., 2006):</b><br/>"
     "Formula: (Age [yrs] × AST [U/L]) / (Platelets [10³/µL] × √ALT [U/L])<br/>"
     "Standard Cutoffs (<65 yrs): < 1.30 (Low Risk, >90% NPV), > 2.67 (High Risk F3-F4).<br/>"
     "Age-Adjusted Cutoff (>=65 yrs): Lower cutoff adjusted to < 2.00 to eliminate false positives (McPherson et al., 2017; AASLD 2023).",
     "<b>2. APRI (AST to Platelet Ratio Index):</b><br/>"
     "Formula: [(AST / AST_ULN) × 100] / Platelets<br/>"
     "Sex-Specific AST ULN: 35.0 U/L for females, 40.0 U/L for males.<br/>"
     "Cutoffs: < 0.50 (Low Risk), > 1.50 (Significant Fibrosis), > 2.00 (Cirrhosis F4).",
     "<b>3. De Ritis Ratio (De Ritis et al., 1957):</b><br/>"
     "Formula: AST / ALT. Ratio > 1.0 alerts to advanced fibrotic remodeling or alcoholic etiology."],
    col_w2
)
s6_c2 = make_card(
    "5-Level Dynamic Care-Gating Engine", "Implementation: stage_assessment_service.py",
    ["<b>• LEVEL 0: Risk / Prevention:</b> Normal biomarkers, metabolic risk present. Primary prevention, caloric balance, baseline tracking.",
     "<b>• LEVEL 1: Early / Lower-Risk (F0-F1):</b> Confirmed steatosis, low FIB-4 (<1.30). Focus on steatosis reversal via 5-10% weight loss and moderate aerobic routine.",
     "<b>• LEVEL 2: Elevated / Moderate Concern (F2):</b> Intermediate FIB-4 (1.30-2.67) or ALT > 56 U/L. Gated to anti-inflammatory nutrition and joint-friendly workouts.",
     "<b>• LEVEL 3: Advanced Fibrosis Concern (F3):</b> FIB-4 > 2.67 or APRI > 1.5. Sodium restricted (<2000 mg/day), heavy exertion contraindicated.",
     "<b>• LEVEL 4: Cirrhosis / Advanced Disease (F4):</b> Decompensated liver injury. Strict clinical supervision, strict sodium control (<1500 mg), NSAID ban."],
    col_w2
)

story.append(make_header_banner("Methodology — Model 2: Non-Invasive Fibrosis Calculators & Care Levels", "2. Proposed Methodology"))
story.append(Spacer(1, 10))
story.append(Table([[s6_c1, s6_c2]], colWidths=[col_w2, col_w2], style=[('VALIGN', (0,0), (-1,-1), 'TOP')]))
story.append(PageBreak())

# ==============================================================================
# SLIDE 7: Model 3 — OCR & NLP
# ==============================================================================
s7_c1 = make_card(
    "Document Ingestion & Multi-Engine OCR", "Implementation: ocr_service.py",
    ["<b>• Dual-Format Document Ingestion:</b> Supports direct patient uploads of digital PDF reports and phone camera images (JPEG/PNG).",
     "<b>• pdfplumber Text Extraction:</b> Direct extraction from native text-layer PDFs, preserving exact tabular column alignments.",
     "<b>• pytesseract OCR Fallback:</b> Grayscale conversion (L-mode) and contrast normalization before Tesseract OCR inference on scanned records.",
     "<b>• Noise & Artifact Filtering:</b> Strips scanner artifacts, watermarks, and non-ASCII printer characters to generate clean token streams.",
     "<b>• Zero Guesswork Architecture:</b> If OCR confidence is inadequate or extraction fails, safely halts and prompts manual user confirmation."],
    col_w2
)
s7_c2 = make_card(
    "Fuzzy NLP Parameter Matching Engine", "Implementation: lab_parser.py",
    ["<b>• 11 Canonical LFT Biomarkers:</b> ALT (SGPT), AST (SGOT), Alkaline Phosphatase (ALP), Gamma-GT (GGT), Total Bilirubin, Direct Bilirubin, Albumin, Total Protein, Platelets, Hemoglobin, INR.",
     "<b>• Multi-Alias Dictionaries:</b> Maps diverse hospital naming conventions (e.g. 'Alanine Aminotransferase', 'SGPT', 'ALT', 'S.G.P.T.') to standard keys.",
     "<b>• SequenceMatcher Fuzzy Logic:</b> Uses token similarity to tolerate OCR misrecognitions (e.g., 'SGP7' -> 'SGPT', 'A1T' -> 'ALT').",
     "<b>• Regex Numerical Value Extraction:</b> Captures decimal values, scientific notations, and handles bounding units (U/L, mg/dL, g/dL).",
     "<b>• Confidence Scoring & Alerting:</b> Calculates extraction confidence per parameter; alerts patients if values fall outside plausibility bounds."],
    col_w2
)

story.append(make_header_banner("Methodology — Model 3: Multimodal Lab Report Extraction (OCR + NLP)", "2. Proposed Methodology"))
story.append(Spacer(1, 10))
story.append(Table([[s7_c1, s7_c2]], colWidths=[col_w2, col_w2], style=[('VALIGN', (0,0), (-1,-1), 'TOP')]))
story.append(PageBreak())

# ==============================================================================
# SLIDE 8: Model 4 — Multilingual RAG
# ==============================================================================
s8_c1 = make_card(
    "Retrieval-Augmented Architecture", "Implementation: rag_service.py",
    ["<b>• Curated Clinical Knowledge Base:</b> Indexed repository of 11 verified clinical passages derived directly from AASLD 2023, ACG, and EASL Guidelines.",
     "<b>• Keyword & Semantic Retrieval:</b> Maps patient queries to verified passages covering MASLD reversal, transaminases, and fibrosis staging.",
     "<b>• Ground-Truth Only Constraint:</b> Google Gemini AI is strictly restricted to synthesize answers exclusively from retrieved knowledge passages.",
     "<b>• Deterministic Fallback Refusal:</b> If no passage matches, executes deterministic refusal: 'I do not have reliable information on that. Please consult a doctor.'",
     "<b>• 150-Word Length Ceiling:</b> Strict constraint preventing cognitive overload or speculative elaboration; maintains concise education."],
    col_w2
)
s8_c2 = make_card(
    "5-Tier Medical Guardrails & Multilingual Engine", "Patient Safety & Vernacular AI",
    ["<b>• Tier 1: Non-Diagnostic Enforcement:</b> Explicitly refuses to output medical diagnoses, prescribe brand drugs, or modify ongoing regimens.",
     "<b>• Tier 2: Emergency Symptom Interceptor:</b> Regex interceptor triggers instantly on red-flag keywords (hematemesis, severe pain, jaundice with fever).",
     "<b>• Tier 3: Localized Disclaimers:</b> Appends mandatory legal/clinical disclaimers to every response in the patient's selected language.",
     "<b>• Tier 4: Vernacular Multi-Language (EN/TA/HI):</b> Native prompt synthesis and audio generation in English, Tamil (தமிழ்), and Hindi (हिन्दी), incorporating localized food terms (e.g., idli, dal).",
     "<b>• Tier 5: Multi-Modal Speech AI:</b> Integrated with Web Speech API and backend gTTS/edge-tts pipelines for hands-free audio accessibility."],
    col_w2
)

story.append(make_header_banner("Methodology — Model 4: Guardrailed Multilingual RAG Health Assistant", "2. Proposed Methodology"))
story.append(Spacer(1, 10))
story.append(Table([[s8_c1, s8_c2]], colWidths=[col_w2, col_w2], style=[('VALIGN', (0,0), (-1,-1), 'TOP')]))
story.append(PageBreak())

# ==============================================================================
# SLIDE 9: Model 5 — 3D Digital Twin
# ==============================================================================
s9_c1 = make_card(
    "Procedural 3D Organ & Vascular Tree", "Implementation: LiverViewer3D.tsx",
    ["<b>• Dual-Lobe Anatomical Mesh:</b> Procedurally generated high-subdivision mesh modeling broad Right Lobe (V-VIII), tapered Left Lobe (II-IV), and Caudate Lobe (I).",
     "<b>• Anatomical Landmarks:</b> Accurately represents the Falciform Ligament sagittal cleft and inferior Gallbladder with cystic duct.",
     "<b>• Branching Vascular Tree:</b> Procedural CatmullRomCurve3 splines wrapped in TubeGeometry modeling Portal Vein, Hepatic Artery, and retrohepatic IVC.",
     "<b>• Zero-Latency In-Memory Geometry:</b> Eliminates heavy 50MB external GLB files; builds organ geometry and procedural micro-textures instantly in WebGL under 150KB.",
     "<b>• Raycasting Interaction:</b> Enables smooth 60 FPS user orbit rotation, zoom, segment hover detection, and detailed telemetry inspection."],
    col_w2
)
s9_c2 = make_card(
    "Biomarker-Bound Shaders & 4 Modes", "Dynamic Patient Physiology",
    ["<b>• Steatosis Infiltration Shader (#9e3b24):</b> Active for patient (ALT 85 U/L, Score 71.5): Shifts tissue from crimson (#7a1f1f) to yellowish-red with inflammatory glow (#4a1505) and lipid bump texture.",
     "<b>• Dynamic Perfusion Rhythm:</b> Organ pulse frequency dynamically binds to clinical state: 1.1 Hz (Healthy) -> 1.7 Hz (Steatotic Stress) -> 2.4 Hz (Fibrotic).",
     "<b>• ALT Biomarker Particles:</b> Generates 160 glowing amber particles drifting in the right lobe parenchyma proportional to transaminase elevation.",
     "<b>• 4 Interactive Chamber Modes:</b> Anatomical (wet tissue + 3D pins), Functional (68% transmission + vascular flow), Risk Map (transaminase heatmap), Health Status (floating 3D HUD pins).",
     "<b>• Real-Time SVG Telemetry Logo:</b> Replaces cartoon logos with an anatomical telemetry badge that pulses and shifts color across navbar and patient cards."],
    col_w2
)

story.append(make_header_banner("Methodology — Model 5: 3D Anatomical Digital Twin & Real-Time Telemetry", "2. Proposed Methodology"))
story.append(Spacer(1, 10))
story.append(Table([[s9_c1, s9_c2]], colWidths=[col_w2, col_w2], style=[('VALIGN', (0,0), (-1,-1), 'TOP')]))
story.append(PageBreak())

# ==============================================================================
# SLIDE 10: Comparison Table
# ==============================================================================
comp_headers = [
    Paragraph("<b>Paper Title & DOI</b>", style_card_sub),
    Paragraph("<b>Authors & Venue</b>", style_card_sub),
    Paragraph("<b>Dataset Used</b>", style_card_sub),
    Paragraph("<b>Core Methodology</b>", style_card_sub),
    Paragraph("<b>Reported Results</b>", style_card_sub),
    Paragraph("<b>LiverCare AI Advancement</b>", style_card_sub)
]

table_rows = [comp_headers]
raw_comp = [
    ("Classification & Staging of Chronic Liver Disease (10.1109/TBME.2012.2234117)", "Ribeiro et al. (IEEE TBME 2013)", "114 Hospital Patients (Ultrasound + Labs)", "Hierarchical Classifiers (CBC/UBC)", "Sensitivity: 92.3%\nSpecificity: 94.6%", "Adds longitudinal tracking, 3D anatomical organ reflection, and habit coaching."),
    ("Virtual Assistant Using LLMs & RAG for Medical Clinic (10.3390/app16020701)", "Tanasă et al. (MDPI 2026)", "Clinic operational logs & general Q&A", "Multi-Agentic RAG with Vector Search", "Task Comp: 94.2%\n87% Hallucination Drop", "Grounded specifically in AASLD liver guidelines with Tamil/Hindi vernacular support."),
    ("Noninvasive Index to Predict Liver Fibrosis (10.1002/hep.21178)", "Sterling et al. (Hepatology 2006)", "HALT-C Trial Cohort (832 HCV/HIV)", "Logistic Regression deriving FIB-4 Index", "AUROC: 0.765\nNPV: 90% (<1.45)", "Implements age-adjusted cutoffs (<2.00 for >=65 yrs) linked to diet/exercise gating."),
    ("Simple Noninvasive Index for Liver Cirrhosis (10.1053/jhep.2003.50346)", "Wai et al. (Hepatology 2003)", "462 Hepatitis C Patients (Michigan)", "AST to Platelet Ratio Index (APRI)", "AUROC: 0.80 (Fibrosis)\nAUROC: 0.89 (Cirrhosis)", "Uses sex-specific ULN baselines (35/40 U/L) integrated into real-time health scores."),
    ("Liver Disease Prediction with ML (10.1016/j.procs.2020.03.226)", "Lin et al. (Procedia CS 2020)", "Indian Liver Patient Dataset (583 cases)", "Random Forest, Naive Bayes, KNN, J48", "RF Accuracy: 75.86%\nSensitivity: 72.1%", "Operationalized into full-stack web app with automated OCR and daily habit loops."),
    ("ML Predictive Model for NAFLD: Cohort Study (10.1016/j.numecd.2024.02.004)", "Hu et al. (NMCD 2024)", "Beijing Health Cohort (22,140 cases)", "XGBoost, Random Forest on metabolic data", "XGBoost AUROC: 0.884\nAccuracy: 81.2%", "Translates annual risk prediction into continuous daily nutrition and food scanning.")
]

for row in raw_comp:
    table_rows.append([
        Paragraph(row[0], style_bullet),
        Paragraph(row[1], style_bullet),
        Paragraph(row[2], style_bullet),
        Paragraph(row[3], style_bullet),
        Paragraph(row[4], style_bullet),
        Paragraph(f"<b>{row[5]}</b>", style_bullet)
    ])

t10 = Table(table_rows, colWidths=[2.2 * inch, 1.8 * inch, 1.8 * inch, 1.9 * inch, 1.8 * inch, 2.4 * inch])
t10.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,0), TEAL),
    ('ALIGN', (0,0), (-1,-1), 'LEFT'),
    ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ('GRID', (0,0), (-1,-1), 0.8, BORDER_COLOR),
    ('TOPPADDING', (0,0), (-1,-1), 4),
    ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.HexColor('#F8FAFC'), WHITE]),
]))

story.append(make_header_banner("Empirical Comparison with Seminal Published Research Papers", "3. Implementation & Literature"))
story.append(Spacer(1, 10))
story.append(t10)
story.append(PageBreak())

# ==============================================================================
# SLIDE 11: Clinical Decision Support & Medication Safety
# ==============================================================================
s11_c1 = make_card(
    "5-Tier Prescription Safety Verification", "Implementation: safety_engine_service.py",
    ["<b><font color='#EF4444'>• 1. Patient Allergy Cross-Referencing (RED ALERT):</font></b><br/>Tokenizes patient reported allergies; instantly flags direct matches or class-level contraindications with high-severity red alerts.",
     "<b><font color='#F59E0B'>• 2. Duplicate Active Therapy Detection (AMBER ALERT):</font></b><br/>Prevents redundant prescriptions across identical pharmacological classes (e.g., dual statin or dual beta-blocker therapy).",
     "<b><font color='#F59E0B'>• 3. Drug-Drug Interaction Groups (DDI):</font></b><br/>Evaluates high-risk drug combinations commonly encountered in metabolic care (e.g., Statin + Gemfibrozil myopathy risk).",
     "<b><font color='#EF4444'>• 4. Hepatotoxicity & Liver Stage Gating (RED ALERT):</font></b><br/>Automatically checks proposed medications against patient active Liver Care Level. Bans hepatotoxic drugs and NSAIDs in Level 4 Cirrhosis.",
     "<b><font color='#F59E0B'>• 5. Renal Impairment Dosage Dosing (AMBER ALERT):</font></b><br/>Flags nephrotoxic compounds and prompts dose reduction if patient eGFR is compromised (<60 mL/min/1.73m²)."],
    col_w2
)
s11_c2 = make_card(
    "Physician Workflow & Patient Adherence", "Closing the Clinical Loop",
    ["<b>• Standardized Patient Instructions:</b> Automatically appends standardized administration instructions covering exact meal timing, hydration mandates (2.5L water daily), and alcohol prohibition.",
     "<b>• Mandatory Laboratory Monitoring Protocols:</b> Triggers automated prompts for repeat Liver Function Tests in 4-8 weeks whenever transaminase-altering drugs are prescribed.",
     "<b>• Medication Adherence Logging:</b> Patients log dose times with a single tap in the patient portal, building adherence streaks and health XP.",
     "<b>• Caregiver Missed-Dose Alerts:</b> If high-risk doses are skipped beyond grace periods, the Caregiver portal receives push notifications to intervene.",
     "<b>• Physician Decision Support Audit:</b> Maintains an immutable digital audit trail of all safety override reasons for medico-legal transparency."],
    col_w2
)

story.append(make_header_banner("Clinical Decision Support & Prescription Safety Engine", "2. Proposed Methodology"))
story.append(Spacer(1, 10))
story.append(Table([[s11_c1, s11_c2]], colWidths=[col_w2, col_w2], style=[('VALIGN', (0,0), (-1,-1), 'TOP')]))
story.append(PageBreak())

# ==============================================================================
# SLIDE 12: Research Paper Stage & Evaluation Roadmap
# ==============================================================================
s12_c1 = make_card(
    "Current Implementation & Verified Results", "Rigorous Scientific Accounting",
    ["<b>• Code-Verified & Functional:</b><br/>"
     "  - 17-feature Random Forest transaminase risk classifier<br/>"
     "  - Validated FIB-4, APRI, and De Ritis non-invasive calculators<br/>"
     "  - Dual-engine PDF/OCR laboratory report extractor<br/>"
     "  - 5-tier safety-guardrailed RAG assistant in EN, TA, HI<br/>"
     "  - WebGL 3D anatomical digital twin with dynamic shaders<br/>"
     "  - Full-stack Next.js/FastAPI tri-portal microservice suite",
     "<b>• Empirical Baseline Results:</b><br/>"
     "  - Random Forest Test Accuracy: 66.8% on noise-injected synthetic benchmark<br/>"
     "  - Full-stack build compiled cleanly (31 Next.js routes, 0 errors)<br/>"
     "  - Sub-50ms local API response times on FastAPI backend",
     "<b><font color='#EF4444'>• Scientific Integrity Principle:</font></b><br/>No invented patient outcomes, clinical trial claims, or fabricated accuracy. The current implementation is strictly characterized as a functioning clinical decision-support prototype."],
    col_w2
)
s12_c2 = make_card(
    "Pending Experiments Required for Publication", "IEEE Conference Experimental Protocol",
    ["<b><font color='#EF4444'>• Experiment 1: Real-World Clinical Benchmark Validation</font></b><br/>Benchmark the Random Forest model against the Indian Liver Patient Dataset (ILPD, 583 patients) and NHANES cohorts, measuring ROC-AUC, Sensitivity, Specificity, and F1-Score.",
     "<b><font color='#EF4444'>• Experiment 2: OCR Extraction Accuracy & Error Rates</font></b><br/>Evaluate lab report parameter extraction across 50 diverse hospital PDF and scanned formats, reporting Character Error Rate (CER), Word Error Rate (WER), and field extraction F1-score.",
     "<b><font color='#EF4444'>• Experiment 3: RAG Clinical Groundedness & Hallucination Audit</font></b><br/>Conduct a blind review with medical professionals evaluating factual correctness, safety guardrail compliance, and emergency triage interception across 100 clinical prompts.",
     "<b><font color='#EF4444'>• Experiment 4: Multilingual Translation & Speech Quality</font></b><br/>Measure BLEU/ROUGE translation metrics and Speech-to-Text Word Error Rate (WER) across regional Tamil and Hindi medical dialects.",
     "<b><font color='#EF4444'>• Experiment 5: Clinician Usability & Workload Study</font></b><br/>Measure System Usability Scale (SUS) scores and NASA-TLX cognitive workload metrics among medical interns using the Physician Portal."],
    col_w2
)

story.append(make_header_banner("Research Paper Stage & Experimental Evaluation Roadmap", "4. Research Paper Stage"))
story.append(Spacer(1, 10))
story.append(Table([[s12_c1, s12_c2]], colWidths=[col_w2, col_w2], style=[('VALIGN', (0,0), (-1,-1), 'TOP')]))
story.append(PageBreak())

# ==============================================================================
# SLIDE 13: Product Stage — Walkthrough
# ==============================================================================
p_imgs = []
if os.path.exists("/Users/arunvishwa/p1.jpeg"):
    p_imgs.append(RLImage("/Users/arunvishwa/p1.jpeg", width=5.6 * inch, height=3.0 * inch))
if os.path.exists("/Users/arunvishwa/p2.jpeg"):
    p_imgs.append(RLImage("/Users/arunvishwa/p2.jpeg", width=5.6 * inch, height=3.0 * inch))

img_row = Table([p_imgs], colWidths=[5.9 * inch, 5.9 * inch]) if len(p_imgs) == 2 else Spacer(1, 10)

s13_bottom_card = make_card(
    "Live Production Ecosystem (Dockerized)", "Active URLs: Frontend http://localhost:3000 · Backend API http://localhost:8000/docs",
    ["<b>• Patient Experience:</b> Interactive 3D anatomical organ reflection, radial health score (71.5/100), LFT fluid metric cards, Bilirubin waveform chart, and daily habit tracking.",
     "<b>• Gamification Suite:</b> Interactive Plate Builder nutrition game, Liver Quiz, Grocery selection mini-game, and daily health missions awarding XP.",
     "<b>• Physician Decision Support:</b> Comprehensive patient overview, automated fibrosis calculation, and structured e-prescription writing with real-time contraindication alerts.",
     "<b>• Deployment Topology:</b> 4 active Docker containers: Next.js 14 Web, FastAPI Backend, PostgreSQL 16 DB, and Redis 7 Cache. Verified sub-50ms local API response times."],
    PAGE_WIDTH - 1.4 * inch
)

story.append(make_header_banner("Product Stage: Deployed Application & Live Dashboard Walkthrough", "5. Product Stage"))
story.append(Spacer(1, 8))
story.append(img_row)
story.append(Spacer(1, 8))
story.append(s13_bottom_card)
story.append(PageBreak())

# ==============================================================================
# SLIDE 14: Conclusion & References (Dark)
# ==============================================================================
s14_c1 = make_card(
    "Project Conclusion & Future Roadmap", "Transforming Chronic Liver Care",
    ["<b>• Integrated Paradigm:</b> LiverCare AI shifts liver healthcare from episodic, confusing laboratory visits to continuous, intelligent, evidence-grounded companion support.",
     "<b>• Clinical Soundness:</b> Bridges machine learning non-linear risk classification with established medical guidelines (FIB-4, APRI, AASLD) to guarantee physician and patient trust.",
     "<b>• Patient Agency & Empowerment:</b> Empowers patients to understand transaminases, adhere to medications, and adopt sustainable lifestyle modifications through 3D visualization and gamification.",
     "<b>• Future Technical Roadmap:</b><br/>"
     "  - Mobile Edge Vision: Real-time on-device food calorie and nutrient recognition using YOLOv8.<br/>"
     "  - Imaging Integration: Ingestion of transient elastography (FibroScan kPa) and abdominal ultrasound.<br/>"
     "  - Prospective Clinical Pilots: Initiating IRB-approved usability and clinical outcome trials in collaborating university hospitals."],
    col_w2, bg_color=SLATE_CARD, border_color=TEAL, is_dark=True
)

s14_c2 = make_card(
    "Verified Scholarly References (IEEE Style)", "Key Foundation Citations",
    ["[1] R. T. Ribeiro, R. T. Marinho, and J. M. Sanches, 'Classification and Staging of Chronic Liver Disease From Multimodal Data,' IEEE Trans. Biomed. Eng., vol. 60, no. 5, pp. 1336–1344, 2013.",
     "[2] A.-M. Tanasă, S.-V. Oprea, and A. Bâra, 'Designing an Architecture of a Multi-Agentic AI Virtual Assistant Using LLMs and RAG for a Medical Clinic,' Appl. Sci., vol. 16, no. 2, art. 701, 2026.",
     "[3] R. K. Sterling et al., 'Development of a simple noninvasive index to predict significant fibrosis in HIV/HCV,' Hepatology, vol. 43, no. 6, pp. 1317–1325, 2006.",
     "[4] C. T. Wai et al., 'A simple noninvasive index can predict both significant fibrosis and cirrhosis in HCV,' Hepatology, vol. 38, no. 2, pp. 518–526, 2003.",
     "[5] S. Lin et al., 'Software-based Prediction of Liver Disease with Feature Selection and Classification Techniques,' Procedia Comput. Sci., vol. 167, pp. 1970–1977, 2020.",
     "[6] X. Hu et al., 'Establishment of a machine learning predictive model for NAFLD: A longitudinal cohort study,' Nutr. Metab. Cardiovasc. Dis., vol. 34, no. 6, pp. 1420–1428, 2024.",
     "[7] Q. Yang et al., 'Advancing NAFLD prediction: ML approach integrating SHAP interpretability,' Front. Endocrinol., vol. 15, art. 1450317, 2024.",
     "[8] M. E. Rinella et al., 'AASLD Practice Guidance on NAFLD,' Hepatology, vol. 77, no. 5, pp. 1797–1835, 2023."],
    col_w2, bg_color=SLATE_CARD, border_color=TEAL, is_dark=True
)

s14_content = [
    Table([[s14_c1, s14_c2]], colWidths=[col_w2, col_w2], style=[('VALIGN', (0,0), (-1,-1), 'TOP')])
]
s14_wrapper = Table([[s14_content]], colWidths=[PAGE_WIDTH - 1.4 * inch])
s14_wrapper.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,-1), NAVY),
    ('TOPPADDING', (0,0), (-1,-1), 12),
    ('LEFTPADDING', (0,0), (-1,-1), 12),
    ('RIGHTPADDING', (0,0), (-1,-1), 12),
    ('BOTTOMPADDING', (0,0), (-1,-1), 12),
]))

story.append(make_header_banner("Conclusion, Future Roadmap & Scholarly References", "6. Conclusion & References"))
story.append(Spacer(1, 10))
story.append(s14_wrapper)

doc.build(story, canvasmaker=NumberedCanvas)
print("Medical_Project_Presentation.pdf generated successfully via ReportLab at", PDF_PATH)
