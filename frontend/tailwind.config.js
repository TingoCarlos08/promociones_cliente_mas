/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        tia: {
          red: '#E30613',
          hover: '#B8050F',
          soft: '#FEF2F2',
          border: '#FECACA',
        },
        mis: {
          bg: '#FFFFFF',
          surface: '#FFFFFF',
          headerBg: '#F8F9FA',
          addonBg: '#E9ECEF',
          text: '#212529',
          muted: '#6C757D',
          border: '#DEE2E6',
          inputBorder: '#CED4DA',
          blue: '#0D6EFD',
          blueHover: '#0B5ED7',
          active: '#198754',
          activeBg: '#E8F5E9',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        mis: '0 1px 3px 0 rgba(15, 23, 42, 0.06), 0 1px 2px -1px rgba(15, 23, 42, 0.04)',
        'mis-lg': '0 10px 25px -5px rgba(15, 23, 42, 0.08), 0 8px 10px -6px rgba(15, 23, 42, 0.04)',
      },
    },
  },
  plugins: [],
};
