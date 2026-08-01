"use client";

import { useEffect, useMemo, useState, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { routes } from "@/config/routes";
import { Button, Input } from "@/components/ui";
import {
  authChangePassword,
  authMe,
  authRequestChangePasswordOtp,
  authUpdateProfile,
  authUploadProfilePhoto,
  authValidateChangePasswordOtp,
  clearAuthSession,
  readAuthSession,
  updateStoredAuthUser,
  userHasRole,
  type AuthSession,
} from "@/lib/auth-client";
import { toast } from "@/lib/toast";

export function ProfilePageView() {
  const router = useRouter();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [tab, setTab] = useState<"profile" | "photo" | "password" | "account">("profile");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [profileImageUrl, setProfileImageUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordOtpCode, setPasswordOtpCode] = useState("");
  const [passwordOtpRequested, setPasswordOtpRequested] = useState(false);
  const [passwordOtpVerified, setPasswordOtpVerified] = useState(false);
  const [passwordOtpExpiresAtMs, setPasswordOtpExpiresAtMs] = useState<number | null>(null);
  const [passwordOtpNowMs, setPasswordOtpNowMs] = useState(Date.now());

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordOtpPending, setPasswordOtpPending] = useState(false);
  const [showPasswordOtp, setShowPasswordOtp] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const s = readAuthSession();
    if (!s) {
      router.push(routes.login);
      return;
    }
    if (userHasRole(s.user, "admin")) {
      router.replace(routes.admin);
      return;
    }
    setSession(s);
    authMe(s)
      .then((user) => {
        setName(user.name ?? "");
        setEmail(user.email ?? "");
        setPhone(user.phone ?? "");
        setProfileImageUrl(user.profileImageUrl ?? "");
        updateStoredAuthUser(user);
        setLoaded(true);
      })
      .catch(() => {
        clearAuthSession();
        router.push(routes.login);
      });
  }, [router]);

  useEffect(() => {
    if (!passwordOtpRequested) return;
    const id = window.setInterval(() => setPasswordOtpNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [passwordOtpRequested]);

  const passwordOtpSecondsLeft = passwordOtpExpiresAtMs
    ? Math.max(0, Math.ceil((passwordOtpExpiresAtMs - passwordOtpNowMs) / 1000))
    : 0;
  const passwordOtpTimeText = `${Math.floor(passwordOtpSecondsLeft / 60)}:${String(
    passwordOtpSecondsLeft % 60,
  ).padStart(2, "0")}`;
  const previewUrl = useMemo(() => (selectedFile ? URL.createObjectURL(selectedFile) : null), [selectedFile]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function onSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    setSavingProfile(true);
    try {
      const user = await authUpdateProfile(session, { name, phone: phone || null });
      updateStoredAuthUser(user);
      toast.success("Profile updated");
    } catch (err) {
      toast.error("Could not update profile", { description: err instanceof Error ? err.message : "Try again" });
    } finally {
      setSavingProfile(false);
    }
  }

  async function onSavePhoto(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    if (!selectedFile) {
      toast.error("Select an image first");
      return;
    }
    setSavingPhoto(true);
    try {
      const user = await authUploadProfilePhoto(session, selectedFile);
      updateStoredAuthUser(user);
      setProfileImageUrl(user.profileImageUrl ?? "");
      setSelectedFile(null);
      toast.success("Profile photo updated");
    } catch (err) {
      toast.error("Could not update photo", { description: err instanceof Error ? err.message : "Try again" });
    } finally {
      setSavingPhoto(false);
    }
  }

  async function onChangePassword(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    if (newPassword !== confirmNewPassword) {
      toast.error("Passwords do not match");
      return;
    }
    if (!showPasswordOtp || !passwordOtpVerified) {
      toast.error("Verify OTP first", { description: "Please verify OTP before changing password." });
      return;
    }
    if (passwordOtpSecondsLeft <= 0) {
      setPasswordOtpVerified(false);
      toast.error("OTP expired", { description: "Request and verify a new OTP code." });
      return;
    }
    setChangingPassword(true);
    try {
      await authChangePassword(session, {
        currentPassword,
        newPassword,
        otpCode: passwordOtpCode.trim(),
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordOtpCode("");
      setPasswordOtpRequested(false);
      setPasswordOtpVerified(false);
      setPasswordOtpExpiresAtMs(null);
      toast.success("Password changed");
    } catch (err) {
      toast.error("Could not change password", { description: err instanceof Error ? err.message : "Try again" });
    } finally {
      setChangingPassword(false);
    }
  }

  async function onRequestPasswordOtp() {
    if (!session) return;
    setPasswordOtpPending(true);
    try {
      await authRequestChangePasswordOtp(session);
      setShowPasswordOtp(true);
      setPasswordOtpRequested(true);
      setPasswordOtpVerified(false);
      setPasswordOtpCode("");
      setPasswordOtpExpiresAtMs(Date.now() + 10 * 60 * 1000);
      toast.success("OTP sent", { description: "Check your email for password change OTP." });
    } catch (err) {
      toast.error("Could not send OTP", { description: err instanceof Error ? err.message : "Try again" });
    } finally {
      setPasswordOtpPending(false);
    }
  }

  async function onVerifyPasswordOtp() {
    if (!session) return;
    if (passwordOtpCode.trim().length !== 6) {
      toast.error("Invalid OTP", { description: "Enter the 6-digit OTP code." });
      return;
    }
    setPasswordOtpPending(true);
    try {
      const valid = await authValidateChangePasswordOtp(session, passwordOtpCode.trim());
      if (!valid) {
        toast.error("Invalid OTP", { description: "Code is incorrect or expired." });
        return;
      }
      setPasswordOtpVerified(true);
      toast.success("OTP verified");
    } catch (err) {
      toast.error("Could not validate OTP", { description: err instanceof Error ? err.message : "Try again" });
    } finally {
      setPasswordOtpPending(false);
    }
  }

  function onLogout() {
    clearAuthSession();
    router.push(routes.login);
    router.refresh();
  }

  function handleFile(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Only image files are allowed");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be less than 5MB");
      return;
    }
    setSelectedFile(file);
  }

  function onDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    handleFile(file);
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6">
      <div
        className="relative overflow-hidden rounded-2xl border border-[var(--color-border)]"
        style={{
          backgroundImage: "url('/roof.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="bg-black/55 p-6">
          <h1 className="text-2xl font-semibold text-white">My profile</h1>
          <p className="mt-1 text-sm text-white/80">Manage your account details, profile photo, and security settings.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2">
        {[
          ["profile", "Profile"],
          ["photo", "Profile photo"],
          ["password", "Change password"],
          ["account", "Account"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key as typeof tab)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              tab === key
                ? "bg-[var(--color-foreground)] text-[var(--color-background)]"
                : "text-[var(--color-foreground-muted)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "profile" && (
        <form
          onSubmit={onSaveProfile}
          className="grid gap-5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm shadow-stone-900/5 lg:grid-cols-[320px_1fr]"
        >
          <div className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/30 p-4">
            <h2 className="text-lg font-medium">Profile summary</h2>
            <div className="flex items-center gap-4">
              {profileImageUrl ? (
                <img
                  src={profileImageUrl}
                  alt="Current profile"
                  className="h-14 w-14 rounded-full border border-[var(--color-border)] object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-muted)] text-sm font-semibold">
                  {(name || email || "U").trim().charAt(0).toUpperCase()}
                </div>
              )}
              <div className="text-sm">
                <p className="font-medium text-[var(--color-foreground)]">{loaded ? (name || "Unnamed user") : "Loading..."}</p>
                <p className="text-[var(--color-foreground-muted)]">{loaded ? (email || "-") : ""}</p>
              </div>
            </div>
            <p className="text-xs text-[var(--color-foreground-muted)]">
              Keep your profile details up to date so orders and account updates stay accurate.
            </p>
          </div>
          <div className="space-y-4">
          <h2 className="text-lg font-medium">Profile details</h2>
          <Input id="profile-name" label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input id="profile-email" label="Email" value={email} disabled />
          <Input id="profile-phone" label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Button type="submit" disabled={savingProfile}>
            {savingProfile ? "Saving..." : "Save profile"}
          </Button>
          </div>
        </form>
      )}

      {tab === "photo" && (
        <form
          onSubmit={onSavePhoto}
          className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm shadow-stone-900/5"
        >
          <h2 className="text-lg font-medium">Profile photo</h2>
          <div className="flex items-center gap-3">
            {profileImageUrl ? (
              <img
                src={profileImageUrl}
                alt="Existing profile"
                className="h-16 w-16 rounded-full border border-[var(--color-border)] object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-muted)] text-sm font-semibold">
                {(name || email || "U").trim().charAt(0).toUpperCase()}
              </div>
            )}
            <p className="text-sm text-[var(--color-foreground-muted)]">Current saved profile photo</p>
          </div>
          <label
            htmlFor="profile-photo-upload"
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={onDrop}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center ${
              dragActive ? "border-[var(--color-foreground)] bg-[var(--color-muted)]/60" : "border-[var(--color-border)]"
            }`}
          >
            <input
              id="profile-photo-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
            />
            <p className="text-sm text-[var(--color-foreground)]">Drag & drop image here, or click to choose</p>
            <p className="mt-1 text-xs text-[var(--color-foreground-muted)]">JPG, PNG, WEBP up to 5MB</p>
          </label>

          {(previewUrl || profileImageUrl) && (
            <img
              src={previewUrl || profileImageUrl}
              alt="Profile preview"
              className="h-28 w-28 rounded-full border border-[var(--color-border)] object-cover"
            />
          )}
          <Button type="submit" disabled={savingPhoto || !selectedFile}>
            {savingPhoto ? "Uploading..." : "Upload photo"}
          </Button>
        </form>
      )}

      {tab === "password" && (
        <form
          onSubmit={onChangePassword}
          className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm shadow-stone-900/5"
        >
          <h2 className="text-lg font-medium">Change password</h2>
          <Input
            id="current-password"
            label="Current password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <Input
            id="new-password"
            label="New password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            minLength={8}
            required
          />
          <Input
            id="confirm-new-password"
            label="Confirm new password"
            type="password"
            value={confirmNewPassword}
            onChange={(e) => setConfirmNewPassword(e.target.value)}
            minLength={8}
            required
          />

          {!showPasswordOtp && (
            <Button type="button" variant="outline" onClick={onRequestPasswordOtp} disabled={passwordOtpPending}>
              {passwordOtpPending ? "Sending OTP..." : "Send OTP"}
            </Button>
          )}

          {showPasswordOtp && (
            <div className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/40 p-4">
              <Input
                id="change-password-otp"
                label="OTP code"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={passwordOtpCode}
                onChange={(e) => {
                  setPasswordOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                  setPasswordOtpVerified(false);
                }}
                placeholder="123456"
                maxLength={6}
                required
              />
              <div className="flex items-center justify-between text-xs text-[var(--color-foreground-muted)]">
                <span>
                  Expires in <strong className="text-[var(--color-foreground)]">{passwordOtpTimeText}</strong>
                </span>
                <button
                  type="button"
                  onClick={onRequestPasswordOtp}
                  disabled={passwordOtpPending || (passwordOtpRequested && passwordOtpSecondsLeft > 0)}
                  className="font-medium text-[var(--color-foreground)] underline-offset-4 hover:underline disabled:opacity-60"
                >
                  Resend OTP
                </button>
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={passwordOtpPending || passwordOtpCode.trim().length !== 6}
                onClick={onVerifyPasswordOtp}
              >
                {passwordOtpPending ? "Verifying..." : passwordOtpVerified ? "OTP verified" : "Verify OTP"}
              </Button>
            </div>
          )}

          <Button type="submit" disabled={changingPassword}>
            {changingPassword ? "Changing..." : "Change password"}
          </Button>
        </form>
      )}

      {tab === "account" && (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm shadow-stone-900/5">
          <h2 className="mb-3 text-lg font-medium">Account</h2>
          <Button type="button" variant="outline" onClick={onLogout}>
            Logout
          </Button>
        </div>
      )}
    </div>
  );
}
