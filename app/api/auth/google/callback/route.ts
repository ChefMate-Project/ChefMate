import { NextResponse } from "next/server";
import {
  assertLocalRequest,
  COOKIE_NAME,
  issueLocalToken,
  upsertGoogleUser,
} from "../../../../lib/backend/local-session";

export const dynamic = "force-dynamic";

function publicOrigin(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host") || url.host;
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || url.protocol.replace(/:$/, "");
  return `${proto}://${host}`;
}

export async function GET(request: Request) {
  const origin = publicOrigin(request);
  const fail = (msg: string) =>
    NextResponse.redirect(`${origin}/login?google_error=${encodeURIComponent(msg)}`);

  try {
    assertLocalRequest(request, { allowCrossSiteGet: true });
  } catch (err) {
    const reason = err instanceof Error ? err.message : "Google Sign-In request origin rejected.";
    return fail(reason);
  }

  const reqUrl = new URL(request.url);
  const oauthError = reqUrl.searchParams.get("error");
  if (oauthError) {
    return fail(`Google Sign-In cancelled (${oauthError}).`);
  }

  const code = reqUrl.searchParams.get("code");
  const state = reqUrl.searchParams.get("state");
  const cookieHeader = request.headers.get("cookie") || "";
  const storedState = cookieHeader
    .split("; ")
    .find((c) => c.startsWith("chefmate-oauth-state="))
    ?.slice("chefmate-oauth-state=".length);

  if (!code || !state || !storedState || state !== storedState) {
    return fail("Invalid Google OAuth state. Please try again.");
  }

  const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
  if (!clientId || !clientSecret) {
    return fail("Google OAuth credentials are missing in .env.local.");
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }).toString(),
      signal: AbortSignal.timeout(15000),
    });

    if (!tokenRes.ok) {
      const errJson = (await tokenRes.json().catch(() => ({}))) as {
        error?: string;
        error_description?: string;
      };
      const detail = errJson.error_description || errJson.error || "Failed to verify Google login code.";
      return fail(detail);
    }
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return fail("Google did not return an access token.");
    }

    const userInfoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      signal: AbortSignal.timeout(15000),
    });
    if (!userInfoRes.ok) {
      return fail("Could not load your Google profile.");
    }

    const profile = (await userInfoRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
    };
    if (!profile.sub || !profile.email) {
      return fail("Google account did not provide an email address.");
    }

    const user = await upsertGoogleUser(
      {
        googleSub: profile.sub,
        email: profile.email,
        name: profile.name || profile.email.split("@")[0],
        picture: profile.picture || null,
      },
      { userAgent: request.headers.get("user-agent") || undefined }
    );

    const sessionToken = await issueLocalToken(user, 86400 * 1000);
    const response = NextResponse.redirect(`${origin}/login?google=success`);
    response.cookies.delete("chefmate-oauth-state");
    response.cookies.set(COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: origin.startsWith("https://"),
      path: "/",
    });
    return response;
  } catch (error) {
    console.error("Google OAuth callback error:", error);
    return fail("Google Sign-In failed. Please try again.");
  }
}
