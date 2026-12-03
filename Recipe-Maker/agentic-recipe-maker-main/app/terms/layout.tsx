import { Metadata } from "next";

export const metadata: Metadata = {
  alternates: {
    canonical: "https://chefmate.app/terms",
  },
};

export default function TermsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
