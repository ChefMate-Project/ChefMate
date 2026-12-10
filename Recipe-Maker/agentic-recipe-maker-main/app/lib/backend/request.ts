import type { Operation } from "./protocol";

export async function backendRequest(op: Operation) {
  const port = process.env.PORT || process.env.LOCAL_APP_PORT || "3001";
  const url = typeof window === "undefined" ? `http://127.0.0.1:${port}/api/local/data` : "/api/local/data";
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(op),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Local database request failed");
  return data;
}
