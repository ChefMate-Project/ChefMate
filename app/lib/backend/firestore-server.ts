import "server-only";
import { createSign } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { selectRows, type Operation, type Write } from "./protocol";

interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

let cachedServiceAccount: ServiceAccount | null | undefined;
let cachedToken: { accessToken: string; expiresAt: number } | null = null;

function loadServiceAccount(): ServiceAccount | null {
  if (cachedServiceAccount !== undefined) return cachedServiceAccount;

  const jsonEnv = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "").trim();
  if (jsonEnv) {
    const parsed = JSON.parse(jsonEnv);
    if (parsed.project_id && parsed.client_email && parsed.private_key) {
      cachedServiceAccount = {
        project_id: parsed.project_id,
        client_email: parsed.client_email,
        private_key: String(parsed.private_key).replace(/\\n/g, "\n"),
      };
      return cachedServiceAccount;
    }
  }

  const keyPath = (process.env.FIREBASE_SERVICE_ACCOUNT_PATH || process.env.GOOGLE_APPLICATION_CREDENTIALS || "").trim();
  if (keyPath) {
    try {
      const resolvedPath = path.resolve(process.cwd(), keyPath);
      const parsed = JSON.parse(readFileSync(resolvedPath, "utf8"));
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        cachedServiceAccount = {
          project_id: parsed.project_id,
          client_email: parsed.client_email,
          private_key: String(parsed.private_key).replace(/\\n/g, "\n"),
        };
        return cachedServiceAccount;
      }
    } catch {
      // Fall through to individual env vars
    }
  }

  const projectId = (process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "").trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || "").trim();
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || "").replace(/\\n/g, "\n").trim();

  if (projectId && clientEmail && privateKey) {
    cachedServiceAccount = {
      project_id: projectId,
      client_email: clientEmail,
      private_key: privateKey,
    };
    return cachedServiceAccount;
  }

  cachedServiceAccount = null;
  return null;
}

export function isFirebaseSelected(): boolean {
  if ((process.env.DATABASE_PROVIDER || "").trim().toLowerCase() === "firebase") return true;
  return Boolean(loadServiceAccount());
}

export function isFirebaseReady(): boolean {
  return Boolean(loadServiceAccount());
}

async function fetchWithRetry(url: string, init: RequestInit): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await fetch(url, { ...init, signal: AbortSignal.timeout(15000) });
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? `${err.message} ${(err as any).cause?.code || ""}` : "";
      if (attempt === 0 && /ECONNRESET|ETIMEDOUT|fetch failed/i.test(msg)) {
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

async function getAccessToken(account: ServiceAccount): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.accessToken;
  }

  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      iss: account.client_email,
      scope: "https://www.googleapis.com/auth/datastore",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  ).toString("base64url");

  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${payload}`);
  const sig = signer.sign(account.private_key, "base64url");
  const assertion = `${header}.${payload}.${sig}`;

  const res = await fetchWithRetry("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }).toString(),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Firebase auth failed (${res.status}): ${errText.slice(0, 250)}`);
  }

  const data = (await res.json()) as { access_token: string; expires_in?: number };
  cachedToken = {
    accessToken: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  };
  return data.access_token;
}

function encodeFirestoreValue(value: any): Record<string, any> {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") {
    if (Number.isInteger(value) && Number.isSafeInteger(value)) {
      return { integerValue: String(value) };
    }
    return { doubleValue: value };
  }
  if (typeof value === "string") return { stringValue: value };
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(encodeFirestoreValue) } };
  }
  if (typeof value === "object") {
    if ("__localTimestamp" in value && typeof value.__localTimestamp === "number") {
      return { timestampValue: new Date(value.__localTimestamp).toISOString() };
    }
    return { mapValue: { fields: encodeFirestoreFields(value) } };
  }
  return { stringValue: String(value) };
}

function encodeFirestoreFields(obj: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    out[k] = encodeFirestoreValue(v);
  }
  return out;
}

