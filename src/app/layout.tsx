import type { Metadata, Viewport } from "next";
import { Instrument_Sans, JetBrains_Mono, Newsreader } from "next/font/google";
import "./globals.css";
import { headers } from "next/headers";
import ClientProviders from "@/components/providers/ClientProviders";
import { validateEnv } from "@/lib/env-config";
import { getBaseUrl } from "@/lib/siteUrl";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  display: "swap",
});

// Validate environment variables on server startup
validateEnv();

export const metadata: Metadata = {
  metadataBase: getBaseUrl() ? new URL(getBaseUrl()) : undefined,
  title: { default: "HealthNex | Health alerts and reports for your community", template: "%s | HealthNex" },
  description: "Report health problems in your community, get alerts for your area and learn how to stay safe.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "HealthNex",
  },
  openGraph: {
    title: "HealthNex",
    description: "Report health problems in your community, get alerts for your area and learn how to stay safe.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0E7490",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: any;
}>) {
  // Reading the request headers makes every page render per request, which is what lets Next stamp the CSP nonce on its scripts.
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Sets the theme before first paint so there is no wrong-theme flash. */}
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('theme');if(t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}" }}
        />
        <link rel="icon" href="/favicon.ico" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
      </head>
      <body className={`${instrumentSans.variable} ${jetBrainsMono.variable} ${newsreader.variable} font-sans antialiased`}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-lg focus:ring-2 focus:ring-ring"
        >
          Skip to content
        </a>
        <ClientProviders>
          {children}
        </ClientProviders>
      </body>
    </html>
  );
}