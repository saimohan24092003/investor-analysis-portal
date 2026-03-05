import { NextRequest, NextResponse } from 'next/server'
import { analyzeWithAI } from '@/lib/gemini'
import { getMultipleQuotes } from '@/lib/market-data'
import { getUSDtoINR } from '@/lib/exchange-rate'
import { prisma } from '@/lib/db'

const ALL_SYMBOLS = ['URA', 'CCJ', 'NXE', 'COPX', 'FCX', 'AMZN', 'NVDA', 'SPY']

const SYMBOL_KEYWORDS: Record<string, string> = {
  URA: 'uranium etf', CCJ: 'cameco', NXE: 'nexgen', COPX: 'copper etf',
  FCX: 'freeport', AMZN: 'amazon', NVDA: 'nvidia', SPY: 's&p',
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { message, sessionId, history = [] } = body

    if (!message || !sessionId) {
      return NextResponse.json({ error: 'message and sessionId required' }, { status: 400 })
    }

    // Determine relevant symbols from the message
    const msg = message.toLowerCase()
    const relevant = ALL_SYMBOLS.filter(s =>
      msg.includes(s.toLowerCase()) || msg.includes(SYMBOL_KEYWORDS[s] || '')
    )
    const toFetch = relevant.length > 0 ? relevant : ALL_SYMBOLS

    // Fetch live market data FIRST (anti-hallucination)
    const [quotes, inrRate] = await Promise.all([
      getMultipleQuotes(toFetch),
      getUSDtoINR(),
    ])
    const noApiKey = !process.env.TWELVE_DATA_API_KEY

    const marketContext = `
USD/INR Exchange Rate: ${inrRate.toFixed(2)}
${noApiKey ? '⚠ Note: Using representative data. Add TWELVE_DATA_API_KEY to .env.local for live prices.' : ''}

Stock/ETF Prices:
${quotes.map(q => `
${q.symbol} (${q.name}):
  Price: $${q.price.toFixed(2)} USD = ₹${(q.price * inrRate).toFixed(2)} INR
  Change: ${q.changePercent >= 0 ? '+' : ''}${q.changePercent.toFixed(2)}%
  Volume: ${q.volume.toLocaleString()}
  ${q.marketCap ? `Market Cap: $${(q.marketCap / 1e9).toFixed(2)}B` : ''}
  ${q.peRatio ? `P/E Ratio: ${q.peRatio.toFixed(2)}` : ''}
  52-Week Range: $${q.fiftyTwoWeekLow.toFixed(2)} – $${q.fiftyTwoWeekHigh.toFixed(2)}
`).join('')}`.trim()

    // Call Gemini AI with the live data as context
    const { response, sources } = await analyzeWithAI(message, marketContext, history)

    // Save to DB (non-fatal if DB not connected)
    try {
      await prisma.chatMessage.createMany({
        data: [
          { role: 'user',      content: message,  sessionId },
          { role: 'assistant', content: response, sources: JSON.stringify(sources), sessionId },
        ],
      })
    } catch {
      // DB not connected yet — silently continue
    }

    return NextResponse.json({
      response,
      sources,
      marketDataUsed: quotes.map(q => ({
        symbol: q.symbol,
        price: q.price,
        priceINR: Math.round(q.price * inrRate * 100) / 100,
      })),
      inrRate,
      usingMockData: noApiKey,
    })
  } catch (err: any) {
    console.error('[ai-chat POST]', err?.message || err)
    return NextResponse.json(
      { error: err?.message || 'AI service error. Please try again.' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const sessionId = searchParams.get('sessionId')
  if (!sessionId) return NextResponse.json({ messages: [] })
  try {
    const messages = await prisma.chatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
    })
    return NextResponse.json({ messages })
  } catch {
    return NextResponse.json({ messages: [] })
  }
}
