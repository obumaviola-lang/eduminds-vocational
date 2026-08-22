import io
import re
from typing import Dict, Optional, Tuple
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer


def build_practical_handbook_pdf(
    *,
    skill_title: str,
    category: str,
    roadmap_data: dict,
    reading_by_week: Dict[int, str],
    week: Optional[int] = None,
) -> Tuple[io.BytesIO, str]:
    """Build a compressed, mobile-friendly practical handbook PDF."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=1.4 * cm,
        rightMargin=1.4 * cm,
        topMargin=1.3 * cm,
        bottomMargin=1.3 * cm,
        # Enables PDF stream compression for smaller offline downloads on mobile networks.
        pageCompression=1,
        title=f"{skill_title} Practical Handbook",
        author="EduMinds Vocational",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("title", parent=styles["Title"], fontSize=17, leading=20, textColor=colors.HexColor("#1a365d"), spaceAfter=4)
    sub_style = ParagraphStyle("sub", parent=styles["Normal"], fontSize=10, leading=13, textColor=colors.HexColor("#4a5568"), spaceAfter=8)
    h2_style = ParagraphStyle("h2", parent=styles["Heading2"], fontSize=12, leading=14, textColor=colors.HexColor("#2d3748"), spaceBefore=8, spaceAfter=3)
    body_style = ParagraphStyle("body", parent=styles["Normal"], fontSize=8.8, leading=11.6)
    insight_style = ParagraphStyle("insight", parent=styles["Normal"], fontSize=8.8, leading=11.6, textColor=colors.HexColor("#276749"), leftIndent=8)
    bullet_style = ParagraphStyle("bullet", parent=styles["Normal"], fontSize=8.8, leading=11.6, leftIndent=10, bulletIndent=4)

    weeks_to_render = roadmap_data["weeks"]
    if week is not None:
        weeks_to_render = [w for w in roadmap_data["weeks"] if w["week"] == week]

    story = []
    story.append(Paragraph(escape(skill_title), title_style))
    if week is not None:
        story.append(Paragraph(f"Week {week} Practical Lesson — Mobile Offline Edition", sub_style))
    else:
        story.append(Paragraph("12-Week Practical Handbook — Mobile Offline Edition", sub_style))
    story.append(Paragraph(f"Category: {escape(category)} | Bayelsa-focused vocational training", sub_style))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#e2e8f0")))
    story.append(Spacer(1, 0.2 * cm))

    for wk in weeks_to_render:
        story.append(Paragraph(f"Week {wk['week']}: {escape(wk['title'])}", h2_style))
        story.append(Paragraph("<b>Objectives</b>", body_style))
        for obj in wk["objectives"]:
            story.append(Paragraph(f"• {escape(obj)}", bullet_style))
        story.append(Paragraph("<b>Activities</b>", body_style))
        for act in wk["activities"]:
            story.append(Paragraph(f"• {escape(act)}", bullet_style))
        story.append(Paragraph(f"<b>Resource:</b> {escape(wk['resource'])}", body_style))
        if wk.get("bayelsa_insight"):
            story.append(Paragraph(f"<b>Bayelsa Insight:</b> {escape(wk['bayelsa_insight'])}", insight_style))

        reading_material = reading_by_week.get(wk["week"])
        if reading_material:
            story.append(Spacer(1, 0.12 * cm))
            story.append(Paragraph("<b>Reading Material</b>", body_style))
            for line in reading_material.split("\n"):
                stripped = line.strip()
                if stripped:
                    story.append(Paragraph(escape(stripped), body_style))

        story.append(Spacer(1, 0.14 * cm))

    if week is None:
        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#e2e8f0")))
        story.append(Spacer(1, 0.2 * cm))
        story.append(Paragraph("Bayelsa Industry Insights", h2_style))
        for insight in roadmap_data.get("bayelsa_insights", []):
            story.append(Paragraph(f"• {escape(insight)}", bullet_style))

    doc.build(story)
    buffer.seek(0)

    safe_title = re.sub(r"[^A-Za-z0-9_\-]", "_", skill_title)[:80]
    if week is not None:
        filename = f"{safe_title}_Week{week}_Practical_Handbook.pdf"
    else:
        filename = f"{safe_title}_Practical_Handbook.pdf"
    return buffer, filename
