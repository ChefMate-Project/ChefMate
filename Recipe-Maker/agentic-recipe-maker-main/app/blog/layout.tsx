import { Metadata } from "next";

const SITE_URL = "https://chefmate.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "ChefMate AI Recipe Generator Blog",
  description: "Recipes, tips, and AI cooking insights from ChefMate. Compare AI recipe tools, get cooking tips, and discover the best AI recipe generator for your kitchen.",
  alternates: {
    canonical: `${SITE_URL}/blog`,
  },
  openGraph: {
    title: "ChefMate AI Recipe Generator Blog",
    description: "Recipes, tips, and AI cooking insights from ChefMate.",
    url: `${SITE_URL}/blog`,
    siteName: "ChefMate",
    type: "website",
    images: [{ url: `${SITE_URL}/og-image.jpg`, width: 1200, height: 630, alt: "ChefMate AI Recipe Generator Blog" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ChefMate AI Recipe Generator Blog",
    description: "Recipes, tips, and AI cooking insights from ChefMate.",
    images: [`${SITE_URL}/og-image.jpg`],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return children;
}
