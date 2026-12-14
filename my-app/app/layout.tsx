import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { WhatsAppFloat } from "@/components/whatsapp-float";
import { ChatWidget } from "@/components/chat/chat-widget";
import { site } from "@/lib/hostels";
import { jsonLdScript, organizationJsonLd, SITE_URL, websiteJsonLd } from "@/lib/seo";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const serif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Gurukripa Hostel — Girls' & Boys' Residences in Kota",
    template: "%s · Gurukripa Hostel, Kota",
  },
  description:
    "Eight Gurukripa residences across Kota for JEE & NEET students. Single, two-seater and three-seater rooms, an in-house mess, study halls and a rooftop garden — a second home for students.",
  keywords: [
    "Gurukripa Hostel Kota",
    "Gurukripa Residency Kota",
    "girls hostel in Kota",
    "boys hostel in Kota",
    "student hostel Jawahar Nagar Kota",
    "girls hostel Parijat Colony Kota",
    "hostel near Allen Kota",
    "PG in Kota Rajasthan",
  ],
  // Gurukripa logo replaces the default Next.js favicon.
  // Small tab sizes use the "GR" monogram so it stays legible at 16px.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon-mark.png", type: "image/png", sizes: "256x256" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: { url: "/apple-icon.png", sizes: "180x180" },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "Gurukripa Hostel, Kota",
    title: "Gurukripa Hostel — Girls' & Boys' Residences in Kota",
    description:
      "Eight Gurukripa residences across Kota. Single, two-seater and three-seater rooms, an in-house mess, study halls and a rooftop garden.",
    images: [{ url: "/photos/h7/05.jpg", alt: "Rooftop garden at Gurukripa Girls' Residency — Garden House, Kota" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Gurukripa Hostel — Girls' & Boys' Residences in Kota",
    description:
      "Eight Gurukripa residences across Kota. Single, two-seater and three-seater rooms, an in-house mess, study halls and a rooftop garden.",
    images: ["/photos/h7/05.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  ...(process.env.GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }
    : {}),
};

export const viewport: Viewport = { themeColor: "#f5f1ea" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${serif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdScript(organizationJsonLd()) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdScript(websiteJsonLd()) }}
        />
        <Nav />
        <main className="flex-1">{children}</main>
        <Footer />
        <WhatsAppFloat />
        <ChatWidget whatsapp={site.whatsapp} />
      </body>
    </html>
  );
}
