import * as React from "react"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "w-full min-w-0 rounded-[4px] border border-input bg-[var(--notion-surface)] px-2.5 py-1.5 text-[15px] leading-[1.33] text-foreground transition-all outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-[var(--notion-ink-faint)] focus-visible:border-[#0075de] focus-visible:shadow-[var(--shadow-notion-soft)] focus-visible:ring-2 focus-visible:ring-[#0075de]/20 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20",
        className
      )}
      {...props}
    />
  )
}

export { Input }
