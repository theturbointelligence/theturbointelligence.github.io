import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SiteFooter } from "@/components/SiteFooter";
import { Consent } from "@/components/Consent";
import { OrgJsonLd } from "@/components/OrgJsonLd";
import { SiteHeader } from "@/components/SiteHeader";
import { services } from "@/lib/services";
import { site } from "@/lib/site";
import "./globals.css";

// Inter, self-hosted: no font is fetched from Google when a page loads (WSD8).
const inter = localFont({
  src: "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  display: "swap",
  weight: "100 900",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.platform} - ${site.company}`, template: `%s - ${site.platform} - ${site.company}` },
  description: `${site.company}: ${site.platform}, ${site.platformLine}, in collaboration with ${site.partner}.`,
  applicationName: site.company,
};

export const viewport: Viewport = { themeColor: "#0b1f3a", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-paper antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-paper focus:px-3 focus:py-2">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
        <OrgJsonLd />
        {services.ga4 && <Consent id={services.ga4} />}
      </body>
    </html>
  );
}
