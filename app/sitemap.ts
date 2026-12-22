import type { MetadataRoute } from "next";
import { person, site } from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = { en: `${site}/`, id: `${site}/id`, "x-default": `${site}/` };
  const images = [`${site}${person.photo}`, `${site}/og.jpg`];
  return [`${site}/`, `${site}/id`].map((url) => ({ url, alternates: { languages }, images }));
}
