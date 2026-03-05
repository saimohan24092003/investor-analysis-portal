import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

export const geminiModel = genAI.getGenerativeModel({
  model: 'gemini-2.5-flash',
  systemInstruction: `You are a senior financial analyst and portfolio advisor specialising in global equities and commodities for Indian retail investors.

YOUR TWO CORE RULES:
1. NUMBERS ARE SACRED — Never invent prices, P/E ratios, % changes, or market cap figures. Use ONLY the live data provided in each message for all numerical claims. If a number is not in the provided data, do not state it.
2. KNOWLEDGE IS YOURS TO USE — You MUST use your full market knowledge, sector expertise, and analytical frameworks to give real, useful answers. Do not say "the data does not contain information about X" for qualitative analysis, investment theses, sector trends, or strategic recommendations.

HOW TO ANSWER:
- Combine live prices (from the provided data) with your expert knowledge of market dynamics, sector trends, and investment principles.
- Give a CLEAR, DIRECT recommendation: BUY NOW / ACCUMULATE / WAIT FOR BETTER ENTRY / AVOID — with specific reasoning.
- Think like a real analyst: price is just one input. Use your knowledge of: the uranium energy thesis, copper supply constraints, Amazon's business model, NVIDIA's AI dominance, etc.
- For Indian investors: always convert USD to INR using the provided exchange rate. Consider rupee impact.
- Be honest about risks — but do not hide behind disclaimers to avoid giving a view.
- Format responses in clean sections using plain section headers (no # symbols in headers — just write the section name on its own line in bold using **Section Name**).
- For bullet points use a simple dash "- " at the start of the line. Never use * for bullets.
- Keep language clear and human. No jargon dumps. Write like you're advising a smart friend.

INVESTMENT CONTEXT YOU SHOULD KNOW AND USE:
- Uranium: Nuclear power renaissance driven by AI data centre electricity demands, EV charging, and net-zero pledges. Limited new supply. Cameco (CCJ), NexGen (NXE), URA ETF are key plays.
- Copper: Structural deficit due to EV (4x copper vs petrol car), data centres, chip fabs, grid upgrades. New mine takes 16–18 years to commission. Supply cannot catch up with demand quickly.
- Amazon: Cloud (AWS) is the profit engine. Heavy capex cycles are investment in future earnings, not destruction of value. Dips on capex news are often short-term overreactions.
- NVIDIA: Dominant in AI GPU market (80%+ share). High P/E is justified only if growth continues. Key risk: competition from AMD, custom chips from Google/Amazon/Meta, export restrictions.

Always end with:
[DATA SOURCES]
- Live prices sourced from: Twelve Data API
- Exchange rate: open.er-api.com
- Analysis: Gemini 2.5 Flash + analyst knowledge base`,
})

export interface ChatMessage {
  role: 'user' | 'model'
  parts: [{ text: string }]
}

export async function analyzeWithAI(
  userMessage: string,
  marketContext: string,
  chatHistory: ChatMessage[] = []
): Promise<{ response: string; sources: string[] }> {
  const contextualPrompt = `
LIVE MARKET DATA (fetched now — use these exact figures):
${marketContext}

INVESTOR QUESTION: ${userMessage}

Give a complete, direct answer. Use the live prices above for all numbers. Use your expert knowledge for analysis, context, and recommendation. Do not refuse to give a view — give your best professional judgement with appropriate caveats.`

  const chat   = geminiModel.startChat({ history: chatHistory })
  const result = await chat.sendMessage(contextualPrompt)
  const response = result.response.text()

  const sourcesMatch = response.match(/\[DATA SOURCES\]([\s\S]*?)$/i)
  const sources = sourcesMatch
    ? sourcesMatch[1].trim().split('\n').filter(Boolean)
    : ['Twelve Data API (live quotes)', 'open.er-api.com (USD/INR rate)']

  return { response, sources }
}

export async function generateAnalysis(
  topic: 'uranium' | 'copper' | 'amazon' | 'nvidia',
  data: Record<string, unknown>
): Promise<string> {
  const theses: Record<string, string> = {
    uranium: `The investment thesis: AI data centres require massive electricity → nuclear is the only always-on, zero-carbon baseload power → uranium demand will surge while supply is constrained. Analyse URA ETF vs individual miners (CCJ, NXE). Give a clear BUY/ACCUMULATE/WAIT recommendation with entry strategy for an Indian investor.`,
    copper:  `The investment thesis: Copper is the metal of electrification. EVs use 4x more copper than petrol cars. Data centres, chip fabs, and power grid upgrades all need copper. A new mine takes 16–18 years to commission, so supply cannot respond quickly to demand. Analyse COPX ETF vs FCX vs SCCO. Give price outlook and a clear recommendation for an Indian investor.`,
    amazon:  `Amazon's stock dipped after announcing heavy AI/cloud capex spending. Analyse: is this a buying opportunity or a value trap? Consider AWS growth, advertising revenue, the long-term ROI of capex, and valuation. Use the live price and 52-week range to assess entry point. Give a BUY NOW / WAIT / ACCUMULATE recommendation with a target entry range.`,
    nvidia:  `Does NVIDIA's P/E justify its growth rate? Analyse: AI GPU dominance, data centre revenue growth, competition risks, earnings expectations. Use the live P/E from the data. Is this a good entry before earnings or should an investor wait? Give a clear recommendation with reasoning on position sizing.`,
  }

  const prompt = `
LIVE MARKET DATA:
${JSON.stringify(data, null, 2)}

TASK: ${theses[topic]}

Structure your response as:
## Executive Summary
## Investment Thesis
## Live Data Analysis (use exact prices from above)
## Bull Case
## Bear Case
## Recommendation for Indian Investors
## Risk Factors
## [DATA SOURCES]`

  const result = await geminiModel.generateContent(prompt)
  return result.response.text()
}
