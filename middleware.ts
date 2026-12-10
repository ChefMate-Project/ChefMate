import { NextResponse, type NextRequest } from 'next/server';

const DEPLOYED =
  process.env.NODE_ENV === 'production' ||
  process.env.RENDER === 'true' ||
  Boolean(process.env.VERCEL) ||
  Boolean(process.env.RAILWAY_ENVIRONMENT) ||
  Boolean(process.env.NETLIFY);

/** Restrict non-deployed local development requests to same-origin loopback access. */
export function middleware(request: NextRequest) {
  if (DEPLOYED) {
    return NextResponse.next();
  }

  const host =
    request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() ||
    request.headers.get('host') ||
    request.nextUrl.host;
  const proto =
    request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() ||
    request.nextUrl.protocol.replace(/:$/, '');
  const url = new URL(`${proto}://${host}`);

  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    return NextResponse.json({ error: 'This local development app only accepts loopback requests.' }, { status: 403 });
  }

  const origin = request.headers.get('origin');
  const isCrossOrigin = Boolean(origin && origin !== url.origin);
  const isCrossSiteSubresource =
    request.headers.get('sec-fetch-site') === 'cross-site' &&
    !(request.method === 'GET' && request.headers.get('sec-fetch-mode') === 'navigate');

  if (isCrossOrigin || isCrossSiteSubresource) {
    return NextResponse.json({ error: 'Cross-origin local requests are not allowed.' }, { status: 403 });
  }

  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
