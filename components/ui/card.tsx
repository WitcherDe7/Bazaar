import * as React from 'react'
import { cn } from '@/lib/utils'

interface CardProps extends React.ComponentProps<'div'> {
  hoverable?: boolean
  glow?: boolean
  variant?: 'default' | 'glass' | 'gradient'
}

function Card({ 
  className, 
  hoverable = false, 
  glow = false,
  variant = 'default',
  ...props 
}: CardProps) {
  return (
    <div
      data-slot="card"
      className={cn(
        'bg-card text-card-foreground relative flex flex-col gap-6 rounded-2xl border shadow-sm',
        // Default variant
        variant === 'default' && 'bg-card',
        // Glass variant
        variant === 'glass' && [
          'backdrop-blur-md bg-white/5 dark:bg-black/5',
          'border-white/20 dark:border-gray-800/50',
          'shadow-[0_8px_32px_0_rgba(0,0,0,0.05)] dark:shadow-[0_8px_32px_0_rgba(0,0,0,0.1)]'
        ],
        // Gradient variant
        variant === 'gradient' && [
          'bg-gradient-to-br from-card to-card/70',
          'border-primary/10 dark:border-primary/20'
        ],
        // Hover effects
        hoverable && [
          'transition-all duration-300 ease-out',
          'hover:scale-[1.02] hover:shadow-xl',
          'hover:border-primary/20 dark:hover:border-primary/30',
          variant === 'glass' && 'hover:bg-white/10 dark:hover:bg-black/10',
        ],
        // Glow effect
        glow && [
          'before:absolute before:inset-0 before:rounded-2xl',
          'before:bg-gradient-to-r before:from-primary/20 before:via-transparent before:to-accent/20',
          'before:opacity-0 before:transition-opacity before:duration-500',
          hoverable && 'hover:before:opacity-100',
          'before:-z-10'
        ],
        // Base styles
        'py-6',
        className,
      )}
      {...props}
    />
  )
}

interface CardHeaderProps extends React.ComponentProps<'div'> {
  withDivider?: boolean
}

function CardHeader({ className, withDivider = false, ...props }: CardHeaderProps) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        '@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-3 px-8',
        'has-data-[slot=card-action]:grid-cols-[1fr_auto]',
        withDivider && 'pb-6 border-b border-border/50',
        className,
      )}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-title"
      className={cn(
        'leading-tight font-bold text-xl tracking-tight',
        'bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent',
        className
      )}
      {...props}
    />
  )
}

function CardSubtitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-subtitle"
      className={cn(
        'text-sm font-medium text-muted-foreground/90',
        'tracking-wide uppercase',
        className
      )}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-description"
      className={cn(
        'text-muted-foreground text-base leading-relaxed',
        'max-w-prose',
        className
      )}
      {...props}
    />
  )
}

function CardAction({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        'col-start-2 row-span-2 row-start-1 self-start justify-self-end',
        className,
      )}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-content"
      className={cn(
        'px-8',
        'flex-1',
        className
      )}
      {...props}
    />
  )
}

interface CardFooterProps extends React.ComponentProps<'div'> {
  withDivider?: boolean
}

function CardFooter({ className, withDivider = false, ...props }: CardFooterProps) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        'flex items-center gap-4 px-8',
        withDivider && 'pt-6 border-t border-border/50',
        className,
      )}
      {...props}
    />
  )
}

function CardIcon({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-icon"
      className={cn(
        'inline-flex items-center justify-center w-12 h-12 rounded-xl',
        'bg-gradient-to-br from-primary/10 to-accent/10',
        'mb-4',
        className
      )}
      {...props}
    />
  )
}

function CardStats({ 
  className, 
  label,
  value,
  trend,
  ...props 
}: React.ComponentProps<'div'> & { label?: string, value?: string, trend?: 'up' | 'down' }) {
  return (
    <div
      data-slot="card-stats"
      className={cn(
        'flex flex-col gap-1',
        className
      )}
      {...props}
    >
      {label && (
        <span className="text-sm text-muted-foreground/70">{label}</span>
      )}
      {value && (
        <span className="text-2xl font-bold">{value}</span>
      )}
      {trend && (
        <span className={cn(
          'text-sm font-medium',
          trend === 'up' ? 'text-green-600' : 'text-red-600'
        )}>
          {trend === 'up' ? '↗' : '↘'} Trending
        </span>
      )}
    </div>
  )
}

function CardBadge({ 
  className, 
  variant = 'default',
  children,
  ...props 
}: React.ComponentProps<'span'> & { variant?: 'default' | 'primary' | 'accent' | 'outline' }) {
  return (
    <span
      data-slot="card-badge"
      className={cn(
        'inline-flex items-center px-3 py-1 rounded-full text-xs font-medium',
        'transition-colors duration-200',
        variant === 'default' && 'bg-muted text-muted-foreground',
        variant === 'primary' && 'bg-primary/10 text-primary',
        variant === 'accent' && 'bg-accent/10 text-accent',
        variant === 'outline' && 'border border-border bg-transparent',
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardSubtitle,
  CardAction,
  CardDescription,
  CardContent,
  CardIcon,
  CardStats,
  CardBadge,
}