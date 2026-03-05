import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#f5f6f7',
        surface: '#ffffff',
        'surface-2': '#f3f4f6',
        border: '#d1d5db',
        'border-dark': '#9ca3af',
        foreground: '#111827',
        'foreground-muted': '#6b7280',
        'accent-green': '#15803d',
        'accent-red': '#dc2626',
        'accent-blue': '#1d4ed8',
        'accent-yellow': '#b45309',
        'accent-purple': '#6d28d9',
        muted: '#6b7280',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(0,0,0,0.08), 0 1px 2px -1px rgba(0,0,0,0.06)',
        'card-hover': '0 4px 12px 0 rgba(0,0,0,0.10)',
      },
    },
  },
  plugins: [],
}
export default config
