import "server-only";
import { createHash, createHmac, randomBytes, randomInt, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { isReservedPath } from "../../config/reservedPaths";
import { isAllowedLocalOrTunnelHost } from "../host-check";
import { deliverOtp } from "./otp-delivery";
import { executeOperation, localDirectory } from "./spacetime-server";

export const LOCAL_USER = { uid: "local-developer", displayName: "Local Developer", email: "developer@localhost", photoURL: null };
export const COOKIE_NAME = "chefmate-session";

export interface SessionClaims {
  uid: string;
  displayName: string;
  username?: string | null;
  email: string;
  mobile?: string | null;
  photoURL: string | null;
  exp: number;
}

export interface RequestMeta {
  userAgent?: string;
}

interface StoredLocalAccount {
  uid: string;
  username: string;
  displayName: string;
  email: string | null;
  mobile: string | null;
  passwordSalt?: string;
  passwordHash?: string;
  googleSub?: string;
  createdAt: number;
  lastLoginAt?: number;
  loginCount?: number;
}

interface StoredOtpRecord {
  purpose: "signup" | "reset";
  channel: "gmail" | "mobile";
  target: string;
  uid?: string;
  otpSalt: string;
  otpHash: string;
  expiresAt: number;
  attempts: number;
  createdAt: number;
}

function parseHostnameList(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((item) => {
      try {
        return new URL(item.includes("://") ? item : `http://${item}`).hostname.toLowerCase();
      } catch {
        return "";
      }
    })
    .filter(Boolean);
}

export function assertLocalRequest(request: Request) {
  const url = new URL(request.url);
  const candidateHosts = new Set<string>([
    ...parseHostnameList(request.headers.get("x-forwarded-host")),
    ...parseHostnameList(request.headers.get("host")),
    url.hostname.toLowerCase(),
    ...parseHostnameList(process.env.APP_BASE_URL),
    ...parseHostnameList(process.env.RENDER_EXTERNAL_URL),
    ...parseHostnameList(process.env.VERCEL_URL),
  ]);

  const isHostedDeployment = Boolean(
    process.env.NODE_ENV === "production" ||
      process.env.RENDER === "true" ||
      process.env.VERCEL ||
      process.env.RAILWAY_ENVIRONMENT ||
      process.env.NETLIFY ||
      process.env.APP_BASE_URL ||
      process.env.RENDER_EXTERNAL_URL
  );

  if (!isHostedDeployment) {
    const publicHost =
      parseHostnameList(request.headers.get("x-forwarded-host"))[0] ||
      parseHostnameList(request.headers.get("host"))[0] ||
      url.hostname.toLowerCase();
    if (!isAllowedLocalOrTunnelHost(publicHost)) {
      throw new Error("Sign-in only accepts local network or configured hosts.");
    }
  }

  const origin = request.headers.get("origin");
  if (origin) {
    let originHost = "";
    try {
      originHost = new URL(origin).hostname.toLowerCase();
    } catch {
      throw new Error("Invalid request origin.");
    }
    if (!candidateHosts.has(originHost)) {
      throw new Error("Cross-origin request rejected.");
    }
  }

  if (request.headers.get("sec-fetch-site") === "cross-site") {
    throw new Error("Cross-site request rejected.");
  }
}

async function signature(payload: string) {
  const envSecret = (process.env.SESSION_SECRET || process.env.AUTH_SECRET || "").trim();
  let key: Buffer | string;
  if (envSecret) {
    key = envSecret;
  } else {
    try {
      key = await readFile(path.join(localDirectory(), "session-key"));
    } catch {
      const seed =
        process.env.FIREBASE_PRIVATE_KEY ||
        process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
        process.env.GOOGLE_CLIENT_SECRET ||
        "";
      if (!seed) {
        throw new Error("SESSION_SECRET environment variable is required.");
      }
      key = createHash("sha256").update(`chefmate-session:${seed}`).digest();
    }
  }
  return createHmac("sha256", key).update(payload).digest("base64url");
}

export async function issueLocalToken(
  account: {
    uid: string;
    displayName: string;
    username?: string | null;
    email: string;
    mobile?: string | null;
    photoURL?: string | null;
  } = LOCAL_USER,
  ttlMs = 7 * 86400000
) {
  const payload = Buffer.from(
    JSON.stringify({
      uid: account.uid,
      displayName: account.displayName,
      username: account.username ?? null,
      email: account.email,
      mobile: account.mobile ?? null,
      photoURL: account.photoURL ?? null,
      exp: Date.now() + ttlMs,
    })
  ).toString("base64url");
  return `${payload}.${await signature(payload)}`;
}

export async function verifyLocalToken(token: string): Promise<SessionClaims> {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) throw new Error("Invalid session");
  const expected = await signature(payload);
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) throw new Error("Invalid session");
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString()) as Partial<SessionClaims>;
  if (!claims.exp || claims.exp < Date.now()) throw new Error("Session expired");
  if (claims.uid === LOCAL_USER.uid) return { ...LOCAL_USER, exp: claims.exp };
  if (typeof claims.uid !== "string" || !claims.uid) {
    throw new Error("Invalid session");
  }
  return {
    uid: claims.uid,
    displayName: typeof claims.displayName === "string" && claims.displayName ? claims.displayName : "Chef",
    username: typeof claims.username === "string" ? claims.username : null,
    email: typeof claims.email === "string" ? claims.email : "",
    mobile: typeof claims.mobile === "string" ? claims.mobile : null,
    photoURL: claims.photoURL ?? null,
    exp: claims.exp,
  };
}

