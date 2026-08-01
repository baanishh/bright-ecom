"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { routes } from "@/config/routes";
import { Button, Input } from "@/components/ui";
import { authLogin, persistAuthSession, userHasRole } from "@/lib/auth-client";
import { toast } from "@/lib/toast";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    try {
      const session = await authLogin(email, password);
      if (!userHasRole(session.user, "admin")) {
        toast.error("Not an administrator", {
          description: "This account does not have the admin role. Use the storefront sign-in instead.",
        });
        return;
      }
      persistAuthSession(session);
      toast.success("Signed in to admin", { description: session.user.name });
      router.push(routes.admin);
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign-in failed";
      toast.error("Could not sign in", { description: msg });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <Input
        id="admin-login-email"
        name="email"
        type="email"
        autoComplete="username"
        label="Work email"
        tone="auth"
        placeholder="ops@yourcompany.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <Input
        id="admin-login-password"
        name="password"
        type="password"
        autoComplete="current-password"
        label="Password"
        tone="auth"
        placeholder="••••••••"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      <Button
        type="submit"
        variant="primary"
        disabled={pending}
        className="w-full border-0 bg-[var(--color-cta)] py-3 text-base font-semibold text-[var(--color-cta-foreground)] shadow-md hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in to admin"}
      </Button>
      <p className="text-center text-sm text-[var(--color-foreground-muted)]">
        <Link
          href={routes.home}
          className="font-medium text-[var(--color-foreground)] underline-offset-4 hover:opacity-80 hover:underline"
        >
          ← Back to storefront
        </Link>
      </p>
    </form>
  );
}
