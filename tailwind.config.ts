import type { Config } from 'tailwindcss';

/* "Volt" tokens — every colour is an RGB triplet CSS variable (see globals.css),
   so opacity modifiers like bg-volt/10 work everywhere. */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-body)', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['var(--display)', 'var(--font-body)', 'sans-serif'],
        num: ['var(--font-anton)', 'var(--font-body)', 'sans-serif'],
      },
      colors: {
        canvas: v('canvas'),
        inset: v('inset'),
        surface: v('surface'),
        raised: v('raised'),
        ink: v('ink'),
        muted: v('muted'),
        subtle: v('subtle'),
        line: { DEFAULT: v('line'), strong: v('line-strong') },
        volt: { DEFAULT: v('volt'), deep: v('volt-deep') },
        'on-volt': v('on-volt'),
        silver: v('silver'),
        red: { DEFAULT: v('red') },
        ok: v('ok'),
        warn: v('warn'),
        info: v('info'),
        wa: v('wa'),
      },
      fontSize: {
        caption: ['0.75rem', '1.1rem'],
        small: ['0.8125rem', '1.3rem'],
        body: ['0.9375rem', '1.65rem'],
      },
      borderRadius: { sm: '4px', md: '8px', lg: '12px', xl: '16px', '2xl': '20px', '3xl': '28px' },
      boxShadow: {
        float: '0 30px 70px -30px rgb(0 0 0 / 0.75)',
        volt: '0 0 0 1px rgb(var(--volt) / 0.5), 0 18px 50px -18px rgb(var(--volt) / 0.45)',
      },
      transitionTimingFunction: { out: 'cubic-bezier(0.16, 1, 0.3, 1)' },
      maxWidth: { site: '1320px' },
      keyframes: {
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        'marquee-rtl': { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(50%)' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        flicker: { '0%,100%': { opacity: '1' }, '45%': { opacity: '0.55' }, '50%': { opacity: '1' }, '55%': { opacity: '0.7' } },
        'spin-slow': { to: { transform: 'rotate(360deg)' } },
        shine: { from: { transform: 'translateX(-120%) skewX(-20deg)' }, to: { transform: 'translateX(220%) skewX(-20deg)' } },
      },
      animation: {
        marquee: 'marquee 38s linear infinite',
        'marquee-rtl': 'marquee-rtl 38s linear infinite',
        float: 'float 6s ease-in-out infinite',
        flicker: 'flicker 3.2s ease-in-out infinite',
        'spin-slow': 'spin-slow 18s linear infinite',
        shine: 'shine 2.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
