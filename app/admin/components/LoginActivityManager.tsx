"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowsRotate,
  faCircleCheck,
  faCircleXmark,
  faMagnifyingGlass,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";

interface StoredUserRow {
  uid: string;
  displayName: string;
  username: string | null;
  email: string;
  mobile: string | null;
  plan: string;
  authMethod: string;
  loginCount: number;
  createdAt: string | null;
  lastLoginAt: string | null;
}

interface LoginLogRow {
  id: string;
  uid: string | null;
  username: string | null;
  displayName: string;
  email: string;
  mobile: string | null;
  authMethod: string;
  status: string;
  reason: string | null;
  userAgent: string;
  loggedInAt: string | null;
}

interface LoginDataResponse {
  users: StoredUserRow[];
  loginLogs: LoginLogRow[];
  summary: {
    totalUsers: number;
    totalLogins: number;
    successfulLogins: number;
    failedLogins: number;
  };
}

function formatDateTime(iso: string | null) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString();
}

export default function LoginActivityManager({ user }: { user: any }) {
  const [data, setData] = useState<LoginDataResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"users" | "logs">("users");
  const [search, setSearch] = useState("");

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const token = await user.getSessionToken();
      const res = await fetch("/api/admin/logins", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || "Failed to load login data");
      }
      setData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load login data");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const queryText = search.trim().toLowerCase();

  const filteredUsers = useMemo(() => {
    if (!data?.users) return [];
    if (!queryText) return data.users;
    return data.users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(queryText) ||
        u.email.toLowerCase().includes(queryText) ||
        (u.mobile || "").toLowerCase().includes(queryText) ||
        (u.username || "").toLowerCase().includes(queryText)
    );
  }, [data, queryText]);

  const filteredLogs = useMemo(() => {
    if (!data?.loginLogs) return [];
    if (!queryText) return data.loginLogs;
    return data.loginLogs.filter(
      (l) =>
        l.displayName.toLowerCase().includes(queryText) ||
        (l.username || "").toLowerCase().includes(queryText) ||
        l.email.toLowerCase().includes(queryText) ||
        (l.mobile || "").toLowerCase().includes(queryText) ||
        l.authMethod.toLowerCase().includes(queryText) ||
        l.status.toLowerCase().includes(queryText)
    );
  }, [data, queryText]);

  return (
    <div className="p-6 space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
          <div className="text-xs font-medium text-amber-800 uppercase tracking-wider">Registered Users</div>
          <div className="text-2xl font-bold text-amber-950 mt-1">{data?.summary.totalUsers ?? "—"}</div>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
          <div className="text-xs font-medium text-gray-600 uppercase tracking-wider">Total Login Events</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">{data?.summary.totalLogins ?? "—"}</div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="text-xs font-medium text-emerald-700 uppercase tracking-wider">Successful Logins</div>
          <div className="text-2xl font-bold text-emerald-900 mt-1">{data?.summary.successfulLogins ?? "—"}</div>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4">
          <div className="text-xs font-medium text-red-700 uppercase tracking-wider">Failed Attempts</div>
          <div className="text-2xl font-bold text-red-900 mt-1">{data?.summary.failedLogins ?? "—"}</div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-amber-50 p-1 border border-amber-200/70">
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              activeTab === "users"
                ? "bg-white text-amber-950 shadow-sm"
                : "text-amber-800/80 hover:text-amber-950"
            }`}
          >
            <FontAwesomeIcon icon={faUsers} className="mr-2" />
            All Users ({filteredUsers.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("logs")}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              activeTab === "logs"
                ? "bg-white text-amber-950 shadow-sm"
                : "text-amber-800/80 hover:text-amber-950"
            }`}
          >
            Login History ({filteredLogs.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, Gmail, or mobile..."
              className="w-full rounded-xl border border-gray-300 pl-8 pr-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-60"
          >
            <FontAwesomeIcon icon={faArrowsRotate} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="py-8 text-center text-sm text-gray-500">Loading stored user &amp; login records...</div>
      ) : activeTab === "users" ? (
        <div className="overflow-x-auto rounded-2xl border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Gmail</th>
                <th className="px-4 py-3">Mobile No.</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Logins</th>
                <th className="px-4 py-3">Last Login</th>
                <th className="px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-gray-500">
                    No user accounts recorded yet.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.uid} className="hover:bg-amber-50/40">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      <div>
                        {u.displayName}
                        {u.username ? <span className="ml-1.5 text-xs font-normal text-amber-700">@{u.username}</span> : null}
                      </div>
                      <div className="text-xs text-gray-400 font-mono">{u.uid}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{u.email || "—"}</td>
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{u.mobile || "—"}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                        {u.authMethod}
                      </span>
                    </td>
                    <td className="px-4 py-3 uppercase text-xs font-semibold text-gray-700">{u.plan}</td>
                    <td className="px-4 py-3 font-semibold text-gray-900">{u.loginCount}</td>
                    <td className="px-4 py-3 text-gray-600">{formatDateTime(u.lastLoginAt)}</td>
                    <td className="px-4 py-3 text-gray-600">{formatDateTime(u.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
              <tr>
                <th className="px-4 py-3">User / Email</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Device / Browser</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                    No login events recorded yet.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-amber-50/40">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">
                        {log.displayName}
                        {log.username ? <span className="ml-1.5 text-xs font-normal text-amber-700">@{log.username}</span> : null}
                      </div>
                      <div className="text-xs text-gray-500">
                        {[log.email, log.mobile].filter(Boolean).join(" · ") || "—"}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                        {log.authMethod}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {log.status === "success" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <FontAwesomeIcon icon={faCircleCheck} />
                          Success
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                          <FontAwesomeIcon icon={faCircleXmark} />
                          Failed{log.reason ? ` (${log.reason})` : ""}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{formatDateTime(log.loggedInAt)}</td>
                    <td className="px-4 py-3 text-xs text-gray-500 max-w-xs truncate" title={log.userAgent}>
                      {log.userAgent}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
