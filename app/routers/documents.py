from io import BytesIO
from typing import List

from fastapi import APIRouter, Query
from fastapi.responses import StreamingResponse
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

router = APIRouter(prefix="/documents", tags=["documents"])


class BlueprintPDFBuffer(BytesIO):
    """In-memory PDF stream optimized for lightweight blueprint delivery."""


class BlueprintSection:
    def __init__(self, title: str, duration: str, outcomes: List[str]) -> None:
        self.title = title
        self.duration = duration
        self.outcomes = outcomes


DEFAULT_BLUEPRINT = [
    BlueprintSection(
        title="Foundation Skills",
        duration="2 weeks",
        outcomes=[
            "Understand safety expectations and workshop conduct.",
            "Identify tools, materials, and low-cost alternatives.",
        ],
    ),
    BlueprintSection(
        title="Guided Practice",
        duration="4 weeks",
        outcomes=[
            "Follow instructor-led demonstrations with repeatable milestones.",
            "Document each skill step for offline revision.",
        ],
    ),
    BlueprintSection(
        title="Community Project",
        duration="2 weeks",
        outcomes=[
            "Build one market-ready outcome relevant to Bayelsa learners.",
            "Present evidence of skill mastery and reflection notes.",
        ],
    ),
]


@router.get("/track-blueprint")
def stream_track_blueprint(track: str = Query("General Vocational Track", min_length=3)) -> StreamingResponse:
    buffer = BlueprintPDFBuffer()
    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        title=f"{track} Blueprint",
        author="EduMinds Vocational Ltd.",
    )

    styles = getSampleStyleSheet()
    heading_style = styles["Heading1"]
    body_style = styles["BodyText"]
    body_style.leading = 16
    caption_style = ParagraphStyle(
        "Caption",
        parent=styles["Italic"],
        textColor=colors.HexColor("#475569"),
    )

    story = [
        Paragraph(f"{track} Blueprint", heading_style),
        Spacer(1, 12),
        Paragraph(
            "A compact, printable track guide designed for offline-first learners and facilitators.",
            caption_style,
        ),
        Spacer(1, 18),
    ]

    table_rows = [["Stage", "Duration", "Learning Outcomes"]]
    for section in DEFAULT_BLUEPRINT:
        outcomes = "<br/>".join(f"• {outcome}" for outcome in section.outcomes)
        table_rows.append(
            [
                Paragraph(section.title, body_style),
                Paragraph(section.duration, body_style),
                Paragraph(outcomes, body_style),
            ]
        )

    table = Table(table_rows, colWidths=[120, 90, 290])
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1d4ed8")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.whitesmoke, colors.HexColor("#eff6ff")]),
                ("TOPPADDING", (0, 0), (-1, -1), 8),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )

    story.append(table)
    document.build(story)
    buffer.seek(0)

    filename = f"{track.lower().replace(' ', '-')}-blueprint.pdf"
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="{filename}"'},
    )
