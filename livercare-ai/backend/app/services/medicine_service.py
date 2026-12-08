import logging
import uuid
from typing import List, Optional

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.medicine import Medicine, MedicineCategory

logger = logging.getLogger(__name__)

# Development Seed Dataset (Section 32)
SEED_CATEGORIES = [
    {
        "category_id": "CAT-HEPATOPROTECTIVE",
        "name": "Hepatoprotective & Bile Acids",
        "description": "Agents directly targeting hepatocellular protection, membrane stabilization, and bile acid homeostasis.",
        "display_order": 1,
    },
    {
        "category_id": "CAT-ANTIOXIDANT",
        "name": "Antioxidants & Phytomedicine",
        "description": "Lipophilic antioxidants and phytopharmaceuticals targeting hepatic oxidative stress and lipid peroxidation.",
        "display_order": 2,
    },
    {
        "category_id": "CAT-PPAR-INSULIN",
        "name": "Insulin Sensitizers & PPAR Agonists",
        "description": "Therapeutics reversing peripheral and hepatic insulin resistance, promoting visceral fat redistribution.",
        "display_order": 3,
    },
    {
        "category_id": "CAT-INCRETIN-GLP1",
        "name": "Incretins & GLP-1 Receptor Agonists",
        "description": "Gut-derived incretin mimetics driving significant weight reduction and steatohepatitis histological resolution.",
        "display_order": 4,
    },
    {
        "category_id": "CAT-DUAL-PPAR",
        "name": "Dual PPAR Agonists (alpha/gamma)",
        "description": "Dual target agents addressing both lipid abnormalities (PPAR-alpha) and insulin resistance (PPAR-gamma).",
        "display_order": 5,
    },
    {
        "category_id": "CAT-STATINS-LIPIDS",
        "name": "Statins & Lipid Regulators",
        "description": "HMG-CoA reductase inhibitors and lipid regulators for cardiovascular risk reduction in steatotic liver disease.",
        "display_order": 6,
    },
    {
        "category_id": "CAT-SGLT2",
        "name": "SGLT2 Inhibitors",
        "description": "Renal glucose co-transporter inhibitors reducing visceral adiposity and cardiovascular-renal mortality.",
        "display_order": 7,
    },
    {
        "category_id": "CAT-ANALGESICS",
        "name": "Analgesics & Antipyretics",
        "description": "General pain and fever relievers requiring strict hepatic dose caps and liver safety monitoring.",
        "display_order": 8,
    },
]

