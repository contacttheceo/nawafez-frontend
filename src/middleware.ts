import createIntlMiddleware from 'next-intl/middleware'
import { NextRequest, NextResponse } from 'next/server'
import { routing } from './i18n/routing'

const intlMiddleware = createIntlMiddleware(routing)

// Saudi MoC e-commerce documentation verification. Their crawler must find
// the exact tag format `<meta name="domain-verification" content="…">` at
// the registered store URL. Two realities fought us here:
//   1. Next.js' metadata API always self-closes meta (…/>), which a strict
//      regex-based verifier can miss.
//   2. The root `/` returned a 307 to `/ar`, so any crawler that doesn't
//      follow redirects never saw the tag at all.
// This middleware serves a tiny HTML shell at `/` with the exact tag format
// and a meta refresh to the locale route for humans.
const VERIFICATION_CODE =
  '2e609128c1dbe137a92b7f42e3aa176fb9c8598ce62415940f6bcbb9ced185ed'

function rootVerificationPage(targetLocale: 'ar' | 'en'): NextResponse {
  // noindex on both the meta tag and the X-Robots-Tag header: without it,
  // Google crawled this shell, saw it had its own valid HTML, and picked
  // `/` as the canonical for `/ar` — kicking the real Arabic homepage out
  // of the index. The verification tag only needs to be reachable to the
  // Saudi MoC crawler, not indexed by Google.
  const html = `<!DOCTYPE html>
<html lang="${targetLocale}" dir="${targetLocale === 'ar' ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="domain-verification" content="${VERIFICATION_CODE}">
<meta name="robots" content="noindex, follow">
<meta http-equiv="refresh" content="0; url=/${targetLocale}">
<link rel="canonical" href="https://www.nwafizlogi.com/${targetLocale}">
<title>نوافذ — Nwafiz Logistics</title>
</head>
<body>
<p>${targetLocale === 'ar' ? 'جارِ التحويل إلى' : 'Redirecting to'} <a href="/${targetLocale}">/${targetLocale}</a>…</p>
<script>window.location.replace('/${targetLocale}')</script>
</body>
</html>`
  return new NextResponse(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300',
      'X-Robots-Tag': 'noindex, follow',
    },
  })
}

export default function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === '/') {
    const accept = request.headers.get('accept-language') ?? ''
    const prefersEn = /^en(\b|-)/i.test(accept.trim())
    return rootVerificationPage(prefersEn ? 'en' : 'ar')
  }
  return intlMiddleware(request)
}

export const config = {
  matcher: [
    '/((?!_next|_vercel|api|.*\\..*).*)',
  ],
}
