import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  id: string;
  hint?: string;
  /** `auth` matches `default` — both follow `:root` tokens (system light/dark). */
  tone?: "default" | "auth";
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, id, hint, className, tone = "default", ...rest },
  ref,
) {
  void tone;
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-xs font-medium uppercase tracking-wider text-[var(--color-foreground-muted)]"
      >
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        className={cn(
          "rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-foreground)] outline-none transition placeholder:text-[var(--color-foreground-muted)] focus:border-[var(--color-foreground)] focus:ring-1 focus:ring-[var(--color-foreground)]",
          className,
        )}
        {...rest}
      />
      {hint ? <p className="text-xs text-[var(--color-foreground-muted)]">{hint}</p> : null}
    </div>
  );
});
