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
          <CircleCheckIcon className="size-4 text-[#1aae39]" />
        ),
        info: (
          <InfoIcon className="size-4 text-[#0075de]" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4 text-[#dd5b00]" />
        ),
        error: (
          <OctagonXIcon className="size-4 text-destructive" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin text-[#0075de]" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--notion-surface)",
          "--normal-text": "var(--notion-ink)",
          "--normal-border": "var(--notion-hairline)",
          "--border-radius": "16px",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast rounded-[16px] border border-border bg-[var(--notion-surface)] text-foreground shadow-[var(--shadow-notion-elevated)] px-4 py-3 text-[15px]",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
