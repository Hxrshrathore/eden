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
  metadataBase: new URL("https://eden.app"),
  title: "EDEN — Education Debt & Expense Navigator | Smart Loan Advisor",
  description:
    "Plan, track, and optimize your Indian education loan. Analyze simple interest, capitalized simple interest, EWS CSIS subsidies, Section 80E tax deductions, and visual DTI health scores.",
  applicationName: "EDEN",
  keywords: [
    "education loan calculator India",
    "student loan emi calculator",
    "IBA education loan rules",
    "Section 80E tax deduction calculator",
    "CSIS government subsidy eligibility",
    "debt to income ratio health advisor",
    "sbi education loan emi calculator",
    "hdfc credila loan planner",
    "eden app",
    "eden loan calculator"
  ],
  authors: [{ name: "EDEN Team", url: "https://eden.app" }],
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "EDEN",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/favicon.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.png",
    apple: [{ url: "/icons/icon-180.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "EDEN — Navigate Your Education Debt Intelligently",
    description:
      "Avoid student debt traps. Optimize your EMI using India's most advanced Education Debt & Expense Navigator with smart visual analytics and exportable advisor reports.",
    type: "website",
    siteName: "EDEN",
    url: "https://eden.app",
    images: [
      {
        url: "/eden_og_card.png",
        width: 1200,
        height: 630,
        alt: "EDEN App — Intelligent Education Debt & Expense Navigator Preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EDEN — Navigate Your Education Debt Intelligently",
    description:
      "Avoid student debt traps. India's first intelligent PWA Education Loan EMI advisor with EWS CSIS & Sec 80E deduction analytics.",
    images: ["/eden_og_card.png"],
    creator: "@eden_app",
  },
  category: "finance",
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

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "EDEN — Education Debt & Expense Navigator",
  "description": "An intelligent, highly visual mobile-first education loan EMI planner built for Indian students. Calculates simple interest, capitalized interest during moratoriums, EWS CSIS subsidies, Section 80E tax deductions, and assesses visual Debt-to-Income (DTI) health.",
  "applicationCategory": "FinanceApplication",
  "operatingSystem": "All",
  "browserRequirements": "Requires JavaScript. Requires HTML5.",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "INR"
  },
  "featureList": [
    "Guided 3-Tab Parameter Settings",
    "Instant Semester Expenses Deep Copy (Clone to All)",
    "Debt-to-Income (DTI) Risk Health Advisor",
    "IBA Margin Money Tri-State Toggle",
    "EWS CSIS Interest Subsidy Savings Calculator",
    "Section 80E Co-applicant Tax Deduction Calculator",
    "Apple-Style Premium Amortization Schedule PDF Export"
  ]
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
