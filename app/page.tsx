'use client'
import { useEffect, useState } from 'react'
import { Card, Badge, Skeleton, ChangeIndicator } from '@/components/ui'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'

interface Quote {
  symbol: string; name: string; price: number; priceINR: number
  changePercent: number; change: number; volume: number
  fiftyTwoWeekHigh: number; fiftyTwoWeekLow: number
  peRatio?: number; marketCap?: number; exchange?: string
}
interface PortfolioSummary {
  totalInvested: number; totalValue: number; totalPnL: number
  totalPnLPercent: number; holdingsCount: number
}

const CAT_COLORS: Record<string, string> = {
  uranium: '#b45309', copper: '#dc2626', tech: '#6d28d9',
  etf: '#1d4ed8', energy: '#15803d', other: '#6b7280',
}
const FOCUS = ['NVDA','AMZN','URA','CCJ','COPX','FCX']
const ANALYSES = [
  { key:'uranium', title:'Uranium',  sub:'Data centre electricity demand', icon:'⚡', badge:'Bullish',     bc:'green'  as const, syms:['URA','CCJ']  },
  { key:'copper',  title:'Copper',   sub:'Supply deficit · 18yr mine lag', icon:'🔌', badge:'Bullish',     bc:'green'  as const, syms:['COPX','FCX'] },
  { key:'amazon',  title:'Amazon',   sub:'Post-capex dip opportunity?',    icon:'📦', badge:'Watch',       bc:'yellow' as const, syms:['AMZN']       },
  { key:'nvidia',  title:'NVIDIA',   sub:'Is the P/E justified by growth?',icon:'🤖', badge:'Earnings due',bc:'purple' as const, syms:['NVDA']       },
]

