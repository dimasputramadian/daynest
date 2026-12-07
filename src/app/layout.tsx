import type { Metadata } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { AnalyticsTracker } from "@/features/analytics/AnalyticsTracker";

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
  title: {
    default: "Daynest",
    template: "%s | Daynest",
  },
  description: "Ruang tenang untuk merencanakan hari, menjaga fokus, dan berhenti tanpa rasa bersalah.",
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
          {children}
          <AnalyticsTracker />
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
