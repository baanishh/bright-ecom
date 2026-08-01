"use client";

import { Toaster } from "sonner";

/** Global toast host — zinc / dark glass to match auth and shop surfaces. */
export function AppToaster() {
  return (
    <Toaster
      position="top-center"
      closeButton
      duration={4_500}
      visibleToasts={4}
      offset="1rem"
      gap={10}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "group flex w-full max-w-[min(100vw-2rem,24rem)] items-start gap-3 rounded-2xl border border-zinc-700/80 bg-zinc-900/95 px-4 py-3.5 text-zinc-50 shadow-2xl shadow-black/40 ring-1 ring-white/[0.06] backdrop-blur-md",
          title: "text-sm font-semibold leading-snug text-zinc-50",
          description: "text-sm leading-relaxed text-zinc-400",
          actionButton:
            "shrink-0 rounded-full bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-white",
          cancelButton:
            "shrink-0 rounded-full border border-zinc-600 bg-transparent px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-500 hover:text-zinc-50",
          closeButton:
            "absolute right-2 top-2 flex size-7 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800/80 text-zinc-400 transition hover:bg-zinc-700 hover:text-zinc-100",
          error: "!border-red-900/60 !bg-red-950/90",
          success: "!border-emerald-900/50 !bg-emerald-950/90",
          warning: "!border-amber-900/50 !bg-amber-950/90",
          info: "!border-sky-900/50 !bg-sky-950/90",
        },
      }}
    />
  );
}
