"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4 text-[var(--status-success)]" />
        ),
        info: (
          <InfoIcon className="size-4 text-[var(--accent-text)]" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4 text-[var(--status-warning)]" />
        ),
        error: (
          <OctagonXIcon className="size-4 text-[var(--status-destructive)]" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin text-[var(--accent-text)]" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--bg-elevated)",
          "--normal-text": "var(--ink-primary)",
          "--normal-border": "var(--border-hairline)",
          "--border-radius": "14px",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast rounded-[14px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-[var(--shadow-elevated)] px-4 py-3 text-[14.5px]",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
