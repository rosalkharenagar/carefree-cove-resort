/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        resort: {
          cream: '#FAF8F5',
          beige: '#F2ECE1',
          sand: '#E4D9C5',
          sage: '#8FA893',
          softgreen: '#5B7C65',
          darkgreen: '#1B3B2B',
          deepgreen: '#12281D',
          gold: '#B89550',
          charcoal: '#242B26',
          muted: '#5F6B63',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 30px -10px rgba(18, 40, 29, 0.08)',
        card: '0 4px 20px -4px rgba(18, 40, 29, 0.06)',
      },
    },
  },
  plugins: [],
};
