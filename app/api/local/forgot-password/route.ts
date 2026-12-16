import { NextResponse } from "next/server";
import {
  assertLocalRequest,
  requestPasswordResetOtp,
  resetPasswordWithOtp,
} from "../../../lib/backend/local-session";

export async function POST(request: Request) {
  try {
    assertLocalRequest(request);
  } catch {
    return NextResponse.json({ error: "Local auth service unavailable." }, { status: 403 });
  }

  let body: {
    action?: "request" | "reset";
    identifier?: string;
    channel?: "gmail" | "mobile";
    otp?: string;
    newPassword?: string;
  } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  try {
    const channel = body.channel === "mobile" ? "mobile" : "gmail";
    if (body.action === "reset") {
      const result = await resetPasswordWithOtp(
        {
          identifier: body.identifier || "",
          channel,
          otp: body.otp || "",
          newPassword: body.newPassword || "",
        },
        { userAgent: request.headers.get("user-agent") || undefined }
      );
      return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
    }

    const result = await requestPasswordResetOtp({
      identifier: body.identifier || "",
      channel,
    });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Password reset failed.";
    const isOtpAuthError =
      message.includes("Incorrect OTP") || message.includes("expired") || message.includes("Too many");
    return NextResponse.json({ error: message }, { status: isOtpAuthError ? 401 : 400 });
  }
}
