import type { MetadataRoute } from "next";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://portofolio-ms8x.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = { en: `${site}/`, id: `${site}/id` };
  return [{ url: `${site}/`, alternates: { languages } }, { url: `${site}/id`, alternates: { languages } }];
}
