'use client'
import { useEffect, useState } from 'react'
import { Card, Badge, Button, Input, Select, StatCard, Skeleton, ChangeIndicator } from '@/components/ui'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'

interface Investment {
  id: number; symbol: string; companyName: string
  buyPrice: number; quantity: number; buyDate: string; category: string; notes?: string
  currentPriceINR: number; currentValue: number; totalInvested: number
  pnl: number; pnlPercent: number; change: number
}
interface Summary {
  totalInvested: number; totalValue: number; totalPnL: number
  totalPnLPercent: number; holdingsCount: number
}

const CATEGORIES = [
  { value: 'uranium', label: 'Uranium' }, { value: 'copper', label: 'Copper' },
  { value: 'tech', label: 'Technology' }, { value: 'etf', label: 'ETF' },
  { value: 'energy', label: 'Energy' }, { value: 'other', label: 'Other' },
]
const SYMBOLS = [
  { value: 'URA',  label: 'URA  — Global X Uranium ETF' },
  { value: 'CCJ',  label: 'CCJ  — Cameco Corp' },
  { value: 'NXE',  label: 'NXE  — NexGen Energy' },
  { value: 'COPX', label: 'COPX — Global X Copper Miners ETF' },
  { value: 'FCX',  label: 'FCX  — Freeport-McMoRan' },
  { value: 'AMZN', label: 'AMZN — Amazon' },
  { value: 'NVDA', label: 'NVDA — NVIDIA' },
  { value: 'OTHER',label: 'Other (enter symbol below)' },
]
const CAT_COLORS: Record<string, string> = {
  uranium: '#b45309', copper: '#dc2626', tech: '#6d28d9',
  etf: '#1d4ed8', energy: '#15803d', other: '#6b7280',
}

