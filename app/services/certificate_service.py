"""
Certificate generation service for EduMinds platform.

Uses ReportLab to produce branded, landscape-format certificate PDFs with:
- Custom EduMinds headers and decorative borders
- Unique certificate ID (EDM-XXXXXX format)
- QR code for online verification
- Issue date rendering
"""

import io
import logging
import os
import tempfile
from datetime import datetime
from typing import Optional

from reportlab.lib import colors
from reportlab.lib.pagesizes import landscape, letter
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas
import qrcode

logger = logging.getLogger(__name__)

# ── Brand Constants ──────────────────────────────────────────────────────────

BRAND_PRIMARY = colors.HexColor("#1e40af")      # EduMinds deep blue
BRAND_ACCENT = colors.HexColor("#f59e0b")       # EduMinds gold accent
BRAND_LIGHT = colors.HexColor("#3b82f6")        # Lighter blue for inner border
TEXT_DARK = colors.HexColor("#1e293b")
TEXT_MUTED = colors.HexColor("#64748b")
TEXT_LIGHT = colors.HexColor("#94a3b8")

VERIFY_BASE_URL = os.getenv(
    "EDUMINDS_VERIFY_BASE_URL",
    "https://eduminds.app/verify",
)


def generate_certificate_pdf(
    student_name: str,
    course_name: str,
    cert_id: str,
    issue_date: Optional[datetime] = None,
) -> bytes:
    """Generate a branded landscape-format certificate PDF.

    Parameters
    ----------
    student_name : str
        Full name of the student being certified.
    course_name : str
        Name of the completed course / skill.
    cert_id : str
        Unique certificate identifier (e.g. ``EDM-A1B2C3``).
    issue_date : datetime, optional
        Date the certificate was issued. Defaults to ``datetime.utcnow()``.

    Returns
    -------
    bytes
        The raw PDF byte stream (suitable for returning via
        ``StreamingResponse`` or ``FileResponse``).
    """
    if issue_date is None:
        issue_date = datetime.utcnow()

    date_str = issue_date.strftime("%d %B %Y")

    buffer = io.BytesIO()
    pagesize = landscape(letter)
    width, height = pagesize

    c = canvas.Canvas(buffer, pagesize=pagesize)

    _draw_decorative_border(c, width, height)
    _draw_header(c, width, height)
    _draw_body(c, width, height, student_name, course_name, cert_id, date_str)
    _draw_qr_code(c, width, height, cert_id)
    _draw_footer(c, width, height, cert_id)

    c.showPage()
    c.save()

    buffer.seek(0)
    return buffer.getvalue()


# ── Internal drawing helpers ─────────────────────────────────────────────────


def _draw_decorative_border(
    c: canvas.Canvas,
    width: float,
    height: float,
) -> None:
    """Render the double-line branded border frame."""
    margin = 30
    # Outer thick border
    c.setLineWidth(3)
    c.setStrokeColor(BRAND_PRIMARY)
    c.rect(margin, margin, width - 2 * margin, height - 2 * margin)

    # Inner thin border
    c.setLineWidth(1)
    c.setStrokeColor(BRAND_LIGHT)
    c.rect(margin + 8, margin + 8, width - 2 * (margin + 8), height - 2 * (margin + 8))


def _draw_header(
    c: canvas.Canvas,
    width: float,
    height: float,
) -> None:
    """Render the EduMinds brand header and certificate type subtitle."""
    header_y = height - 80

    # Brand name
    c.setFont("Helvetica-Bold", 32)
    c.setFillColor(BRAND_PRIMARY)
    c.drawCentredString(width / 2, header_y, "EduMinds")

    # Tagline
    c.setFont("Helvetica", 12)
    c.setFillColor(TEXT_MUTED)
    c.drawCentredString(width / 2, header_y - 25, "Certificate of Professional Proficiency")

    # Gold accent line under header
    c.setStrokeColor(BRAND_ACCENT)
    c.setLineWidth(2)
    c.line(width / 2 - 180, header_y - 38, width / 2 + 180, header_y - 38)


def _draw_body(
    c: canvas.Canvas,
    width: float,
    height: float,
    student_name: str,
    course_name: str,
    cert_id: str,
    date_str: str,
) -> None:
    """Render the main certificate body: recipient, course, ID, date."""
    y_pos = height - 130

    # "Proudly Presented to"
    c.setFont("Helvetica-Oblique", 12)
    c.setFillColor(TEXT_DARK)
    c.drawCentredString(width / 2, y_pos, "This Certificate is Proudly Presented to")

    y_pos -= 35
    # Student name
    c.setFont("Helvetica-Bold", 26)
    c.setFillColor(BRAND_PRIMARY)
    c.drawCentredString(width / 2, y_pos, student_name)

    y_pos -= 50
    # Achievement description
    c.setFont("Helvetica", 11)
    c.setFillColor(TEXT_DARK)
    c.drawCentredString(width / 2, y_pos, "Has successfully completed the course and demonstrated proficiency in")

    y_pos -= 22
    # Course name
    c.setFont("Helvetica-Bold", 14)
    c.setFillColor(BRAND_PRIMARY)
    c.drawCentredString(width / 2, y_pos, course_name)

    y_pos -= 40
    # Certificate ID and date
    c.setFont("Helvetica", 10)
    c.setFillColor(TEXT_MUTED)
    c.drawCentredString(width / 2 - 100, y_pos, f"Issued: {date_str}")
    c.drawCentredString(width / 2 + 100, y_pos, f"Cert ID: {cert_id}")


def _draw_qr_code(
    c: canvas.Canvas,
    width: float,
    height: float,
    cert_id: str,
) -> None:
    """Generate and place a QR code for certificate verification."""
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=4,
        border=1,
    )
    verify_url = f"{VERIFY_BASE_URL}/{cert_id}"
    qr.add_data(verify_url)
    qr.make(fit=True)

    qr_img = qr.make_image(fill_color="black", back_color="white")

    # Write QR to a temporary PNG file, draw it, then clean up
    margin = 30
    qr_size = 1.2 * inch

    with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp:
        qr_img.save(tmp.name, format="PNG")
        tmp_path = tmp.name

    try:
        c.drawImage(tmp_path, margin + 20, margin + 10, width=qr_size, height=qr_size)
    finally:
        try:
            os.unlink(tmp_path)
        except OSError:
            logger.warning("Failed to clean up temporary QR code image: %s", tmp_path)

    # QR label
    c.setFont("Helvetica", 8)
    c.setFillColor(TEXT_MUTED)
    c.drawString(margin + 20, margin - 5, "Verify at:")
    c.drawString(margin + 20, margin - 15, "eduminds.app/verify")


def _draw_footer(
    c: canvas.Canvas,
    width: float,
    height: float,
    cert_id: str,
) -> None:
    """Render the certification authority footer text."""
    margin = 30
    c.setFont("Helvetica-Oblique", 9)
    c.setFillColor(TEXT_LIGHT)
    c.drawRightString(width - margin - 20, margin + 15, "EduMinds Certification Authority")
    c.drawRightString(width - margin - 20, margin, "Powered by AI-Verified Assessment")

