import * as React from "react"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "w-full min-w-0 rounded-[10px] border border-[var(--border-input)] bg-[var(--bg-elevated)] px-3 py-2 text-[16px] md:text-[15px] leading-[1.4] text-[var(--ink-primary)] transition-all outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-[var(--ink-primary)] placeholder:text-[var(--ink-faint)] focus-visible:border-[var(--accent-solid)] focus-visible:ring-3 focus-visible:ring-[var(--accent-tint)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-[var(--status-destructive)] aria-invalid:ring-2 aria-invalid:ring-[var(--status-destructive-bg)]",
        className
      )}
      {...props}
    />
  )
}

export { Input }
