/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        porcelain: {
          bg: '#F4F5F3',
          surface: '#FFFFFF',
          primary: '#E4572E',
          secondary: '#1F2A37',
          heading: '#111827',
          body: '#5B6470',
          border: '#E3E6E2',
          healthy: '#2E9E6B',
          warning: '#E0A21B',
          critical: '#D92D45',
        },
      },
    },
  },
  plugins: [],
}
