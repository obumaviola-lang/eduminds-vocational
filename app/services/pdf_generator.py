"""
EduMinds Offline PDF Handbook Generator.

Builds a compact, beautifully styled, multi-page practical handbook for a
vocational track using ``reportlab``. The output is designed for low-bandwidth
riverine environments: compressed streams, tight margins, and a mobile-friendly
layout with professional tables, headers, and modular checklists.

Public API
----------
``build_track_handbook_pdf(...)`` returns ``(io.BytesIO, filename)``:
    - ``io.BytesIO`` positioned at the start of the generated PDF bytes.
    - ``filename`` a safe, printable download filename.
"""

import io
import re
from typing import Dict, List, Optional, Tuple

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    HRFlowable,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)
from xml.sax.saxutils import escape

# ---------------------------------------------------------------------------
# Palette — calm, professional vocational tones
# ---------------------------------------------------------------------------

INK = colors.HexColor("#101c2e")          # near-black navy for headers
ACCENT = colors.HexColor("#0f766e")       # teal primary accent
ACCENT_SOFT = colors.HexColor("#0f766e")  # used for table header fill
ROW_ALT = colors.HexColor("#f1f5f9")      # light zebra stripe
LINE = colors.HexColor("#cbd5e1")         # subdued table borders
BODY = colors.HexColor("#1f2937")         # readable body text
MUTED = colors.HexColor("#64748b")        # secondary text
FOOT = colors.HexColor("#0f766e")         # footer band

# ---------------------------------------------------------------------------
# Style helpers
# ---------------------------------------------------------------------------


def _build_styles() -> dict:
    """Return a dict of ParagraphStyles used across the handbook."""
    base = getSampleStyleSheet()
    return {
        "cover_title": ParagraphStyle(
            "cover_title",
            parent=base["Title"],
            fontSize=22,
            leading=26,
            textColor=INK,
            alignment=TA_CENTER,
            spaceAfter=4,
        ),
        "cover_sub": ParagraphStyle(
            "cover_sub",
            parent=base["Normal"],
            fontSize=11,
            leading=15,
            textColor=MUTED,
            alignment=TA_CENTER,
            spaceAfter=6,
        ),
        "cover_meta": ParagraphStyle(
            "cover_meta",
            parent=base["Normal"],
            fontSize=9.5,
            leading=13,
            textColor=BODY,
            alignment=TA_CENTER,
            spaceBefore=2,
            spaceAfter=14,
        ),
        "section": ParagraphStyle(
            "section",
            parent=base["Heading2"],
            fontSize=13,
            leading=16,
            textColor=ACCENT,
            spaceBefore=10,
            spaceAfter=4,
        ),
        "week_title": ParagraphStyle(
            "week_title",
            parent=base["Heading3"],
            fontSize=11.5,
            leading=14,
            textColor=INK,
            spaceBefore=6,
            spaceAfter=3,
        ),
        "body": ParagraphStyle(
            "body",
            parent=base["Normal"],
            fontSize=8.8,
            leading=11.6,
            textColor=BODY,
            alignment=TA_LEFT,
        ),
        "cell": ParagraphStyle(
            "cell",
            parent=base["Normal"],
            fontSize=8.4,
            leading=10.6,
            textColor=BODY,
        ),
        "cell_head": ParagraphStyle(
            "cell_head",
            parent=base["Normal"],
            fontSize=8.6,
            leading=10.8,
            textColor=colors.white,
            fontName="Helvetica-Bold",
        ),
        "insight": ParagraphStyle(
            "insight",
            parent=base["Normal"],
            fontSize=8.8,
            leading=11.6,
            textColor=colors.HexColor("#14532d"),
            leftIndent=8,
        ),
        "check": ParagraphStyle(
            "check",
            parent=base["Normal"],
            fontSize=8.6,
            leading=11,
            textColor=BODY,
            leftIndent=12,
            bulletIndent=2,
        ),
        "footer": ParagraphStyle(
            "footer",
            parent=base["Normal"],
            fontSize=7.5,
            leading=9,
            textColor=colors.white,
            alignment=TA_CENTER,
        ),
    }


def _safe_filename(title: str) -> str:
    """Produce a printable, filesystem-safe filename from a title."""
    cleaned = re.sub(r"[^A-Za-z0-9_\-]+", "_", title).strip("_")
    return (cleaned or "Handbook")[:80]


