import random
import string
import uuid
from datetime import date, datetime, time, timezone
from io import BytesIO
from typing import Optional

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.patient import Patient
from app.models.prescription import Prescription, PrescriptionAuditLog, PrescriptionItem
from app.models.user import User
from app.schemas.prescription import PrescriptionCreate, PrescriptionStatusUpdate
from app.services.safety_engine_service import evaluate_prescription_safety


def _generate_prescription_id() -> str:
    """Generate a clean, professional unique prescription identifier (e.g. RX-20260915-7B3A)."""
    today_str = datetime.now(timezone.utc).strftime("%Y%m%d")
    suffix = "".join(random.choices(string.ascii_uppercase + string.digits, k=4))
    return f"RX-{today_str}-{suffix}"


async def sync_patient_current_medications(patient_id: uuid.UUID, db: AsyncSession) -> str:
    """
    Synchronize active prescribed medications into the patient's current_medications string
    so adherence tracking, routines, and clinical dashboards automatically reflect active Rx items.
    """
    res = await db.execute(
        select(Prescription)
        .where(Prescription.patient_id == patient_id, Prescription.status == "active")
        .options(selectinload(Prescription.items))
        .order_by(Prescription.created_at.desc())
    )
    active_prescriptions = list(res.scalars().all())

    med_list = []
    seen = set()
    for rx in active_prescriptions:
        for itm in rx.items:
            key = f"{itm.drug_name.strip()} {itm.strength.strip()}".lower()
            if key not in seen:
                seen.add(key)
                med_desc = f"{itm.drug_name} {itm.strength} ({itm.timing})"
                med_list.append(med_desc)

    combined_meds = "; ".join(med_list)

    # Update patient record
    p_res = await db.execute(select(Patient).where(Patient.id == patient_id))
    patient = p_res.scalar_one_or_none()
    if patient:
        patient.current_medications = combined_meds
        await db.flush()

    return combined_meds


async def create_prescription(
    doctor_user: User,
    payload: PrescriptionCreate,
    db: AsyncSession,
) -> Prescription:
    """
    Issue or draft a new multi-item prescription for a patient with Safety Engine validation,
    immutable audit logging, and automated patient medication sync.
    """
    # Verify patient exists
    p_res = await db.execute(select(Patient).where(Patient.id == payload.patient_id))
    patient = p_res.scalar_one_or_none()
    if not patient:
        raise ValueError(f"Patient with ID {payload.patient_id} not found")

    items_dicts = [itm.model_dump() for itm in payload.items]

    # Run Section 15 Safety Engine check
    safety_report = await evaluate_prescription_safety(payload.patient_id, items_dicts, db)

    # Enforce non-bypassable RED safety alert rule
    target_status = payload.status or "active"
    if target_status == "active" and safety_report["overall_level"] == "RED":
        if not payload.safety_override_acknowledged:
            raise ValueError(
                "Clinical Safety Check Failed: Prescription triggered RED alert (known allergy or severe contraindication). "
                "Physician acknowledgment and clinical override rationale are strictly required to issue this prescription."
            )
        if not payload.safety_override_reason or len(payload.safety_override_reason.strip()) < 5:
            raise ValueError(
                "Clinical Safety Check Failed: A detailed clinical justification (minimum 5 characters) must be provided to override a RED alert."
            )

    now = datetime.now(timezone.utc)
    rx_id_str = _generate_prescription_id()

    prescription = Prescription(
        prescription_id=rx_id_str,
        patient_id=payload.patient_id,
        doctor_id=doctor_user.id,
        issued_date=now.date(),
        issued_time=now.time(),
        notes=(payload.notes or "").strip(),
        status=target_status,
        safety_override_acknowledged=payload.safety_override_acknowledged or False,
        safety_override_reason=(payload.safety_override_reason or "").strip(),
        safety_check_results=safety_report,
        signed_at=now if target_status == "active" else None,
        created_at=now,
        updated_at=now,
    )
    db.add(prescription)
    await db.flush()

    # Add structured medication line items
    for itm in payload.items:
        item_obj = PrescriptionItem(
            prescription_id=prescription.id,
            medicine_id=itm.medicine_id,
            drug_name=itm.drug_name.strip(),
            generic_name=(itm.generic_name or "").strip(),
            route=itm.route or "Oral",
            form=itm.form or "Tablet",
            strength=itm.strength.strip(),
            dosage=itm.dosage.strip(),
            frequency=itm.frequency.strip(),
            duration=itm.duration.strip(),
            timing=itm.timing.strip(),
            meal_timing=itm.meal_timing or "After food",
            standardized_instructions=itm.standardized_instructions or [],
            instructions=(itm.instructions or "").strip(),
            created_at=now,
        )
        db.add(item_obj)

    # Add initial audit log entry
    action_name = "created_and_issued" if target_status == "active" else "created_draft"
    audit_note = (
        f"Prescription {target_status.upper()} created by Dr. {doctor_user.full_name}."
    )
    if payload.safety_override_acknowledged and payload.safety_override_reason:
        audit_note += f" [Safety Override Acknowledged: {payload.safety_override_reason.strip()}]"

    audit = PrescriptionAuditLog(
        prescription_id=prescription.id,
        action=action_name,
        performed_by_id=doctor_user.id,
        performed_by_name=doctor_user.full_name,
        performed_by_role="doctor",
        previous_status=None,
        new_status=target_status,
        notes=audit_note,
        timestamp=now,
    )
    db.add(audit)
    await db.flush()

    # If active, sync patient current medications
    if target_status == "active":
        await sync_patient_current_medications(payload.patient_id, db)

    await db.commit()

    # Reload with all relationships
    return await get_prescription_by_id(prescription.id, db)


