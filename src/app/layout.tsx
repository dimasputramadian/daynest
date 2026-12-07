import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { AnalyticsTracker } from "@/features/analytics/AnalyticsTracker";
import { PwaProvider } from "@/features/pwa/PwaProvider";
import { PwaInstallProvider } from "@/features/pwa/pwa-install-context";
import { SITE_URL } from "@/lib/site-url";
const SITE_NAME = "Daynest";
const SITE_TAGLINE = "Plan your day. Find your peace.";
const SITE_DESCRIPTION = "Ruang tenang untuk merencanakan hari, menjaga fokus, dan berhenti tanpa rasa bersalah.";
const OG_IMAGE = {
  url: "/images/og-image.png",
  width: 1200,
  height: 630,
  alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
};
// Only emit absolute social image URLs when a real domain is configured;
// Next would otherwise synthesize a localhost URL. `/images/og-image.png`
// exists and is picked up automatically when metadataBase is available.
const OG_IMAGES = SITE_URL ? [OG_IMAGE] : undefined;
const OG_TWITTER_IMAGES = SITE_URL ? [OG_IMAGE.url] : undefined;

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: SITE_URL ? new URL(SITE_URL) : undefined,
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: SITE_NAME,
  },
  icons: {
    icon: [
      { url: "/brand/logo.svg", type: "image/svg+xml" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: ["/favicon.ico"],
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} - ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    locale: "id_ID",
    images: OG_IMAGES,
    url: SITE_URL ? `${SITE_URL}/` : undefined,
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} - ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    images: OG_TWITTER_IMAGES,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#354839" },
    { media: "(prefers-color-scheme: dark)", color: "#354839" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className={`${dmSans.variable} ${fraunces.variable} min-h-screen bg-canvas text-ink antialiased`}>
        <ThemeProvider>
          <PwaProvider>
            <PwaInstallProvider>{children}</PwaInstallProvider>
          </PwaProvider>
          <AnalyticsTracker />
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