# ---------------------------------------------------------------------------
# Table builders
# ---------------------------------------------------------------------------


def _objectives_table(objectives: List[str], styles: dict) -> Table:
    """Build a two-column module table: Objective | Why it matters."""
    rows = [[Paragraph("Objective", styles["cell_head"]), Paragraph("Why it matters", styles["cell_head"])]]
    for idx, obj in enumerate(objectives, start=1):
        rows.append(
            [
                Paragraph(f"{idx}. {escape(obj)}", styles["cell"]),
                Paragraph(
                    "Builds practical, job-ready competence for field work in Bayelsa.",
                    styles["cell"],
                ),
            ]
        )
    table = Table(rows, colWidths=[8.6 * cm, 7.4 * cm], repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), ACCENT_SOFT),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, ROW_ALT]),
                ("GRID", (0, 0), (-1, -1), 0.4, LINE),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    return table


def _activities_table(activities: List[str], styles: dict) -> Table:
    """Build a table of hands-on activities with a checklist column."""
    rows = [
        [
            Paragraph("Hands-on Activity", styles["cell_head"]),
            Paragraph("Check when complete", styles["cell_head"]),
        ]
    ]
    for idx, act in enumerate(activities, start=1):
        rows.append(
            [
                Paragraph(f"{idx}. {escape(act)}", styles["cell"]),
                Paragraph("&#9744;",
                    styles["cell"]),
            ]
        )
    table = Table(rows, colWidths=[11.6 * cm, 4.4 * cm], repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), ACCENT_SOFT),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, ROW_ALT]),
                ("GRID", (0, 0), (-1, -1), 0.4, LINE),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ALIGN", (1, 1), (1, -1), "CENTER"),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    return table


