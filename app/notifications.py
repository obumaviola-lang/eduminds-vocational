import os
import smtplib
import logging
from email.mime.application import MIMEApplication
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from dotenv import load_dotenv

logger = logging.getLogger(__name__)

load_dotenv()

SMTP_HOST = os.getenv("SMTP_HOST")
SMTP_PORT = int(os.getenv("SMTP_PORT", 587))
SMTP_USER = os.getenv("SMTP_USER")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD")
EMAIL_FROM = os.getenv("EMAIL_FROM")

if not all([SMTP_HOST, SMTP_USER, SMTP_PASSWORD, EMAIL_FROM]):
    # Warning: production must set SMTP vars
    pass


def send_email(to_email: str, subject: str, body: str):
    message = MIMEMultipart()
    message["From"] = EMAIL_FROM
    message["To"] = to_email
    message["Subject"] = subject

    message.attach(MIMEText(body, "plain"))

    with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
        server.starttls()
        server.login(SMTP_USER, SMTP_PASSWORD)
        server.sendmail(EMAIL_FROM, to_email, message.as_string())


def send_email_with_attachment(to_email: str, subject: str, body: str, attachment_bytes: bytes, attachment_name: str):
    message = MIMEMultipart()
    message["From"] = EMAIL_FROM
    message["To"] = to_email
    message["Subject"] = subject

    message.attach(MIMEText(body, "plain"))
    attachment = MIMEApplication(attachment_bytes, _subtype="pdf")
    attachment.add_header("Content-Disposition", "attachment", filename=attachment_name)
    message.attach(attachment)

    with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
        server.starttls()
        server.login(SMTP_USER, SMTP_PASSWORD)
        server.sendmail(EMAIL_FROM, to_email, message.as_string())


def send_submission_status_email(user_email: str, submission_id: int, status: str, skill_name: str, lesson_title: str):
    subject = f"EduMinds Video Submission {submission_id} - {status.title()}"
    body = (
        f"Hello,\n\n"
        f"Your video submission #{submission_id} for skill '{skill_name}' (lesson '{lesson_title}') has been {status}.\n"
        "\n"
        "Best regards,\n"
        "EduMinds Team"
    )
    try:
        send_email(user_email, subject, body)
    except Exception as e:
        # best effort, don't fail entire flow on email issue
        logger.error(f"Failed sending submission status email: {e}")


def send_password_reset_email(to_email: str, reset_token: str, reset_link: str) -> bool:
    """Dispatches a password reset email to the user with the 1-hour time-sensitive reset link."""
    subject = "EduMinds - Password Reset Request"
    body = (
        f"Hello,\n\n"
        f"We received a request to reset your password for your EduMinds vocational learning account.\n\n"
        f"Click the link below to set a new password:\n"
        f"{reset_link}\n\n"
        f"Your reset token is:\n"
        f"{reset_token}\n\n"
        f"This link and token are time-sensitive and expire in 1 hour.\n"
        f"If you did not request this password reset, please ignore this email; your account remains secure.\n\n"
        f"Best regards,\n"
        f"EduMinds Security Team\n"
        f"https://eduminds.netlify.app"
    )
    try:
        if all([SMTP_HOST, SMTP_USER, SMTP_PASSWORD, EMAIL_FROM]):
            send_email(to_email, subject, body)
            logger.info("Password reset email successfully dispatched to %s", to_email)
        else:
            logger.info("[DEV-EMAIL-DISPATCH] SMTP not configured. Password reset link for %s: %s", to_email, reset_link)
        return True
    except Exception as e:
        logger.error("Failed sending password reset email to %s: %s", to_email, e)
        return False

