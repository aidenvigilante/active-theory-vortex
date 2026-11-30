/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        void: '#050508',
        surface: '#0a0b10',
        card: 'rgba(15, 17, 26, 0.7)',
        neonCyan: '#00f3ff',
        neonPurple: '#bd00ff',
        neonAmber: '#ffaa00',
      },
      fontFamily: {
        mono: ['Space Mono', 'JetBrains Mono', 'Fira Code', 'monospace'],
        display: ['Syne', 'Inter', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 18s linear infinite',
      }
    },
  },
  plugins: [],
}
