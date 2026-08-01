"use client";

import { useEffect, useMemo, useState, type FormEvent, type SVGProps } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { routes } from "@/config/routes";
import { Button, Input } from "@/components/ui";
import {
  authRegister,
  authRequestRegisterOtp,
  authValidateRegisterOtp,
  persistAuthSession,
  userHasRole,
} from "@/lib/auth-client";
import { mergeGuestCartAfterAuth } from "@/lib/cart/cart-actions";
import { cn } from "@/lib/cn";
import { toast } from "@/lib/toast";

const OTP_EXPIRY_SECONDS = 10 * 60;
/** Keep in sync with API `AUTH_REGISTER_OTP_RESEND_SECONDS` (default 60). */
const RESEND_COOLDOWN_SECONDS = 60;

function MailIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpStep, setOtpStep] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpPending, setOtpPending] = useState(false);
  const [otpExpiresAtMs, setOtpExpiresAtMs] = useState<number | null>(null);
  const [lastOtpSentAtMs, setLastOtpSentAtMs] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(0);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!otpStep) return;
    const tick = () => setNowMs(Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [otpStep]);

  const otpSecondsLeft = useMemo(() => {
    if (!otpExpiresAtMs) return 0;
    return Math.max(0, Math.ceil((otpExpiresAtMs - nowMs) / 1000));
  }, [otpExpiresAtMs, nowMs]);

  const otpTimeText = useMemo(() => {
    const mins = Math.floor(otpSecondsLeft / 60);
    const secs = otpSecondsLeft % 60;
    return `${mins}:${String(secs).padStart(2, "0")}`;
  }, [otpSecondsLeft]);

  const otpExpiresClockLabel = useMemo(() => {
    if (!otpExpiresAtMs) return "";
    return new Date(otpExpiresAtMs).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
    });
  }, [otpExpiresAtMs]);

  const resendSecondsLeft = useMemo(() => {
    if (!lastOtpSentAtMs) return 0;
    const unlock = lastOtpSentAtMs + RESEND_COOLDOWN_SECONDS * 1000;
    return Math.max(0, Math.ceil((unlock - nowMs) / 1000));
  }, [lastOtpSentAtMs, nowMs]);

  const resendCooldownText = useMemo(() => {
    const m = Math.floor(resendSecondsLeft / 60);
    const s = resendSecondsLeft % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }, [resendSecondsLeft]);

  const otpExpired = otpStep && otpExpiresAtMs !== null && otpSecondsLeft <= 0;

  async function copyToClipboard(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied", { description: `${label} copied to clipboard.` });
    } catch {
      toast.error("Could not copy", { description: "Your browser may block clipboard access." });
    }
  }

  async function requestOtp() {
    setOtpPending(true);
    try {
      const result = await authRequestRegisterOtp({ name, email, password, role: "customer" });
      if (result.otpSent) {
        const sentAt = Date.now();
        setOtpStep(true);
        setOtpVerified(false);
        setOtpCode("");
        setNowMs(sentAt);
        setLastOtpSentAtMs(sentAt);
        setOtpExpiresAtMs(sentAt + OTP_EXPIRY_SECONDS * 1000);
        toast.success("Verification email sent", { description: `We sent a 6-digit code to ${email.trim()}.` });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not send OTP";
      toast.error("OTP request failed", { description: msg });
    } finally {
      setOtpPending(false);
    }
  }

  async function verifyOtp() {
    if (otpCode.trim().length !== 6) {
      toast.error("Invalid OTP", { description: "Enter the 6-digit OTP code." });
      return;
    }
    setOtpPending(true);
    try {
      const valid = await authValidateRegisterOtp(email, otpCode.trim());
      if (!valid) {
        toast.error("Invalid OTP", { description: "Code is incorrect or expired." });
        return;
      }
      setOtpVerified(true);
      toast.success("OTP verified", { description: "You can now create your account." });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not validate OTP";
      toast.error("OTP validation failed", { description: msg });
    } finally {
      setOtpPending(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    if (!otpStep) {
      await requestOtp();
      return;
    }
    if (!otpVerified) {
      await verifyOtp();
      return;
    }
    if (otpSecondsLeft <= 0) {
      setOtpVerified(false);
      toast.error("OTP expired", { description: "Please resend and verify a new OTP code." });
      return;
    }

    setPending(true);
    try {
      const session = await authRegister({
        name,
        email,
        password,
        otpCode: otpCode.trim(),
        role: "customer",
      });
      if (userHasRole(session.user, "admin")) {
        toast.error("Use admin sign-in", {
          description: "Your account is for administration. Sign in at the admin portal.",
        });
        return;
      }
      persistAuthSession(session);
      try {
        await mergeGuestCartAfterAuth(session);
      } catch {
        /* best-effort merge */
      }
      toast.success("Account created", { description: `You are signed in as ${session.user.email}.` });
      router.push(routes.home);
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Registration failed";
      toast.error("Could not create account", { description: msg });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <Input
        id="register-name"
        name="name"
        type="text"
        autoComplete="name"
        label="Full name"
        tone="auth"
        placeholder="Jane Doe"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />
      <Input
        id="register-email"
        name="email"
        type="email"
        autoComplete="email"
        label="Email"
        tone="auth"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <Input
        id="register-password"
        name="password"
        type="password"
        autoComplete="new-password"
        label="Password"
        tone="auth"
        placeholder="••••••••"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        minLength={8}
      />
      <Input
        id="register-confirm-password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        label="Confirm password"
        tone="auth"
        placeholder="••••••••"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        required
        minLength={8}
      />
      {otpStep ? (
        <div className="space-y-4 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm shadow-stone-900/5">
          <div className="border-b border-[var(--color-border)] bg-[var(--color-muted)]/35 px-4 py-3 sm:px-5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-foreground)]/10 text-[var(--color-foreground)]">
                <MailIcon className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[var(--color-foreground)]">Check your email</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--color-foreground-muted)]">
                  We sent a 6-digit code. It expires in <strong className="text-[var(--color-foreground)]">10 minutes</strong> from when
                  it was sent.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 px-4 pb-4 sm:px-5 sm:pb-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-foreground-muted)]">Sent to</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-medium text-[var(--color-foreground)]" title={email}>
                  {email}
                </span>
                <button
                  type="button"
                  onClick={() => void copyToClipboard(email.trim(), "Email address")}
                  className="shrink-0 rounded-full border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-foreground)] transition hover:bg-[var(--color-muted)]"
                >
                  Copy email
                </button>
              </div>
            </div>

            <div
              className={cn(
                "rounded-xl border px-4 py-3",
                otpExpired
                  ? "border-rose-300/80 bg-rose-50/80 dark:border-rose-900/50 dark:bg-rose-950/30"
                  : otpSecondsLeft > 0 && otpSecondsLeft <= 60
                    ? "border-amber-300/70 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/25"
                    : "border-[var(--color-border)] bg-[var(--color-muted)]/25",
              )}
            >
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-medium text-[var(--color-foreground-muted)]">Code expires in</p>
                  <p
                    className="mt-0.5 font-mono text-2xl font-semibold tabular-nums tracking-tight text-[var(--color-foreground)]"
                    aria-live="polite"
                  >
                    {otpExpired ? "0:00" : otpTimeText}
                  </p>
                </div>
                <div className="text-right text-xs text-[var(--color-foreground-muted)] sm:max-w-[11rem]">
                  {otpExpiresClockLabel ? (
                    <>
                      <p>Clock time</p>
                      <p className="mt-0.5 font-medium text-[var(--color-foreground)]">{otpExpiresClockLabel}</p>
                    </>
                  ) : null}
                </div>
              </div>
              {otpExpired ? (
                <p className="mt-2 text-xs font-medium text-rose-700 dark:text-rose-300">This code has expired. Resend a new code below.</p>
              ) : null}
            </div>

            <Input
              id="register-otp"
              name="otpCode"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              label="6-digit code"
              tone="auth"
              placeholder="• • • • • •"
              value={otpCode}
              onChange={(e) => {
                const onlyDigits = e.target.value.replace(/\D/g, "").slice(0, 6);
                setOtpCode(onlyDigits);
                setOtpVerified(false);
              }}
              required
              maxLength={6}
              className="font-mono text-lg tracking-[0.35em]"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={otpCode.length !== 6 || otpPending}
                onClick={() => void copyToClipboard(otpCode, "Verification code")}
                className="rounded-full border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-1.5 text-xs font-medium text-[var(--color-foreground)] transition hover:bg-[var(--color-muted)] disabled:opacity-45"
              >
                Copy code
              </button>
              <span className="text-[11px] text-[var(--color-foreground-muted)]">Use after you enter or paste the digits from your email.</span>
            </div>

            <div className="flex flex-col gap-3 border-t border-[var(--color-border)]/80 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                disabled={otpPending || resendSecondsLeft > 0}
                onClick={requestOtp}
                className="text-left text-sm font-medium text-[var(--color-foreground)] underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-50 disabled:no-underline"
              >
                {resendSecondsLeft > 0 ? `Resend email in ${resendCooldownText}` : "Resend verification email"}
              </button>
              <Button
                type="button"
                variant="outline"
                disabled={otpPending || otpCode.trim().length !== 6 || otpExpired}
                onClick={verifyOtp}
                className="w-full sm:w-auto"
              >
                {otpPending ? "Verifying…" : otpVerified ? "Verified ✓" : "Verify code"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
      <Button
        type="submit"
        variant="primary"
        disabled={pending || otpPending}
        className="w-full border-0 bg-[var(--color-cta)] py-3 text-base font-semibold text-[var(--color-cta-foreground)] shadow-md hover:opacity-90 disabled:opacity-60"
      >
        {pending
          ? "Creating account…"
          : !otpStep
            ? "Send OTP"
            : otpVerified
              ? "Create account"
              : "Verify OTP to continue"}
      </Button>
      <p className="text-center text-sm text-[var(--color-foreground-muted)]">
        Already have an account?{" "}
        <Link
          href={routes.login}
          className="font-medium text-[var(--color-foreground)] underline-offset-4 hover:opacity-80 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
