import { NextResponse } from "next/server";
import { serverAuth, serverDb } from "../../../lib/backend/admin";
import { assertLocalRequest, requestToken } from "../../../lib/backend/local-session";

export const dynamic = "force-dynamic";

function toIsoTimestamp(value: any): string | null {
  if (!value) return null;
  if (typeof value?.toDate === "function") return value.toDate().toISOString();
  if (typeof value === "number" && Number.isFinite(value)) return new Date(value).toISOString();
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : new Date(parsed).toISOString();
  }
  return null;
}

export async function GET(request: Request) {
  let uid: string;
  try {
    assertLocalRequest(request);
    const token = requestToken(request);
    if (!token) return NextResponse.json({ error: "Sign in to continue" }, { status: 401 });
    uid = (await serverAuth.verifyToken(token)).uid;
  } catch {
    return NextResponse.json({ error: "Invalid session" }, { status: 401 });
  }

  try {
    const adminDoc = await serverDb.collection("admins").doc(uid).get();
    if (!adminDoc.exists || adminDoc.data()?.active !== true) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const [usersSnapshot, logsSnapshot] = await Promise.all([
      serverDb.collection("users").get(),
      serverDb.collection("loginLogs").get(),
    ]);

    const users = usersSnapshot.docs
      .map((docSnap: any) => {
        const data = docSnap.data() || {};
        return {
          uid: docSnap.id,
          displayName: data.displayName || data.username || "Chef",
          username: data.username || null,
          email: data.email || "",
          mobile: data.mobile || null,
          plan: data.plan || "free",
          authMethod: data.authMethod || "local",
          loginCount: typeof data.loginCount === "number" ? data.loginCount : 0,
          createdAt: toIsoTimestamp(data.createdAt),
          lastLoginAt: toIsoTimestamp(data.lastLoginAt),
        };
      })
      .sort((a: any, b: any) => {
        const aTime = Date.parse(a.lastLoginAt || a.createdAt || "") || 0;
        const bTime = Date.parse(b.lastLoginAt || b.createdAt || "") || 0;
        return bTime - aTime;
      });

    const loginLogs = logsSnapshot.docs
      .map((docSnap: any) => {
        const data = docSnap.data() || {};
        return {
          id: docSnap.id,
          uid: data.uid || null,
          username: data.username || null,
          displayName: data.displayName || "Unknown",
          email: data.email || "",
          mobile: data.mobile || null,
          authMethod: data.authMethod || "login",
          status: data.status || "success",
          reason: data.reason || null,
          userAgent: data.userAgent || "Unknown",
          loggedInAt: toIsoTimestamp(data.loggedInAt) || toIsoTimestamp(data.timestampMs),
          timestampMs: typeof data.timestampMs === "number" ? data.timestampMs : 0,
        };
      })
      .sort((a: any, b: any) => b.timestampMs - a.timestampMs);

    const successfulLogins = loginLogs.filter((l: any) => l.status === "success").length;
    const failedLogins = loginLogs.filter((l: any) => l.status === "failed").length;

    return NextResponse.json(
      {
        users,
        loginLogs: loginLogs.slice(0, 100),
        summary: {
          totalUsers: users.length,
          totalLogins: loginLogs.length,
          successfulLogins,
          failedLogins,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Failed to fetch login data:", error);
    return NextResponse.json({ error: "Cannot load user login data." }, { status: 500 });
  }
}