def _checklist_table(items: List[str], styles: dict) -> Table:
    """Build a modular safety/evaluation checklist from a list of strings."""
    rows = [[Paragraph("Checklist Item", styles["cell_head"]), Paragraph("Done", styles["cell_head"])]]
    for item in items:
        rows.append(
            [
                Paragraph(escape(item), styles["cell"]),
                Paragraph("&#9744;", styles["cell"]),
            ]
        )
    table = Table(rows, colWidths=[11.6 * cm, 4.4 * cm], repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#64748b")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, ROW_ALT]),
                ("GRID", (0, 0), (-1, -1), 0.4, LINE),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ALIGN", (1, 1), (1, -1), "CENTER"),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    return table


# ---------------------------------------------------------------------------
# Main builder
# ---------------------------------------------------------------------------


def build_track_handbook_pdf(
    *,
    track_slug: str,
    track_title: str,
    category: str,
    roadmap_data: dict,
    reading_by_week: Optional[Dict[int, str]] = None,
) -> Tuple[io.BytesIO, str]:
    """Build a compressed, multi-page practical handbook PDF for a track.

    Parameters
    ----------
    track_slug : str
        URL-safe slug used for the filename (e.g. ``marine-engine``).
    track_title : str
        Human-readable title shown on the cover (e.g. ``Marine Engine Repair``).
    category : str
        Track category (Technical / Agriculture / General).
    roadmap_data : dict
        ``{"weeks": [...], "bayelsa_insights": [...]}`` matching the
        ``app/data/twelve_week_roadmaps.json`` shape.
    reading_by_week : dict[int, str], optional
        Optional per-week Markdown reading material keyed by week number.

    Returns
    -------
    tuple[io.BytesIO, str]
        ``(buffer, filename)`` where ``buffer`` is seeked to byte 0.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=1.35 * cm,
        rightMargin=1.35 * cm,
        topMargin=1.25 * cm,
        bottomMargin=1.35 * cm,
        pageCompression=1,  # smaller PDFs for offline download on mobile networks
        title=f"{track_title} Practical Handbook",
        author="EduMinds Vocational",
    )

    styles = _build_styles()
    reading_by_week = reading_by_week or {}
    story: List = []

    # ── Cover / header band ────────────────────────────────────────────────
    story.append(Spacer(1, 0.4 * cm))
    story.append(HRFlowable(width="100%", thickness=2.2, color=ACCENT))
    story.append(Spacer(1, 0.3 * cm))
    story.append(Paragraph(escape(track_title), styles["cover_title"]))
    story.append(
        Paragraph(
            "12-Week Practical Handbook &mdash; Mobile Offline Edition",
            styles["cover_sub"],
        )
    )
    story.append(
        Paragraph(
            f"Category: {escape(category)} &nbsp;|&nbsp; "
            "EduMinds Vocational &nbsp;|&nbsp; Bayelsa, Nigeria",
            styles["cover_meta"],
        )
    )
    story.append(HRFlowable(width="100%", thickness=1, color=LINE))
    story.append(Spacer(1, 0.25 * cm))

    weeks = roadmap_data.get("weeks", [])

    # ── Course overview table ───────────────────────────────────────────────
    overview_rows = [
        [Paragraph("Course", styles["cell_head"]), Paragraph("Details", styles["cell_head"])],
        [
            Paragraph("Track", styles["cell"]),
            Paragraph(escape(track_title), styles["cell"]),
        ],
        [
            Paragraph("Duration", styles["cell"]),
            Paragraph(f"{len(weeks)} weeks", styles["cell"]),
        ],
        [
            Paragraph("Category", styles["cell"]),
            Paragraph(escape(category), styles["cell"]),
        ],
        [
            Paragraph("Mode", styles["cell"]),
            Paragraph("Offline-ready PDF study guide", styles["cell"]),
        ],
    ]
    overview = Table(overview_rows, colWidths=[4.2 * cm, 11.8 * cm])
    overview.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), ACCENT_SOFT),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, ROW_ALT]),
                ("GRID", (0, 0), (-1, -1), 0.4, LINE),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    story.append(overview)
    story.append(Spacer(1, 0.3 * cm))

    # ── Weekly modules ──────────────────────────────────────────────────────
    for wk in weeks:
        story.append(Paragraph(f"Week {wk.get('week')}: {escape(wk.get('title', ''))}", styles["week_title"]))
        story.append(HRFlowable(width="100%", thickness=0.6, color=ACCENT))

        objectives = wk.get("objectives", [])
        if objectives:
            story.append(Paragraph("Learning Objectives", styles["section"]))
            story.append(_objectives_table(objectives, styles))
            story.append(Spacer(1, 0.18 * cm))

        activities = wk.get("activities", [])
        if activities:
            story.append(Paragraph("Hands-on Activities &amp; Checklist", styles["section"]))
            story.append(_activities_table(activities, styles))
            story.append(Spacer(1, 0.18 * cm))

        resource = wk.get("resource")
        if resource:
            story.append(
                Paragraph(
                    f"<b>Recommended Resource:</b> {escape(resource)}",
                    styles["body"],
                )
            )
            story.append(Spacer(1, 0.1 * cm))

        insight = wk.get("bayelsa_insight")
        if insight:
            story.append(
                Paragraph(
                    f"<b>Bayelsa Insight:</b> {escape(insight)}",
                    styles["insight"],
                )
            )
            story.append(Spacer(1, 0.1 * cm))

        # Optional per-week reading material (from VideoChapter rows)
        reading = reading_by_week.get(int(wk.get("week", 0)))
        if reading:
            story.append(Paragraph("Field Reading Material", styles["section"]))
            for line in reading.split("\n"):
                stripped = line.strip()
                if stripped:
                    story.append(Paragraph(escape(stripped), styles["body"]))
            story.append(Spacer(1, 0.12 * cm))

        story.append(Spacer(1, 0.22 * cm))

    # ── Bayelsa insights summary ────────────────────────────────────────────
    insights = roadmap_data.get("bayelsa_insights", [])
    if insights:
        story.append(HRFlowable(width="100%", thickness=1, color=LINE))
        story.append(Spacer(1, 0.2 * cm))
        story.append(Paragraph("Bayelsa Industry Insights", styles["section"]))
        story.append(_checklist_table(insights, styles))
        story.append(Spacer(1, 0.2 * cm))

    # ── Footer band ─────────────────────────────────────────────────────────
    story.append(Spacer(1, 0.3 * cm))
    story.append(HRFlowable(width="100%", thickness=2.2, color=FOOT))
    story.append(
        Paragraph(
            "EduMinds Vocational &bull; Study offline, practise daily, master your trade.",
            styles["footer"],
        )
    )

    doc.build(story)
    buffer.seek(0)

    filename = f"{_safe_filename(track_title)}_Practical_Handbook.pdf"
    return buffer, filename
