import { NextRequest, NextResponse } from 'next/server'
import { getMultipleQuotes, getHistoricalData } from '@/lib/market-data'
import { getUSDtoINR } from '@/lib/exchange-rate'

const DEFAULT_SYMBOLS = ['URA','CCJ','NXE','COPX','FCX','AMZN','NVDA','SPY']

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const symbols    = searchParams.get('symbols')?.split(',') || DEFAULT_SYMBOLS
  const historical = searchParams.get('historical')
  const period     = (searchParams.get('period') || '1y') as '1mo'|'3mo'|'6mo'|'1y'|'2y'|'5y'

  try {
    const [quotes, inrRate] = await Promise.all([getMultipleQuotes(symbols), getUSDtoINR()])
    const quotesWithINR     = quotes.map(q => ({ ...q, priceINR: Math.round(q.price * inrRate * 100) / 100, inrRate }))

    if (historical && symbols.length === 1) {
      const history = await getHistoricalData(symbols[0], period)
      return NextResponse.json({ quotes: quotesWithINR, historical: history, inrRate, timestamp: new Date().toISOString() })
    }
    return NextResponse.json({ quotes: quotesWithINR, inrRate, timestamp: new Date().toISOString() })
  } catch (error) {
    console.error('Market data error:', error)
    return NextResponse.json({ error: 'Failed to fetch market data' }, { status: 500 })
  }
}
