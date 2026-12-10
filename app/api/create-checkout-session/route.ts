import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Stripe checkout is not configured for local ChefMate." },
    { status: 503 }
  );
}
