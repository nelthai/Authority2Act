import json
from io import BytesIO
from datetime import datetime, timezone

from docx import Document
from docx.shared import Inches, Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn

from server.services.question_service import load_questions, PRODUCT_CATALOG


PRODUCT_NAME_MAP = {p["id"]: p["name"] for p in PRODUCT_CATALOG}

NOTIFICATION_LABELS = {
    "consult": "Consult (before)",
    "inform": "Inform (after)",
    "neither": "—",
}

ANSWER_LABELS = {
    "yes": "Yes",
    "no": "No",
    "conditional": "Conditional",
    "not_applicable": "N/A",
}


def _set_cell_shading(cell, color: str):
    """Set background shading on a table cell."""
    shading = cell._element.get_or_add_tcPr()
    shading_elem = shading.makeelement(qn("w:shd"), {
        qn("w:val"): "clear",
        qn("w:color"): "auto",
        qn("w:fill"): color,
    })
    shading.append(shading_elem)


def _style_header_row(row, bg_color="1F3864"):
    """Style a table header row with dark background and white text."""
    for cell in row.cells:
        _set_cell_shading(cell, bg_color)
        for paragraph in cell.paragraphs:
            for run in paragraph.runs:
                run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
                run.font.bold = True
                run.font.size = Pt(9)


def _add_cell_text(cell, text: str, bold: bool = False, size: int = 9, alignment=None):
    """Set text in a cell with formatting."""
    cell.text = ""
    p = cell.paragraphs[0]
    if alignment:
        p.alignment = alignment
    run = p.add_run(text)
    run.font.size = Pt(size)
    run.font.bold = bold
    return run


