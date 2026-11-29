import type { Metadata, Viewport } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { routing } from '@/i18n/routing'
import { Toaster } from 'react-hot-toast'
import { Analytics } from '@vercel/analytics/react'
import AuthSync from '@/components/AuthSync'
import InactivityGuard from '@/components/InactivityGuard'
import InstallPrompt from '@/components/InstallPrompt'
import FloatingWhatsApp from '@/components/FloatingWhatsApp'
import ServiceWorkerRegistrar from '@/components/ServiceWorkerRegistrar'
import UnverifiedEmailBanner from '@/components/UnverifiedEmailBanner'
import './globals.css'

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.nwafizlogi.com'

export const metadata: Metadata = {
  metadataBase: new URL(BASE),
  title: {
    default: 'نوافذ — منصة اللوجستيك B2B',
    template: '%s | نوافذ',
  },
  description: 'منصة السوق اللوجستي B2B الأولى في السعودية. تداول الأصول والعقود والتراخيص اللوجستية في بيئة موثوقة.',
  keywords: ['لوجستيك', 'نقل', 'أسطول', 'استحواذ', 'سعودية', 'B2B', 'logistics', 'fleet', 'Saudi Arabia'],
  authors: [{ name: 'نوافذ', url: BASE }],
  creator: 'Creative Alpha Commercial',
  publisher: 'Creative Alpha Commercial',
  manifest: '/manifest.json',
  applicationName: 'نوافذ',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'نوافذ',
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: '/icons/favicon-16.png', sizes: '16x16',   type: 'image/png' },
      { url: '/icons/favicon-32.png', sizes: '32x32',   type: 'image/png' },
      { url: '/icons/icon-192.png',   sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png',   sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    other: [
      { rel: 'mask-icon', url: '/icons/icon-512.png', color: '#526483' },
    ],
  },
  openGraph: {
    type: 'website',
    locale: 'ar_SA',
    alternateLocale: 'en_US',
    siteName: 'نوافذ',
    images: [
      { url: '/logo.png', width: 800, height: 626, alt: 'نوافذ' },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'نوافذ — منصة اللوجستيك B2B',
    images: ['/logo.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-snippet': -1, 'max-image-preview': 'large' },
  },
  verification: {
    // Saudi Ministry of Commerce — E-commerce documentation (التجارة الإلكترونية)
    // Links the online store to CR 7042559364 (Creative Alpha Commercial).
    other: {
      'domain-verification': '2e609128c1dbe137a92b7f42e3aa176fb9c8598ce62415940f6bcbb9ced185ed',
    },
  },
}

// PWA viewport + theme color — must be a separate `viewport` export in Next 14+
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#526483' },
    { media: '(prefers-color-scheme: dark)',  color: '#3B4A65' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,        // allow pinch-zoom for accessibility
  viewportFit: 'cover',   // edge-to-edge under iOS notch / Android punch-hole
  userScalable: true,
}

// Organization schema — applies site-wide
const ORG_SCHEMA = {
  '@context': 'https://schema.org',
  '@type':    'Organization',
  name:       'نوافذ',
  alternateName: 'Nwafiz',
  url:        BASE,
  logo:       `${BASE}/logo.png`,
  description: 'منصة اللوجستيك B2B الأولى في السعودية',
  address: {
    '@type':         'PostalAddress',
    addressCountry:  'SA',
  },
  contactPoint: {
    '@type':       'ContactPoint',
    email:         'info@nwafizlogi.com',
    telephone:     '+966556716705',
    contactType:   'customer service',
    availableLanguage: ['Arabic', 'English'],
  },
}

const WEBSITE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type':    'WebSite',
  name:       'نوافذ',
  url:        BASE,
  inLanguage: ['ar', 'en'],
  potentialAction: {
    '@type':       'SearchAction',
    target:        `${BASE}/ar/listings?search={search_term_string}`,
    'query-input': 'required name=search_term_string',
  },
}

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

// Pre-generate the locale segments so each is statically rendered. Combined
// with setRequestLocale() below, this lets ISR work and avoids the
// cache-control: no-store header that would tank SEO.
export function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }))
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params

  if (!routing.locales.includes(locale as 'ar' | 'en')) {
    notFound()
  }

  // Tell next-intl the locale explicitly so it doesn't fall back to reading
  // headers/cookies — which would mark every page dynamic and force Vercel
  // to emit cache-control: no-store, killing SEO.
  setRequestLocale(locale)

  const messages = await getMessages()
  const isRTL = locale === 'ar'

  return (
    <html lang={locale} dir={isRTL ? 'rtl' : 'ltr'}>
      <head>
        {/* Preconnect to the backend so the first API call doesn't wait on
            DNS + TLS handshake — saves 150-300ms on first listing render. */}
        <link rel="preconnect" href="https://nwafiz.creativealphat.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://nwafiz.creativealphat.com" />

        {/* hreflang is emitted per-page via each route's
            `alternates.languages` in its Metadata export. Hard-coding
            homepage hreflang here duplicated it on every nested page
            and told Google that every /ar/listings/{id} and
            /ar/articles/{slug} had the homepage as its Arabic version
            — a conflict that broke canonical consolidation. Removed. */}
        {/* RSS / Atom feed — autodiscovery for readers and aggregators */}
        <link rel="alternate" type="application/atom+xml"
              title="نوافذ — أحدث الإعلانات" href={`${BASE}/feed.xml`} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_SCHEMA) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_SCHEMA) }}
        />
      </head>
      <body className={isRTL ? 'font-arabic' : 'font-sans'}>
        <NextIntlClientProvider messages={messages}>
          <ServiceWorkerRegistrar />
          <AuthSync />
          <InactivityGuard />
          <UnverifiedEmailBanner />
          {children}
          <InstallPrompt />
          <FloatingWhatsApp />
          <Toaster
            position={isRTL ? 'bottom-left' : 'bottom-right'}
            toastOptions={{
              duration: 4000,
              style: {
                fontFamily: 'inherit',
                direction: isRTL ? 'rtl' : 'ltr',
              },
            }}
          />
          {/* Vercel Analytics — page-view tracker. Dashboard at
              vercel.com/<team>/<project>/analytics. Zero config, no PII. */}
          <Analytics />
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
