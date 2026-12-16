"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { useAuth } from "../context/AuthContext";
import { useEffectivePlan } from "../context/PlanDebugContext";
import { auth } from "../lib/backend/client";

const ChatWindow = dynamic(() => import("./ChatWindow").then((m) => m.ChatWindow), { ssr: false });
const ChatSidebar = dynamic(() => import("./ChatSidebar").then((m) => m.ChatSidebar), { ssr: false });
const KitchenAssistant = dynamic(() => import("./KitchenAssistant").then((m) => m.KitchenAssistant), { ssr: false });
const DailyTracker = dynamic(() => import("./DailyTracker").then((m) => m.DailyTracker), { ssr: false });
const PatientCareSection = dynamic(() => import("./PatientCareSection").then((m) => m.PatientCareSection), { ssr: false });
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faComments, faKitchenSet, faChartPie, faHeartPulse, faCartShopping } from "@fortawesome/free-solid-svg-icons";
import { useCart } from "../context/CartContext";

async function fetchWithAuth(url: string, options: RequestInit = {}) {
  const user = auth?.currentUser;
  if (!user) throw new Error("Not authenticated");
  const token = await user.getSessionToken();
  return fetch(url, {
    ...options,
    headers: { ...(options.headers || {}), Authorization: `Bearer ${token}` },
  });
}

export const HomeClient = () => {
  const chatWindowRef = useRef<any>();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [windowWidth, setWindowWidth] = useState<number | null>(null);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [plan, setPlan] = useState<"free" | "pro">("pro");
  const [chatListRefreshKey, setChatListRefreshKey] = useState(0);
  const [activeView, setActiveView] = useState<"chat" | "assistant" | "tracker" | "patient">("chat");
  const { user } = useAuth();
  const { items: cartItems, openCart } = useCart();

  const fetchPlan = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetchWithAuth("/api/me");
      if (res.ok) {
        const data = await res.json();
        setPlan(data.plan || "free");
      }
    } catch {
      setPlan("free");
    }
  }, [user]);

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan]);

  const handleChatsChange = useCallback(() => {
    setChatListRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const updateSidebarState = () => {
      const width = window.innerWidth;
      setWindowWidth(width);
      if (width < 768) {
        setIsSidebarOpen(false);
      }
    };

    updateSidebarState();
    window.addEventListener("resize", updateSidebarState);

    return () => {
      window.removeEventListener("resize", updateSidebarState);
    };
  }, []);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const effectivePlan = useEffectivePlan(plan);

  const isMobileOverlay = windowWidth !== null && windowWidth < 768;
  const sidebarClass =
    isSidebarOpen && windowWidth !== null && windowWidth >= 768
      ? "ml-64" // How much should the cental UI slide to the right when the sidebar is opened
      : "ml-0";

  return (
    <div className="flex h-screen relative">
      <ChatSidebar
        focusInput={() => chatWindowRef.current?.focusInput?.()}
        isSidebarOpen={isSidebarOpen}
        toggleSidebar={toggleSidebar}
        chatWindowRef={chatWindowRef}
        currentChatId={effectivePlan === "pro" ? currentChatId : undefined}
        onSelectChat={effectivePlan === "pro" ? setCurrentChatId : undefined}
        onNewChat={effectivePlan === "pro" ? () => setCurrentChatId(null) : undefined}
        plan={effectivePlan}
        onChatsChange={effectivePlan === "pro" ? handleChatsChange : undefined}
        chatListRefreshKey={effectivePlan === "pro" ? chatListRefreshKey : 0}
      />

      {isSidebarOpen && isMobileOverlay && (
        <div
          className="absolute inset-0 bg-black bg-opacity-50 z-10 md:hidden"
          onClick={toggleSidebar}
        ></div>
      )}

      <div className={`transition-all duration-300 flex-grow flex flex-col h-screen overflow-hidden ${sidebarClass}`}>
        {/* Top Feature Mode Switcher */}
        <header className="sticky top-0 z-10 bg-amber-50/80 backdrop-blur-md border-b border-amber-100/90 px-4 py-2.5 flex items-center justify-between">
          <div className={`flex items-center gap-2 ${isSidebarOpen && !isMobileOverlay ? "pl-2" : "pl-14"}`}>
            <span className="font-extrabold text-amber-950 tracking-tight text-lg hidden sm:inline">
              ChefMate
            </span>
          </div>

          <div className="inline-flex rounded-xl bg-amber-100/80 p-1 border border-amber-200/80 shadow-xs overflow-x-auto max-w-full whitespace-nowrap">
            <button
              type="button"
              onClick={() => setActiveView("chat")}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                activeView === "chat"
                  ? "bg-white text-amber-950 shadow-xs"
                  : "text-amber-800/80 hover:text-amber-950"
              }`}
            >
              <FontAwesomeIcon icon={faComments} className="text-amber-600" />
              <span>AI Chat</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView("assistant")}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                activeView === "assistant"
                  ? "bg-white text-amber-950 shadow-xs"
                  : "text-amber-800/80 hover:text-amber-950"
              }`}
            >
              <FontAwesomeIcon icon={faKitchenSet} className="text-amber-600" />
              <span>Kitchen Assistant</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView("tracker")}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                activeView === "tracker"
                  ? "bg-white text-amber-950 shadow-xs"
                  : "text-amber-800/80 hover:text-amber-950"
              }`}
            >
              <FontAwesomeIcon icon={faChartPie} className="text-amber-600" />
              <span>Daily Tracker</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView("patient")}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                activeView === "patient"
                  ? "bg-emerald-700 text-white shadow-xs"
                  : "text-emerald-800 hover:text-emerald-950"
              }`}
            >
              <FontAwesomeIcon
                icon={faHeartPulse}
                className={activeView === "patient" ? "text-emerald-200" : "text-emerald-600"}
              />
              <span>Patient Diet</span>
            </button>
            <button
              type="button"
              onClick={openCart}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 shrink-0 text-amber-900 hover:bg-white/80 hover:text-amber-950"
              title="Open Grocery Cart & Compare Blinkit vs Zepto"
            >
              <FontAwesomeIcon icon={faCartShopping} className="text-amber-700" />
              <span>Cart</span>
              {cartItems.length > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">
                  {cartItems.length}
                </span>
              )}
            </button>
          </div>
          <div className="w-8 hidden sm:block" />
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto">
          {activeView === "chat" && (
            <ChatWindow
              ref={chatWindowRef}
              isSidebarOpen={isSidebarOpen}
              chatId={effectivePlan === "pro" ? currentChatId : undefined}
              plan={effectivePlan}
              onChatIdChange={effectivePlan === "pro" ? setCurrentChatId : undefined}
              onChatsChange={effectivePlan === "pro" ? handleChatsChange : undefined}
            />
          )}

          {activeView === "assistant" && (
            <div className="px-4 sm:px-8 py-6">
              <KitchenAssistant
                onMealLogged={() => {}}
                onNavigateToTracker={() => setActiveView("tracker")}
              />
            </div>
          )}

          {activeView === "tracker" && (
            <div className="px-4 sm:px-8 py-6">
              <DailyTracker
                onNavigateToAssistant={() => setActiveView("assistant")}
              />
            </div>
          )}

          {activeView === "patient" && (
            <div className="px-4 sm:px-8 py-6">
              <PatientCareSection
                onNavigateToTracker={() => setActiveView("tracker")}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};