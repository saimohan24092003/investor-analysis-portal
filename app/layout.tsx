import type { Metadata } from 'next'
import './globals.css'
import Sidebar from '@/components/Sidebar'
import TopBar from '@/components/TopBar'

export const metadata: Metadata = {
  title: 'Investor Analysis Portal',
  description: 'AI-powered investment analysis for Indian investors',
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-background">
        <div className="flex h-screen bg-background overflow-hidden">
          <Sidebar />
          <div className="flex flex-col flex-1 overflow-hidden min-w-0">
            <TopBar />
            <main className="flex-1 overflow-y-auto p-3 sm:p-6 bg-background">
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  )
}
