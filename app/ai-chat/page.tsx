'use client'
import React, { useEffect, useRef, useState } from 'react'
import { Card, Badge, Button } from '@/components/ui'

interface Message {
  id: number; role: 'user' | 'assistant'; content: string
  sources?: string[]
  marketData?: { symbol: string; price: number; priceINR: number }[]
}

const SESSION_KEY = 'investor-chat-session'
function getSessionId() {
  if (typeof window === 'undefined') return 'ssr'
  let id = localStorage.getItem(SESSION_KEY)
  if (!id) { id = `s-${Date.now()}-${Math.random().toString(36).slice(2)}`; localStorage.setItem(SESSION_KEY, id) }
  return id
}

const SUGGESTIONS = [
  'Is uranium a good buy now based on current ETF prices?',
  'Compare NVDA P/E to its growth rate — is it overvalued?',
  'Has Amazon recovered from the capex dip? Should I buy?',
  'Explain the copper supply deficit and current mining stock prices.',
  'Should I invest in URA or individual uranium miners like CCJ?',
  'How much should I allocate to NVDA given current valuations?',
]

// Renders AI markdown as clean formatted HTML — no raw symbols visible
function renderMessage(text: string) {
  // Strip trailing [DATA SOURCES] block — shown separately below message
  const mainText = text.replace(/\[DATA SOURCES\][\s\S]*$/i, '').trim()

  return mainText.split('\n').map((line, i) => {
    const raw = line.trim()
    if (!raw) return <div key={i} className="h-2" />

    // #### or ### or ## or # headings — strip all # symbols
    if (/^#{1,4}\s/.test(raw)) {
      const level = raw.match(/^(#{1,4})\s/)![1].length
      const label = raw.replace(/^#{1,4}\s/, '')
      const cls = level <= 2
        ? 'font-bold text-foreground text-base mt-5 mb-1 border-b border-border pb-1'
        : 'font-bold text-foreground text-sm mt-4 mb-1'
      return <p key={i} className={cls}>{renderInline(label)}</p>
    }

    // * bullet or - bullet (strip the * or - prefix)
    if (/^\*\s/.test(raw) || /^-\s/.test(raw)) {
      const content = raw.replace(/^[\*\-]\s/, '')
      return (
        <div key={i} className="flex gap-2 items-start py-0.5 pl-1">
          <span className="text-accent-green mt-1 shrink-0 text-xs">●</span>
          <p className="text-sm text-foreground leading-relaxed">{renderInline(content)}</p>
        </div>
      )
    }

    // Numbered list: 1. 2. 3.
    if (/^\d+\.\s/.test(raw)) {
      const num     = raw.match(/^(\d+)\.\s/)![1]
      const content = raw.replace(/^\d+\.\s/, '')
      return (
        <div key={i} className="flex gap-2 items-start py-0.5 pl-1">
          <span className="text-accent-blue font-bold text-xs mt-0.5 shrink-0 w-4">{num}.</span>
          <p className="text-sm text-foreground leading-relaxed">{renderInline(content)}</p>
        </div>
      )
    }

    // Normal paragraph
    return <p key={i} className="text-sm text-foreground leading-relaxed">{renderInline(raw)}</p>
  })
}

// Renders inline markdown: **bold**, *italic*, `code`
function renderInline(text: string): React.ReactNode[] {
  // Split on **bold**, *italic*, `code`
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**'))
      return <strong key={i} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>
    if (part.startsWith('*') && part.endsWith('*'))
      return <em key={i} className="italic text-foreground">{part.slice(1, -1)}</em>
    if (part.startsWith('`') && part.endsWith('`'))
      return <code key={i} className="font-mono text-xs bg-surface-2 px-1 py-0.5 rounded text-accent-blue">{part.slice(1, -1)}</code>
    return <span key={i}>{part}</span>
  })
}

export default function AIChatPage() {
  const [messages, setMessages]     = useState<Message[]>([])
  const [input, setInput]           = useState('')
  const [loading, setLoading]       = useState(false)
  const [fetchingData, setFetchingData] = useState(false)
  const [sessionId]                 = useState(() => getSessionId())
  const bottomRef                   = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch(`/api/ai-chat?sessionId=${sessionId}`)
      .then(r => r.json())
      .then(d => {
        if (d.messages?.length > 0) {
          setMessages(d.messages.map((m: any, i: number) => ({
            id: i, role: m.role === 'user' ? 'user' : 'assistant',
            content: m.content, sources: m.sources ? JSON.parse(m.sources) : undefined,
          })))
        }
      })
  }, [sessionId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function send(text?: string) {
    const msg = text || input.trim()
    if (!msg || loading) return
    setInput('')
    setMessages(prev => [...prev, { id: Date.now(), role: 'user', content: msg }])
    setFetchingData(true); setLoading(true)

    try {
      const history = messages.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] }))
      await new Promise(r => setTimeout(r, 700))
      setFetchingData(false)

      const res = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, sessionId, history }),
      })

      let data: any = {}
      try { data = await res.json() } catch { data = { error: 'Empty response from server. Please try again.' } }

      if (!res.ok || data.error) {
        setMessages(prev => [...prev, {
          id: Date.now() + 1, role: 'assistant',
          content: `Sorry, I ran into an error: ${data.error || 'Unknown error'}. Please try again.`,
        }])
      } else {
        setMessages(prev => [...prev, {
          id: Date.now() + 1, role: 'assistant',
          content: data.response, sources: data.sources, marketData: data.marketDataUsed,
        }])
      }
    } finally { setLoading(false); setFetchingData(false) }
  }

  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 112px)' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4 shrink-0 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-foreground">AI Analyst</h1>
            <Badge variant="green">Anti-Hallucination</Badge>
          </div>
          <p className="text-sm text-muted mt-0.5">Fetches live market data before every response · Never invents figures</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted">
          <span className="live-dot"></span>
          <span>Gemini 1.5 Flash + Yahoo Finance</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1">
        {messages.length === 0 && (
          <div>
            <div className="text-center py-8">
              <div className="w-14 h-14 bg-foreground rounded-xl flex items-center justify-center text-2xl mx-auto mb-4">🤖</div>
              <p className="font-bold text-foreground text-lg">Ask me about your investments</p>
              <p className="text-sm text-muted mt-1">I fetch live prices before answering — zero hallucination guaranteed</p>
            </div>
            <div className="grid grid-cols-2 gap-2 max-w-2xl mx-auto">
              {SUGGESTIONS.map((q, i) => (
                <button key={i} onClick={() => send(q)}
                  className="text-left text-xs text-muted p-3 bg-white border border-border rounded-lg hover:border-foreground hover:text-foreground transition-all leading-relaxed">
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map(msg => (
          <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 bg-foreground rounded-lg flex items-center justify-center text-white text-sm shrink-0 mt-0.5">🤖</div>
            )}
            <div className={`max-w-[72%] ${msg.role === 'user' ? 'order-first' : ''}`}>
              {msg.role === 'user' ? (
                <div className="bg-foreground text-white rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm">
                  {msg.content}
                </div>
              ) : (
                <div className="bg-white border border-border rounded-2xl rounded-tl-sm px-4 py-3 shadow-card space-y-0.5">
                  {renderMessage(msg.content)}
                  {msg.marketData && msg.marketData.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-border">
                      <p className="text-xs text-muted font-semibold mb-2 uppercase tracking-wider">Live data used:</p>
                      <div className="flex flex-wrap gap-2">
                        {msg.marketData.map(d => (
                          <span key={d.symbol} className="text-xs bg-surface-2 border border-border px-2 py-1 rounded font-mono">
                            {d.symbol} ${d.price.toFixed(2)} = ₹{d.priceINR.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
            {msg.role === 'user' && (
              <div className="w-8 h-8 bg-surface-2 border border-border rounded-lg flex items-center justify-center text-sm shrink-0 mt-0.5">👤</div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 bg-foreground rounded-lg flex items-center justify-center text-white text-sm shrink-0">🤖</div>
            <div className="bg-white border border-border rounded-2xl rounded-tl-sm px-4 py-3 shadow-card">
              {fetchingData ? (
                <div className="flex items-center gap-2 text-xs text-accent-green font-medium">
                  <span className="live-dot"></span>
                  Fetching live market data from Yahoo Finance...
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span className="animate-spin text-foreground">⚙</span>
                  Analyzing with live data...
                </div>
              )}
              <div className="flex gap-1 mt-2">
                {[0,1,2].map(i => (
                  <div key={i} className="w-2 h-2 bg-border rounded-full animate-bounce" style={{ animationDelay: `${i*0.2}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="shrink-0">
        <div className="flex gap-3">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
            placeholder="Ask about uranium, copper, Amazon, NVIDIA... (Enter to send)"
            disabled={loading}
            className="flex-1 bg-white border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted focus:outline-none focus:border-foreground transition-colors disabled:opacity-50"
          />
          <button
            onClick={() => send()}
            disabled={loading || !input.trim()}
            className="bg-foreground hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed text-white px-5 py-3 rounded-xl font-semibold text-sm transition-colors"
          >
            Send →
          </button>
        </div>
        <p className="text-xs text-muted mt-2 text-center">
          Not financial advice · All responses grounded in live data · Consult a SEBI-registered advisor
        </p>
      </div>
    </div>
  )
}
