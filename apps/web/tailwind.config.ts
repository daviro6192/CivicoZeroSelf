import type { Config } from 'tailwindcss';
import tailwindcssAnimate from 'tailwindcss-animate';

const config: Config = {
  darkMode: ['class'],
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          '50': 'hsl(213, 40%, 96%)',
          '100': 'hsl(213, 40%, 92%)',
          '200': 'hsl(213, 38%, 82%)',
          '300': 'hsl(213, 46%, 65%)',
          '400': 'hsl(213, 46%, 53%)',
          '500': 'hsl(213, 60%, 23%)',
          '600': 'hsl(213, 60%, 18%)',
          '700': 'hsl(213, 65%, 14%)',
          '800': 'hsl(213, 70%, 10%)',
          '900': 'hsl(213, 75%, 7%)',
          DEFAULT: 'hsl(213, 60%, 23%)',
          foreground: 'hsl(0, 0%, 100%)',
        },
        accent: {
          '50': 'hsl(213, 45%, 96%)',
          '100': 'hsl(213, 45%, 90%)',
          '200': 'hsl(213, 42%, 80%)',
          '300': 'hsl(213, 42%, 68%)',
          '400': 'hsl(213, 45%, 60%)',
          '500': 'hsl(213, 45%, 53%)',
          '600': 'hsl(213, 45%, 45%)',
          DEFAULT: 'hsl(213, 45%, 53%)',
          foreground: 'hsl(0, 0%, 100%)',
        },
        beige: {
          '50': 'hsl(53, 30%, 97%)',
          '100': 'hsl(53, 30%, 93%)',
          '200': 'hsl(53, 32%, 87%)',
          '300': 'hsl(53, 35%, 80%)',
          '400': 'hsl(53, 30%, 70%)',
          '500': 'hsl(53, 25%, 55%)',
          DEFAULT: 'hsl(53, 35%, 80%)',
        },
        success: {
          '50': 'hsl(152, 50%, 95%)',
          '100': 'hsl(152, 45%, 88%)',
          '500': 'hsl(152, 55%, 40%)',
          '600': 'hsl(152, 55%, 32%)',
          DEFAULT: 'hsl(152, 55%, 40%)',
        },
        destructive: {
          '50': 'hsl(4, 80%, 96%)',
          '100': 'hsl(4, 70%, 90%)',
          '500': 'hsl(4, 70%, 50%)',
          '600': 'hsl(4, 70%, 42%)',
          DEFAULT: 'hsl(4, 70%, 50%)',
          foreground: 'hsl(0, 0%, 100%)',
        },
        warning: {
          '50': 'hsl(38, 90%, 95%)',
          '100': 'hsl(38, 85%, 88%)',
          '500': 'hsl(38, 85%, 50%)',
          '600': 'hsl(38, 85%, 42%)',
          DEFAULT: 'hsl(38, 85%, 50%)',
        },
        info: {
          '50': 'hsl(213, 45%, 96%)',
          '100': 'hsl(213, 45%, 90%)',
          '500': 'hsl(213, 45%, 53%)',
          '600': 'hsl(213, 45%, 45%)',
          DEFAULT: 'hsl(213, 45%, 53%)',
        },
        gray: {
          '50': 'hsl(210, 20%, 98%)',
          '100': 'hsl(210, 16%, 95%)',
          '200': 'hsl(210, 14%, 89%)',
          '300': 'hsl(210, 12%, 80%)',
          '400': 'hsl(210, 10%, 60%)',
          '500': 'hsl(210, 8%, 46%)',
          '600': 'hsl(210, 10%, 34%)',
          '700': 'hsl(210, 12%, 24%)',
          '800': 'hsl(210, 15%, 14%)',
          '900': 'hsl(210, 18%, 8%)',
        },
        fornitore: {
          accent: 'hsl(28, 60%, 50%)',
        },
        superuser: {
          accent: 'hsl(220, 15%, 50%)',
          bg: 'hsl(220, 15%, 8%)',
        },
        background: 'hsl(0, 0%, 100%)',
        foreground: 'hsl(210, 18%, 8%)',
        card: {
          DEFAULT: 'hsl(0, 0%, 100%)',
          foreground: 'hsl(210, 18%, 8%)',
        },
        popover: {
          DEFAULT: 'hsl(0, 0%, 100%)',
          foreground: 'hsl(210, 18%, 8%)',
        },
        secondary: {
          DEFAULT: 'hsl(48, 22%, 95%)',
          foreground: 'hsl(213, 60%, 23%)',
        },
        muted: {
          DEFAULT: 'hsl(48, 18%, 94%)',
          foreground: 'hsl(210, 8%, 46%)',
        },
        border: 'hsl(210, 14%, 89%)',
        input: 'hsl(210, 14%, 89%)',
        ring: 'hsl(213, 45%, 53%)',
        sidebar: {
          DEFAULT: 'hsl(0, 0%, 100%)',
          foreground: 'hsl(210, 18%, 8%)',
          primary: 'hsl(213, 60%, 23%)',
          'primary-foreground': 'hsl(0, 0%, 100%)',
          accent: 'hsl(210, 16%, 95%)',
          'accent-foreground': 'hsl(210, 18%, 8%)',
          border: 'hsl(210, 14%, 89%)',
          ring: 'hsl(213, 45%, 53%)',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-jakarta)', 'Plus Jakarta Sans', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        '2xl': '16px',
        xl: '12px',
        lg: '8px',
        md: '6px',
        sm: '4px',
      },
      keyframes: {
        'page-enter': {
          from: {
            opacity: '0',
            transform: 'translateY(8px)',
          },
          to: {
            opacity: '1',
            transform: 'translateY(0)',
          },
        },
        'modal-enter': {
          from: {
            opacity: '0',
            transform: 'scale(0.96)',
          },
          to: {
            opacity: '1',
            transform: 'scale(1)',
          },
        },
        'sheet-enter': {
          from: {
            transform: 'translateY(100%)',
          },
          to: {
            transform: 'translateY(0)',
          },
        },
        'toast-enter': {
          from: {
            opacity: '0',
            transform: 'translateX(100%)',
          },
          to: {
            opacity: '1',
            transform: 'translateX(0)',
          },
        },
        shimmer: {
          from: {
            backgroundPosition: '-200% 0',
          },
          to: {
            backgroundPosition: '200% 0',
          },
        },
        'fade-in': {
          from: {
            opacity: '0',
          },
          to: {
            opacity: '1',
          },
        },
        'reveal-up': {
          from: {
            opacity: '0',
            transform: 'translateY(32px)',
          },
          to: {
            opacity: '1',
            transform: 'translateY(0)',
          },
        },
        'reveal-scale': {
          from: {
            opacity: '0',
            transform: 'scale(0.92)',
          },
          to: {
            opacity: '1',
            transform: 'scale(1)',
          },
        },
        float: {
          '0%, 100%': {
            transform: 'translateY(0)',
          },
          '50%': {
            transform: 'translateY(-12px)',
          },
        },
        'accordion-down': {
          from: {
            height: '0',
          },
          to: {
            height: 'var(--radix-accordion-content-height)',
          },
        },
        'accordion-up': {
          from: {
            height: 'var(--radix-accordion-content-height)',
          },
          to: {
            height: '0',
          },
        },
      },
      animation: {
        'page-enter': 'page-enter 250ms ease-out',
        'modal-enter': 'modal-enter 200ms ease-out',
        'sheet-enter': 'sheet-enter 300ms cubic-bezier(0.32, 0.72, 0, 1)',
        'toast-enter': 'toast-enter 300ms ease-out',
        shimmer: 'shimmer 1.5s ease-in-out infinite',
        'fade-in': 'fade-in 200ms ease-out',
        'reveal-up': 'reveal-up 600ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'reveal-scale': 'reveal-scale 500ms cubic-bezier(0.16, 1, 0.3, 1) both',
        float: 'float 6s ease-in-out infinite',
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
