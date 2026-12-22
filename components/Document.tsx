import type { Metadata, Viewport } from "next";
import { Anybody, Plus_Jakarta_Sans } from "next/font/google";
import { person, site, ui, type Lang } from "@/lib/content";

const display = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--display", display: "swap" });
const text = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--text", display: "swap" });

const pathOf = (lang: Lang) => (lang === "en" ? "/" : "/id");

export const viewport: Viewport = { themeColor: "#2a1210" };

export function metadata(lang: Lang): Metadata {
  const path = pathOf(lang);
  const title = ui.title[lang];
  const description = ui.description[lang];
  return {
    metadataBase: new URL(site),
    title,
    description,
    authors: [{ name: person.name, url: site }],
    creator: person.name,
    alternates: { canonical: path, languages: { en: "/", id: "/id", "x-default": "/" } },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
    openGraph: {
      type: "profile", siteName: person.name, title, description, url: path, username: person.handle,
      locale: lang === "en" ? "en_US" : "id_ID", alternateLocale: lang === "en" ? "id_ID" : "en_US",
      images: [{ url: "/og.jpg", width: 1200, height: 630, alt: ui.photoAlt[lang] }],
    },
    twitter: { card: "summary_large_image" },
  };
}

/** Tells search engines that this site is about one person, and which profiles elsewhere are the same person. */
function structuredData(lang: Lang) {
  const home = `${site}/`;
  const page = lang === "en" ? home : `${site}/id`;
  const photo = `${site}${person.photo}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${home}#website`, url: home, name: person.name, alternateName: [person.short, `Portofolio ${person.name}`], inLanguage: ["en", "id"], publisher: { "@id": `${home}#person` } },
      {
        "@type": "ProfilePage", "@id": `${page}#page`, url: page, name: ui.title[lang], description: ui.description[lang], inLanguage: lang,
        isPartOf: { "@id": `${home}#website` }, mainEntity: { "@id": `${home}#person` },
        primaryImageOfPage: { "@type": "ImageObject", url: photo, width: 1100, height: 1100 },
      },
      {
        "@type": "Person", "@id": `${home}#person`, name: person.name, alternateName: [person.short, person.handle], url: home, image: photo,
        description: ui.description[lang], jobTitle: "System Engineer", email: `mailto:${person.email}`,
        worksFor: { "@type": "Organization", name: "PT Virtus Technology Indonesia" },
        alumniOf: { "@type": "HighSchool", name: "SMKN 1 Cibinong" },
        knowsAbout: ["Red Hat Enterprise Linux", "Ansible", "Redis", "Next.js", "Frontend development"],
        sameAs: [person.linkedin, person.github, person.instagram],
      },
    ],
  };
}

export function Document({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    <html lang={lang} className={`${display.variable} ${text.variable}`} suppressHydrationWarning>
      <head>
        <link rel="preload" as="image" href="/field/bass.webp" />
        {/* Marks the page as scripted before first paint, so nothing is hidden when scripts are off. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(lang)).replace(/</g, "\\u003c") }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