function decodeFirestoreValue(val: Record<string, any>): any {
  if (!val || typeof val !== "object") return null;
  if ("nullValue" in val) return null;
  if ("booleanValue" in val) return val.booleanValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("stringValue" in val) return val.stringValue;
  if ("timestampValue" in val) return { __localTimestamp: Date.parse(val.timestampValue) };
  if ("arrayValue" in val) {
    return Array.isArray(val.arrayValue?.values)
      ? val.arrayValue.values.map(decodeFirestoreValue)
      : [];
  }
  if ("mapValue" in val) {
    return decodeFirestoreFields(val.mapValue?.fields || {});
  }
  return null;
}

function decodeFirestoreFields(fields: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

function escapeFieldPathSegment(seg: string): string {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(seg)
    ? seg
    : `\`${seg.replace(/\\/g, "\\\\").replace(/`/g, "\\`")}\``;
}

function formatFieldPath(segments: string[]): string {
  return segments.map(escapeFieldPathSegment).join(".");
}

function setNestedPlain(target: Record<string, any>, segments: string[], value: any) {
  let curr = target;
  for (const seg of segments.slice(0, -1)) {
    if (!curr[seg] || typeof curr[seg] !== "object" || Array.isArray(curr[seg])) {
      curr[seg] = {};
    }
    curr = curr[seg];
  }
  curr[segments[segments.length - 1]] = value;
}

function extractPlainAndTransforms(
  data: Record<string, any>,
  dottedKeys: boolean
): {
  plain: Record<string, any>;
  transforms: Record<string, any>[];
  maskPaths: string[];
} {
  const plain: Record<string, any> = {};
  const transforms: Record<string, any>[] = [];
  const maskPaths = new Set<string>();

  const walk = (value: any, pathSegments: string[]) => {
    if (value === undefined) return;
    if (value && typeof value === "object" && !Array.isArray(value) && "__localTransform" in value) {
      const fp = formatFieldPath(pathSegments);
      switch (value.__localTransform) {
        case "timestamp":
          transforms.push({ fieldPath: fp, setToServerValue: "REQUEST_TIME" });
          break;
        case "increment":
          transforms.push({ fieldPath: fp, increment: encodeFirestoreValue(value.value) });
          break;
        case "union":
          transforms.push({
            fieldPath: fp,
            appendMissingElements: { values: (value.value || []).map(encodeFirestoreValue) },
          });
          break;
        case "remove":
          transforms.push({
            fieldPath: fp,
            removeAllFromArray: { values: (value.value || []).map(encodeFirestoreValue) },
          });
          break;
        case "delete":
          maskPaths.add(fp);
          break;
        default:
          throw new Error(`Unknown field transform: ${value.__localTransform}`);
      }
      return;
    }

    if (value && typeof value === "object" && !Array.isArray(value) && !("__localTimestamp" in value)) {
      const entries = Object.entries(value);
      if (entries.length === 0) {
        setNestedPlain(plain, pathSegments, {});
        maskPaths.add(formatFieldPath(pathSegments));
        return;
      }
      for (const [k, v] of entries) {
        walk(v, [...pathSegments, k]);
      }
      return;
    }

    // Resolve nested transforms inside arrays if any (rare, strips transform markers safely)
    const normalized = Array.isArray(value)
      ? value.map((item) => {
          if (item && typeof item === "object" && "__localTransform" in item) {
            return item.__localTransform === "timestamp" ? { __localTimestamp: Date.now() } : null;
          }
          return item;
        })
      : value;

    setNestedPlain(plain, pathSegments, normalized);
    maskPaths.add(formatFieldPath(pathSegments));
  };

  for (const [key, value] of Object.entries(data)) {
    const segments = dottedKeys ? key.split(".") : [key];
    if (segments.some((s) => ["__proto__", "prototype", "constructor"].includes(s))) {
      throw new Error("Invalid field name");
    }
    walk(value, segments);
  }

  return { plain, transforms, maskPaths: Array.from(maskPaths) };
}

