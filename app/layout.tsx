import type { Metadata } from "next";
import Script from "next/script";
import { Toaster } from "@/components/ui/toaster";
import { PwaWelcome } from "@/components/layout/pwa-welcome";
import { Providers } from "@/components/providers";
import { ThemeProvider } from "@/components/theme-provider";
import { darkThemeIds, themeIds, themeStorageKey } from "@/lib/themes";
import { seoKeywords, organizationJsonLd, websiteJsonLd } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-url";
import "./globals.css";

// DirectAdmin's Nginx Unit Node adapter does not reliably serve Next.js
// prerender-cache responses. Render pages at request time for this deployment.
export const dynamic = "force-dynamic";

const siteUrl = getSiteUrl();
const themeInitScript = `
(() => {
  try {
    const themeIds = ${JSON.stringify(themeIds)};
    const darkThemeIds = ${JSON.stringify(darkThemeIds)};
    const storedTheme = window.localStorage.getItem(${JSON.stringify(themeStorageKey)});
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const themeId = themeIds.includes(storedTheme) ? storedTheme : systemTheme;
    const root = document.documentElement;
    const isDark = darkThemeIds.includes(themeId);
    root.dataset.theme = themeId;
    root.classList.toggle("dark", isDark);
    root.style.colorScheme = isDark ? "dark" : "light";
  } catch {
  }
})();
`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "MR Creativist",
  title: {
    default: "MR Creativist | Best AI E-Learning, Marketplace, Jobs & Business Platform",
    template: "%s | MR Creativist"
  },
  description:
    "MR Creativist is an AI-powered e-learning, marketplace, jobs, business directory, freelance, consulting, multimedia, and digital selling platform for Rwanda, Africa, Canada, and global creators.",
  keywords: seoKeywords,
  authors: [{ name: "MR Creativist", url: siteUrl }],
  creator: "MR Creativist",
  publisher: "MR Creativist",
  category: "education, marketplace, business, AI, jobs, multimedia",
  alternates: {
    canonical: "/",
    languages: {
      en: "/",
      rw: "/",
      fr: "/"
    }
  },
  icons: {
    icon: [
      {
        url: "/icons/favicon-96.png",
        type: "image/png",
        sizes: "96x96"
      },
      { url: "/icons/icon.png", type: "image/png", sizes: "880x880" }
    ],
    shortcut: "/icons/favicon-96.png",
    apple: [{ url: "/icons/icon.png", sizes: "880x880", type: "image/png" }]
  },
  manifest: "/manifest.webmanifest",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1
    }
  },
  openGraph: {
    title: "MR Creativist | AI-Powered Learning, Marketplace, Jobs & Business Growth",
    description: "Learn, sell, hire, consult, publish businesses, find freelancers, and create with AI tools from Rwanda, Africa, Canada, and beyond.",
    url: siteUrl,
    siteName: "MR Creativist",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/icons/icon.png",
        width: 512,
        height: 512,
        alt: "MR Creativist logo"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "MR Creativist | AI E-Learning, Marketplace, Jobs & Business Platform",
    description: "Courses, marketplace, jobs, businesses, freelancers, consulting, multimedia, and AI tools for Rwanda, Africa, Canada, and global creators.",
    images: ["/icons/icon.png"]
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const structuredData = [organizationJsonLd(), websiteJsonLd()];

  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <Script id="theme-initializer" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <ThemeProvider>
          <Providers>{children}<PwaWelcome /></Providers>
          <Toaster />
        </ThemeProvider>
        <Script
          id="platform-structured-data"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </body>
    </html>
  );
}
