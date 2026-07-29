import { Coming_Soon, Nunito } from "next/font/google";
import Script from "next/script";
import SiteFooter from "@/app/components/SiteFooter";
import SiteHeader from "@/app/components/SiteHeader";
import "./globals.css";

const headingFont = Coming_Soon({
  subsets: ["latin"],
  variable: "--font-heading",
  weight: ["400"]
});

const bodyFont = Nunito({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "600", "700"]
});

export const metadata = {
  title: "ILoveThunderStorms",
  description: "A multi-surface demo site for storm stories, stats dashboards, ecommerce, and outreach."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${headingFont.variable} ${bodyFont.variable}`}>
      <head>
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-3PGMXDRT12" strategy="afterInteractive" />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-3PGMXDRT12');
          `}
        </Script>
      </head>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main-content" className="site-main">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
