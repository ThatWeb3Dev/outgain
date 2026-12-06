import type { Config } from 'tailwindcss';

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        fog: v('fog'),
        paper: v('paper'),
        haze: v('haze'),
        mist: v('mist'),
        ink: v('ink'),
        steel: v('steel'),
        slate: v('slate'),
        accent: v('accent'),
        gain: v('gain'),
        loss: v('loss'),
        night: '#0E0E0D',
      },
      fontFamily: {
        display: ['"Geist Variable"', 'system-ui', 'sans-serif'],
        sans: ['"Geist Variable"', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono Variable"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
} satisfies Config;
