import { NextResponse } from "next/server";
import { serverDb, serverAuth } from "../../../lib/backend/admin";

export async function POST(req: Request) {
  try {
    const meal = await req.json();
    if (!meal || !meal.title) {
      return NextResponse.json({ error: "Invalid meal data" }, { status: 400 });
    }

    let userId = "anonymous";
    try {
      const authHeader = req.headers.get("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        const token = authHeader.split("Bearer ")[1];
        const decoded = await serverAuth.verifyToken(token);
        userId = decoded.uid;
      }
    } catch {
      // anonymous user
    }

    if (userId !== "anonymous") {
      const docId = meal.id || `${userId}-${Date.now()}`;
      await serverDb
        .collection("users")
        .doc(userId)
        .collection("nutritionLogs")
        .doc(docId)
        .set({
          ...meal,
          userId,
          savedAt: serverDb.transforms.serverTimestamp(),
        });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Tracker log API error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to log meal" },
      { status: 500 }
    );
  }
}

