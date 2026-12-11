import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import { THEME_INIT } from "@/lib/theme";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Matcha Home",
    template: "%s | Matcha Home",
  },
  description: "Thoughtful rituals, curated essentials, and calm everyday living at Matcha Home.",
  openGraph: {
    title: "Matcha Home",
    description: "Thoughtful rituals, curated essentials, and calm everyday living at Matcha Home.",
    type: "website",
    siteName: "Matcha Home",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Matcha Home",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Matcha Home",
    description: "Thoughtful rituals, curated essentials, and calm everyday living at Matcha Home.",
    images: ["/og-image.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1510" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${fraunces.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body className="min-h-dvh antialiased selection:bg-brand-soft selection:text-brand-strong">
        {children}
      </body>
    </html>
  );
}