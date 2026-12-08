import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const badgeVariants = cva(
  "group/badge inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2.5 py-0.5 text-[12px] leading-[1.35] font-medium tabular-nums whitespace-nowrap transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-[var(--accent-tint)] [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--bg-surface)] text-[var(--ink-secondary)] border-[var(--border-hairline)]",
        primary:
          "bg-[var(--accent-solid)] text-white",
        secondary:
          "bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-hairline)]",
        destructive:
          "bg-[var(--status-destructive-bg)] text-[var(--status-destructive)] border-[var(--status-destructive-border)]",
        outline:
          "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-primary)]",
        ghost:
          "hover:bg-[var(--bg-surface)] hover:text-[var(--ink-muted)]",
        link: "text-[var(--accent-text)] underline-offset-4 hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
