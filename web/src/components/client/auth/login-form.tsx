"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { routes } from "@/config/routes";
import { Button, Input } from "@/components/ui";
import { authLogin, persistAuthSession, userHasRole } from "@/lib/auth-client";
import { mergeGuestCartAfterAuth } from "@/lib/cart/cart-actions";
import { toast } from "@/lib/toast";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    try {
      const session = await authLogin(email, password);
      if (userHasRole(session.user, "admin")) {
        toast.error("Use admin sign-in", {
          description: "Administrator accounts must sign in at the admin portal.",
        });
        return;
      }
      persistAuthSession(session);
      try {
        await mergeGuestCartAfterAuth(session);
      } catch {
        /* cart merge is best-effort; user can refresh cart page */
      }
      toast.success("Signed in", { description: `Welcome back, ${session.user.name}.` });
      router.push(routes.home);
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
        id="login-email"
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
        id="login-password"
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
      <div className="flex items-center justify-between gap-4 text-sm text-[var(--color-foreground-muted)]">
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="size-4 rounded border-[var(--color-border)] bg-[var(--color-surface)] accent-[var(--color-foreground)] dark:border-zinc-500 dark:bg-zinc-900 dark:accent-zinc-200"
            name="remember"
          />
          Remember me
        </label>
        <Link
          href="#"
          className="shrink-0 font-medium text-[var(--color-foreground)] underline-offset-4 hover:opacity-80 hover:underline"
        >
          Forgot password?
        </Link>
      </div>
      <Button
        type="submit"
        variant="primary"
        disabled={pending}
        className="w-full border-0 bg-[var(--color-cta)] py-3 text-base font-semibold text-[var(--color-cta-foreground)] shadow-md hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </Button>
      <p className="text-center text-sm text-[var(--color-foreground-muted)]">
        New here?{" "}
        <Link
          href={routes.signup}
          className="font-medium text-[var(--color-foreground)] underline-offset-4 hover:opacity-80 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
