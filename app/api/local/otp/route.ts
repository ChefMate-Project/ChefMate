import { NextResponse } from "next/server";
import { assertLocalRequest, requestSignupOtp } from "../../../lib/backend/local-session";

export async function POST(request: Request) {
  try {
    assertLocalRequest(request);
  } catch {
    return NextResponse.json({ error: "Local OTP service unavailable. Start with npm run dev." }, { status: 403 });
  }

  let body: {
    username?: string;
    name?: string;
    email?: string;
    mobile?: string;
    channel?: "gmail" | "mobile";
  } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid OTP request payload." }, { status: 400 });
  }

  try {
    const result = await requestSignupOtp({
      username: body.username || "",
      name: body.name || "",
      email: body.email,
      mobile: body.mobile,
      channel: body.channel === "mobile" ? "mobile" : "gmail",
    });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not send verification OTP.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
