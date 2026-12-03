import { Metadata } from "next";

export const metadata: Metadata = {
  alternates: {
    canonical: "https://chefmate.app/privacy",
  },
};

export default function PrivacyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
