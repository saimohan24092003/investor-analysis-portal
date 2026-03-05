'use client'
import React, { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Card, Badge, Button, Skeleton } from '@/components/ui'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

const TOPICS = [
  { key: 'uranium', label: 'Uranium', icon: '⚡', color: '#b45309', bg: '#fffbeb', desc: 'Data centre & EV electricity demand' },
  { key: 'copper',  label: 'Copper',  icon: '🔌', color: '#dc2626', bg: '#fff1f2', desc: 'Supply deficit & 18-year mine lag' },
  { key: 'amazon',  label: 'Amazon',  icon: '📦', color: '#1d4ed8', bg: '#eff6ff', desc: 'Post-capex dip opportunity?' },
  { key: 'nvidia',  label: 'NVIDIA',  icon: '🤖', color: '#6d28d9', bg: '#faf5ff', desc: 'High P/E justified by AI growth?' },
]

function renderInline(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**'))
      return <strong key={i} className="font-semibold text-foreground">{part.slice(2,-2)}</strong>
    if (part.startsWith('*') && part.endsWith('*'))
      return <em key={i} className="italic">{part.slice(1,-1)}</em>
    return <span key={i}>{part}</span>
  })
}

function renderAnalysis(text: string) {
  const main = text.replace(/\[DATA SOURCES\][\s\S]*$/i, '').trim()
  return main.split('\n').map((line, i) => {
    const raw = line.trim()
    if (!raw) return <div key={i} className="h-2" />
    if (/^#{1,4}\s/.test(raw)) {
      const label = raw.replace(/^#{1,4}\s/, '')
      const isTop = /^#{1,2}\s/.test(raw)
      return <p key={i} className={isTop
        ? 'font-bold text-foreground text-base mt-5 mb-1 border-b border-border pb-1'
        : 'font-bold text-foreground text-sm mt-4 mb-1'}>{renderInline(label)}</p>
    }
    if (/^[\*\-]\s/.test(raw)) {
      return (
        <div key={i} className="flex gap-2 items-start py-0.5">
          <span className="text-accent-green mt-1.5 shrink-0 text-xs">●</span>
          <p className="text-sm text-foreground leading-relaxed">{renderInline(raw.replace(/^[\*\-]\s/, ''))}</p>
        </div>
      )
    }
    if (/^\d+\.\s/.test(raw)) {
      const num = raw.match(/^(\d+)\./)![1]
      return (
        <div key={i} className="flex gap-2 items-start py-0.5">
          <span className="text-accent-blue font-bold text-xs mt-1 shrink-0 w-5">{num}.</span>
          <p className="text-sm text-foreground leading-relaxed">{renderInline(raw.replace(/^\d+\.\s/, ''))}</p>
        </div>
      )
    }
    return <p key={i} className="text-sm text-foreground leading-relaxed">{renderInline(raw)}</p>
  })
}

function AnalysesContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [topic, setTopic]           = useState(searchParams.get('topic') || 'uranium')
  const [data, setData]             = useState<any>(null)
  const [loading, setLoading]       = useState(false)
  const [aiLoading, setAiLoading]   = useState(false)
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null)

  async function loadAnalysis(t: string) {
    setLoading(true); setAiAnalysis(null)
    try {
      const res = await fetch(`/api/analyses?topic=${t}`)
      setData(await res.json())
    } finally { setLoading(false) }
  }

  async function loadAI() {
    setAiLoading(true)
    try {
      const res = await fetch(`/api/analyses?topic=${topic}&ai=true`)
      const d = await res.json()
      setAiAnalysis(d.aiAnalysis)
    } finally { setAiLoading(false) }
  }

  useEffect(() => {
    loadAnalysis(topic)
    router.replace(`/analyses?topic=${topic}`)
  }, [topic])

  const current = TOPICS.find(t => t.key === topic)!

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-border">
        <h1 className="text-2xl font-bold text-foreground">Investment Analyses</h1>
        <p className="text-sm text-muted mt-0.5">Live data · AI-grounded · Anti-hallucination</p>
      </div>

      {/* Topic tabs — scrollable on mobile */}
      <div className="flex gap-1 sm:gap-2 border-b border-border pb-0 overflow-x-auto">
        {TOPICS.map(t => (
          <button
            key={t.key}
            onClick={() => setTopic(t.key)}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold border-b-2 transition-all -mb-px whitespace-nowrap shrink-0 ${
              topic === t.key
                ? 'border-foreground text-foreground'
                : 'border-transparent text-muted hover:text-foreground hover:border-border'
            }`}
          >
            <span>{t.icon}</span>{t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-44" />)}
        </div>
      ) : data ? (
        <>
          {/* Quote cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {data.quotes?.slice(0, 4).map((q: any) => (
              <Card key={q.symbol}>
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs text-muted font-semibold uppercase">{q.symbol}</p>
                    <p className="font-mono text-2xl font-bold text-foreground mt-0.5">${q.price.toFixed(2)}</p>
                    <p className="text-xs text-muted">₹{q.priceINR.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
                  </div>
                  <Badge variant={q.changePercent >= 0 ? 'green' : 'red'}>
                    {q.changePercent >= 0 ? '+' : ''}{q.changePercent.toFixed(2)}%
                  </Badge>
                </div>
                <div className="mt-4 pt-3 border-t border-border space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">52W Low</span>
                    <span className="font-mono font-medium text-foreground">${q.fiftyTwoWeekLow.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">52W High</span>
                    <span className="font-mono font-medium text-foreground">${q.fiftyTwoWeekHigh.toFixed(2)}</span>
                  </div>
                  {q.peRatio && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted">P/E Ratio</span>
                      <span className="font-mono font-bold text-accent-yellow">{q.peRatio.toFixed(1)}x</span>
                    </div>
                  )}
                  {q.marketCap && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted">Market Cap</span>
                      <span className="font-mono font-medium text-foreground">${(q.marketCap / 1e9).toFixed(1)}B</span>
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>

          {/* Price chart */}
          {data.historical?.length > 0 && (
            <Card>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-bold text-foreground">{data.quotes?.[0]?.symbol} — 1 Year Price History</h3>
                  <p className="text-xs text-muted mt-0.5">{current.desc}</p>
                </div>
                <Badge variant="default">1Y Weekly</Badge>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={data.historical}>
                  <defs>
                    <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor={current.color} stopOpacity={0.15} />
                      <stop offset="95%" stopColor={current.color} stopOpacity={0}    />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fill: '#9ca3af', fontSize: 11 }} tickFormatter={v => v.slice(5)} interval="preserveStartEnd" />
                  <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} tickFormatter={v => `$${v.toFixed(0)}`} width={55} />
                  <Tooltip
                    formatter={(v: number) => [`$${v.toFixed(2)}`, 'Close']}
                    contentStyle={{ background: '#fff', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="close" stroke={current.color} fill="url(#areaGrad)" strokeWidth={2} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </Card>
          )}

          {/* AI Analysis */}
          <Card>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-foreground rounded-lg flex items-center justify-center text-white text-sm">🤖</div>
                <div>
                  <h3 className="font-bold text-foreground">AI Analysis — {current.label}</h3>
                  <p className="text-xs text-muted">Grounded in live market data · Zero hallucination</p>
                </div>
              </div>
              {!aiAnalysis
                ? <Button onClick={loadAI} disabled={aiLoading}>{aiLoading ? '⏳ Analyzing...' : '✨ Generate Analysis'}</Button>
                : <Button variant="secondary" onClick={loadAI} disabled={aiLoading} size="sm">{aiLoading ? '⏳' : '↻ Refresh'}</Button>
              }
            </div>

            {aiLoading && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm text-accent-green font-medium">
                  <span className="live-dot"></span>
                  Fetching live data from Yahoo Finance...
                </div>
                {[...Array(7)].map((_, i) => <Skeleton key={i} className={`h-3.5 ${i % 3 === 2 ? 'w-2/3' : 'w-full'}`} />)}
              </div>
            )}

            {aiAnalysis && !aiLoading && (
              <div>
                <div className="space-y-1">
                  {renderAnalysis(aiAnalysis)}
                </div>
                <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <p className="text-xs text-amber-800">
                    <strong>Disclaimer:</strong> AI-generated analysis for informational purposes only. Not financial advice.
                    All data sourced from Yahoo Finance at time of generation. Consult a SEBI-registered advisor before investing.
                  </p>
                </div>
              </div>
            )}

            {!aiAnalysis && !aiLoading && (
              <div className="text-center py-14 border-2 border-dashed border-border rounded-lg">
                <p className="text-3xl mb-3">🔍</p>
                <p className="text-sm font-semibold text-foreground">Click "Generate Analysis" for AI insights</p>
                <p className="text-xs text-muted mt-1">AI fetches live prices before answering — guaranteed accuracy</p>
              </div>
            )}
          </Card>
        </>
      ) : null}
    </div>
  )
}

export default function AnalysesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64" />}>
      <AnalysesContent />
    </Suspense>
  )
}