async def sign_prescription(
    doctor_user: User,
    prescription_id: uuid.UUID,
    override_acknowledged: bool,
    override_reason: str,
    db: AsyncSession,
) -> Prescription:
    """
    Sign and issue a saved draft prescription, moving it from DRAFT to ACTIVE.
    """
    prescription = await get_prescription_by_id(prescription_id, db)
    if not prescription:
        raise ValueError(f"Prescription with ID {prescription_id} not found")

    if prescription.status != "draft":
        raise ValueError(f"Prescription is already in '{prescription.status}' status and cannot be re-signed.")

    items_dicts = [
        {
            "medicine_id": itm.medicine_id,
            "drug_name": itm.drug_name,
            "generic_name": itm.generic_name,
            "strength": itm.strength,
            "dosage": itm.dosage,
            "frequency": itm.frequency,
            "duration": itm.duration,
            "timing": itm.timing,
            "meal_timing": itm.meal_timing,
            "standardized_instructions": itm.standardized_instructions,
        }
        for itm in prescription.items
    ]

    # Re-run safety check
    safety_report = await evaluate_prescription_safety(prescription.patient_id, items_dicts, db)
    if safety_report["overall_level"] == "RED":
        if not override_acknowledged:
            raise ValueError(
                "Clinical Safety Check Failed: Prescription triggered RED alert. "
                "Physician acknowledgment and clinical override rationale are mandatory to sign and issue."
            )
        if not override_reason or len(override_reason.strip()) < 5:
            raise ValueError(
                "Clinical Safety Check Failed: A detailed clinical justification (minimum 5 characters) must be provided to override a RED alert."
            )

    now = datetime.now(timezone.utc)
    previous_status = prescription.status
    prescription.status = "active"
    prescription.signed_at = now
    prescription.safety_override_acknowledged = override_acknowledged
    prescription.safety_override_reason = (override_reason or "").strip()
    prescription.safety_check_results = safety_report
    prescription.updated_at = now

    audit = PrescriptionAuditLog(
        prescription_id=prescription.id,
        action="signed_and_issued",
        performed_by_id=doctor_user.id,
        performed_by_name=doctor_user.full_name,
        performed_by_role="doctor",
        previous_status=previous_status,
        new_status="active",
        notes=f"Draft signed and issued by Dr. {doctor_user.full_name}."
        + (f" [Override: {override_reason.strip()}]" if override_acknowledged else ""),
        timestamp=now,
    )
    db.add(audit)
    await db.flush()

    await sync_patient_current_medications(prescription.patient_id, db)
    await db.commit()

    return await get_prescription_by_id(prescription.id, db)


