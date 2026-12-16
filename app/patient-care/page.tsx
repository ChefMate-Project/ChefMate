"use client";

import React from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "../components/ProtectedRoute";
import { SidebarLayout } from "../components/SidebarLayout";

const PatientCareSection = dynamic(
  () => import("../components/PatientCareSection").then((m) => m.PatientCareSection),
  { ssr: false }
);

export default function PatientCarePage() {
  const router = useRouter();

  return (
    <ProtectedRoute>
      <SidebarLayout>
        <div className="min-h-screen bg-[#fffbeb]/50 px-4 sm:px-8 py-6">
          <PatientCareSection onNavigateToTracker={() => router.push("/tracker")} />
        </div>
      </SidebarLayout>
    </ProtectedRoute>
  );
}