function StatCard({ label, value, sub, trend, icon, empty }: {
  label: string; value?: string; sub?: string; trend?: number; icon?: string; empty?: boolean
}) {
  return (
    <div className="card">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-muted font-semibold uppercase tracking-wider">{label}</span>
        {icon && <span className="text-lg">{icon}</span>}
      </div>
      {empty ? (
        <p className="text-xl font-bold text-muted">—</p>
      ) : (
        <p className="text-xl sm:text-2xl font-bold text-foreground">{value}</p>
      )}
      <div className="flex items-center gap-2 mt-1">
        {sub && <p className="text-xs text-muted">{sub}</p>}
        {trend !== undefined && !empty && (
          <span className={`text-xs font-semibold ${trend >= 0 ? 'text-accent-green' : 'text-accent-red'}`}>
            {trend >= 0 ? '▲' : '▼'} {Math.abs(trend).toFixed(2)}%
          </span>
        )}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [quotes, setQuotes]       = useState<Quote[]>([])
  const [summary, setSummary]     = useState<PortfolioSummary | null>(null)
  const [investments, setInvestments] = useState<any[]>([])
  const [inrRate, setInrRate]     = useState(84.5)
  const [loading, setLoading]     = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  async function loadData() {
    try {
      const [marketRes, portfolioRes] = await Promise.all([
        fetch(`/api/market-data?symbols=${FOCUS.join(',')}`),
        fetch('/api/portfolio'),
      ])
      const market    = await marketRes.json()
      const portfolio = await portfolioRes.json()
      setQuotes(market.quotes || [])
      setInrRate(market.inrRate || 84.5)
      setSummary(portfolio.summary || null)
      setInvestments(portfolio.investments || [])
      setLastUpdated(new Date())
    } catch (e) {
      console.error('Dashboard load error:', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData(); const t = setInterval(loadData, 60000); return () => clearInterval(t) }, [])

  const alloc = Object.entries(
    investments.reduce((a: Record<string, number>, i) => {
      a[i.category] = (a[i.category] || 0) + i.currentValue; return a
    }, {})
  ).map(([name, value]) => ({ name, value: Math.round(value as number) }))

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-border">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString('en-IN')} IST` : 'Loading...'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="live-dot"></span>
          <span className="text-xs text-muted font-medium hidden sm:inline">Live · </span>
          <span className="text-xs font-semibold text-foreground">₹{inrRate.toFixed(2)}</span>
        </div>
      </div>

      {/* Portfolio Stats — always shows (empty state if no DB) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Total Invested" icon="💼"
          value={summary ? `₹${summary.totalInvested.toLocaleString('en-IN', { maximumFractionDigits: 0 })}` : undefined}
          sub={summary ? `${summary.holdingsCount} holdings` : 'Connect DB to track'}
          empty={!summary}
        />
        <StatCard
          label="Current Value" icon="📈"
          value={summary ? `₹${summary.totalValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}` : undefined}
          trend={summary?.totalPnLPercent}
          empty={!summary}
        />
        <StatCard
          label="Total P&L" icon={summary ? (summary.totalPnL >= 0 ? '🚀' : '📉') : '💹'}
          value={summary ? `${summary.totalPnL >= 0 ? '+' : ''}₹${Math.abs(summary.totalPnL).toLocaleString('en-IN', { maximumFractionDigits: 0 })}` : undefined}
          trend={summary?.totalPnLPercent}
          empty={!summary}
        />
        <StatCard
          label="USD/INR Rate" icon="💱"
          value={`₹${inrRate.toFixed(2)}`}
          sub="Live rate"
        />
      </div>

      {/* Watchlist + Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Watchlist */}
        <div className="lg:col-span-2">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-foreground">Live Watchlist</h2>
              <div className="flex items-center gap-2">
                <span className="live-dot"></span>
                <Badge variant="green">Live</Badge>
              </div>
            </div>

            {/* Desktop table header */}
            <div className="hidden sm:grid grid-cols-5 text-xs text-muted font-semibold uppercase tracking-wider pb-2 border-b border-border px-2">
              <span className="col-span-2">Security</span>
              <span className="text-right">Price (INR)</span>
              <span className="text-right">Change</span>
              <span className="text-right">P/E</span>
            </div>

            {loading ? (
              <div className="space-y-2 mt-2">
                {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-12" />)}
              </div>
            ) : quotes.length === 0 ? (
              <div className="text-center py-10 text-muted">
                <p className="text-3xl mb-2">📡</p>
                <p className="text-sm font-medium">Market data loading...</p>
                <p className="text-xs mt-1">Check your internet connection</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {quotes.map(q => (
                  <div key={q.symbol} className="py-2.5 px-2 hover:bg-surface-2 transition-colors rounded">
                    {/* Mobile layout */}
                    <div className="flex items-center justify-between sm:hidden">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-foreground rounded text-white flex items-center justify-center text-xs font-bold shrink-0">
                          {q.symbol.slice(0,2)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-foreground">{q.symbol}</p>
                          <p className="text-xs text-muted">{q.exchange}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-mono font-bold text-foreground">₹{q.priceINR.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
                        <ChangeIndicator value={q.changePercent} />
                      </div>
                    </div>
                    {/* Desktop layout */}
                    <div className="hidden sm:grid grid-cols-5 items-center">
                      <div className="col-span-2 flex items-center gap-3">
                        <div className="w-8 h-8 bg-foreground rounded text-white flex items-center justify-center text-xs font-bold">
                          {q.symbol.slice(0,2)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-foreground">{q.symbol}</p>
                          <p className="text-xs text-muted truncate max-w-36">{q.name}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-mono font-bold text-foreground">₹{q.priceINR.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
                        <p className="text-xs text-muted">${q.price.toFixed(2)}</p>
                      </div>
                      <div className="text-right"><ChangeIndicator value={q.changePercent} /></div>
                      <div className="text-right">
                        {q.peRatio ? <Badge variant="default">{q.peRatio.toFixed(1)}x</Badge> : <span className="text-xs text-muted">—</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Portfolio Allocation */}
        <Card className="flex flex-col">
          <h2 className="text-base font-bold text-foreground mb-4">Allocation</h2>
          {alloc.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={alloc} cx="50%" cy="50%" outerRadius={75} dataKey="value">
                  {alloc.map((e, i) => <Cell key={i} fill={CAT_COLORS[e.name] || '#6b7280'} />)}
                </Pie>
                <Tooltip formatter={(v: number) => [`₹${v.toLocaleString('en-IN')}`, '']}
                  contentStyle={{ background:'#fff', border:'1px solid #d1d5db', borderRadius:6, fontSize:12 }} />
                <Legend formatter={v => <span style={{ color:'#6b7280', fontSize:11 }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
              <p className="text-4xl mb-3">📊</p>
              <p className="text-sm font-semibold text-foreground">No investments yet</p>
              <p className="text-xs text-muted mt-1">Add positions to see allocation</p>
              <a href="/portfolio" className="mt-3 text-xs font-semibold text-accent-blue hover:underline">→ Add Investment</a>
            </div>
          )}
        </Card>
      </div>

      {/* Analysis Theses */}
      <div>
        <h2 className="text-base font-bold text-foreground mb-3">Active Investment Theses</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {ANALYSES.map(a => {
            const rel = quotes.filter(q => a.syms.includes(q.symbol))
            return (
              <a key={a.key} href={`/analyses?topic=${a.key}`}>
                <Card className="hover:shadow-card-hover transition-all cursor-pointer group h-full">
                  <div className="flex items-start justify-between mb-2">
                    <span className="text-xl sm:text-2xl">{a.icon}</span>
                    <Badge variant={a.bc}>{a.badge}</Badge>
                  </div>
                  <p className="font-bold text-sm sm:text-base text-foreground group-hover:text-accent-blue transition-colors">{a.title}</p>
                  <p className="text-xs text-muted mt-0.5 leading-relaxed hidden sm:block">{a.sub}</p>
                  {rel.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-border space-y-1">
                      {rel.slice(0,2).map(q => (
                        <div key={q.symbol} className="flex justify-between items-center">
                          <span className="text-xs text-muted font-mono">{q.symbol}</span>
                          <ChangeIndicator value={q.changePercent} />
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </a>
            )
          })}
        </div>
      </div>
    </div>
  )
}
