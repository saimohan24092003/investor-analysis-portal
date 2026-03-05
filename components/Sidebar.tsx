'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, useEffect } from 'react'

const navItems = [
  { href: '/',          label: 'Dashboard',  icon: '▦' },
  { href: '/analyses',  label: 'Analyses',   icon: '◈' },
  { href: '/portfolio', label: 'Portfolio',  icon: '◉' },
  { href: '/ai-chat',   label: 'AI Analyst', icon: '◎', live: true },
]

export default function Sidebar() {
  const path = usePathname()
  const [open, setOpen] = useState(false)

  // Close sidebar on route change (mobile)
  useEffect(() => { setOpen(false) }, [path])

  // Close on outside click
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      const sidebar = document.getElementById('sidebar')
      if (sidebar && !sidebar.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const NavContent = () => (
    <>
      {/* Logo */}
      <div className="p-5 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-foreground rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0">IP</div>
          <div>
            <p className="font-bold text-sm text-foreground">Investor Portal</p>
            <p className="text-xs text-muted">Analysis Suite</p>
          </div>
        </div>
        {/* Mobile close button */}
        <button onClick={() => setOpen(false)} className="lg:hidden text-muted hover:text-foreground text-lg p-1">✕</button>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5">
        {navItems.map(item => {
          const active = path === item.href || (item.href !== '/' && path.startsWith(item.href))
          return (
            <Link key={item.href} href={item.href}
              className={`flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all ${
                active ? 'bg-foreground text-white' : 'text-muted hover:text-foreground hover:bg-surface-2'
              }`}>
              <span className={`text-base ${active ? 'text-white' : 'text-muted'}`}>{item.icon}</span>
              <span className="flex-1">{item.label}</span>
              {item.live && (
                <span className="text-xs bg-green-100 text-accent-green border border-green-200 px-1.5 py-0.5 rounded-full font-medium">Live</span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-border bg-surface-2">
        <div className="flex items-center gap-2 text-xs mb-1">
          <span className="live-dot"></span>
          <span className="font-semibold text-foreground">Markets Live</span>
        </div>
        <p className="text-xs text-muted">Twelve Data · Gemini 2.5 Flash</p>
      </div>
    </>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-60 bg-white border-r border-border flex-col shrink-0">
        <NavContent />
      </aside>

      {/* Mobile hamburger button — placed in TopBar via portal, but simpler: fixed button */}
      <button
        onClick={() => setOpen(true)}
        className="lg:hidden fixed top-3 left-3 z-50 w-9 h-9 bg-white border border-border rounded-lg flex items-center justify-center shadow-card text-foreground"
        aria-label="Open menu"
      >
        <span className="text-sm font-bold">☰</span>
      </button>

      {/* Mobile overlay */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/30" onClick={() => setOpen(false)} />
      )}

      {/* Mobile slide-in sidebar */}
      <aside
        id="sidebar"
        className={`lg:hidden fixed top-0 left-0 h-full w-64 bg-white border-r border-border flex flex-col z-50 transform transition-transform duration-200 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <NavContent />
      </aside>
    </>
  )
}
