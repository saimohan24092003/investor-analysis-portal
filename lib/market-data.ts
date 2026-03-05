/**
 * Market Data Client — Twelve Data API (free tier: 800 req/day, 8/min)
 * Get your FREE key at: https://twelvedata.com/pricing
 */

const API_KEY  = process.env.TWELVE_DATA_API_KEY || ''
const BASE_URL = 'https://api.twelvedata.com'

export interface StockQuote {
  symbol: string; name: string; price: number; change: number
  changePercent: number; volume: number; marketCap?: number
  peRatio?: number; fiftyTwoWeekHigh: number; fiftyTwoWeekLow: number
  currency: string; exchange: string
}

export interface HistoricalData {
  date: string; open: number; high: number; low: number; close: number; volume: number
}

// ─── Single Quote ─────────────────────────────────────────────────────────────
export async function getQuote(symbol: string): Promise<StockQuote | null> {
  try {
    if (!API_KEY) return getMockQuote(symbol)
    const url = `${BASE_URL}/quote?symbol=${symbol}&apikey=${API_KEY}`
    const res  = await fetch(url, { next: { revalidate: 60 } })
    const d    = await res.json()
    if (d.status === 'error' || !d.close) return getMockQuote(symbol)
    return parseTwelveQuote(d, symbol)
  } catch (err: any) {
    console.error(`[quote] ${symbol}:`, err?.message)
    return getMockQuote(symbol)
  }
}

// ─── Multiple Quotes (batch) ───────────────────────────────────────────────────
export async function getMultipleQuotes(symbols: string[]): Promise<StockQuote[]> {
  try {
    if (!API_KEY) return symbols.map(s => getMockQuote(s)).filter(Boolean) as StockQuote[]
    const joined = symbols.join(',')
    const url    = `${BASE_URL}/quote?symbol=${joined}&apikey=${API_KEY}`
    const res    = await fetch(url, { next: { revalidate: 60 } })
    const data   = await res.json()

    // Single symbol returns object; multiple returns { SYMBOL: {...}, ... }
    if (symbols.length === 1) {
      const q = parseTwelveQuote(data, symbols[0])
      return q ? [q] : []
    }

    const results: StockQuote[] = []
    for (const sym of symbols) {
      const d = data[sym]
      if (d && d.close) {
        const q = parseTwelveQuote(d, sym)
        if (q) results.push(q)
      } else {
        const mock = getMockQuote(sym)
        if (mock) results.push(mock)
      }
    }
    return results
  } catch (err: any) {
    console.error('[multiQuote] error:', err?.message)
    return symbols.map(s => getMockQuote(s)).filter(Boolean) as StockQuote[]
  }
}

// ─── Historical Data ──────────────────────────────────────────────────────────
export async function getHistoricalData(
  symbol: string,
  period: '1mo' | '3mo' | '6mo' | '1y' | '2y' | '5y' = '1y'
): Promise<HistoricalData[]> {
  try {
    if (!API_KEY) return getMockHistorical(symbol)
    const intervalMap: Record<string, string> = {
      '1mo': '1day', '3mo': '1day', '6mo': '1week', '1y': '1week', '2y': '1week', '5y': '1month',
    }
    const outputMap: Record<string, number> = {
      '1mo': 30, '3mo': 90, '6mo': 26, '1y': 52, '2y': 104, '5y': 60,
    }
    const url = `${BASE_URL}/time_series?symbol=${symbol}&interval=${intervalMap[period]}&outputsize=${outputMap[period]}&apikey=${API_KEY}`
    const res  = await fetch(url, { next: { revalidate: 3600 } })
    const data = await res.json()
    if (data.status === 'error' || !data.values) return getMockHistorical(symbol)

    return data.values
      .map((v: any) => ({
        date:   v.datetime,
        open:   parseFloat(v.open   || 0),
        high:   parseFloat(v.high   || 0),
        low:    parseFloat(v.low    || 0),
        close:  parseFloat(v.close  || 0),
        volume: parseInt(v.volume   || 0, 10),
      }))
      .reverse() // Twelve Data returns newest first
  } catch (err: any) {
    console.error(`[historical] ${symbol}:`, err?.message)
    return getMockHistorical(symbol)
  }
}

export async function getStockSummary(symbol: string) {
  const q = await getQuote(symbol)
  return { quote: q, summaryDetail: null, keyStats: null, financialData: null, profile: null }
}

// ─── Parsers ──────────────────────────────────────────────────────────────────
function parseTwelveQuote(d: any, symbol: string): StockQuote | null {
  const price = parseFloat(d.close || d.price || 0)
  if (!price) return null
  const prevClose    = parseFloat(d.previous_close || price)
  const change       = parseFloat(d.change || (price - prevClose).toFixed(2))
  const changePct    = parseFloat(d.percent_change || (((price - prevClose) / prevClose) * 100).toFixed(4))
  return {
    symbol,
    name:             d.name || symbol,
    price,
    change,
    changePercent:    changePct,
    volume:           parseInt(d.volume || 0, 10),
    marketCap:        undefined,
    peRatio:          undefined,
    fiftyTwoWeekHigh: parseFloat(d.fifty_two_week?.high || d.high || price * 1.2),
    fiftyTwoWeekLow:  parseFloat(d.fifty_two_week?.low  || d.low  || price * 0.8),
    currency:         d.currency || 'USD',
    exchange:         d.exchange || '',
  }
}

