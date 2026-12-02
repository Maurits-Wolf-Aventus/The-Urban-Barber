import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";

import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { RevealObserver } from "@/components/RevealObserver";
import { business } from "@/config/site";
import { siteUrl } from "@/lib/site-url";

import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["SOFT", "opsz"],
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

const description =
  "Barbershop aan de Brink in Deventer. Knippen, baard, en online een afspraak aanvragen. Dinsdag t/m zaterdag van 9 tot 5.";

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: {
    default: `${business.name} | Brink, Deventer`,
    template: `%s | ${business.name}`,
  },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "nl_NL",
    siteName: business.name,
    title: `${business.name} | Barbier in Deventer`,
    description,
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0b0705",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="nl" className={`${fraunces.variable} ${dmSans.variable}`} data-scroll-behavior="smooth">
      <body>
        <a href="#inhoud" className="skip-link">
          Naar de inhoud
        </a>
        <Header />
        <main id="inhoud">{children}</main>
        <Footer />
        <RevealObserver />
      </body>
    </html>
  );
}
