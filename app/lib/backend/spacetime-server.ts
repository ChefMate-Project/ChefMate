import "server-only";
import { accessSync, constants } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { executeFirestoreOperation, isFirebaseSelected } from "./firestore-server";
import { selectRows, type Operation, type Write } from "./protocol";

export const localDirectory = () => path.resolve(process.cwd(), ".local");
const sqlString = (value: string) => `'${value.replace(/'/g, "''")}'`;

function hasLocalSpacetimeConfig(): boolean {
  if (process.env.SPACETIMEDB_TOKEN) return true;
  try {
    accessSync(path.join(localDirectory(), "spacetime-owner.json"), constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

function jsonStorePath(): string {
  const dir = process.env.VERCEL ? path.join(os.tmpdir(), "chefmate-local") : localDirectory();
  return path.join(dir, "local-store.json");
}

function applyTransform(current: any, transform: { __localTransform: string; value?: any }): any {
  switch (transform.__localTransform) {
    case "timestamp":
      return { __localTimestamp: Date.now() };
    case "increment":
      return (Number(current) || 0) + Number(transform.value || 0);
    case "union": {
      const base = Array.isArray(current) ? [...current] : [];
      for (const item of transform.value || []) {
        if (!base.some((x) => JSON.stringify(x) === JSON.stringify(item))) base.push(item);
      }
      return base;
    }
    case "remove": {
      const removals = transform.value || [];
      return (Array.isArray(current) ? current : []).filter(
        (x) => !removals.some((r: any) => JSON.stringify(x) === JSON.stringify(r))
      );
    }
    case "delete":
      return undefined;
    default:
      return current;
  }
}

function mergeDocData(existing: Record<string, any> | null, incoming: Record<string, any>, merge: boolean): Record<string, any> {
  const target: Record<string, any> = merge && existing ? structuredClone(existing) : {};
  for (const [rawKey, val] of Object.entries(incoming || {})) {
    const parts = rawKey.split(".");
    if (parts.some((p) => ["__proto__", "prototype", "constructor"].includes(p))) continue;
    let cursor: any = target;
    for (let i = 0; i < parts.length - 1; i++) {
      if (!cursor[parts[i]] || typeof cursor[parts[i]] !== "object") cursor[parts[i]] = {};
      cursor = cursor[parts[i]];
    }
    const leaf = parts[parts.length - 1];
    if (val && typeof val === "object" && "__localTransform" in val) {
      const nextVal = applyTransform(cursor[leaf], val);
      if (nextVal === undefined) delete cursor[leaf];
      else cursor[leaf] = nextVal;
    } else {
      cursor[leaf] = val;
    }
  }
  return target;
}

async function executeJsonFallback(op: Operation): Promise<any> {
  const storeFile = jsonStorePath();
  await mkdir(path.dirname(storeFile), { recursive: true });
  let docs: Record<string, Record<string, any>> = {};
  try {
    docs = JSON.parse(await readFile(storeFile, "utf8")) || {};
  } catch {
    docs = {};
  }

  if (op.action === "write") {
    for (const write of (op.writes || []) as Write[]) {
      if (!write.path || !/^[\w\-./@]+$/.test(write.path) || write.path.split("/").some((p) => !p || p === "..")) {
        throw new Error("Invalid document path");
      }
      if (write.mode === "delete") {
        delete docs[write.path];
      } else if (write.mode === "update") {
        if (!docs[write.path]) throw new Error(`Document not found: ${write.path}`);
        docs[write.path] = mergeDocData(docs[write.path], write.data ?? {}, true);
      } else {
        docs[write.path] = mergeDocData(docs[write.path] ?? null, write.data ?? {}, Boolean(write.merge));
      }
    }
    await writeFile(storeFile, JSON.stringify(docs, null, 2), "utf8");
    return { ok: true };
  }

  if (!op.path || !/^[\w\-./@]+$/.test(op.path) || op.path.split("/").some((p) => !p || p === "..")) {
    throw new Error("Invalid document path");
  }
  if (op.action === "get") {
    return { data: docs[op.path] ?? null };
  }
  if (op.action === "query") {
    const prefix = `${op.path}/`;
    const rows = Object.entries(docs)
      .filter(([docPath]) => docPath.startsWith(prefix) && !docPath.slice(prefix.length).includes("/"))
      .map(([docPath, data]) => ({ path: docPath, data }));
    return selectRows(rows, op.constraints);
  }
  throw new Error("Unknown operation");
}

export async function spacetimeFetch(endpoint: string, init?: RequestInit) {
  const url = process.env.SPACETIMEDB_URL || "http://127.0.0.1:3100";
  const db = process.env.SPACETIMEDB_DATABASE || "chefmate-local";
  const token = process.env.SPACETIMEDB_TOKEN || JSON.parse(await readFile(path.join(localDirectory(), "spacetime-owner.json"), "utf8")).token;
  const response = await fetch(`${url}/v1/database/${encodeURIComponent(db)}/${endpoint}`, {
    ...init, cache: "no-store", headers: { ...init?.headers, Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`SpacetimeDB ${response.status}: ${(await response.text()).slice(0, 300)}`);
  return response;
}

export async function executeOperation(op: Operation): Promise<any> {
  if (isFirebaseSelected()) {
    return executeFirestoreOperation(op);
  }
  if (!hasLocalSpacetimeConfig()) {
    return executeJsonFallback(op);
  }
  try {
    if (op.action === "write") {
      await spacetimeFetch("call/commit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify([JSON.stringify(op.writes)]) });
      return { ok: true };
    }
    if (!op.path || !/^[\w\-./@]+$/.test(op.path) || op.path.split("/").some(p => !p || p === "..")) throw new Error("Invalid document path");
    const column = op.action === "get" ? "path" : "collection";
    const response = await spacetimeFetch("sql", { method: "POST", body: `SELECT path, json FROM document WHERE ${column} = ${sqlString(op.path)}` });
    const result = await response.json();
    const rows = (result[0]?.rows ?? []).map((row: string[]) => ({ path: row[0], data: JSON.parse(row[1]) }));
    if (op.action === "get") return { data: rows[0]?.data ?? null };
    if (op.action !== "query") throw new Error("Unknown operation");
    return selectRows(rows, op.constraints);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/fetch failed|ECONNREFUSED|ENOENT|timed out|aborted/i.test(msg)) {
      return executeJsonFallback(op);
    }
    throw err;
  }
}