def generate_ata_document(
    customer_name: str,
    customer_short_code: str | None,
    version: int,
    selected_products: list[str],
    responses: list[dict],
) -> BytesIO:
    """Generate a Word document for an ATA and return it as a BytesIO stream."""

    doc = Document()

    # -- Page margins --
    for section in doc.sections:
        section.top_margin = Cm(2)
        section.bottom_margin = Cm(2)
        section.left_margin = Cm(2.5)
        section.right_margin = Cm(2.5)

    # -- Default font --
    style = doc.styles["Normal"]
    font = style.font
    font.name = "Calibri"
    font.size = Pt(10)

    now = datetime.now(timezone.utc)
    date_str = now.strftime("%d %B %Y")

    # =====================
    # COVER PAGE
    # =====================
    doc.add_paragraph("")  # spacing
    doc.add_paragraph("")
    doc.add_paragraph("")

    # Logo placeholder
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("[MSSP Logo]")
    run.font.size = Pt(14)
    run.font.color.rgb = RGBColor(0x99, 0x99, 0x99)

    doc.add_paragraph("")

    # Title
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("Authority to Act")
    run.font.size = Pt(28)
    run.font.bold = True
    run.font.color.rgb = RGBColor(0x1F, 0x38, 0x64)

    doc.add_paragraph("")

    # Customer name
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(customer_name)
    run.font.size = Pt(18)
    run.font.color.rgb = RGBColor(0x1F, 0x38, 0x64)

    doc.add_paragraph("")

    # Metadata table
    meta_table = doc.add_table(rows=3, cols=2)
    meta_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    meta_data = [
        ("Date", date_str),
        ("Version", str(version)),
        ("Products", ", ".join(PRODUCT_NAME_MAP.get(p, p) for p in selected_products)),
    ]
    for i, (label, value) in enumerate(meta_data):
        _add_cell_text(meta_table.rows[i].cells[0], label, bold=True)
        _add_cell_text(meta_table.rows[i].cells[1], value)

    doc.add_page_break()

    # =====================
    # INTRODUCTION
    # =====================
    p = doc.add_heading("Introduction", level=1)
    p.runs[0].font.color.rgb = RGBColor(0x1F, 0x38, 0x64)

    doc.add_paragraph(
        "This Authority to Act (ATA) document defines the specific security response actions "
        f"that the SOC team is authorised to perform within {customer_name}'s environment. "
        "Each action is categorised and mapped to the relevant security products in use. "
        "Where an action is marked as 'Conditional', the accompanying notes describe the "
        "specific conditions or limitations that apply."
    )
    doc.add_paragraph(
        "The 'Notification' column indicates whether the SOC team should consult the customer "
        "before taking action (Consult), inform the customer after taking action (Inform), "
        "or whether no notification is required (—)."
    )
    doc.add_paragraph("")

    # =====================
    # CATEGORY TABLES
    # =====================
    questions = load_questions()
    response_map = {r["question_id"]: r for r in responses}

    # Group questions by category, preserving order
    categories: dict[str, list[dict]] = {}
    for q in questions:
        cat = q["category"]
        if cat not in categories:
            categories[cat] = []
        categories[cat].append(q)

    product_set = set(selected_products)

    for category, cat_questions in categories.items():
        # Filter to applicable questions
        applicable = []
        for q in cat_questions:
            q_products = set(q.get("products", []))
            if len(q_products) == 0 or q_products & product_set:
                applicable.append(q)

        if not applicable:
            continue

        p = doc.add_heading(category, level=2)
        p.runs[0].font.color.rgb = RGBColor(0x1F, 0x38, 0x64)

        table = doc.add_table(rows=1, cols=5)
        table.style = "Table Grid"
        table.alignment = WD_TABLE_ALIGNMENT.CENTER

        # Set column widths
        widths = [Cm(5.5), Cm(2.5), Cm(3), Cm(3.5), Cm(3.5)]
        for i, width in enumerate(widths):
            table.columns[i].width = width

        # Header
        headers = ["Action", "Authorised?", "Notification", "Applicable Products", "Conditions / Notes"]
        for i, h in enumerate(headers):
            _add_cell_text(table.rows[0].cells[i], h, bold=True, size=9)
        _style_header_row(table.rows[0])

        # Data rows
        for q in applicable:
            resp = response_map.get(q["id"], {})
            answer = resp.get("answer", "not_applicable")
            notification = resp.get("notification")
            notes = resp.get("notes", "") or ""
            resp_products = resp.get("applicable_products", [])

            row = table.add_row()

            # Action
            _add_cell_text(row.cells[0], q["text"].replace("Are we authorised to ", "").rstrip("?").capitalize())

            # Authorised?
            answer_label = ANSWER_LABELS.get(answer, answer)
            _add_cell_text(row.cells[1], answer_label, alignment=WD_ALIGN_PARAGRAPH.CENTER)

            # Color-code the answer cell
            if answer == "yes":
                _set_cell_shading(row.cells[1], "D5F5E3")
            elif answer == "no":
                _set_cell_shading(row.cells[1], "FADBD8")
            elif answer == "conditional":
                _set_cell_shading(row.cells[1], "FEF9E7")
            else:
                _set_cell_shading(row.cells[1], "EAECEE")

            # Notification
            if answer in ("yes", "conditional") and notification:
                notif_label = NOTIFICATION_LABELS.get(notification, "—")
            else:
                notif_label = "—"
                _set_cell_shading(row.cells[2], "EAECEE")
            _add_cell_text(row.cells[2], notif_label, alignment=WD_ALIGN_PARAGRAPH.CENTER)

            # Products
            product_names = [PRODUCT_NAME_MAP.get(p, p) for p in resp_products]
            _add_cell_text(row.cells[3], ", ".join(product_names), size=8)

            # Notes
            _add_cell_text(row.cells[4], notes, size=8)

        doc.add_paragraph("")

    doc.add_page_break()

    # =====================
    # SIGNATURE BLOCK
    # =====================
    p = doc.add_heading("Signatures", level=1)
    p.runs[0].font.color.rgb = RGBColor(0x1F, 0x38, 0x64)

    doc.add_paragraph(
        "By signing below, both parties acknowledge and agree to the authorisations "
        "defined in this document."
    )
    doc.add_paragraph("")

    sig_table = doc.add_table(rows=5, cols=2)
    sig_table.style = "Table Grid"
    sig_table.alignment = WD_TABLE_ALIGNMENT.CENTER

    # Header
    _add_cell_text(sig_table.rows[0].cells[0], "Customer Representative", bold=True, size=10)
    _add_cell_text(sig_table.rows[0].cells[1], "MSSP Representative", bold=True, size=10)
    _style_header_row(sig_table.rows[0])

    sig_labels = ["Name:", "Title:", "Signature:", "Date:"]
    for i, label in enumerate(sig_labels):
        _add_cell_text(sig_table.rows[i + 1].cells[0], label)
        _add_cell_text(sig_table.rows[i + 1].cells[1], label)
        # Add space for signatures
        sig_table.rows[i + 1].height = Cm(1.2)

    # Write to BytesIO
    buffer = BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    return buffer