export function requestToken(request: Request) {
  return request.headers.get("authorization")?.replace(/^Bearer /, "") || request.headers.get("cookie")?.split("; ").find(c => c.startsWith(`${COOKIE_NAME}=`))?.slice(COOKIE_NAME.length + 1);
}

export async function requireLocalSession(request: Request) {
  const token = requestToken(request);
  if (!token) throw new Error("Sign in with your ChefMate account first");
  return verifyLocalToken(token);
}

function hashValue(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function usernamePointerPath(username: string) {
  return `localAccounts/username_${hashValue(username.toLowerCase())}`;
}

function gmailPointerPath(gmail: string) {
  return `localAccounts/gmail_${hashValue(gmail.trim().toLowerCase())}`;
}

function mobilePointerPath(mobile: string) {
  return `localAccounts/mobile_${hashValue(mobile)}`;
}

function accountUidPath(uid: string) {
  return `localAccounts/uid_${uid}`;
}

function otpPath(purpose: "signup" | "reset", channel: "gmail" | "mobile", target: string) {
  return `localOtps/${purpose}_${channel}_${hashValue(target)}`;
}

function hashSecret(secret: string, salt = randomBytes(16).toString("hex")) {
  const hash = scryptSync(secret, salt, 64).toString("hex");
  return { salt, hash };
}

function verifySecret(secret: string, salt: string, storedHash: string) {
  const derived = scryptSync(secret, salt, 64);
  const expected = Buffer.from(storedHash, "hex");
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

export function normalizeUsername(raw: string): string {
  const cleaned = raw.trim().replace(/^@+/, "").toLowerCase();
  if (cleaned.length < 3 || cleaned.length > 20) {
    throw new Error("Username must be between 3 and 20 characters.");
  }
  if (!/^[a-z0-9_]+$/.test(cleaned)) {
    throw new Error("Username can only contain letters, numbers, and underscores.");
  }
  if (isReservedPath(cleaned)) {
    throw new Error("This username is reserved. Please choose another.");
  }
  return cleaned;
}

export function normalizeGmail(email: string): string {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || !/^[a-z0-9._%+-]+@(gmail|googlemail)\.com$/.test(trimmed)) {
    throw new Error("Please enter a valid Gmail address (e.g., name@gmail.com).");
  }
  return trimmed;
}

export function normalizeMobile(mobile: string): string {
  const cleaned = mobile.replace(/[\s\-().]/g, "");
  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  if (/^0[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned.slice(1)}`;
  }
  if (/^91[6-9]\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  if (/^\+[1-9]\d{9,14}$/.test(cleaned)) {
    return cleaned;
  }
  throw new Error("Please enter a valid 10-digit mobile number.");
}

function maskTarget(channel: "gmail" | "mobile", target: string) {
  if (channel === "mobile") {
    return target.length > 6 ? `${target.slice(0, 3)} ••••••${target.slice(-4)}` : target;
  }
  const [local, domain] = target.split("@");
  const visible = local.slice(0, 2);
  return `${visible}${"•".repeat(Math.max(local.length - 2, 2))}@${domain}`;
}

function buildLoginLogWrite(entry: {
  uid: string | null;
  username?: string | null;
  displayName: string;
  email: string;
  mobile?: string | null;
  authMethod: "password" | "google" | "signup-gmail" | "signup-mobile" | "password-reset" | "developer";
  status: "success" | "failed";
  reason?: string;
  userAgent?: string;
}) {
  const now = Date.now();
  const logId = `${now}-${randomUUID()}`;
  return {
    path: `loginLogs/${logId}`,
    mode: "set" as const,
    data: {
      uid: entry.uid,
      username: entry.username ?? null,
      displayName: entry.displayName,
      email: entry.email,
      mobile: entry.mobile ?? null,
      authMethod: entry.authMethod,
      status: entry.status,
      ...(entry.reason ? { reason: entry.reason } : {}),
      userAgent: (entry.userAgent || "Unknown").slice(0, 200),
      timestampMs: now,
      loggedInAt: { __localTransform: "timestamp" },
    },
  };
}

async function assertNewAccountAvailable(input: { username: string; email: string | null; mobile: string | null }) {
  const checks: Promise<any>[] = [
    executeOperation({ action: "get", path: usernamePointerPath(input.username) }),
    executeOperation({
      action: "query",
      path: "users",
      constraints: [{ kind: "where", field: "username", op: "==", value: input.username }],
    }),
    input.email ? executeOperation({ action: "get", path: gmailPointerPath(input.email) }) : Promise.resolve(null),
    input.mobile ? executeOperation({ action: "get", path: mobilePointerPath(input.mobile) }) : Promise.resolve(null),
  ];

  const [byUsername, usersWithUsername, byGmail, byMobile] = await Promise.all(checks);

  if (byUsername?.data || (Array.isArray(usersWithUsername) && usersWithUsername.length > 0)) {
    throw new Error("This username is already taken. Please choose another.");
  }
  if (byGmail?.data) {
    throw new Error("An account with this Gmail already exists. Sign in with your username and password.");
  }
  if (byMobile?.data) {
    throw new Error("An account with this mobile number already exists. Sign in with your username and password.");
  }
}

export async function requestSignupOtp(input: {
  username: string;
  name: string;
  email?: string;
  mobile?: string;
  channel: "gmail" | "mobile";
}) {
  const username = normalizeUsername(input.username);
  const displayName = input.name.trim();
  if (displayName.length < 2 || displayName.length > 50) {
    throw new Error("Chef Name must be between 2 and 50 characters.");
  }
  const channel = input.channel === "mobile" ? "mobile" : "gmail";
  const email = input.email?.trim() ? normalizeGmail(input.email) : null;
  const mobile = input.mobile?.trim() ? normalizeMobile(input.mobile) : null;

  if (channel === "gmail" && !email) {
    throw new Error("Please enter your Gmail address.");
  }
  if (channel === "mobile" && !mobile) {
    throw new Error("Please enter your mobile number.");
  }

  await assertNewAccountAvailable({ username, email, mobile });

  const target = (channel === "mobile" ? mobile : email)!;
  const otp = randomInt(100000, 1000000).toString();
  const { salt, hash } = hashSecret(otp);
  const now = Date.now();
  const expiresAt = now + 5 * 60 * 1000;

  const record: StoredOtpRecord = {
    purpose: "signup",
    channel,
    target,
    otpSalt: salt,
    otpHash: hash,
    expiresAt,
    attempts: 0,
    createdAt: now,
  };

  await executeOperation({
    action: "write",
    writes: [{ path: otpPath("signup", channel, target), mode: "set", data: record }],
  });

  try {
    await deliverOtp({ channel, target, otp, username });
  } catch (err) {
    await executeOperation({
      action: "write",
      writes: [{ path: otpPath("signup", channel, target), mode: "delete" }],
    }).catch(() => undefined);
    throw err;
  }

  return {
    sent: true as const,
    channel,
    maskedTarget: maskTarget(channel, target),
    expiresInSeconds: 300,
  };
}

async function consumeAndVerifyOtp(
  purpose: "signup" | "reset",
  channel: "gmail" | "mobile",
  target: string,
  otpCode: string,
  meta: RequestMeta = {},
  logContext?: { uid?: string | null; username: string; displayName: string; email: string; mobile: string | null }
) {
  const cleanedOtp = otpCode.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(cleanedOtp)) {
    throw new Error("Please enter the 6-digit OTP code.");
  }

  const docPath = otpPath(purpose, channel, target);
  const snap = await executeOperation({ action: "get", path: docPath });
  const record = snap?.data as StoredOtpRecord | null;

  if (!record) {
    throw new Error("OTP not found or expired. Please request a new OTP.");
  }
  if (record.expiresAt < Date.now()) {
    await executeOperation({ action: "write", writes: [{ path: docPath, mode: "delete" }] });
    throw new Error("Your OTP has expired. Please request a new OTP.");
  }
  if (record.attempts >= 5) {
    await executeOperation({ action: "write", writes: [{ path: docPath, mode: "delete" }] });
    throw new Error("Too many incorrect OTP attempts. Please request a new OTP.");
  }

  if (!verifySecret(cleanedOtp, record.otpSalt, record.otpHash)) {
    const nextAttempts = record.attempts + 1;
    await executeOperation({
      action: "write",
      writes: [
        nextAttempts >= 5
          ? { path: docPath, mode: "delete" }
          : { path: docPath, mode: "update", data: { attempts: nextAttempts } },
        buildLoginLogWrite({
          uid: logContext?.uid ?? null,
          username: logContext?.username ?? null,
          displayName: logContext?.displayName ?? "Unknown",
          email: logContext?.email ?? "",
          mobile: logContext?.mobile ?? null,
          authMethod: purpose === "reset" ? "password-reset" : channel === "mobile" ? "signup-mobile" : "signup-gmail",
          status: "failed",
          reason: "Invalid OTP",
          userAgent: meta.userAgent,
        }),
      ],
    });
    throw new Error("Incorrect OTP code. Please check and try again.");
  }

  return docPath;
}

export async function registerAccountWithOtp(
  input: {
    username: string;
    name: string;
    email?: string;
    mobile?: string;
    password: string;
    channel: "gmail" | "mobile";
    otp: string;
  },
  meta: RequestMeta = {}
) {
  const username = normalizeUsername(input.username);
  const displayName = input.name.trim();
  if (displayName.length < 2 || displayName.length > 50) {
    throw new Error("Chef Name must be between 2 and 50 characters.");
  }
  const channel = input.channel === "mobile" ? "mobile" : "gmail";
  const email = input.email?.trim() ? normalizeGmail(input.email) : null;
  const mobile = input.mobile?.trim() ? normalizeMobile(input.mobile) : null;

  if (channel === "gmail" && !email) {
    throw new Error("Please enter your Gmail address.");
  }
  if (channel === "mobile" && !mobile) {
    throw new Error("Please enter your mobile number.");
  }
  if (typeof input.password !== "string" || input.password.length < 8) {
    throw new Error("Password must be at least 8 characters long.");
  }

  const target = (channel === "mobile" ? mobile : email)!;

  await assertNewAccountAvailable({ username, email, mobile });

  const otpDocPath = await consumeAndVerifyOtp("signup", channel, target, input.otp, meta, {
    username,
    displayName,
    email: email || "",
    mobile,
  });

  const now = Date.now();
  const uid = `chef-${randomUUID()}`;
  const { salt, hash } = hashSecret(input.password);
  const account: StoredLocalAccount = {
    uid,
    username,
    displayName,
    email,
    mobile,
    passwordSalt: salt,
    passwordHash: hash,
    createdAt: now,
    lastLoginAt: now,
    loginCount: 1,
  };

  const writes: any[] = [
    { path: otpDocPath, mode: "delete" },
    { path: accountUidPath(uid), mode: "set", data: account },
    { path: usernamePointerPath(username), mode: "set", data: { uid, username } },
    {
      path: `users/${uid}`,
      mode: "set",
      data: {
        uid,
        username,
        displayName,
        email: email || "",
        mobile: mobile || null,
        plan: "free",
        authMethod: channel,
        dietaryPreferences: [],
        preferredImageStyle: "photorealistic-recipe",
        loginCount: 1,
        createdAt: { __localTransform: "timestamp" },
        lastLoginAt: { __localTransform: "timestamp" },
      },
      merge: true,
    },
    buildLoginLogWrite({
      uid,
      username,
      displayName,
      email: email || "",
      mobile,
      authMethod: channel === "mobile" ? "signup-mobile" : "signup-gmail",
      status: "success",
      userAgent: meta.userAgent,
    }),
  ];

  if (email) {
    writes.push({ path: gmailPointerPath(email), mode: "set", data: { uid, email } });
  }
  if (mobile) {
    writes.push({ path: mobilePointerPath(mobile), mode: "set", data: { uid, mobile } });
  }

  await executeOperation({ action: "write", writes });

  return { uid, username, displayName, email: email || "", mobile, photoURL: null };
}

export async function authenticateWithUsername(
  input: { username: string; password: string },
  meta: RequestMeta = {}
) {
  const rawUsername = (input.username || "").trim().replace(/^@+/, "").toLowerCase();
  if (!rawUsername) {
    throw new Error("Please enter your username.");
  }
  if (typeof input.password !== "string" || !input.password) {
    throw new Error("Please enter your password.");
  }

  const pointer = await executeOperation({ action: "get", path: usernamePointerPath(rawUsername) });
  const targetUid = pointer?.data?.uid as string | undefined;
  const accountSnap = targetUid
    ? await executeOperation({ action: "get", path: accountUidPath(targetUid) })
    : null;
  const account = accountSnap?.data as StoredLocalAccount | null;

  if (
    !account ||
    !account.passwordSalt ||
    !account.passwordHash ||
    !verifySecret(input.password, account.passwordSalt, account.passwordHash)
  ) {
    await executeOperation({
      action: "write",
      writes: [
        buildLoginLogWrite({
          uid: account?.uid ?? null,
          username: rawUsername,
          displayName: account?.displayName ?? rawUsername,
          email: account?.email ?? "",
          mobile: account?.mobile ?? null,
          authMethod: "password",
          status: "failed",
          reason: account && !account.passwordHash ? "Account uses Google Sign-In" : account ? "Incorrect password" : "Username not found",
          userAgent: meta.userAgent,
        }),
      ],
    });
    if (account && !account.passwordHash) {
      throw new Error("This account was created with Google Sign-In. Use Sign in with Google or reset your password.");
    }
    throw new Error("Invalid username or password.");
  }

  await executeOperation({
    action: "write",
    writes: [
      {
        path: accountUidPath(account.uid),
        mode: "update",
        data: {
          lastLoginAt: Date.now(),
          loginCount: (account.loginCount ?? 0) + 1,
        },
      },
      {
        path: `users/${account.uid}`,
        mode: "set",
        data: {
          uid: account.uid,
          username: account.username,
          displayName: account.displayName,
          email: account.email || "",
          mobile: account.mobile || null,
          authMethod: "password",
          lastLoginAt: { __localTransform: "timestamp" },
          loginCount: { __localTransform: "increment", value: 1 },
        },
        merge: true,
      },
      buildLoginLogWrite({
        uid: account.uid,
        username: account.username,
        displayName: account.displayName,
        email: account.email || "",
        mobile: account.mobile,
        authMethod: "password",
        status: "success",
        userAgent: meta.userAgent,
      }),
    ],
  });

  return {
    uid: account.uid,
    username: account.username,
    displayName: account.displayName,
    email: account.email || "",
    mobile: account.mobile,
    photoURL: null,
  };
}

async function resolveAccountForReset(identifier: string): Promise<StoredLocalAccount | null> {
  const trimmed = identifier.trim();
  if (!trimmed) return null;

  let pointerPath: string;
  if (trimmed.includes("@") && !trimmed.startsWith("@")) {
    pointerPath = gmailPointerPath(normalizeGmail(trimmed));
  } else if (/^\+?\d[\d\s\-()]{8,}$/.test(trimmed)) {
    pointerPath = mobilePointerPath(normalizeMobile(trimmed));
  } else {
    pointerPath = usernamePointerPath(trimmed.replace(/^@+/, "").toLowerCase());
  }

  const pointer = await executeOperation({ action: "get", path: pointerPath });
  const uid = pointer?.data?.uid as string | undefined;
  if (!uid) return null;
  const accountSnap = await executeOperation({ action: "get", path: accountUidPath(uid) });
  return (accountSnap?.data as StoredLocalAccount | null) ?? null;
}

export async function requestPasswordResetOtp(input: {
  identifier: string;
  channel: "gmail" | "mobile";
}) {
  const account = await resolveAccountForReset(input.identifier);
  if (!account) {
    throw new Error("No ChefMate account found for that username, Gmail, or mobile number.");
  }

  const channel = input.channel === "mobile" ? "mobile" : "gmail";
  const target = channel === "mobile" ? account.mobile : account.email;
  if (!target) {
    throw new Error(
      channel === "mobile"
        ? "This account does not have a mobile number linked. Try Gmail OTP instead."
        : "This account does not have a Gmail linked. Try Mobile OTP instead."
    );
  }

  const otp = randomInt(100000, 1000000).toString();
  const { salt, hash } = hashSecret(otp);
  const now = Date.now();
  const expiresAt = now + 5 * 60 * 1000;

  const record: StoredOtpRecord = {
    purpose: "reset",
    channel,
    target,
    uid: account.uid,
    otpSalt: salt,
    otpHash: hash,
    expiresAt,
    attempts: 0,
    createdAt: now,
  };

  await executeOperation({
    action: "write",
    writes: [{ path: otpPath("reset", channel, target), mode: "set", data: record }],
  });

  try {
    await deliverOtp({ channel, target, otp, username: account.username });
  } catch (err) {
    await executeOperation({
      action: "write",
      writes: [{ path: otpPath("reset", channel, target), mode: "delete" }],
    }).catch(() => undefined);
    throw err;
  }

  return {
    sent: true as const,
    channel,
    maskedTarget: maskTarget(channel, target),
    expiresInSeconds: 300,
    username: account.username,
  };
}

export async function resetPasswordWithOtp(
  input: {
    identifier: string;
    channel: "gmail" | "mobile";
    otp: string;
    newPassword: string;
  },
  meta: RequestMeta = {}
) {
  if (typeof input.newPassword !== "string" || input.newPassword.length < 8) {
    throw new Error("New password must be at least 8 characters long.");
  }

  const account = await resolveAccountForReset(input.identifier);
  if (!account) {
    throw new Error("Account not found.");
  }

  const channel = input.channel === "mobile" ? "mobile" : "gmail";
  const target = channel === "mobile" ? account.mobile : account.email;
  if (!target) {
    throw new Error("Selected verification channel is not linked to this account.");
  }

  const otpDocPath = await consumeAndVerifyOtp("reset", channel, target, input.otp, meta, {
    uid: account.uid,
    username: account.username,
    displayName: account.displayName,
    email: account.email || "",
    mobile: account.mobile,
  });

  const { salt, hash } = hashSecret(input.newPassword);

  await executeOperation({
    action: "write",
    writes: [
      { path: otpDocPath, mode: "delete" },
      {
        path: accountUidPath(account.uid),
        mode: "update",
        data: {
          passwordSalt: salt,
          passwordHash: hash,
        },
      },
      buildLoginLogWrite({
        uid: account.uid,
        username: account.username,
        displayName: account.displayName,
        email: account.email || "",
        mobile: account.mobile,
        authMethod: "password-reset",
        status: "success",
        userAgent: meta.userAgent,
      }),
    ],
  });

  return { ok: true as const, username: account.username };
}

async function generateUniqueUsernameForGoogle(email: string, name: string) {
  const baseRaw = (email.split("@")[0] || name || "chef").toLowerCase().replace(/[^a-z0-9_]/g, "_").replace(/_+/g, "_").replace(/^_+|_+$/g, "");
  const base = (baseRaw.length >= 3 ? baseRaw : `chef_${baseRaw}`).slice(0, 15);
  for (let i = 0; i < 10; i++) {
    const candidate = i === 0 ? base : `${base}_${randomInt(100, 999)}`;
    if (isReservedPath(candidate)) continue;
    const snap = await executeOperation({ action: "get", path: usernamePointerPath(candidate) });
    if (!snap?.data) return candidate;
  }
  return `chef_${randomUUID().slice(0, 8)}`;
}

export async function upsertGoogleUser(
  input: {
    googleSub: string;
    email: string;
    name: string;
    picture?: string | null;
  },
  meta: RequestMeta = {}
) {
  const email = input.email.trim().toLowerCase();
  const displayName = (input.name || email.split("@")[0] || "Chef").trim();
  const pointer = await executeOperation({ action: "get", path: gmailPointerPath(email) });
  const existingUid = pointer?.data?.uid as string | undefined;
  const existingSnap = existingUid
    ? await executeOperation({ action: "get", path: accountUidPath(existingUid) })
    : null;
  const existing = existingSnap?.data as StoredLocalAccount | null;

  const now = Date.now();
  const uid = existing?.uid || `chef-${randomUUID()}`;
  const username = existing?.username || (await generateUniqueUsernameForGoogle(email, displayName));
  const loginCount = (existing?.loginCount ?? 0) + 1;

  const account: StoredLocalAccount = {
    uid,
    username,
    displayName: existing?.displayName || displayName,
    email,
    mobile: existing?.mobile ?? null,
    passwordSalt: existing?.passwordSalt,
    passwordHash: existing?.passwordHash,
    googleSub: input.googleSub,
    createdAt: existing?.createdAt ?? now,
    lastLoginAt: now,
    loginCount,
  };

  await executeOperation({
    action: "write",
    writes: [
      { path: accountUidPath(uid), mode: "set", data: account },
      { path: usernamePointerPath(username), mode: "set", data: { uid, username } },
      { path: gmailPointerPath(email), mode: "set", data: { uid, email } },
      {
        path: `users/${uid}`,
        mode: "set",
        data: {
          uid,
          username,
          displayName: account.displayName,
          email,
          mobile: account.mobile,
          photoURL: input.picture ?? null,
          plan: "free",
          authMethod: "google",
          loginCount,
          ...(existing ? {} : { dietaryPreferences: [], preferredImageStyle: "photorealistic-recipe", createdAt: { __localTransform: "timestamp" } }),
          lastLoginAt: { __localTransform: "timestamp" },
        },
        merge: true,
      },
      buildLoginLogWrite({
        uid,
        username,
        displayName: account.displayName,
        email,
        mobile: account.mobile,
        authMethod: "google",
        status: "success",
        userAgent: meta.userAgent,
      }),
    ],
  });

  return {
    uid,
    username,
    displayName: account.displayName,
    email,
    mobile: account.mobile,
    photoURL: input.picture ?? null,
  };
}

export async function recordDeveloperLogin(meta: RequestMeta = {}) {
  await executeOperation({
    action: "write",
    writes: [
      {
        path: `users/${LOCAL_USER.uid}`,
        mode: "set",
        data: {
          uid: LOCAL_USER.uid,
          displayName: LOCAL_USER.displayName,
          email: LOCAL_USER.email,
          authMethod: "developer",
          lastLoginAt: { __localTransform: "timestamp" },
          loginCount: { __localTransform: "increment", value: 1 },
        },
        merge: true,
      },
      buildLoginLogWrite({
        uid: LOCAL_USER.uid,
        displayName: LOCAL_USER.displayName,
        email: LOCAL_USER.email,
        authMethod: "developer",
        status: "success",
        userAgent: meta.userAgent,
      }),
    ],
  });
}

export async function deleteAccountPermanently(uid: string) {
  if (!uid) throw new Error("Invalid user session.");

  const [accountSnap, userSnap] = await Promise.all([
    executeOperation({ action: "get", path: accountUidPath(uid) }),
    executeOperation({ action: "get", path: `users/${uid}` }),
  ]);

  const account = accountSnap?.data as Partial<StoredLocalAccount> | null;
  const userDoc = userSnap?.data as Record<string, any> | null;

  const pathsToDelete = new Set<string>([
    accountUidPath(uid),
    `users/${uid}`,
    `spoonPoints/${uid}`,
    `admins/${uid}`,
  ]);

  const username = account?.username || userDoc?.username;
  const email = account?.email || userDoc?.email;
  const mobile = account?.mobile || userDoc?.mobile;

  if (typeof username === "string" && username) {
    pathsToDelete.add(usernamePointerPath(username));
  }
  if (typeof email === "string" && email) {
    pathsToDelete.add(gmailPointerPath(email));
  }
  if (typeof mobile === "string" && mobile) {
    pathsToDelete.add(mobilePointerPath(mobile));
  }

  const [userRecipes, userChats, userTrackerLogs, userLoginLogs] = await Promise.all([
    executeOperation({
      action: "query",
      path: "recipes",
      constraints: [{ kind: "where", field: "userId", op: "==", value: uid }],
    }).catch(() => []),
    executeOperation({
      action: "query",
      path: "chats",
      constraints: [{ kind: "where", field: "userId", op: "==", value: uid }],
    }).catch(() => []),
    executeOperation({
      action: "query",
      path: "trackerLogs",
      constraints: [{ kind: "where", field: "userId", op: "==", value: uid }],
    }).catch(() => []),
    executeOperation({
      action: "query",
      path: "loginLogs",
      constraints: [{ kind: "where", field: "uid", op: "==", value: uid }],
    }).catch(() => []),
  ]);

  for (const rows of [userRecipes, userChats, userTrackerLogs, userLoginLogs]) {
    if (Array.isArray(rows)) {
      for (const row of rows) {
        if (row?.path) pathsToDelete.add(row.path);
      }
    }
  }

  const writes = Array.from(pathsToDelete).map((docPath) => ({
    path: docPath,
    mode: "delete" as const,
  }));

  for (let i = 0; i < writes.length; i += 450) {
    await executeOperation({ action: "write", writes: writes.slice(i, i + 450) });
  }
}