// ─── Mock Data (shown when no API key is set) ─────────────────────────────────
const MOCK_DATA: Record<string, Partial<StockQuote>> = {
  NVDA:  { name: 'NVIDIA Corporation',           price: 875.40, changePercent: 2.34,  peRatio: 47.2, fiftyTwoWeekHigh: 1060, fiftyTwoWeekLow: 462,  marketCap: 2_150_000_000_000 },
  AMZN:  { name: 'Amazon.com Inc.',              price: 196.80, changePercent: -1.42, peRatio: 41.5, fiftyTwoWeekHigh: 242,  fiftyTwoWeekLow: 153,  marketCap: 2_080_000_000_000 },
  URA:   { name: 'Global X Uranium ETF',         price: 27.90,  changePercent: 0.87,  peRatio: undefined, fiftyTwoWeekHigh: 35.2, fiftyTwoWeekLow: 20.1 },
  CCJ:   { name: 'Cameco Corporation',           price: 48.60,  changePercent: 1.23,  peRatio: 78.4, fiftyTwoWeekHigh: 62,   fiftyTwoWeekLow: 35   },
  NXE:   { name: 'NexGen Energy Ltd',            price: 7.42,   changePercent: 2.10,  peRatio: undefined, fiftyTwoWeekHigh: 10.2, fiftyTwoWeekLow: 5.2 },
  COPX:  { name: 'Global X Copper Miners ETF',   price: 43.20,  changePercent: -0.54, peRatio: undefined, fiftyTwoWeekHigh: 51.3, fiftyTwoWeekLow: 31.4 },
  FCX:   { name: 'Freeport-McMoRan Inc.',        price: 43.80,  changePercent: -0.92, peRatio: 18.3, fiftyTwoWeekHigh: 55.2, fiftyTwoWeekLow: 33.1, marketCap: 63_200_000_000 },
  SCCO:  { name: 'Southern Copper Corporation',  price: 98.20,  changePercent: 0.31,  peRatio: 22.1, fiftyTwoWeekHigh: 118,  fiftyTwoWeekLow: 74   },
  SPY:   { name: 'SPDR S&P 500 ETF',             price: 565.00, changePercent: 0.24,  peRatio: undefined, fiftyTwoWeekHigh: 614,  fiftyTwoWeekLow: 476  },
  DNN:   { name: 'Denison Mines Corp',           price: 2.48,   changePercent: 1.64,  peRatio: undefined, fiftyTwoWeekHigh: 3.1,  fiftyTwoWeekLow: 1.8  },
  UEC:   { name: 'Uranium Energy Corp',          price: 7.85,   changePercent: 0.77,  peRatio: undefined, fiftyTwoWeekHigh: 10.4, fiftyTwoWeekLow: 5.6  },
  HBM:   { name: 'Hudbay Minerals Inc.',         price: 12.40,  changePercent: -0.24, peRatio: 14.2, fiftyTwoWeekHigh: 17.2, fiftyTwoWeekLow: 8.9  },
}

function getMockQuote(symbol: string): StockQuote | null {
  const m = MOCK_DATA[symbol]
  if (!m) return null
  return {
    symbol,
    name:             m.name || symbol,
    price:            m.price || 0,
    change:           (m.price || 0) * (m.changePercent || 0) / 100,
    changePercent:    m.changePercent || 0,
    volume:           Math.floor(Math.random() * 10_000_000 + 1_000_000),
    marketCap:        m.marketCap,
    peRatio:          m.peRatio,
    fiftyTwoWeekHigh: m.fiftyTwoWeekHigh || 0,
    fiftyTwoWeekLow:  m.fiftyTwoWeekLow  || 0,
    currency:         'USD',
    exchange:         'NASDAQ/NYSE',
  }
}

function getMockHistorical(symbol: string): HistoricalData[] {
  const mock = MOCK_DATA[symbol]
  const basePrice = mock?.price || 100
  const data: HistoricalData[] = []
  const now = new Date()
  for (let i = 52; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i * 7)
    const noise   = (Math.random() - 0.48) * 0.03
    const trend   = (52 - i) / 52 * 0.1
    const price   = basePrice * (0.85 + trend + noise)
    data.push({
      date:   d.toISOString().split('T')[0],
      open:   parseFloat((price * 0.99).toFixed(2)),
      high:   parseFloat((price * 1.02).toFixed(2)),
      low:    parseFloat((price * 0.97).toFixed(2)),
      close:  parseFloat(price.toFixed(2)),
      volume: Math.floor(Math.random() * 5_000_000 + 500_000),
    })
  }
  return data
}
