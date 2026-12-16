export interface SessionUser {
  uid: string;
  username?: string | null;
  displayName: string;
  email: string;
  mobile?: string | null;
  photoURL: string | null;
  getSessionToken(): Promise<string>;
}
export interface SignInCredentials {
  mode?: "developer" | "login" | "signup";
  username?: string;
  name?: string;
  email?: string;
  mobile?: string;
  password?: string;
  channel?: "gmail" | "mobile";
  otp?: string;
  rememberMe?: boolean;
}
export interface SignupOtpPayload {
  username: string;
  name: string;
  email?: string;
  mobile?: string;
  channel: "gmail" | "mobile";
}
export interface SignupOtpResponse {
  sent: boolean;
  channel: "gmail" | "mobile";
  maskedTarget: string;
  expiresInSeconds: number;
}
export interface PasswordResetRequestPayload {
  identifier: string;
  channel: "gmail" | "mobile";
}
export interface PasswordResetRequestResponse {
  sent: boolean;
  channel: "gmail" | "mobile";
  maskedTarget: string;
  expiresInSeconds: number;
  username: string;
}
export interface PasswordResetConfirmPayload {
  identifier: string;
  channel: "gmail" | "mobile";
  otp: string;
  newPassword: string;
}
const TAB_SESSION_KEY = "chefmate_tab_session";
export const auth: { currentUser: SessionUser | null } = { currentUser: null };
const listeners = new Set<(user: SessionUser | null) => void>();
let initialized: Promise<void> | undefined;
function applySession(session: { user?: Omit<SessionUser, "getSessionToken"> | null; token?: string }) {
  auth.currentUser = session.user ? { ...session.user, getSessionToken: async () => session.token! } : null;
  listeners.forEach(fn => fn(auth.currentUser));
  return { user: auth.currentUser };
}
async function initialize() {
  if (typeof window === "undefined") return;
  initialized ??= (async () => {
    let hasTabSession = false;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("google") === "success") {
        window.sessionStorage.setItem(TAB_SESSION_KEY, "1");
      }
      hasTabSession = window.sessionStorage.getItem(TAB_SESSION_KEY) === "1";
    } catch {
      hasTabSession = false;
    }
    // Require fresh login whenever the app is opened in a new tab or browser session
    if (!hasTabSession) {
      await fetch("/api/local/session", { method: "DELETE" }).catch(() => undefined);
      applySession({ user: null });
      return;
    }
    try {
      const data = await fetch("/api/local/session").then(r => r.json());
      applySession(data);
    } catch {
      applySession({ user: null });
    }
  })();
  return initialized;
}
export const getAuth = () => auth;
export function onAuthStateChanged(_auth: typeof auth, listener: (user: SessionUser | null) => void) {
  let active = true;
  void initialize().then(() => { if (active) { listeners.add(listener); listener(auth.currentUser); } });
  return () => { active = false; listeners.delete(listener); };
}
export async function activateGoogleSession() {
  try {
    window.sessionStorage.setItem(TAB_SESSION_KEY, "1");
  } catch {
    // Ignore storage errors
  }
  const data = await fetch("/api/local/session").then(r => r.json());
  if (!data?.user) {
    throw new Error("Could not complete Google sign-in session.");
  }
  return applySession(data);
}
export async function requestSignupOtp(payload: SignupOtpPayload): Promise<SignupOtpResponse> {
  const response = await fetch("/api/local/otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not send verification OTP.");
  return data;
}
export async function requestPasswordResetOtp(payload: PasswordResetRequestPayload): Promise<PasswordResetRequestResponse> {
  const response = await fetch("/api/local/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "request", ...payload }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not send password reset OTP.");
  return data;
}
export async function confirmPasswordReset(payload: PasswordResetConfirmPayload): Promise<{ ok: boolean; username: string }> {
  const response = await fetch("/api/local/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "reset", ...payload }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Password reset failed.");
  return data;
}
export async function signIn(credentials?: SignInCredentials) {
  const init: RequestInit = credentials
    ? {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      }
    : { method: "POST" };
  const response = await fetch("/api/local/session", init);
  const session = await response.json();
  if (!response.ok) throw new Error(session.error || "Sign-in failed");
  try {
    window.sessionStorage.setItem(TAB_SESSION_KEY, "1");
  } catch {
    // Ignore storage errors
  }
  return applySession(session);
}
export async function signOut(_auth = auth) {
  try {
    window.sessionStorage.removeItem(TAB_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
  const response = await fetch("/api/local/session", { method: "DELETE" });
  if (!response.ok) throw new Error("Local sign-out failed");
  applySession({ user: null });
}
export async function deleteCurrentAccount() {
  const token = auth.currentUser ? await auth.currentUser.getSessionToken() : "";
  const response = await fetch("/api/local/account", {
    method: "DELETE",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "Failed to delete account.");
  try {
    window.sessionStorage.removeItem(TAB_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
  applySession({ user: null });
}