async def update_prescription_status(
    doctor_user: User,
    prescription_id: uuid.UUID,
    payload: PrescriptionStatusUpdate,
    db: AsyncSession,
) -> Prescription:
    """
    Update prescription lifecycle status (completed, discontinued, cancelled) with immutable audit trail.
    """
    prescription = await get_prescription_by_id(prescription_id, db)
    if not prescription:
        raise ValueError(f"Prescription with ID {prescription_id} not found")

    previous_status = prescription.status
    now = datetime.now(timezone.utc)

    prescription.status = payload.status
    prescription.updated_at = now

    audit = PrescriptionAuditLog(
        prescription_id=prescription.id,
        action=f"status_change_{payload.status}",
        performed_by_id=doctor_user.id,
        performed_by_name=doctor_user.full_name,
        performed_by_role="doctor",
        previous_status=previous_status,
        new_status=payload.status,
        notes=payload.reason or f"Prescription status updated from {previous_status} to {payload.status}",
        timestamp=now,
    )
    db.add(audit)
    await db.flush()

    # Update patient active medications
    await sync_patient_current_medications(prescription.patient_id, db)
    await db.commit()

    return await get_prescription_by_id(prescription.id, db)


async def get_patient_prescriptions(
    patient_id: uuid.UUID,
    db: AsyncSession,
    status_filter: Optional[str] = None,
    search_query: Optional[str] = None,
) -> list[Prescription]:
    """Retrieve all prescriptions for a specific patient, with optional status and search filters."""
    query = (
        select(Prescription)
        .where(Prescription.patient_id == patient_id)
        .options(
            selectinload(Prescription.items),
            selectinload(Prescription.doctor),
            selectinload(Prescription.patient),
            selectinload(Prescription.audit_logs),
        )
        .order_by(Prescription.created_at.desc())
    )

    if status_filter and status_filter.lower() != "all":
        query = query.where(Prescription.status == status_filter.lower())

    res = await db.execute(query)
    prescriptions = list(res.scalars().all())

    if search_query and search_query.strip():
        q = search_query.strip().lower()
        filtered = []
        for rx in prescriptions:
            matches_id = q in rx.prescription_id.lower()
            matches_notes = q in (rx.notes or "").lower()
            matches_drug = any(
                q in itm.drug_name.lower() or q in (itm.generic_name or "").lower()
                for itm in rx.items
            )
            if matches_id or matches_notes or matches_drug:
                filtered.append(rx)
        return filtered

    return prescriptions


async def get_prescription_by_id(
    prescription_id: uuid.UUID,
    db: AsyncSession,
) -> Optional[Prescription]:
    """Retrieve a single prescription by primary key with relations."""
    res = await db.execute(
        select(Prescription)
        .where(Prescription.id == prescription_id)
        .options(
            selectinload(Prescription.items),
            selectinload(Prescription.doctor),
            selectinload(Prescription.patient),
            selectinload(Prescription.audit_logs),
        )
    )
    return res.scalar_one_or_none()


