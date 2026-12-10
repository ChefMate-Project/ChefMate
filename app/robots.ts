import type { MetadataRoute } from "next";

const SITE_URL = "https://chefmate.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/settings/", "/_next/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