SEED_MEDICINES = [
    {
        "medicine_id": "MED-UDCA-01",
        "name": "Ursodeoxycholic Acid (UDCA)",
        "generic_name": "Ursodeoxycholic Acid / Ursodiol",
        "brand_name": "Udiliv / Ursochol",
        "category_code": "CAT-HEPATOPROTECTIVE",
        "category": "Hepatoprotective & Bile Acids",
        "therapeutic_class": "Hydrophilic Bile Acid Derivative",
        "indications": [
            "Metabolic Dysfunction-Associated Steatohepatitis (MASH)",
            "Cholestatic liver disease",
            "Elevated serum transaminases (ALT/AST)",
        ],
        "available_dosages": ["150 mg", "300 mg", "450 mg", "600 mg"],
        "common_frequencies": ["Twice daily (BD)", "Three times daily (TDS)", "Once daily (OD)"],
        "default_duration_options": ["30 days", "60 days", "90 days"],
        "route": "Oral",
        "form": "Tablet",
        "liver_relevance": "primary_masld",
        "requires_lab_monitoring": True,
        "monitoring_parameters": ["ALT", "AST", "Total Bilirubin", "Alkaline Phosphatase"],
        "contraindications": [
            "Complete biliary obstruction",
            "Calcified radiopaque gallstones",
            "Severe hepatic decompensation",
        ],
        "warnings": [
            "Monitor ALT and AST periodically during initial therapy.",
            "Dose adjustment recommended in severe renal impairment.",
        ],
        "interaction_groups": [
            "Aluminium-based antacids (decrease absorption)",
            "Bile acid sequestrants (Cholestyramine)",
            "Estrogen oral contraceptives",
        ],
    },
    {
        "medicine_id": "MED-VITE-02",
        "name": "Vitamin E (d-alpha-tocopherol)",
        "generic_name": "d-alpha-tocopherol",
        "brand_name": "Evion / Tocopher",
        "category_code": "CAT-ANTIOXIDANT",
        "category": "Antioxidants & Phytomedicine",
        "therapeutic_class": "Lipophilic Antioxidant / Hepatoprotective Vitamin",
        "indications": [
            "Biopsy-proven MASH in non-diabetic adults (AASLD Grade 1A Evidence)",
            "Reduction of hepatic lipid peroxidation & necroinflammation",
        ],
        "available_dosages": ["400 IU", "800 IU"],
        "common_frequencies": ["Once daily (OD)", "Twice daily (BD)"],
        "default_duration_options": ["30 days", "90 days", "180 days"],
        "route": "Oral",
        "form": "Softgel Capsule",
        "liver_relevance": "primary_masld",
        "requires_lab_monitoring": True,
        "monitoring_parameters": ["ALT", "AST", "Coagulation Profile (PT/INR)"],
        "contraindications": [
            "Uncontrolled bleeding diathesis",
            "Hypoprothrombinemia due to vitamin K deficiency",
        ],
        "warnings": [
            "High doses (>= 800 IU/day) should be weighed against cardiovascular/prostate safety in long-term use.",
            "May enhance anticoagulant response of warfarin.",
        ],
        "interaction_groups": [
            "Oral anticoagulants (Warfarin)",
            "Antiplatelet agents",
        ],
    },
    {
        "medicine_id": "MED-PIO-03",
        "name": "Pioglitazone",
        "generic_name": "Pioglitazone Hydrochloride",
        "brand_name": "Actos / Pioz",
        "category_code": "CAT-PPAR-INSULIN",
        "category": "Insulin Sensitizers & PPAR Agonists",
        "therapeutic_class": "Thiazolidinedione (PPAR-gamma Agonist)",
        "indications": [
            "MASH with Type 2 Diabetes (AASLD/EASL supported)",
            "Visceral adiposity & hepatic steatosis resolution",
            "Peripheral & hepatic insulin resistance",
        ],
        "available_dosages": ["15 mg", "30 mg", "45 mg"],
        "common_frequencies": ["Once daily (OD)"],
        "default_duration_options": ["30 days", "90 days", "180 days"],
        "route": "Oral",
        "form": "Tablet",
        "liver_relevance": "cardiometabolic_support",
        "requires_lab_monitoring": True,
        "monitoring_parameters": ["ALT", "AST", "HbA1c", "Body Weight & Edema Check"],
        "contraindications": [
            "NYHA Class III or IV Congestive Heart Failure",
            "Active bladder cancer or uninvestigated macroscopic hematuria",
        ],
        "warnings": [
            "Assess for fluid retention, peripheral edema, and weight gain.",
            "Perform baseline and periodic liver enzyme testing; discontinue if jaundice occurs.",
        ],
        "interaction_groups": [
            "CYP2C8 inhibitors (Gemfibrozil)",
            "CYP2C8 inducers (Rifampin)",
        ],
    },
    {
        "medicine_id": "MED-SEMA-04",
        "name": "Semaglutide",
        "generic_name": "Semaglutide",
        "brand_name": "Ozempic / Wegovy / Rybelsus",
        "category_code": "CAT-INCRETIN-GLP1",
        "category": "Incretins & GLP-1 Receptor Agonists",
        "therapeutic_class": "Glucagon-Like Peptide-1 (GLP-1) Receptor Agonist",
        "indications": [
            "Type 2 Diabetes with overweight/obesity",
            "Metabolic steatohepatitis (MASH) resolution without fibrosis worsening",
            "Cardiovascular risk reduction in metabolic syndrome",
        ],
        "available_dosages": ["0.25 mg/week", "0.5 mg/week", "1.0 mg/week", "2.4 mg/week", "3 mg oral", "7 mg oral", "14 mg oral"],
        "common_frequencies": ["Once weekly (subcutaneous)", "Once daily (oral)"],
        "default_duration_options": ["30 days", "90 days"],
        "route": "Subcutaneous / Oral",
        "form": "Pre-filled Pen / Tablet",
        "liver_relevance": "cardiometabolic_support",
        "requires_lab_monitoring": True,
        "monitoring_parameters": ["HbA1c", "Fasting Glucose", "Lipase / Amylase (if abdominal pain)", "eGFR"],
        "contraindications": [
            "Personal or family history of medullary thyroid carcinoma (MTC)",
            "Multiple Endocrine Neoplasia syndrome type 2 (MEN 2)",
        ],
        "warnings": [
            "Titrate slowly to minimize gastrointestinal adverse effects (nausea, reflux).",
            "Monitor for persistent, severe abdominal pain indicative of pancreatitis.",
        ],
        "interaction_groups": [
            "Oral medications requiring rapid gastrointestinal absorption (delayed gastric emptying)",
        ],
    },
    {
        "medicine_id": "MED-SARO-05",
        "name": "Saroglitazar",
        "generic_name": "Saroglitazar Magnesium",
        "brand_name": "Lipaglyn / Bilypsa",
        "category_code": "CAT-DUAL-PPAR",
        "category": "Dual PPAR Agonists (alpha/gamma)",
        "therapeutic_class": "Dual Peroxisome Proliferator-Activated Receptor Agonist",
        "indications": [
            "Non-Alcoholic Fatty Liver Disease (NAFLD/MASLD)",
            "Non-Alcoholic Steatohepatitis (NASH/MASH)",
            "Diabetic dyslipidemia with hypertriglyceridemia",
        ],
        "available_dosages": ["2 mg", "4 mg"],
        "common_frequencies": ["Once daily (OD)"],
        "default_duration_options": ["30 days", "60 days", "90 days"],
        "route": "Oral",
        "form": "Tablet",
        "liver_relevance": "primary_masld",
        "requires_lab_monitoring": True,
        "monitoring_parameters": ["ALT", "AST", "Serum Triglycerides", "eGFR"],
        "contraindications": [
            "Known hypersensitivity to saroglitazar",
            "Active severe liver disease with persistent transaminases > 3x ULN",
        ],
        "warnings": [
            "Perform baseline LFTs and monitor at 12-week intervals.",
            "Approved by CDSCO for NAFLD/NASH in India.",
        ],
        "interaction_groups": [
            "CYP3A4 substrates",
            "Other fibrates",
        ],
    },
    {
        "medicine_id": "MED-ATOR-06",
        "name": "Atorvastatin",
        "generic_name": "Atorvastatin Calcium",
        "brand_name": "Lipitor / Atorva / Storvas",
        "category_code": "CAT-STATINS-LIPIDS",
        "category": "Statins & Lipid Regulators",
        "therapeutic_class": "HMG-CoA Reductase Inhibitor",
        "indications": [
            "Hypercholesterolemia and dyslipidemia in MASLD",
            "Cardiovascular disease risk reduction in steatotic liver disease",
        ],
        "available_dosages": ["10 mg", "20 mg", "40 mg", "80 mg"],
        "common_frequencies": ["Once daily at bedtime (OD)"],
        "default_duration_options": ["30 days", "90 days", "180 days"],
        "route": "Oral",
        "form": "Tablet",
        "liver_relevance": "lipid_management",
        "requires_lab_monitoring": True,
        "monitoring_parameters": ["ALT", "AST", "Lipid Profile (LDL, HDL, TG)", "Creatine Kinase (if myalgia)"],
        "contraindications": [
            "Active decompensated liver disease (unexplained persistent transaminases > 3x ULN)",
            "Pregnancy and lactation",
        ],
        "warnings": [
            "Statins are safe and strongly indicated in MASLD to reduce cardiovascular mortality.",
            "Recheck liver enzymes if symptoms of hepatotoxicity develop (AASLD Guidance).",
        ],
        "interaction_groups": [
            "Strong CYP3A4 inhibitors (Clarithromycin, Itraconazole)",
            "Grapefruit juice in large amounts",
            "Cyclosporine",
        ],
    },
    {
        "medicine_id": "MED-MET-07",
        "name": "Metformin",
        "generic_name": "Metformin Hydrochloride",
        "brand_name": "Glucophage / Glycomet / Riomet",
        "category_code": "CAT-PPAR-INSULIN",
        "category": "Insulin Sensitizers & PPAR Agonists",
        "therapeutic_class": "Biguanide Antidiabetic Agent",
        "indications": [
            "Type 2 Diabetes Mellitus with hepatic steatosis",
            "Metabolic syndrome and peripheral insulin resistance",
        ],
        "available_dosages": ["500 mg", "850 mg", "1000 mg", "500 mg SR", "1000 mg SR"],
        "common_frequencies": ["Once daily (OD)", "Twice daily with meals (BD)"],
        "default_duration_options": ["30 days", "90 days"],
        "route": "Oral",
        "form": "Tablet",
        "liver_relevance": "cardiometabolic_support",
        "requires_lab_monitoring": True,
        "monitoring_parameters": ["eGFR (Serum Creatinine)", "HbA1c", "Serum Vitamin B12"],
        "contraindications": [
            "Severe renal impairment (eGFR < 30 mL/min/1.73m²)",
            "Acute or chronic metabolic acidosis / lactic acidosis",
            "Severe hepatic failure",
        ],
        "warnings": [
            "Assess renal function prior to starting and at least annually.",
            "Temporarily discontinue before iodinated radiocontrast procedures.",
        ],
        "interaction_groups": [
            "Cationic drugs (Cimetidine)",
            "Excessive alcohol consumption (increases risk of lactic acidosis)",
        ],
    },
    {
        "medicine_id": "MED-SILY-08",
        "name": "Silymarin (Milk Thistle Extract)",
        "generic_name": "Purified Flavonolignans of Silybum marianum",
        "brand_name": "Silybon / Legalon",
        "category_code": "CAT-ANTIOXIDANT",
        "category": "Antioxidants & Phytomedicine",
        "therapeutic_class": "Hepatoprotective Phytomedicine",
        "indications": [
            "Supportive antioxidant therapy in chronic steatotic liver disease",
            "Adjunctive protection against hepatic oxidative stress and lipid peroxidation",
        ],
        "available_dosages": ["70 mg", "140 mg"],
        "common_frequencies": ["Twice daily (BD)", "Three times daily (TDS)"],
        "default_duration_options": ["30 days", "60 days", "90 days"],
        "route": "Oral",
        "form": "Capsule / Tablet",
        "liver_relevance": "antioxidant_hepatoprotective",
        "requires_lab_monitoring": False,
        "monitoring_parameters": ["ALT", "AST (routine annual checks)"],
        "contraindications": [
            "Known hypersensitivity to Asteraceae / Compositae family plants",
        ],
        "warnings": [
            "Used as supportive adjunctive therapy; does not replace lifestyle modification.",
            "Mild laxative effect reported in rare cases.",
        ],
        "interaction_groups": [
            "Potential weak CYP2C9 modulation (minimal clinical significance)",
        ],
    },
    {
        "medicine_id": "MED-EMPA-09",
        "name": "Empagliflozin",
        "generic_name": "Empagliflozin",
        "brand_name": "Jardiance / Gibtulio",
        "category_code": "CAT-SGLT2",
        "category": "SGLT2 Inhibitors",
        "therapeutic_class": "Sodium-Glucose Co-Transporter 2 (SGLT2) Inhibitor",
        "indications": [
            "Type 2 Diabetes Mellitus with high cardiometabolic risk",
            "Reduction of visceral adiposity & hepatic steatosis index",
            "Cardiovascular and heart failure risk mitigation",
        ],
        "available_dosages": ["10 mg", "25 mg"],
        "common_frequencies": ["Once daily in the morning (OD)"],
        "default_duration_options": ["30 days", "90 days"],
        "route": "Oral",
        "form": "Tablet",
        "liver_relevance": "cardiometabolic_support",
        "requires_lab_monitoring": True,
        "monitoring_parameters": ["eGFR", "Fasting Blood Glucose", "Serum Electrolytes", "Blood Pressure"],
        "contraindications": [
            "Dialysis or end-stage renal disease",
            "History of severe hypersensitivity to empagliflozin",
        ],
        "warnings": [
            "Assess volume status before initiation; may cause intravascular volume depletion.",
            "Counsel patients on genital hygiene to prevent mycotic infections.",
        ],
        "interaction_groups": [
            "Loop and thiazide diuretics (potentiates volume depletion)",
            "Insulin / Insulin secretagogues (increased hypoglycemia risk)",
        ],
    },
    {
        "medicine_id": "MED-PARA-10",
        "name": "Paracetamol / Acetaminophen (Strict Hepatic Cap)",
        "generic_name": "Acetaminophen / Paracetamol",
        "brand_name": "Dolo 650 / Crocin / Tylenol",
        "category_code": "CAT-ANALGESICS",
        "category": "Analgesics & Antipyretics",
        "therapeutic_class": "Non-Opioid Analgesic & Antipyretic",
        "indications": [
            "Mild to moderate pain relief",
            "Fever reduction",
        ],
        "available_dosages": ["325 mg", "500 mg", "650 mg"],
        "common_frequencies": ["Every 6 to 8 hours as needed (SOS)"],
        "default_duration_options": ["3 days", "5 days"],
        "route": "Oral",
        "form": "Tablet",
        "liver_relevance": "cautious_hepatotoxic",
        "requires_lab_monitoring": True,
        "monitoring_parameters": ["ALT", "AST", "Total Daily Dose (Strict < 2g/day in liver disease)"],
        "contraindications": [
            "Severe acute hepatic impairment / acute liver failure",
            "Active decompensated cirrhosis with jaundice",
            "Heavy chronic alcohol consumption",
        ],
        "warnings": [
            "STRICT HEPATIC DOSE LIMITATION: Daily dose must NOT exceed 2 grams (2000 mg) per 24 hours in patients with chronic liver disease, steatohepatitis, or cirrhosis.",
            "Overdose causes severe centrilobular hepatocyte necrosis via toxic NAPQI metabolite accumulation.",
        ],
        "interaction_groups": [
            "Alcohol (synergistic hepatotoxicity)",
            "Isoniazid (enhances CYP2E1 hepatotoxicity)",
            "Warfarin (prolonged high doses may increase INR)",
        ],
    },
]


