import YahooFinance from 'yahoo-finance2'

// yahoo-finance2 v2.14 is a class - instantiate it
const yf = new YahooFinance()

export interface StockQuote {
  symbol: string; name: string; price: number; change: number
  changePercent: number; volume: number; marketCap?: number
  peRatio?: number; fiftyTwoWeekHigh: number; fiftyTwoWeekLow: number
  currency: string; exchange: string
}

export interface HistoricalData {
  date: string; open: number; high: number; low: number; close: number; volume: number
}

export async function getQuote(symbol: string): Promise<StockQuote | null> {
  try {
    const r = await yf.quote(symbol)
    return {
      symbol:           r.symbol,
      name:             r.longName || r.shortName || symbol,
      price:            r.regularMarketPrice     || 0,
      change:           r.regularMarketChange    || 0,
      changePercent:    r.regularMarketChangePercent || 0,
      volume:           r.regularMarketVolume    || 0,
      marketCap:        r.marketCap,
      peRatio:          r.trailingPE,
      fiftyTwoWeekHigh: r.fiftyTwoWeekHigh       || 0,
      fiftyTwoWeekLow:  r.fiftyTwoWeekLow        || 0,
      currency:         r.currency               || 'USD',
      exchange:         r.fullExchangeName        || '',
    }
  } catch (err: any) {
    console.error(`[quote] ${symbol}:`, err?.message || err)
    return null
  }
}

// Sequential fetch with delay to avoid Yahoo 429 rate limits
export async function getMultipleQuotes(symbols: string[]): Promise<StockQuote[]> {
  const results: StockQuote[] = []
  for (const symbol of symbols) {
    const q = await getQuote(symbol)
    if (q) results.push(q)
    await sleep(300)
  }
  return results
}

// Historical via Yahoo Finance Chart API (no auth needed for public data)
export async function getHistoricalData(
  symbol: string,
  period: '1mo' | '3mo' | '6mo' | '1y' | '2y' | '5y' = '1y'
): Promise<HistoricalData[]> {
  const intervalMap: Record<string, string> = {
    '1mo': '1d', '3mo': '1d', '6mo': '1wk', '1y': '1wk', '2y': '1wk', '5y': '1mo',
  }
  const rangeMap: Record<string, string> = {
    '1mo': '1mo', '3mo': '3mo', '6mo': '6mo', '1y': '1y', '2y': '2y', '5y': '5y',
  }
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?range=${rangeMap[period]}&interval=${intervalMap[period]}&includePrePost=false`
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json',
        'Referer': 'https://finance.yahoo.com/',
      },
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    const result = data?.chart?.result?.[0]
    if (!result) return []

    const timestamps: number[] = result.timestamp || []
    const ohlcv = result.indicators?.quote?.[0] || {}

    return timestamps.map((ts: number, i: number) => ({
      date:   new Date(ts * 1000).toISOString().split('T')[0],
      open:   Math.round((ohlcv.open?.[i]   || 0) * 100) / 100,
      high:   Math.round((ohlcv.high?.[i]   || 0) * 100) / 100,
      low:    Math.round((ohlcv.low?.[i]    || 0) * 100) / 100,
      close:  Math.round((ohlcv.close?.[i]  || 0) * 100) / 100,
      volume: ohlcv.volume?.[i] || 0,
    })).filter(d => d.close > 0)
  } catch (err: any) {
    console.error(`[historical] ${symbol}:`, err?.message)
    return []
  }
}

export async function getStockSummary(symbol: string) {
  try {
    const q = await getQuote(symbol)
    return { quote: q, summaryDetail: null, keyStats: null, financialData: null, profile: null }
  } catch {
    return null
  }
}

function sleep(ms: number) {
  return new Promise(r => setTimeout(r, ms))
}
