import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const badgeVariants = cva(
  "group/badge inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2.5 py-1 text-[12px] leading-[1.33] tracking-[0.125px] font-semibold whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--notion-surface)] text-[#0075de] dark:text-[#5ca8f5] border-border",
        primary:
          "bg-[#0075de] text-white",
        secondary:
          "bg-[var(--notion-canvas-soft)] text-foreground border-border",
        destructive:
          "bg-destructive/10 text-destructive border-destructive/20",
        outline:
          "border-border bg-[var(--notion-surface)] text-foreground",
        ghost:
          "hover:bg-muted hover:text-muted-foreground",
        link: "text-[#0075de] dark:text-[#5ca8f5] underline-offset-4 hover:underline",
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
