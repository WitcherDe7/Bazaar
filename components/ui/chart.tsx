// components/ui/chart.tsx
"use client"

import * as React from "react"
import * as RechartsPrimitive from "recharts"

import { cn } from "@/lib/utils"

// Format: { [key in string]: { label: string; color?: string } }
export type ChartConfig = {
  [key in string]: {
    label: string
    color?: string
  }
}

export interface ChartContainerProps
  extends React.HTMLAttributes<HTMLDivElement> {
  config: ChartConfig
  children: React.ReactNode
}

const ChartContainer = React.forwardRef<
  HTMLDivElement,
  ChartContainerProps
>(({ className, config, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        "flex aspect-video justify-center text-xs",
        className
      )}
      style={
        {
          "--color-desktop": "hsl(var(--chart-1))",
          "--color-mobile": "hsl(var(--chart-2))",
          "--color-revenue": "hsl(var(--chart-1))",
          "--color-orders": "hsl(var(--chart-2))",
          "--color-average": "hsl(var(--chart-3))",
        } as React.CSSProperties
      }
      {...props}
    >
      {children}
    </div>
  )
})
ChartContainer.displayName = "ChartContainer"

const ChartTooltip = RechartsPrimitive.Tooltip

const ChartTooltipContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<typeof RechartsPrimitive.Tooltip> &
    React.HTMLAttributes<HTMLDivElement> & {
      hideLabel?: boolean
      nameKey?: string
      labelKey?: string
      formatter?: (value: any, name: string) => [string, string]
    }
>(
  (
    {
      active,
      payload,
      label,
      className,
      hideLabel = false,
      labelKey,
      nameKey,
      formatter,
    },
    ref
  ) => {
    if (!active || !payload?.length) {
      return null
    }

    return (
      <div
        ref={ref}
        className={cn(
          "rounded-lg border bg-background p-3 shadow-lg",
          className
        )}
      >
        {!hideLabel && (
          <div className="mb-2 font-medium">
            {labelKey && payload[0]?.payload?.[labelKey]
              ? payload[0].payload[labelKey]
              : label}
          </div>
        )}
        <div className="grid gap-2">
          {payload.map((item, index) => {
            const { value, name, dataKey, color } = item
            let displayName = nameKey && item.payload?.[nameKey]
              ? item.payload[nameKey]
              : name || dataKey
            
            let displayValue = typeof value === "number"
              ? value.toLocaleString()
              : String(value)

            // Apply custom formatter if provided
            if (formatter) {
              const [formattedValue, formattedName] = formatter(value, dataKey ? String(dataKey) : "")
              displayValue = formattedValue
              displayName = formattedName
            }

            return (
              <div
                key={index}
                className="flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-2">
                  <div
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-sm">{displayName}</span>
                </div>
                <span className="font-medium">{displayValue}</span>
              </div>
            )
          })}
        </div>
      </div>
    )
  }
)
ChartTooltipContent.displayName = "ChartTooltipContent"

const ChartLegend = RechartsPrimitive.Legend

const ChartLegendContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<typeof RechartsPrimitive.Legend>
>(
  ({ payload, className }, ref) => {
    if (!payload?.length) {
      return null
    }

    return (
      <div
        ref={ref}
        className={cn(
          "flex items-center justify-center gap-4",
          className
        )}
      >
        {payload.map((item, index) => (
          <div
            key={`item-${index}`}
            className="flex items-center gap-1.5"
          >
            <div
              className="h-2 w-2 rounded-[2px]"
              style={{
                backgroundColor: item.color,
              }}
            />
            <span className="text-xs text-muted-foreground">
              {item.value}
            </span>
          </div>
        ))}
      </div>
    )
  }
)
ChartLegendContent.displayName = "ChartLegendContent"

export {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
}