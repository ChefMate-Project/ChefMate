"use client";

import React, { useState } from "react";
import { SidebarLayout } from "../components/SidebarLayout";
import { ProtectedRoute } from "../components/ProtectedRoute";
import { KitchenAssistant } from "../components/KitchenAssistant";
import { DailyTracker } from "../components/DailyTracker";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faKitchenSet, faChartPie } from "@fortawesome/free-solid-svg-icons";

export default function AssistantPage() {
  const [activeTab, setActiveTab] = useState<"assistant" | "tracker">("assistant");

  return (
    <ProtectedRoute>
      <SidebarLayout>
        <div className="min-h-screen bg-gradient-to-b from-amber-50/40 via-white to-amber-50/20 px-4 sm:px-8 py-6 sm:py-8">
          {/* Top Switcher Tabs */}
          <div className="max-w-5xl mx-auto mb-6 flex justify-center">
            <div className="inline-flex rounded-2xl bg-amber-100/80 p-1.5 border border-amber-200/80 shadow-xs">
              <button
                type="button"
                onClick={() => setActiveTab("assistant")}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
                  activeTab === "assistant"
                    ? "bg-white text-amber-950 shadow-xs"
                    : "text-amber-900/70 hover:text-amber-950"
                }`}
              >
                <FontAwesomeIcon icon={faKitchenSet} className="text-amber-600" />
                <span>Kitchen Assistant</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("tracker")}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
                  activeTab === "tracker"
                    ? "bg-white text-amber-950 shadow-xs"
                    : "text-amber-900/70 hover:text-amber-950"
                }`}
              >
                <FontAwesomeIcon icon={faChartPie} className="text-amber-600" />
                <span>Daily Tracker</span>
              </button>
            </div>
          </div>

          {activeTab === "assistant" ? (
            <KitchenAssistant
              onMealLogged={() => {}}
              onNavigateToTracker={() => setActiveTab("tracker")}
            />
          ) : (
            <DailyTracker
              onNavigateToAssistant={() => setActiveTab("assistant")}
            />
          )}
        </div>
      </SidebarLayout>
    </ProtectedRoute>
  );
}

