import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { assertLocalRequest } from "../../../lib/backend/local-session";

export const dynamic = "force-dynamic";

function publicOrigin(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host") || url.host;
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || url.protocol.replace(/:$/, "");
  return `${proto}://${host}`;
}

export async function GET(request: Request) {
  const origin = publicOrigin(request);
  try {
    assertLocalRequest(request, { allowCrossSiteGet: true });
  } catch (err) {
    const reason = err instanceof Error ? err.message : "Google Sign-In request origin rejected.";
    return NextResponse.redirect(`${origin}/login?google_error=${encodeURIComponent(reason)}`);
  }

  const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      `${origin}/login?google_error=${encodeURIComponent("Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local and restart npm run dev.")}`
    );
  }

  const state = randomBytes(16).toString("hex");
  const redirectUri = `${origin}/api/auth/google/callback`;
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("prompt", "select_account");

  const response = NextResponse.redirect(authUrl.toString());
  response.cookies.set("chefmate-oauth-state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https://"),
    path: "/",
    maxAge: 600,
  });
  return response;
}
