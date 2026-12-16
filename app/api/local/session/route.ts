import { NextResponse } from "next/server";
import {
  assertLocalRequest,
  authenticateWithUsername,
  COOKIE_NAME,
  issueLocalToken,
  LOCAL_USER,
  recordDeveloperLogin,
  registerAccountWithOtp,
  requestToken,
  verifyLocalToken,
} from "../../../lib/backend/local-session";

export async function GET(request: Request) {
  try {
    assertLocalRequest(request);
    const token = requestToken(request);
    if (!token) return NextResponse.json({ user: null });
    const verified = await verifyLocalToken(token);
    const user = {
      uid: verified.uid,
      username: verified.username ?? null,
      displayName: verified.displayName,
      email: verified.email,
      mobile: verified.mobile ?? null,
      photoURL: verified.photoURL,
    };
    return NextResponse.json({ user, token }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ user: null });
  }
}

export async function POST(request: Request) {
  try {
    assertLocalRequest(request);
  } catch (err) {
    const reason = err instanceof Error ? err.message : "Sign-in request rejected.";
    return NextResponse.json({ error: reason }, { status: 403 });
  }

  let body: {
    mode?: string;
    username?: string;
    name?: string;
    email?: string;
    mobile?: string;
    password?: string;
    channel?: "gmail" | "mobile";
    otp?: string;
    rememberMe?: boolean;
  } = {};
  try {
    const raw = await request.text();
    if (raw.trim()) {
      body = JSON.parse(raw);
    }
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  try {
    const mode = body.mode || "developer";
    const meta = { userAgent: request.headers.get("user-agent") || undefined };
    let user: {
      uid: string;
      username?: string | null;
      displayName: string;
      email: string;
      mobile?: string | null;
      photoURL: string | null;
    } = LOCAL_USER;
    let ttlSeconds = 7 * 86400;

    if (mode === "login") {
      user = await authenticateWithUsername(
        {
          username: body.username || "",
          password: body.password || "",
        },
        meta
      );
      ttlSeconds = body.rememberMe ? 30 * 86400 : 7 * 86400;
    } else if (mode === "signup") {
      user = await registerAccountWithOtp(
        {
          username: body.username || "",
          name: body.name || "",
          email: body.email || "",
          mobile: body.mobile || "",
          password: body.password || "",
          channel: body.channel === "mobile" ? "mobile" : "gmail",
          otp: body.otp || "",
        },
        meta
      );
      ttlSeconds = body.rememberMe ? 30 * 86400 : 7 * 86400;
    } else if (mode === "developer") {
      await recordDeveloperLogin(meta);
    } else {
      return NextResponse.json({ error: "Unsupported authentication mode." }, { status: 400 });
    }

    const token = await issueLocalToken(user, ttlSeconds * 1000);
    const response = NextResponse.json({ user, token });
    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Authentication failed.";
    const isUnauthorized =
      message === "Invalid username or password." ||
      message.includes("Incorrect OTP") ||
      message.includes("expired") ||
      message.includes("Too many");
    return NextResponse.json({ error: message }, { status: isUnauthorized ? 401 : 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    assertLocalRequest(request);
  } catch {
    return NextResponse.json({ error: "Unavailable" }, { status: 403 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(COOKIE_NAME);
  return response;
}
