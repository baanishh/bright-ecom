import Link from "next/link";
import { routes } from "@/config/routes";
import { AuthFormShell } from "@/components/client/auth/auth-form-shell";
import { AuthHeroImage } from "@/components/client/auth/auth-hero-image";
import { RegisterForm } from "@/components/client/auth/register-form";

export function RegisterPageView() {
  return (
    <div className="flex min-h-[calc(100vh-1px)] flex-col lg:grid lg:grid-cols-2 lg:min-h-screen">
      <AuthHeroImage />

      <div className="flex flex-1 flex-col justify-start bg-[var(--color-background)] px-4 pb-16 pt-10 sm:px-8 sm:pt-12 lg:border-l lg:border-[var(--color-border)] lg:px-14 lg:pt-14 xl:px-16">
        <div className="mx-auto w-full max-w-md">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-foreground)]">Create account</h1>
          <p className="mt-2 text-sm text-[var(--color-foreground-muted)]">Join Bright Store to save carts and track orders.</p>

          <AuthFormShell className="mt-8">
            <RegisterForm />
          </AuthFormShell>

          <p className="mt-8 text-center text-sm text-[var(--color-foreground-muted)]">
            <Link
              href={routes.home}
              className="font-medium text-[var(--color-foreground)] underline-offset-4 transition hover:opacity-80 hover:underline"
            >
              ← Back to shop
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