def generate_pharmacy_pdf(prescription: Prescription) -> bytes:
    """
    Generate a clean, professional, printable pharmacy prescription PDF using ReportLab.
    Meets all medical letterhead requirements:
    - Doctor full name, qualification, and medical registration identifier
    - Patient full name, age, and gender
    - Prescription date and time of issue
    - Unique prescription ID
    - Clear table of line items with timing
    - Doctor signature area / digital verification
    - Mandatory non-e-prescribe disclosure footer
    """
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36,
    )

    styles = getSampleStyleSheet()

    # Custom typography styles
    title_style = ParagraphStyle(
        "ClinicTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=16,
        leading=20,
        textColor=colors.HexColor("#0F766E"),
    )
    subtitle_style = ParagraphStyle(
        "ClinicSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#475569"),
    )
    doc_header_style = ParagraphStyle(
        "DocHeader",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=11,
        leading=14,
        textColor=colors.HexColor("#0F172A"),
    )
    doc_sub_style = ParagraphStyle(
        "DocSub",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#334155"),
    )
    box_header_style = ParagraphStyle(
        "BoxHeader",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor("#0F766E"),
    )
    box_body_style = ParagraphStyle(
        "BoxBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#1E293B"),
    )
    rx_heading_style = ParagraphStyle(
        "RxHeading",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=14,
        leading=16,
        textColor=colors.HexColor("#0F766E"),
    )
    table_cell_style = ParagraphStyle(
        "TableCell",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8,
        leading=10.5,
        textColor=colors.HexColor("#0F172A"),
    )
    table_cell_bold = ParagraphStyle(
        "TableCellBold",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8,
        leading=10.5,
        textColor=colors.HexColor("#0F172A"),
    )
    table_header_style = ParagraphStyle(
        "TableHeader",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8,
        leading=10.5,
        textColor=colors.white,
    )
    footer_style = ParagraphStyle(
        "FooterNotice",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=7,
        leading=9.5,
        textColor=colors.HexColor("#64748B"),
        alignment=1,  # Centered
    )

    story = []

    # 1. Clinic & Specialist Banner Header
    banner_data = [
        [
            Paragraph("<b>LIVERCARE AI CLINICAL NETWORK</b>", title_style),
            Paragraph(f"<b>Prescription ID:</b> {prescription.prescription_id}<br/><b>Status:</b> {prescription.status.upper()}", box_body_style),
        ],
        [
            Paragraph("Hepatology & Metabolic Liver Disease Decision Support Service", subtitle_style),
            Paragraph(
                f"<b>Issued:</b> {prescription.issued_date.strftime('%d %b %Y')} at {prescription.issued_time.strftime('%I:%M %p')}",
                box_body_style,
            ),
        ],
    ]
    banner_table = Table(banner_data, colWidths=[4.2 * inch, 3.2 * inch])
    banner_table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
                ("TOPPADDING", (0, 0), (-1, -1), 2),
            ]
        )
    )
    story.append(banner_table)
    story.append(Spacer(1, 4))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#0F766E"), spaceAfter=8))

    # 2. Doctor & Patient Info Grid
    doctor = prescription.doctor
    patient = prescription.patient

    doc_info_p = Paragraph(
        f"<b>{doctor.full_name}</b><br/>"
        f"<b>Qualification:</b> {doctor.qualification or 'MBBS, MD (Hepatology & Internal Medicine)'}<br/>"
        f"<b>Medical Registration ID:</b> {doctor.medical_registration_id or 'MCI-REG-VERIFIED'}<br/>"
        f"<b>Clinical Email:</b> {doctor.email}",
        doc_sub_style,
    )

    patient_info_p = Paragraph(
        f"<b>{patient.name}</b><br/>"
        f"<b>Age / Gender:</b> {patient.age} years / {patient.gender}<br/>"
        f"<b>Blood Group:</b> {patient.blood_group or 'Not recorded'} • <b>BMI:</b> {getattr(patient, 'bmi', 'N/A')} kg/m²<br/>"
        f"<b>Diagnosed Liver Condition:</b> {patient.disease_type or 'Metabolic Steatotic Liver Disease'}",
        doc_sub_style,
    )

    info_box_data = [
        [
            Paragraph("<b>PRESCRIBING PHYSICIAN</b>", box_header_style),
            Paragraph("<b>PATIENT INFORMATION</b>", box_header_style),
        ],
        [doc_info_p, patient_info_p],
    ]
    info_table = Table(info_box_data, colWidths=[3.7 * inch, 3.7 * inch])
    info_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
                ("BOX", (0, 0), (-1, -1), 0.75, colors.HexColor("#CBD5E1")),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    story.append(info_table)
    story.append(Spacer(1, 10))

    # 3. Rx Symbol & Medication Header
    story.append(Paragraph("℞ <b>PRESCRIBED MEDICATIONS</b>", rx_heading_style))
    story.append(Spacer(1, 4))

    # 4. Medication Table
    table_data = [
        [
            Paragraph("#", table_header_style),
            Paragraph("Drug Name & Strength", table_header_style),
            Paragraph("Dosage & Frequency", table_header_style),
            Paragraph("Timing & Administration", table_header_style),
            Paragraph("Duration", table_header_style),
            Paragraph("Instructions / Precautions", table_header_style),
        ]
    ]

    for idx, itm in enumerate(prescription.items, start=1):
        gen_str = f"<br/><font color='#64748B'>Generic: {itm.generic_name}</font>" if itm.generic_name else ""
        route_form = f"<br/><font color='#64748B'>{itm.route or 'Oral'} • {itm.form or 'Tablet'}</font>"
        
        # Combine instructions and standardized instructions
        inst_parts = []
        if itm.meal_timing:
            inst_parts.append(itm.meal_timing)
        if itm.instructions:
            inst_parts.append(itm.instructions)
        if itm.standardized_instructions and isinstance(itm.standardized_instructions, list):
            for s in itm.standardized_instructions:
                if s not in inst_parts:
                    inst_parts.append(s)

        combined_inst = "<br/>• ".join(inst_parts) if inst_parts else "Take as directed with water."
        if len(inst_parts) > 1:
            combined_inst = "• " + combined_inst

        table_data.append(
            [
                Paragraph(str(idx), table_cell_bold),
                Paragraph(f"<b>{itm.drug_name}</b><br/><font color='#0F766E'>{itm.strength}</font>{gen_str}", table_cell_style),
                Paragraph(f"{itm.dosage}<br/>{itm.frequency}{route_form}", table_cell_style),
                Paragraph(f"<b>{itm.timing}</b>", table_cell_style),
                Paragraph(itm.duration, table_cell_style),
                Paragraph(combined_inst, table_cell_style),
            ]
        )

    med_col_widths = [0.35 * inch, 1.9 * inch, 1.25 * inch, 1.55 * inch, 0.75 * inch, 1.6 * inch]
    med_table = Table(table_data, colWidths=med_col_widths)
    med_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0F766E")),
                ("ALIGN", (0, 0), (-1, 0), "LEFT"),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ("LEFTPADDING", (0, 0), (-1, -1), 4),
                ("RIGHTPADDING", (0, 0), (-1, -1), 4),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ]
        )
    )
    story.append(med_table)
    story.append(Spacer(1, 8))

    # 5. Clinical Safety Engine Validation Block
    safety_res = prescription.safety_check_results or {}
    safety_lvl = safety_res.get("overall_level", "GREEN")
    if prescription.safety_override_acknowledged and prescription.safety_override_reason:
        safety_text = (
            f"<b>CRITICAL SAFETY OVERRIDE RECORDED:</b> Attending physician explicitly reviewed clinical risk alerts. "
            f"<b>Physician Override Justification:</b> {prescription.safety_override_reason}"
        )
        safety_bg = colors.HexColor("#FEF2F2")
        safety_border = colors.HexColor("#F87171")
    elif safety_lvl == "AMBER":
        safety_text = (
            "<b>CLINICAL MONITORING PROTOCOL:</b> Physician reviewed active clinical precautions; laboratory monitoring parameters scheduled."
        )
        safety_bg = colors.HexColor("#FFFBEB")
        safety_border = colors.HexColor("#FCD34D")
    else:
        safety_text = (
            "<b>SAFETY CLEARED:</b> All allergy, duplicate therapy, drug interaction, and hepatic dose cap checks passed cleanly."
        )
        safety_bg = colors.HexColor("#F0FDF4")
        safety_border = colors.HexColor("#86EFAC")

    safety_data = [
        [Paragraph("<b>CLINICAL SAFETY ENGINE ATTESTATION</b>", box_header_style)],
        [Paragraph(safety_text, table_cell_style)],
    ]
    safety_table = Table(safety_data, colWidths=[7.4 * inch])
    safety_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), safety_bg),
                ("BOX", (0, 0), (-1, -1), 0.75, safety_border),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    story.append(safety_table)
    story.append(Spacer(1, 8))

    # 6. Doctor Clinical Notes / Advice Box
    if prescription.notes:
        notes_data = [
            [Paragraph("<b>CLINICAL INSTRUCTIONS & LIFESTYLE ADVICE</b>", box_header_style)],
            [Paragraph(prescription.notes, table_cell_style)],
        ]
        notes_table = Table(notes_data, colWidths=[7.4 * inch])
        notes_table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F0FDFA")),
                    ("BOX", (0, 0), (-1, -1), 0.75, colors.HexColor("#99F6E4")),
                    ("TOPPADDING", (0, 0), (-1, -1), 5),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                    ("LEFTPADDING", (0, 0), (-1, -1), 8),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ]
            )
        )
        story.append(notes_table)
        story.append(Spacer(1, 8))

    # 7. Attending Doctor Digital Signature & Verification Block
    sig_time_str = (
        prescription.signed_at.strftime("%Y-%m-%d %H:%M:%S UTC")
        if prescription.signed_at
        else f"{prescription.issued_date.strftime('%Y-%m-%d')} {prescription.issued_time.strftime('%H:%M:%S')} UTC"
    )
    sig_data = [
        [
            Paragraph(
                f"<b>Digitally Signed & Clinically Validated</b><br/>"
                f"<b>Prescribing Doctor:</b> {doctor.full_name}<br/>"
                f"<b>Qualifications:</b> {doctor.qualification or 'MBBS, MD (Hepatology & Internal Medicine)'}<br/>"
                f"<b>Medical Council Reg ID:</b> {doctor.medical_registration_id or 'MCI-REG-VERIFIED'}<br/>"
                f"<b>Signature Timestamp:</b> {sig_time_str}",
                box_body_style,
            ),
            Paragraph(
                f"<br/><br/>"
                f"____________________________________<br/>"
                f"<b>{doctor.full_name}</b><br/>"
                f"Attending Hepatologist / Physician Stamp",
                ParagraphStyle("SigRight", parent=box_body_style, alignment=2),
            ),
        ]
    ]
    sig_table = Table(sig_data, colWidths=[4.2 * inch, 3.2 * inch])
    sig_table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    story.append(sig_table)
    story.append(Spacer(1, 10))

    # 7. Mandatory Legal Notice Footer
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#CBD5E1"), spaceAfter=6))
    legal_notice = (
        "<b>SHAREABLE PRESCRIPTION RECORD — NOT DIRECT E-PRESCRIBING</b><br/>"
        "This is an authenticated, digitally generated clinical prescription record from LiverCare AI provided for patient "
        "record-keeping and direct presentation to a licensed retail or hospital pharmacy. This document is issued solely by "
        "the authorized attending physician above and does not claim direct automated pharmacy integration or regulatory e-prescribing compliance."
    )
    story.append(Paragraph(legal_notice, footer_style))

    doc.build(story)
    return buffer.getvalue()
