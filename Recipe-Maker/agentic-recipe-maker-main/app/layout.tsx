import "./globals.css";
import { AuthProvider } from "./context/AuthContext";
import { DeleteRecipeProvider } from "./context/DeleteRecipeContext";
import { PointsProvider } from "./context/PointsContext";
import { PlanDebugProvider } from "./context/PlanDebugContext";
import { PlanDebugToggle } from "./components/PlanDebugToggle";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: "no",
};

export const metadata = {
  title: "ChefMate | Your AI Indian Recipe Companion—Authentic Recipes, Grandma Vibes",
  description:
    "The perfect AI Indian recipe companion. Actually accurate recipes, sounds and acts like your grandma, gives real advice—not generic bot nonsense. Create, save, and cook with confidence.",
  keywords: ["Indian recipes", "AI recipe companion", "grandma recipes", "ChefMate", "authentic Indian cooking", "AI cooking assistant"],
  icons: {
    icon: [
      {
        rel: "icon",
        type: "image/png",
        sizes: "96x96",
        url: "/favicon-96x96.png",
      },
      { rel: "icon", type: "image/svg+xml", url: "/favicon.svg" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
  openGraph: {
    title: "ChefMate | Your AI Indian Recipe Companion—Authentic Recipes, Grandma Vibes",
    description:
      "The perfect AI Indian recipe companion. Actually accurate recipes, sounds and acts like your grandma, gives real advice—not generic bot nonsense.",
    url: "https://www.babaselo.com",
    type: "website",
    siteName: "ChefMate",
    images: [
      {
        url: "https://www.babaselo.com/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "ChefMate - Your AI Indian recipe companion with accurate recipes and grandma vibes",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ChefMate | Your AI Indian Recipe Companion—Authentic Recipes, Grandma Vibes",
    description:
      "The perfect AI Indian recipe companion. Actually accurate recipes, sounds and acts like your grandma, gives real advice—not generic bot nonsense.",
    images: ["https://www.babaselo.com/twitter-image.jpg"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <PlanDebugProvider>
          <AuthProvider>
            <DeleteRecipeProvider>
              <PointsProvider>
                {children}
                <PlanDebugToggle />
              </PointsProvider>
            </DeleteRecipeProvider>
          </AuthProvider>
        </PlanDebugProvider>
      </body>
    </html>
  );
}