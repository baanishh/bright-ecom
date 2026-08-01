import Link from "next/link";
import { routes } from "@/config/routes";
import { AdminLoginForm } from "@/components/admin/admin-login-form";

export function AdminLoginView() {
  return (
    <div className="w-full max-w-md">
      <div
        className="mb-6 overflow-hidden rounded-2xl border border-[var(--color-border)]"
        style={{
          backgroundImage: "url('/roof.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="bg-black/60 p-5">
          <Link
            href={routes.admin}
            className="text-lg font-semibold tracking-tight text-white outline-none transition hover:text-white/90 focus-visible:underline"
          >
            Bright Admin
          </Link>
          <p className="mt-2 text-sm text-white/80">Secure operations console</p>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-8 shadow-xl shadow-stone-900/10">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--color-foreground)]">Sign in</h1>
        <p className="mt-1 text-sm text-[var(--color-foreground-muted)]">Sign in with your administrator account.</p>
        <div className="mt-8">
          <AdminLoginForm />
        </div>
      </div>
    </div>
  );
}
