import { NextResponse } from "next/server";
import {
  assertLocalRequest,
  COOKIE_NAME,
  deleteAccountPermanently,
  requireLocalSession,
} from "../../../lib/backend/local-session";

export async function DELETE(request: Request) {
  try {
    assertLocalRequest(request);
  } catch {
    return NextResponse.json({ error: "Local backend unavailable." }, { status: 403 });
  }

  let session;
  try {
    session = await requireLocalSession(request);
  } catch {
    return NextResponse.json({ error: "Unauthorized. Please sign in first." }, { status: 401 });
  }

  try {
    await deleteAccountPermanently(session.uid);
    const response = NextResponse.json({ ok: true });
    response.cookies.delete(COOKIE_NAME);
    return response;
  } catch (error) {
    console.error("Account deletion failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete account." },
      { status: 500 }
    );
  }
}
