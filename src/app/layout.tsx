import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "EDEN — Education Debt & Expense Navigator",
  description:
    "Navigate your education debt intelligently. Indian Education Loan EMI Calculator with IBA margin money, Section 80E tax deductions, CSIS EWS subsidy, and Debt Health advisor.",
  applicationName: "EDEN",
  keywords: [
    "education loan calculator",
    "India EMI calculator",
    "IBA education loan",
    "Section 80E tax",
    "CSIS subsidy",
    "student loan India",
    "education debt advisor",
  ],
  authors: [{ name: "EDEN" }],
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "EDEN",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-180.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "EDEN — Education Debt & Expense Navigator",
    description:
      "Navigate your education debt intelligently. Advanced Indian Education Loan advisor.",
    type: "website",
    siteName: "EDEN",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
    { media: "(prefers-color-scheme: light)", color: "#000000" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
