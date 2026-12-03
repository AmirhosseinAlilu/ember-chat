/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        'app-canvas': 'var(--color-app-canvas)',
        'app-surface': 'var(--color-app-surface)',
        'app-border': 'var(--color-app-border)',
        'cyber-blue': 'var(--color-cyber-blue)',
        'user-accent': 'var(--color-user-accent)',
        'brand-indigo': 'var(--color-brand-indigo)',
        'brand-violet': 'var(--color-brand-violet)',
        'accent-emerald': 'var(--color-accent-emerald)',
        'muted-gray': 'var(--color-muted-gray)',
        brand: {
          indigo: 'var(--color-brand-indigo)',
          violet: 'var(--color-brand-violet)',
          emerald: 'var(--color-accent-emerald)',
          mahogany: 'var(--color-brand-indigo)',
          crimson: 'var(--color-cyber-blue)',
          amber: 'var(--color-accent-emerald)',
          umber: 'var(--color-app-border)',
        },
        surface: {
          canvas: 'var(--color-app-canvas)',
          elevated: 'var(--color-app-surface)',
          card: 'var(--color-surface-card)',
          hover: 'var(--color-surface-hover)',
          bubbleIn: 'var(--color-surface-bubble-in)',
          bubbleOut: 'var(--color-user-accent)',
        },
        text: {
          primary: 'var(--color-text-primary)',
          secondary: 'var(--color-muted-gray)',
          muted: 'var(--color-text-muted)',
        },
      },
      boxShadow: {
        'indigo-glow': '0 4px 20px -2px rgba(59, 130, 246, 0.45)',
        'emerald-glow': '0 0 0 2px rgba(16, 185, 129, 0.35)',
        'cyber-glass': '0 12px 32px -8px rgba(9, 10, 15, 0.78)',
      },
    },
  },
  plugins: [],
};
