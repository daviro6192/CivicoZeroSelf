import { NextResponse, type NextRequest } from 'next/server';

const PUBLIC_PATHS = [
  '/login',
  '/registrazione',
  '/recupera-password',
  '/reset-password',
  '/attivazione',
  '/attivazione-qr',
  '/scegli-piano',
  '/contattaci',
  '/faq',
  '/incentivi',
  '/privacy',
  '/cookie-policy',
  '/termini',
  '/sub-processor',
  '/webinar',
  '/api',
];

export function middleware(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;

  // allow public paths and static files
  if (
    pathname === '/' ||
    PUBLIC_PATHS.some((p) => pathname.startsWith(p)) ||
    pathname.startsWith('/_next') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // check session indicator cookie (set by server alongside httpOnly refresh token)
  const hasSession = request.cookies.has('hasSession');

  if (!hasSession) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
