import { NextResponse } from 'next/server'
import { getUSDtoINR } from '@/lib/exchange-rate'

export async function GET() {
  const rate = await getUSDtoINR()
  return NextResponse.json({ rate, base: 'USD', target: 'INR', timestamp: new Date().toISOString() })
}
