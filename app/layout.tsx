import "./globals.css";
import { AuthProvider } from "./context/AuthContext";
import { DeleteRecipeProvider } from "./context/DeleteRecipeContext";
import { PointsProvider } from "./context/PointsContext";
import { PlanDebugProvider } from "./context/PlanDebugContext";
import { CartProvider } from "./context/CartContext";
import { PlanDebugToggle } from "./components/PlanDebugToggle";
import { GroceryCartDrawer } from "./components/GroceryCartDrawer";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: "no",
};

export const metadata = {
  title: "ChefMate | Smart AI Kitchen Assistant & Nutrition Tracker",
  description:
    "Your AI Indian recipe companion. Ingredient-based recipe generation, automatic serving-size scaling, interactive cooking mode, and daily macro tracking.",
  keywords: ["ChefMate", "Indian recipes", "AI recipe companion", "serving scaling", "macro tracker", "AI cooking assistant"],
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
    title: "ChefMate | Your AI Indian Recipe Companion—Authentic Recipes & Macro Tracking",
    description:
      "The perfect AI Indian recipe companion. Ingredient-based recipes, serving-size scaling, and daily nutrition tracking.",
    url: "https://chefmate.app",
    type: "website",
    siteName: "ChefMate",
    images: [
      {
        url: "https://chefmate.app/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "ChefMate - Smart AI Kitchen Assistant",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ChefMate | Your AI Indian Recipe Companion—Authentic Recipes & Macro Tracking",
    description:
      "The perfect AI Indian recipe companion. Ingredient-based recipes, serving-size scaling, and daily nutrition tracking.",
    images: ["https://chefmate.app/twitter-image.jpg"],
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
                <CartProvider>
                  {children}
                  <GroceryCartDrawer />
                  <PlanDebugToggle />
                </CartProvider>
              </PointsProvider>
            </DeleteRecipeProvider>
          </AuthProvider>
        </PlanDebugProvider>
      </body>
    </html>
  );
}