export default function PortfolioPage() {
  const [investments, setInvestments] = useState<Investment[]>([])
  const [summary, setSummary]         = useState<Summary | null>(null)
  const [loading, setLoading]         = useState(true)
  const [showForm, setShowForm]       = useState(false)
  const [submitting, setSubmitting]   = useState(false)

  const [symbolSel, setSymbolSel]       = useState('URA')
  const [customSym, setCustomSym]       = useState('')
  const [companyName, setCompanyName]   = useState('')
  const [buyPrice, setBuyPrice]         = useState('')
  const [quantity, setQuantity]         = useState('')
  const [buyDate, setBuyDate]           = useState(new Date().toISOString().split('T')[0])
  const [category, setCategory]         = useState('etf')
  const [notes, setNotes]               = useState('')

  async function load() {
    setLoading(true)
    try {
      const res  = await fetch('/api/portfolio')
      const data = await res.json()
      setInvestments(data.investments || [])
      setSummary(data.summary)
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const symbol = symbolSel === 'OTHER' ? customSym.toUpperCase() : symbolSel
    if (!symbol || !buyPrice || !quantity) return
    setSubmitting(true)
    try {
      await fetch('/api/portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol, companyName, buyPrice, quantity, buyDate, category, notes }),
      })
      setShowForm(false)
      setBuyPrice(''); setQuantity(''); setNotes(''); setCustomSym('')
      await load()
    } finally { setSubmitting(false) }
  }

  async function del(id: number) {
    if (!confirm('Remove this investment from tracker?')) return
    await fetch(`/api/portfolio?id=${id}`, { method: 'DELETE' })
    await load()
  }

  const alloc = Object.entries(
    investments.reduce((a: Record<string, number>, i) => {
      a[i.category] = (a[i.category] || 0) + i.currentValue; return a
    }, {})
  ).map(([name, value]) => ({ name, value: Math.round(value as number) }))

  const pnlBar = investments.map(i => ({
    symbol: i.symbol,
    pnl: Math.round(i.pnl),
    fill: i.pnl >= 0 ? '#15803d' : '#dc2626',
  }))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-border">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Portfolio Tracker</h1>
          <p className="text-sm text-muted mt-0.5">Track investments with live P&L in INR</p>
        </div>
        <Button onClick={() => setShowForm(v => !v)}>
          {showForm ? '✕ Cancel' : '+ Add Investment'}
        </Button>
      </div>

      {/* Add form */}
      {showForm && (
        <Card className="border-foreground/20">
          <h3 className="font-bold text-foreground mb-4">New Investment</h3>
          <form onSubmit={handleAdd}>
            <div className="grid grid-cols-3 gap-4">
              <Select label="Symbol" value={symbolSel} onChange={v => { setSymbolSel(v); setCustomSym('') }} options={SYMBOLS} />
              {symbolSel === 'OTHER' && (
                <Input label="Custom Symbol" value={customSym} onChange={setCustomSym} placeholder="e.g. SCCO" required />
              )}
              <Input label="Company Name" value={companyName} onChange={setCompanyName} placeholder="Optional" />
              <Input label="Buy Price (₹ INR)" value={buyPrice} onChange={setBuyPrice} type="number" placeholder="e.g. 4500" required />
              <Input label="Quantity (shares)" value={quantity} onChange={setQuantity} type="number" placeholder="e.g. 10" required />
              <Input label="Buy Date" value={buyDate} onChange={setBuyDate} type="date" required />
              <Select label="Category" value={category} onChange={setCategory} options={CATEGORIES} />
              <Input label="Notes" value={notes} onChange={setNotes} placeholder="Optional notes" className="col-span-2" />
            </div>
            <div className="flex items-center gap-3 mt-5 pt-4 border-t border-border">
              <Button type="submit" disabled={submitting}>{submitting ? '⏳ Saving...' : '✓ Save Investment'}</Button>
              <p className="text-xs text-muted">Enter buy price in INR — P&L is calculated live against current market prices</p>
            </div>
          </form>
        </Card>
      )}

      {/* Summary */}
      {summary && (
        <div className="grid grid-cols-4 gap-4">
          <StatCard label="Total Invested" value={`₹${summary.totalInvested.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`} icon="💼" />
          <StatCard label="Current Value"  value={`₹${summary.totalValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`} trend={summary.totalPnLPercent} icon="📈" />
          <StatCard
            label="Total P&L"
            value={`${summary.totalPnL >= 0 ? '+' : ''}₹${Math.abs(summary.totalPnL).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
            trend={summary.totalPnLPercent}
            icon={summary.totalPnL >= 0 ? '🚀' : '📉'}
            gradient={summary.totalPnL >= 0 ? 'gradient-green' : 'gradient-red'}
          />
          <StatCard label="Positions" value={summary.holdingsCount.toString()} sub="active holdings" icon="📋" />
        </div>
      )}

      {/* Charts */}
      {investments.length > 0 && (
        <div className="grid grid-cols-2 gap-6">
          <Card>
            <h3 className="font-bold text-foreground mb-4">Allocation by Category</h3>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={alloc} cx="50%" cy="50%" outerRadius={75} dataKey="value">
                  {alloc.map((_, i) => <Cell key={i} fill={CAT_COLORS[alloc[i].name] || '#6b7280'} />)}
                </Pie>
                <Tooltip formatter={(v: number) => [`₹${v.toLocaleString('en-IN')}`, '']}
                  contentStyle={{ background: '#fff', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 12 }} />
                <Legend formatter={v => <span style={{ color: '#6b7280', fontSize: 11 }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </Card>
          <Card>
            <h3 className="font-bold text-foreground mb-4">P&L by Holding (₹)</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={pnlBar}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="symbol" tick={{ fill: '#9ca3af', fontSize: 11 }} />
                <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}K`} />
                <Tooltip formatter={(v: number) => [`₹${v.toLocaleString('en-IN')}`, 'P&L']}
                  contentStyle={{ background: '#fff', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 12 }} />
                <Bar dataKey="pnl" radius={[4,4,0,0]}>
                  {pnlBar.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>
      )}

      {/* Holdings table */}
      <Card>
        <h3 className="font-bold text-foreground mb-4">Holdings</h3>
        {loading ? (
          <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : investments.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed border-border rounded-lg">
            <p className="text-4xl mb-3">📋</p>
            <p className="font-semibold text-foreground">No investments tracked yet</p>
            <p className="text-sm text-muted mt-1">Add your first position to start tracking P&L</p>
            <Button onClick={() => setShowForm(true)} className="mt-4">+ Add Investment</Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-muted font-semibold uppercase tracking-wider border-b border-border">
                  {['Security','Buy Price','Qty','Invested','Curr. Value','P&L','Today','Category',''].map((h, i) => (
                    <th key={i} className={`py-2 ${i > 0 ? 'text-right' : 'text-left'} pr-3`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {investments.map(inv => (
                  <tr key={inv.id} className="border-b border-border last:border-0 hover:bg-surface-2 transition-colors">
                    <td className="py-3 pr-3">
                      <p className="font-bold text-foreground">{inv.symbol}</p>
                      <p className="text-xs text-muted truncate max-w-32">{inv.companyName}</p>
                    </td>
                    <td className="text-right pr-3 font-mono text-sm text-foreground">₹{inv.buyPrice.toLocaleString('en-IN')}</td>
                    <td className="text-right pr-3 text-muted">{inv.quantity}</td>
                    <td className="text-right pr-3 font-mono text-sm text-foreground">₹{inv.totalInvested.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                    <td className="text-right pr-3 font-mono text-sm font-bold text-foreground">₹{inv.currentValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                    <td className="text-right pr-3">
                      <ChangeIndicator value={inv.pnlPercent} />
                      <p className={`text-xs font-mono ${inv.pnl >= 0 ? 'text-accent-green' : 'text-accent-red'}`}>
                        {inv.pnl >= 0 ? '+' : ''}₹{Math.abs(inv.pnl).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </p>
                    </td>
                    <td className="text-right pr-3"><ChangeIndicator value={inv.change} /></td>
                    <td className="text-right pr-3">
                      <Badge variant="default">{inv.category}</Badge>
                    </td>
                    <td className="text-right">
                      <button onClick={() => del(inv.id)} className="text-muted hover:text-accent-red transition-colors text-xs px-1">✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
