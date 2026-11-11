/** @type {import('tailwindcss').Config} */
import { readFileSync } from 'node:fs';

// THE breakpoints (mobile app scope, 23 Oct 2026): one file, read here and by
// src/lib/breakpoints.ts. Tailwind's `md` (768) is the tablet floor, so
// `max-md:` means phone; `tablet:` is 768 and `desk:` is 1181 (above an iPad
// held landscape).
const BP = JSON.parse(readFileSync(new URL('./src/config/breakpoints.json', import.meta.url), 'utf8'));
// SINGLE source of truth. Tailwind resolves tailwind.config.js before .cjs,
// so the old .cjs (which had the OLIVER palette) was being IGNORED — every
// bg-oliver-* / text-oliver-* utility produced no CSS, making active buttons,
// badges, etc. render invisible. This config now contains the full palette.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      screens: {
        tablet: `${BP.tabletMin}px`,
        desk: `${BP.desktopMin}px`,
      },
      colors: {
        // OLIVER brand — locked
        oliver: {
          gold: '#FEC82C',
          'gold-50':  '#FFF8E1',
          'gold-100': '#FFEFC2',
          'gold-200': '#FFDF85',
          'gold-300': '#FFD148',
          'gold-400': '#FEC82C',
          'gold-500': '#E8B11A',
          'gold-600': '#B88B14',
          'gold-700': '#86640E',
          teal:       '#1A3A4A',
          'teal-50':  '#E8EFF2',
          'teal-100': '#C7D5DB',
          'teal-200': '#8FACB7',
          'teal-300': '#5A8392',
          'teal-400': '#2D5C6F',
          'teal-500': '#1A3A4A',
          'teal-600': '#142C39',
          'teal-700': '#0C1A22',
        },
        status: {
          draft:    '#9CA3AF',
          sent:     '#3B82F6',
          paid:     '#10B981',
          refunded: '#A855F7',
          void:     '#EF4444',
          overdue:  '#F59E0B',
          accepted: '#10B981',
          declined: '#EF4444',
          pending:  '#F59E0B',
        },
        role: {
          ops:       '#4F46E5',
          customer:  '#6B7280',
          crew:      '#F59E0B',
          system:    '#3B82F6',
        },
        // IADM tokens. IA Brand Standards v2.1: orange = IA Action Orange,
        // darkBlue = IA Core Blue, blue80 = its 80% (hover), blueMid = Core Blue
        // Mid (light fills and borders). The same values as config/productTheme.ts.
        iadm: {
          orange: '#ef6c33',
          darkBlue: '#0c4a60',
          blue80: '#3d6e80',
          blueMid: '#a8cdd8',
          lightBlue: '#abdff1',
          lightGray: '#e1dddb',
          background: '#ffffff',
          // Warning ("needs attention"): one amber on both brands, never the
          // brand orange (Brandon, 10 Nov 2026, T4). The same values as
          // src/config/brand.ts WARNING_COLORS and index.css --iadm-warning*.
          warning: '#f2a93b',
          warningMark: '#c47a00',
          warningText: '#9a5b00',
          warningStrong: '#7a4500',
          warningTint: '#fef4e2',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        'oliver-card': '0 1px 3px 0 rgb(0 0 0 / 0.06), 0 1px 2px -1px rgb(0 0 0 / 0.04)',
        'oliver-drawer': '-8px 0 24px -4px rgb(0 0 0 / 0.12)',
        panel: '0 1px 2px rgba(0,0,0,0.06), 0 8px 24px rgba(0,0,0,0.06)',
      },
    },
  },
  plugins: [],
};
