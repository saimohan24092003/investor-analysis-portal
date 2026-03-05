import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getMultipleQuotes } from '@/lib/market-data'
import { getUSDtoINR } from '@/lib/exchange-rate'

export async function GET() {
  try {
    const investments = await prisma.investment.findMany({ orderBy: { buyDate: 'desc' } })
    if (investments.length === 0) return NextResponse.json({ investments: [], summary: null })

    const symbols = Array.from(new Set(investments.map(i => i.symbol)))
    const [quotes, inrRate] = await Promise.all([getMultipleQuotes(symbols), getUSDtoINR()])
    const quoteMap = Object.fromEntries(quotes.map(q => [q.symbol, q]))

    const enriched = investments.map(inv => {
      const q = quoteMap[inv.symbol]
      const currentPriceINR = q ? q.price * inrRate : inv.buyPrice
      const totalInvested   = inv.buyPrice * inv.quantity
      const currentValue    = currentPriceINR * inv.quantity
      const pnl             = currentValue - totalInvested
      const pnlPercent      = totalInvested > 0 ? (pnl / totalInvested) * 100 : 0
      return { ...inv, currentPriceINR, currentPrice: q?.price || 0, totalInvested, currentValue, pnl, pnlPercent, change: q?.changePercent || 0 }
    })

    const totalInvested = enriched.reduce((s, i) => s + i.totalInvested, 0)
    const totalValue    = enriched.reduce((s, i) => s + i.currentValue,  0)
    const totalPnL      = totalValue - totalInvested

    return NextResponse.json({
      investments: enriched, inrRate,
      summary: { totalInvested, totalValue, totalPnL, totalPnLPercent: totalInvested > 0 ? (totalPnL / totalInvested) * 100 : 0, holdingsCount: investments.length },
    })
  } catch {
    return NextResponse.json({ investments: [], summary: null, error: 'DB not connected' })
  }
}

export async function POST(request: NextRequest) {
  const { symbol, companyName, buyPrice, quantity, buyDate, category, notes } = await request.json()
  if (!symbol || !buyPrice || !quantity || !buyDate) {
    return NextResponse.json({ error: 'symbol, buyPrice, quantity, buyDate required' }, { status: 400 })
  }
  try {
    const investment = await prisma.investment.create({
      data: { symbol: symbol.toUpperCase(), companyName: companyName || symbol.toUpperCase(), buyPrice: parseFloat(buyPrice), quantity: parseFloat(quantity), buyDate: new Date(buyDate), category: category || 'other', notes: notes || null, currency: 'INR' },
    })
    return NextResponse.json({ investment }, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: 'DB not connected — add DATABASE_URL to .env.local' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  try {
    await prisma.investment.delete({ where: { id: parseInt(id) } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'DB not connected' }, { status: 500 })
  }
}
