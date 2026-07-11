import type * as React from 'react';

// Design tokens aligned with apps/web/tailwind.config.ts.
// Colors are kept as hex strings because email clients render hsl()/css vars unreliably.

export const palette = {
  primary: {
    50: '#f0f3f7',
    100: '#e1e8ef',
    400: '#4f7bb3',
    500: '#173962',
    600: '#10294a',
  },
  accent: {
    50: '#eff3f8',
    400: '#5d8cc1',
    500: '#3b6ca8',
  },
  beige: {
    100: '#f6f4e8',
    300: '#e0d99f',
  },
  success: {
    50: '#e8f7ee',
    500: '#2f9b5a',
  },
  destructive: {
    50: '#fbeae8',
    500: '#e6473d',
  },
  warning: {
    50: '#fdf3e0',
    500: '#e89c0d',
  },
  gray: {
    50: '#f9fafb',
    100: '#f1f3f5',
    200: '#dee2e6',
    300: '#c8ced3',
    400: '#959ba2',
    500: '#6b7178',
    600: '#494e54',
    700: '#34383d',
    800: '#1d2024',
    900: '#0d1014',
  },
  white: '#ffffff',
} as const;

export const fonts = {
  sans: 'Inter, "Helvetica Neue", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif',
  display:
    '"Plus Jakarta Sans", Inter, "Helvetica Neue", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif',
} as const;

export const radius = { sm: '4px', md: '6px', lg: '8px', xl: '12px', xxl: '16px' } as const;

export const styles = {
  body: {
    backgroundColor: palette.gray[50],
    margin: 0,
    padding: '24px 0',
    fontFamily: fonts.sans,
  } satisfies React.CSSProperties,
  container: {
    backgroundColor: palette.white,
    margin: '0 auto',
    padding: '40px 32px',
    maxWidth: '560px',
    borderRadius: radius.xxl,
    border: `1px solid ${palette.gray[200]}`,
  } satisfies React.CSSProperties,
  heading: {
    fontFamily: fonts.display,
    fontSize: '22px',
    lineHeight: '30px',
    fontWeight: 700,
    color: palette.primary[500],
    margin: '0 0 16px 0',
    letterSpacing: '-0.01em',
  } satisfies React.CSSProperties,
  subheading: {
    fontFamily: fonts.display,
    fontSize: '16px',
    lineHeight: '22px',
    fontWeight: 600,
    color: palette.gray[800],
    margin: '24px 0 8px 0',
  } satisfies React.CSSProperties,
  paragraph: {
    fontSize: '14px',
    lineHeight: '22px',
    color: palette.gray[700],
    margin: '0 0 12px 0',
  } satisfies React.CSSProperties,
  muted: {
    fontSize: '13px',
    lineHeight: '20px',
    color: palette.gray[500],
    margin: '0 0 12px 0',
  } satisfies React.CSSProperties,
  button: {
    backgroundColor: palette.primary[500],
    color: palette.white,
    padding: '12px 24px',
    borderRadius: radius.lg,
    fontSize: '14px',
    fontWeight: 600,
    textDecoration: 'none',
    display: 'inline-block',
  } satisfies React.CSSProperties,
  buttonSecondary: {
    backgroundColor: palette.gray[100],
    color: palette.primary[500],
    padding: '12px 24px',
    borderRadius: radius.lg,
    fontSize: '14px',
    fontWeight: 600,
    textDecoration: 'none',
    display: 'inline-block',
  } satisfies React.CSSProperties,
  codeBox: {
    fontFamily: fonts.display,
    fontSize: '32px',
    fontWeight: 700,
    letterSpacing: '8px',
    color: palette.primary[500],
    textAlign: 'center' as const,
    backgroundColor: palette.gray[50],
    padding: '20px',
    borderRadius: radius.lg,
    margin: '24px 0',
  } satisfies React.CSSProperties,
  linkBox: {
    fontSize: '12px',
    lineHeight: '18px',
    color: palette.gray[500],
    backgroundColor: palette.gray[50],
    padding: '12px',
    borderRadius: radius.md,
    wordBreak: 'break-all' as const,
    margin: '12px 0',
  } satisfies React.CSSProperties,
  divider: {
    borderColor: palette.gray[200],
    margin: '24px 0',
  } satisfies React.CSSProperties,
  footer: {
    fontSize: '12px',
    lineHeight: '18px',
    color: palette.gray[500],
    margin: '8px 0 0 0',
  } satisfies React.CSSProperties,
  buttonSection: { margin: '24px 0' } satisfies React.CSSProperties,
  alertBox: {
    backgroundColor: palette.warning[50],
    border: `1px solid ${palette.warning[500]}`,
    borderRadius: radius.md,
    padding: '12px 16px',
    margin: '16px 0',
    fontSize: '13px',
    color: palette.gray[800],
  } satisfies React.CSSProperties,
  successBox: {
    backgroundColor: palette.success[50],
    borderRadius: radius.md,
    padding: '12px 16px',
    margin: '16px 0',
    fontSize: '13px',
    color: palette.gray[800],
  } satisfies React.CSSProperties,
};
