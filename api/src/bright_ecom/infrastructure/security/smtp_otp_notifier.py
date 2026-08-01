from __future__ import annotations

from datetime import datetime, timezone
from email.message import EmailMessage
import smtplib
import socket


class NoopRegisterOtpNotifier:
    def send_register_otp(self, email: str, otp_code: str, expires_at: datetime) -> None:
        return None

    def send_change_password_otp(self, email: str, otp_code: str, expires_at: datetime) -> None:
        return None


class SmtpRegisterOtpNotifier:
    def __init__(
        self,
        *,
        host: str,
        port: int,
        username: str | None,
        password: str | None,
        from_email: str,
        from_name: str,
        use_starttls: bool,
        use_ssl: bool,
        timeout_seconds: int,
    ) -> None:
        self._host = host
        self._port = port
        self._username = username
        self._password = password
        self._from_email = from_email
        self._from_name = from_name
        self._use_starttls = use_starttls
        self._use_ssl = use_ssl
        self._timeout_seconds = timeout_seconds

    def send_register_otp(self, email: str, otp_code: str, expires_at: datetime) -> None:
        self._send_otp_email(
            email=email,
            otp_code=otp_code,
            expires_at=expires_at,
            subject="Bright Ecom verification code",
            intro="Use this verification code to complete your sign up:",
        )

    def send_change_password_otp(self, email: str, otp_code: str, expires_at: datetime) -> None:
        self._send_otp_email(
            email=email,
            otp_code=otp_code,
            expires_at=expires_at,
            subject="Bright Ecom password change code",
            intro="Use this verification code to change your password:",
        )

    def _send_otp_email(
        self,
        *,
        email: str,
        otp_code: str,
        expires_at: datetime,
        subject: str,
        intro: str,
    ) -> None:
        expires_in_minutes = max(
            1,
            int((expires_at - datetime.now(timezone.utc)).total_seconds() // 60),
        )
        expires_at_text = expires_at.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = f"{self._from_name} <{self._from_email}>"
        msg["To"] = email
        msg.set_content(
            f"Hi,\n\n"
            f"Your Bright Ecom verification code is: {otp_code}\n\n"
            f"This code expires in {expires_in_minutes} minute(s) at {expires_at_text}.\n"
            "If you did not request this, please ignore this email.\n\n"
            "Thanks,\n"
            "Bright Ecom"
        )
        msg.add_alternative(
            f"""
<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f5f7fb;font-family:Arial,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #e5e7eb;border-radius:14px;overflow:hidden;">
            <tr>
              <td style="padding:20px 24px;background:#0f172a;color:#ffffff;font-size:18px;font-weight:700;">
                Bright Ecom
              </td>
            </tr>
            <tr>
              <td style="padding:24px;">
                <p style="margin:0 0 14px 0;font-size:15px;color:#374151;">{intro}</p>
                <p style="margin:0 0 16px 0;font-size:34px;letter-spacing:8px;font-weight:700;color:#111827;">{otp_code}</p>
                <p style="margin:0 0 8px 0;font-size:14px;color:#374151;">This code expires in <strong>{expires_in_minutes} minute(s)</strong>.</p>
                <p style="margin:0 0 20px 0;font-size:13px;color:#6b7280;">Expires at: {expires_at_text}</p>
                <p style="margin:0;font-size:12px;color:#6b7280;">If you did not request this code, you can safely ignore this email.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
""".strip(),
            subtype="html",
        )

        try:
            if self._use_ssl:
                with smtplib.SMTP_SSL(self._host, self._port, timeout=self._timeout_seconds) as smtp:
                    self._maybe_login(smtp)
                    smtp.send_message(msg)
                return

            with smtplib.SMTP(self._host, self._port, timeout=self._timeout_seconds) as smtp:
                smtp.ehlo()
                if self._use_starttls:
                    smtp.starttls()
                    smtp.ehlo()
                self._maybe_login(smtp)
                smtp.send_message(msg)
        except smtplib.SMTPAuthenticationError as e:
            raise ValueError(
                "SMTP authentication failed. For Gmail, use full email in SMTP_USER and a Google App Password in SMTP_PASSWORD."
            ) from e
        except (smtplib.SMTPException, socket.timeout, TimeoutError, OSError) as e:
            raise ValueError(f"Failed to send OTP email via SMTP: {e}") from e

    def _maybe_login(self, smtp: smtplib.SMTP) -> None:
        username = self._normalized_username()
        password = self._normalized_password()
        if username and password:
            smtp.login(username, password)

    def _normalized_username(self) -> str:
        configured = (self._username or "").strip()
        if configured:
            if "gmail.com" in self._host.lower() and "@" not in configured:
                return self._from_email.strip()
            return configured
        return self._from_email.strip()

    def _normalized_password(self) -> str:
        configured = (self._password or "").strip()
        if "gmail.com" in self._host.lower():
            # Google app passwords are often copied with spaces.
            return configured.replace(" ", "")
        return configured
