import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import { cn } from './format'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'outline' | 'ghost'
}

export function Button({ variant = 'outline', className, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md px-3.5 text-[13px] font-semibold whitespace-nowrap transition disabled:cursor-default disabled:opacity-60',
        variant === 'primary' &&
          'bg-primary text-white hover:bg-primary-hover disabled:hover:bg-primary',
        variant === 'outline' &&
          'border border-border-strong bg-surface text-ink hover:border-faint hover:bg-surface-hover',
        variant === 'ghost' && 'text-muted hover:bg-surface-hover hover:text-ink',
        className,
      )}
      {...props}
    />
  )
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink outline-none transition placeholder:text-faint focus:border-primary focus:ring-2 focus:ring-primary-soft',
        className,
      )}
      {...props}
    />
  )
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('rounded-xl border border-border bg-surface p-5 shadow-[var(--shadow-sm)]', className)}>
      {children}
    </div>
  )
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-block rounded-full border border-border bg-bg-soft px-2 text-[11px] leading-[1.6] font-normal text-muted',
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Empty({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('rounded-lg border border-dashed border-border px-4 py-12 text-center text-sm text-faint', className)}>{children}</div>
}

export function Panel({
  title,
  extra,
  children,
  className,
  bodyClassName,
}: {
  title?: string
  extra?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section className={cn('rounded-xl border border-border bg-surface shadow-[var(--shadow-sm)]', className)}>
      {(title || extra) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
          {title && <h2 className="text-[15px] font-semibold text-ink">{title}</h2>}
          {extra && <div className="flex flex-wrap items-center gap-3 text-xs text-faint">{extra}</div>}
        </div>
      )}
      <div className={cn('p-6', bodyClassName)}>{children}</div>
    </section>
  )
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <i className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }}></i>
          {item.label}
        </span>
      ))}
    </div>
  )
}