function buildFirestoreWrite(baseDocRoot: string, write: Write): Record<string, any> {
  const parts = write.path.split("/");
  if (parts.length % 2 || parts.some((p) => !p || p === "." || p === "..")) {
    throw new Error("Invalid document path");
  }
  const docName = `${baseDocRoot}/${write.path}`;

  if (write.mode === "delete") {
    return { delete: docName };
  }

  const isUpdate = write.mode === "update";
  const isMerge = Boolean(write.merge);
  const { plain, transforms, maskPaths } = extractPlainAndTransforms(write.data ?? {}, isUpdate);

  const fsWrite: Record<string, any> = {
    update: {
      name: docName,
      fields: encodeFirestoreFields(plain),
    },
  };

  if (isUpdate) {
    fsWrite.currentDocument = { exists: true };
    fsWrite.updateMask = { fieldPaths: maskPaths };
  } else if (isMerge) {
    fsWrite.updateMask = { fieldPaths: maskPaths };
  }

  if (transforms.length > 0) {
    fsWrite.updateTransforms = transforms;
  }

  return fsWrite;
}

export async function executeFirestoreOperation(op: Operation): Promise<any> {
  const account = loadServiceAccount();
  if (!account) {
    throw new Error(
      "Firebase Firestore is not configured. Add FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in .env.local and restart the server."
    );
  }

  const token = await getAccessToken(account);
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(account.project_id)}/databases/(default)/documents`;
  const docRootName = `projects/${account.project_id}/databases/(default)/documents`;

  if (op.action === "write") {
    if (!Array.isArray(op.writes) || op.writes.length === 0) return { ok: true };
    const writes = op.writes.map((w) => buildFirestoreWrite(docRootName, w));
    const res = await fetchWithRetry(`${baseUrl}:commit`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ writes }),
      cache: "no-store",
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Firestore write failed (${res.status}): ${errText.slice(0, 300)}`);
    }
    return { ok: true };
  }

  if (!op.path || !/^[\w\-./@]+$/.test(op.path) || op.path.split("/").some((p) => !p || p === "..")) {
    throw new Error("Invalid document path");
  }

  if (op.action === "get") {
    const encodedPath = op.path.split("/").map(encodeURIComponent).join("/");
    const res = await fetchWithRetry(`${baseUrl}/${encodedPath}`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (res.status === 404) {
      return { data: null };
    }
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Firestore read failed (${res.status}): ${errText.slice(0, 300)}`);
    }
    const doc = (await res.json()) as { fields?: Record<string, any> };
    return { data: decodeFirestoreFields(doc.fields || {}) };
  }

  if (op.action === "query") {
    const encodedCol = op.path.split("/").map(encodeURIComponent).join("/");
    const rows: { path: string; data: any }[] = [];
    let pageToken: string | undefined;

    do {
      const url = new URL(`${baseUrl}/${encodedCol}`);
      url.searchParams.set("pageSize", "1000");
      if (pageToken) url.searchParams.set("pageToken", pageToken);

      const res = await fetchWithRetry(url.toString(), {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });

      if (res.status === 404) break;
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error(`Firestore query failed (${res.status}): ${errText.slice(0, 300)}`);
      }

      const payload = (await res.json()) as {
        documents?: { name: string; fields?: Record<string, any> }[];
        nextPageToken?: string;
      };

      for (const doc of payload.documents || []) {
        const prefix = `${docRootName}/`;
        const relPath = doc.name.startsWith(prefix) ? doc.name.slice(prefix.length) : doc.name;
        rows.push({
          path: relPath,
          data: decodeFirestoreFields(doc.fields || {}),
        });
      }

      pageToken = payload.nextPageToken;
    } while (pageToken);

    return selectRows(rows, op.constraints);
  }

  throw new Error("Unknown operation");
}