async def seed_medicine_library(db: AsyncSession) -> dict:
    """
    Populate development seed medicines and categories (Section 32).
    Idempotent: skips if already populated.
    """
    cat_map = {}
    created_cats = 0
    created_meds = 0

    # 1. Seed Categories
    for cat_data in SEED_CATEGORIES:
        res = await db.execute(
            select(MedicineCategory).where(
                or_(
                    MedicineCategory.category_id == cat_data["category_id"],
                    MedicineCategory.name == cat_data["name"],
                )
            )
        )
        existing = res.scalar_one_or_none()
        if not existing:
            cat = MedicineCategory(
                category_id=cat_data["category_id"],
                name=cat_data["name"],
                description=cat_data["description"],
                display_order=cat_data["display_order"],
                active=True,
            )
            db.add(cat)
            await db.flush()
            cat_map[cat_data["category_id"]] = cat
            created_cats += 1
        else:
            cat_map[cat_data["category_id"]] = existing

    # 2. Seed Medicines
    for med_data in SEED_MEDICINES:
        res = await db.execute(
            select(Medicine).where(Medicine.medicine_id == med_data["medicine_id"])
        )
        existing = res.scalar_one_or_none()
        if not existing:
            category_obj = cat_map.get(med_data["category_code"])
            med = Medicine(
                medicine_id=med_data["medicine_id"],
                name=med_data["name"],
                generic_name=med_data["generic_name"],
                brand_name=med_data["brand_name"],
                category_id=category_obj.id if category_obj else None,
                category=med_data["category"],
                therapeutic_class=med_data["therapeutic_class"],
                indications=med_data["indications"],
                available_dosages=med_data["available_dosages"],
                common_frequencies=med_data["common_frequencies"],
                default_duration_options=med_data["default_duration_options"],
                route=med_data["route"],
                form=med_data["form"],
                liver_relevance=med_data["liver_relevance"],
                requires_lab_monitoring=med_data["requires_lab_monitoring"],
                monitoring_parameters=med_data["monitoring_parameters"],
                contraindications=med_data["contraindications"],
                warnings=med_data["warnings"],
                interaction_groups=med_data["interaction_groups"],
                active=True,
                is_development_data=True,
                data_notice="DEMO / DEVELOPMENT DATA — not a validated clinical formulary",
            )
            db.add(med)
            created_meds += 1

    await db.commit()
    logger.info(
        f"Medicine Library Seeded: {created_cats} new categories, {created_meds} new medicines."
    )
    return {"created_categories": created_cats, "created_medicines": created_meds}


