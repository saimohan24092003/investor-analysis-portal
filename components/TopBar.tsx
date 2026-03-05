'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'

interface TickerItem { symbol: string; price: number; changePercent: number; priceINR: number }

export default function TopBar() {
  const [tickers, setTickers] = useState<TickerItem[]>([])
  const [inrRate, setInrRate] = useState(84.5)
  const [time, setTime]       = useState(new Date())

  useEffect(() => {
    async function fetchTickers() {
      try {
        const res  = await fetch('/api/market-data')
        const data = await res.json()
        setTickers(data.quotes || [])
        setInrRate(data.inrRate || 84.5)
      } catch {}
    }
    fetchTickers()
    const t = setInterval(fetchTickers, 60000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const tickerContent = tickers.map(t => (
    <span key={t.symbol} className="inline-flex items-center gap-1.5 mx-4">
      <span className="font-mono text-xs font-bold text-foreground">{t.symbol}</span>
      <span className="font-mono text-xs text-foreground">₹{t.priceINR.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
      <span className={`text-xs font-semibold ${t.changePercent >= 0 ? 'text-accent-green' : 'text-accent-red'}`}>
        {t.changePercent >= 0 ? '+' : ''}{t.changePercent.toFixed(2)}%
      </span>
      <span className="text-border">|</span>
    </span>
  ))

  return (
    <header className="h-12 bg-white border-b border-border flex items-center px-2 sm:px-4 shrink-0">
      {/* Spacer for mobile hamburger button */}
      <div className="w-10 lg:hidden shrink-0" />

      {/* Ticker */}
      <div className="flex-1 overflow-hidden mx-2">
        {tickers.length > 0 ? (
          <div className="ticker-scroll">
            <div className="ticker-inner">{tickerContent}{tickerContent}</div>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-muted">
            <span className="live-dot"></span>
            <span>Fetching live prices...</span>
          </div>
        )}
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {/* Rate — visible on sm+ */}
        <div className="hidden sm:block text-xs text-muted font-mono">
          USD/INR <span className="font-bold text-foreground">₹{inrRate.toFixed(2)}</span>
        </div>
        {/* Clock — visible on md+ */}
        <div className="hidden md:block text-xs text-muted font-mono">
          {time.toLocaleTimeString('en-IN', { timeZone:'Asia/Kolkata', hour:'2-digit', minute:'2-digit', second:'2-digit' })} IST
        </div>
        {/* Ask AI button */}
        <Link href="/ai-chat"
          className="flex items-center gap-1.5 text-xs bg-foreground text-white px-2.5 py-1.5 rounded-lg hover:bg-gray-800 transition-colors font-medium whitespace-nowrap">
          <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse shrink-0"></span>
          <span className="hidden sm:inline">Ask </span>AI
        </Link>
      </div>
    </header>
  )
}
