"""
services/notification_service.py
Sends email and SMS notifications when critical alerts are triggered.
Replace the stubs with real SMTP / Twilio credentials in .env
"""
import os
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional
import logging

logger = logging.getLogger(__name__)

# ── Config (loaded from env) ──────────────────────────────────
SMTP_HOST     = os.getenv("SMTP_HOST",     "smtp.gmail.com")
SMTP_PORT     = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER     = os.getenv("SMTP_USER",     "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
FROM_EMAIL    = os.getenv("FROM_EMAIL",    SMTP_USER)

TWILIO_SID    = os.getenv("TWILIO_SID",    "")
TWILIO_TOKEN  = os.getenv("TWILIO_TOKEN",  "")
TWILIO_FROM   = os.getenv("TWILIO_FROM",   "")


# ─────────────────────────────────────────────────────────────
# EMAIL
# ─────────────────────────────────────────────────────────────

def send_email(to_email: str, subject: str, body: str) -> bool:
    """Send a plain-text + HTML email. Returns True on success."""
    if not SMTP_USER or not SMTP_PASSWORD:
        logger.warning("SMTP credentials not configured – skipping email to %s", to_email)
        return False
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"]    = FROM_EMAIL
        msg["To"]      = to_email

        msg.attach(MIMEText(body, "plain"))
        html_body = f"""
        <html><body>
          <div style="font-family:sans-serif;max-width:600px;margin:auto;">
            <h2 style="color:#2e7d32;">🌱 FarmAI Alert</h2>
            <p>{body.replace(chr(10), '<br>')}</p>
            <hr><small style="color:#888;">FarmAI Irrigation Management System</small>
          </div>
        </body></html>"""
        msg.attach(MIMEText(html_body, "html"))

        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.starttls()
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.sendmail(FROM_EMAIL, to_email, msg.as_string())
        logger.info("Email sent to %s – %s", to_email, subject)
        return True
    except Exception as e:
        logger.error("Email failed: %s", e)
        return False


# ─────────────────────────────────────────────────────────────
# SMS  (Twilio)
# ─────────────────────────────────────────────────────────────

def send_sms(to_phone: str, message: str) -> bool:
    """Send SMS via Twilio. Returns True on success."""
    if not TWILIO_SID or not TWILIO_TOKEN:
        logger.warning("Twilio credentials not configured – skipping SMS to %s", to_phone)
        return False
    try:
        from twilio.rest import Client   # optional dependency
        client = Client(TWILIO_SID, TWILIO_TOKEN)
        client.messages.create(body=message, from_=TWILIO_FROM, to=to_phone)
        logger.info("SMS sent to %s", to_phone)
        return True
    except ImportError:
        logger.warning("twilio package not installed. Run: pip install twilio")
        return False
    except Exception as e:
        logger.error("SMS failed: %s", e)
        return False


# ─────────────────────────────────────────────────────────────
# DISPATCH  (called by alert routers)
# ─────────────────────────────────────────────────────────────

def dispatch_alert(title: str, message: str, severity: str,
                   email: Optional[str] = None,
                   phone: Optional[str] = None):
    """
    Dispatch an alert to all configured channels.
    Only sends SMS for WARNING/CRITICAL severity.
    """
    full_message = f"[{severity.upper()}] {title}\n\n{message}"

    if email:
        subject = f"FarmAI {severity.upper()}: {title}"
        send_email(email, subject, full_message)

    if phone and severity in ("warning", "critical"):
        sms_body = f"FarmAI {severity.upper()}: {title}. {message[:120]}"
        send_sms(phone, sms_body)
