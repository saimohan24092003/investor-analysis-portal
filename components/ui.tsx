'use client'
import { ReactNode } from 'react'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>
}

export function Badge({
  children, variant = 'default',
}: { children: ReactNode; variant?: 'green' | 'red' | 'yellow' | 'blue' | 'purple' | 'default' }) {
  const colors = {
    green:   'bg-green-50  text-accent-green  border-green-200',
    red:     'bg-red-50    text-accent-red    border-red-200',
    yellow:  'bg-amber-50  text-accent-yellow border-amber-200',
    blue:    'bg-blue-50   text-accent-blue   border-blue-200',
    purple:  'bg-purple-50 text-accent-purple border-purple-200',
    default: 'bg-surface-2 text-muted         border-border',
  }
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${colors[variant]}`}>
      {children}
    </span>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`shimmer rounded-lg ${className}`} />
}

export function StatCard({
  label, value, sub, trend, icon, gradient,
}: {
  label: string; value: string; sub?: string
  trend?: number; icon?: string; gradient?: string
}) {
  return (
    <div className={`card relative overflow-hidden ${gradient || ''}`}>
      <div className="relative">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-muted font-semibold uppercase tracking-wider">{label}</span>
          {icon && <span className="text-lg">{icon}</span>}
        </div>
        <p className="text-2xl font-bold text-foreground">{value}</p>
        <div className="flex items-center gap-2 mt-1">
          {sub && <p className="text-xs text-muted">{sub}</p>}
          {trend !== undefined && (
            <span className={`text-xs font-semibold ${trend >= 0 ? 'text-accent-green' : 'text-accent-red'}`}>
              {trend >= 0 ? '▲' : '▼'} {Math.abs(trend).toFixed(2)}%
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export function Button({
  children, onClick, variant = 'primary', disabled = false, className = '', size = 'md', type = 'button',
}: {
  children: ReactNode; onClick?: () => void
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  disabled?: boolean; className?: string; size?: 'sm' | 'md' | 'lg'
  type?: 'button' | 'submit' | 'reset'
}) {
  const variants = {
    primary:   'bg-foreground text-white hover:bg-gray-800 border-foreground',
    secondary: 'bg-white text-foreground hover:bg-surface-2 border-border',
    ghost:     'bg-transparent text-muted hover:text-foreground hover:bg-surface-2 border-transparent',
    danger:    'bg-red-50 text-accent-red hover:bg-red-100 border-red-200',
  }
  const sizes = {
    sm: 'text-xs px-3 py-1.5',
    md: 'text-sm px-4 py-2',
    lg: 'text-base px-6 py-3',
  }
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${variants[variant]} ${sizes[size]} border rounded-lg font-medium transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
    >
      {children}
    </button>
  )
}

export function Input({
  label, value, onChange, type = 'text', placeholder = '', required = false, className = '',
}: {
  label: string; value: string; onChange: (v: string) => void
  type?: string; placeholder?: string; required?: boolean; className?: string
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label className="text-xs font-semibold text-muted uppercase tracking-wider">
        {label}{required && <span className="text-accent-red ml-1">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="bg-white border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder-muted focus:outline-none focus:border-foreground transition-colors"
      />
    </div>
  )
}

export function Select({
  label, value, onChange, options, required = false,
}: {
  label: string; value: string; onChange: (v: string) => void
  options: { value: string; label: string }[]; required?: boolean
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold text-muted uppercase tracking-wider">
        {label}{required && <span className="text-accent-red ml-1">*</span>}
      </label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="bg-white border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
      >
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}

export function ChangeIndicator({ value, suffix = '%' }: { value: number; suffix?: string }) {
  const positive = value >= 0
  return (
    <span className={`text-sm font-semibold ${positive ? 'text-accent-green' : 'text-accent-red'}`}>
      {positive ? '+' : ''}{value.toFixed(2)}{suffix}
    </span>
  )
}

export function Divider() {
  return <hr className="border-border my-4" />
}
