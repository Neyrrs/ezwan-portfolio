import type { Metadata, Viewport } from "next";
import { Anybody, Plus_Jakarta_Sans } from "next/font/google";
import { person, ui, type Lang } from "@/lib/content";

const display = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--display", display: "swap" });
const text = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--text", display: "swap" });

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://portofolio-ms8x.vercel.app";

export const viewport: Viewport = { themeColor: "#2a1210" };

export function metadata(lang: Lang): Metadata {
  const path = lang === "en" ? "/" : "/id";
  return {
    metadataBase: new URL(site),
    title: ui.title[lang],
    description: ui.description[lang],
    alternates: { canonical: path, languages: { en: "/", id: "/id" } },
    openGraph: { type: "profile", title: ui.title[lang], description: ui.description[lang], url: path, images: [{ url: "/og.jpg", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" },
  };
}

export function Document({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const ld = {
    "@context": "https://schema.org", "@type": "Person", name: person.name, jobTitle: "System Engineer",
    worksFor: { "@type": "Organization", name: "PT Virtus Technology Indonesia" },
    email: person.email, url: site, sameAs: [person.github, person.linkedin, person.instagram],
  };
  return (
    <html lang={lang} className={`${display.variable} ${text.variable}`} suppressHydrationWarning>
      <head>
        <link rel="preload" as="image" href="/field/bass.webp" />
        {/* Marks the page as scripted before first paint, so nothing is hidden when scripts are off. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