async def list_categories(db: AsyncSession) -> List[dict]:
    """Retrieve all active medicine categories with medicine counts."""
    res = await db.execute(
        select(MedicineCategory)
        .where(MedicineCategory.active == True)
        .order_by(MedicineCategory.display_order.asc())
    )
    categories = list(res.scalars().all())

    result = []
    for cat in categories:
        med_res = await db.execute(
            select(Medicine).where(Medicine.category_id == cat.id, Medicine.active == True)
        )
        count = len(list(med_res.scalars().all()))
        result.append(
            {
                "id": cat.id,
                "category_id": cat.category_id,
                "name": cat.name,
                "description": cat.description,
                "display_order": cat.display_order,
                "active": cat.active,
                "medicines_count": count,
            }
        )
    return result


async def search_medicines(
    db: AsyncSession,
    q: Optional[str] = None,
    category: Optional[str] = None,
    clinical_context: Optional[str] = None,
    requires_monitoring: Optional[bool] = None,
) -> List[Medicine]:
    """
    Search and filter the Medicine Library (Section 10 & 11).
    Supports category, keyword, clinical context, and lab monitoring filtering.
    """
    stmt = select(Medicine).where(Medicine.active == True)

    # 1. Category Filter
    if category and category.strip() and category.lower() != "all":
        stmt = stmt.where(
            or_(
                Medicine.category.ilike(f"%{category.strip()}%"),
                Medicine.category_id.in_(
                    select(MedicineCategory.id).where(
                        or_(
                            MedicineCategory.category_id == category.strip(),
                            MedicineCategory.name.ilike(f"%{category.strip()}%"),
                        )
                    )
                ),
            )
        )

    # 2. Fatty Liver Clinical Context Filter (Section 11)
    if clinical_context and clinical_context.strip() and clinical_context.lower() != "all":
        ctx = clinical_context.strip().lower()
        if ctx in ["primary_masld", "masld_first_line", "masld"]:
            stmt = stmt.where(Medicine.liver_relevance == "primary_masld")
        elif ctx in ["cardiometabolic_support", "cardiometabolic"]:
            stmt = stmt.where(Medicine.liver_relevance == "cardiometabolic_support")
        elif ctx in ["lipid_management", "lipid"]:
            stmt = stmt.where(Medicine.liver_relevance == "lipid_management")
        elif ctx in ["antioxidant_hepatoprotective", "antioxidant"]:
            stmt = stmt.where(Medicine.liver_relevance.in_(["antioxidant_hepatoprotective", "primary_masld"]))
        elif ctx in ["cautious_hepatotoxic", "caution"]:
            stmt = stmt.where(Medicine.liver_relevance == "cautious_hepatotoxic")
        elif ctx == "requires_monitoring":
            stmt = stmt.where(Medicine.requires_lab_monitoring == True)

    # 3. Requires Lab Monitoring Filter
    if requires_monitoring is not None:
        stmt = stmt.where(Medicine.requires_lab_monitoring == requires_monitoring)

    # 4. Keyword Query
    if q and q.strip():
        term = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Medicine.name.ilike(term),
                Medicine.generic_name.ilike(term),
                Medicine.brand_name.ilike(term),
                Medicine.therapeutic_class.ilike(term),
                Medicine.medicine_id.ilike(term),
            )
        )

    stmt = stmt.order_by(Medicine.name.asc())
    res = await db.execute(stmt)
    return list(res.scalars().all())


async def get_medicine_by_id(db: AsyncSession, identifier: str) -> Optional[Medicine]:
    """Fetch medicine by internal UUID or medicine_id."""
    try:
        uuid_obj = uuid.UUID(identifier)
        res = await db.execute(select(Medicine).where(Medicine.id == uuid_obj))
        med = res.scalar_one_or_none()
        if med:
            return med
    except ValueError:
        pass

    res = await db.execute(select(Medicine).where(Medicine.medicine_id == identifier))
    return res.scalar_one_or_none()
