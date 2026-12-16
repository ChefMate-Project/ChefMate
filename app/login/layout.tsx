import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In or Create Account | ChefMate",
  description:
    "Sign in to ChefMate with your username and password, or create a new account verified by Mobile No. or Gmail OTP.",
  alternates: {
    canonical: "https://chefmate.app/login",
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
