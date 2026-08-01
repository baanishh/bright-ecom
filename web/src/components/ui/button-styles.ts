/** Shared layout for buttons and button-styled links. */
export const buttonBaseClass =
  "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium tracking-wide transition";

export const buttonPrimarySurfaceClass =
  "bg-[var(--color-cta)] text-[var(--color-cta-foreground)] shadow-sm hover:opacity-90 active:opacity-100";

export const buttonOutlineSurfaceClass =
  "border border-[var(--color-foreground)] bg-transparent text-[var(--color-foreground)] hover:bg-[var(--color-foreground)] hover:text-[var(--color-background)]";

export const buttonPrimaryClass = `${buttonBaseClass} ${buttonPrimarySurfaceClass}`;
export const buttonOutlineClass = `${buttonBaseClass} ${buttonOutlineSurfaceClass}`;
