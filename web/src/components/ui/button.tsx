import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import {
  buttonBaseClass,
  buttonOutlineSurfaceClass,
  buttonPrimarySurfaceClass,
} from "@/components/ui/button-styles";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "outline";

const variantSurfaceClass: Record<ButtonVariant, string> = {
  primary: buttonPrimarySurfaceClass,
  secondary:
    "border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-foreground)] hover:bg-[var(--color-muted)]",
  ghost:
    "text-[var(--color-foreground-muted)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]",
  outline: buttonOutlineSurfaceClass,
};

export type ButtonProps = {
  children: ReactNode;
  variant?: ButtonVariant;
  className?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { children, variant = "primary", className, type = "button", ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} className={cn(buttonBaseClass, variantSurfaceClass[variant], className)} {...rest}>
      {children}
    </button>
  );
});
