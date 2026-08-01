import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type AuthFormShellProps = {
  children: ReactNode;
  className?: string;
};

/** Card chrome for login / signup — follows system light/dark via design tokens. */
export function AuthFormShell({ children, className }: AuthFormShellProps) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-6 shadow-xl shadow-stone-900/10 ring-1 ring-stone-900/[0.06] backdrop-blur-md sm:p-8",
        "dark:border-zinc-700/60 dark:bg-zinc-900/55 dark:shadow-2xl dark:shadow-black/30 dark:ring-white/[0.06]",
        className,
      )}
    >
      {children}
    </div>
  );
}
