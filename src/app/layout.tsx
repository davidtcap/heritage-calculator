import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/layout/ThemeProvider"
import { PwaRegister } from "@/components/pwa-register"

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  metadataBase: new URL("https://heritage-calculator.vercel.app"),
  title: {
    default: "Heritage Calculator",
    template: "%s | Heritage Calculator",
  },
  description:
    "Intergenerational gift tax strategy planner. Model federal gift tax limits, estate tax implications, capital gains basis trade-offs, and market uncertainty with Monte Carlo simulation.",
  keywords: [
    "gift tax calculator",
    "estate tax planning",
    "annual exclusion",
    "lifetime exemption",
    "step-up basis",
    "carryover basis",
    "generation-skipping transfer tax",
    "Monte Carlo simulation",
    "wealth transfer",
  ],
  openGraph: {
    type: "website",
    siteName: "Heritage Calculator",
    title: "Heritage Calculator",
    description:
      "Model the trade-offs between keeping wealth in the market versus gifting it during your lifetime, with Monte Carlo simulation.",
  },
  twitter: {
    card: "summary",
    title: "Heritage Calculator",
    description:
      "Intergenerational gift tax strategy planner with Monte Carlo simulation.",
  },
  robots: { index: true, follow: true },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icon.svg" }],
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0a09" },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('heritage-calculator-theme');
                  var isDark = false;
                  if (theme === 'dark') {
                    isDark = true;
                  } else if (theme === 'light') {
                    isDark = false;
                  } else {
                    isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  }
                  if (isDark) {
                    document.documentElement.classList.add('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>{children}</ThemeProvider>
        <PwaRegister />
      </body>
    </html>
  )
}
