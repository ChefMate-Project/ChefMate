"use client";

import React from "react";
import { SidebarLayout } from "../components/SidebarLayout";
import { ProtectedRoute } from "../components/ProtectedRoute";
import { DailyTracker } from "../components/DailyTracker";
import { useRouter } from "next/navigation";

export default function TrackerPage() {
  const router = useRouter();

  return (
    <ProtectedRoute>
      <SidebarLayout>
        <div className="min-h-screen bg-gradient-to-b from-amber-50/40 via-white to-amber-50/20 px-4 sm:px-8 py-6 sm:py-8">
          <DailyTracker
            onNavigateToAssistant={() => router.push("/assistant")}
          />
        </div>
      </SidebarLayout>
    </ProtectedRoute>
  );
}

