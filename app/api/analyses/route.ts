import { NextRequest, NextResponse } from 'next/server'
import { getMultipleQuotes, getHistoricalData, getStockSummary } from '@/lib/market-data'
import { generateAnalysis } from '@/lib/gemini'
import { getUSDtoINR } from '@/lib/exchange-rate'

const ANALYSIS_SYMBOLS: Record<string, string[]> = {
  uranium: ['URA', 'CCJ', 'NXE', 'DNN', 'UEC'],
  copper:  ['COPX', 'FCX', 'SCCO', 'HBM'],
  amazon:  ['AMZN'],
  nvidia:  ['NVDA'],
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const topic     = searchParams.get('topic') as 'uranium'|'copper'|'amazon'|'nvidia'|null
  const generateAI = searchParams.get('ai') === 'true'

  if (!topic || !ANALYSIS_SYMBOLS[topic]) {
    return NextResponse.json({ error: 'Valid topic required: uranium | copper | amazon | nvidia' }, { status: 400 })
  }

  const symbols = ANALYSIS_SYMBOLS[topic]
  const [quotes, inrRate] = await Promise.all([getMultipleQuotes(symbols), getUSDtoINR()])
  const [historical, summaries] = await Promise.all([
    getHistoricalData(symbols[0], '1y'),
    Promise.allSettled(symbols.slice(0, 2).map(s => getStockSummary(s))),
  ])

  const quotesWithINR = quotes.map(q => ({ ...q, priceINR: q.price * inrRate }))
  const noApiKey      = !process.env.TWELVE_DATA_API_KEY

  const analysisData = {
    topic, quotes: quotesWithINR, historical, inrRate,
    summaries: summaries.map(r => r.status === 'fulfilled' ? r.value : null),
    usingMockData: noApiKey,
  }

  if (generateAI) {
    try {
      const aiAnalysis = await generateAnalysis(topic, analysisData)
      return NextResponse.json({ ...analysisData, aiAnalysis, timestamp: new Date().toISOString() })
    } catch (err) {
      console.error('AI analysis error:', err)
      return NextResponse.json({ ...analysisData, aiAnalysis: null, timestamp: new Date().toISOString() })
    }
  }
  return NextResponse.json({ ...analysisData, timestamp: new Date().toISOString() })
}
