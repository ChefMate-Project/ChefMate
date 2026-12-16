"use client";

import React, { useState, useEffect, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faUtensils,
  faPlus,
  faMinus,
  faCheck,
  faFire,
  faWeightScale,
  faChartPie,
  faBookmark,
  faCircleCheck,
  faKitchenSet,
  faGear,
  faKey,
  faBolt,
  faClock,
  faChevronRight,
  faChevronLeft,
  faEye,
  faEyeSlash,
  faPlay,
  faPause,
  faRotateLeft,
  faPrint,
  faCartShopping,
  faHeart,
  faExpand,
  faCopy,
  faBookBookmark,
} from "@fortawesome/free-solid-svg-icons";
import { logMeal } from "../stores/trackerStore";
import type { AssistantRecipeResponse } from "../types";
import { useCart } from "../../app/context/CartContext";
import { isIngredientMissingFromPantry } from "../../app/lib/groceryCatalog";

interface KitchenAssistantProps {
  onMealLogged?: () => void;
  onNavigateToTracker?: () => void;
}

const POPULAR_INGREDIENTS = [
  "Paneer",
  "Tomatoes",
  "Onions",
  "Potatoes",
  "Basmati Rice",
  "Lentils (Dal)",
  "Spinach (Palak)",
  "Green Peas",
  "Ginger & Garlic",
  "Eggs",
  "Chicken",
  "Bell Peppers",
  "Cauliflower",
  "Cumin Seeds",
];

interface AISettings {
  provider: "ollama" | "openai" | "google" | "groq" | "deepseek" | "anthropic";
  apiKey: string;
  model: string;
}

const DEFAULT_MODELS: Record<string, string> = {
  ollama: "qwen2.5:3b",
  openai: "gpt-4o-mini",
  google: "gemini-3.5-flash-lite",
  groq: "llama-3.3-70b-versatile",
  deepseek: "deepseek-chat",
  anthropic: "claude-3-5-sonnet-20241022",
};

const STORAGE_KEY_FAVORITES = "chefmate_favorite_recipes";

export const KitchenAssistant: React.FC<KitchenAssistantProps> = ({
  onMealLogged,
  onNavigateToTracker,
}) => {
  // Input State
  const [ingredients, setIngredients] = useState<string[]>([
    "Paneer",
    "Tomatoes",
    "Onions",
    "Ginger & Garlic",
  ]);
  const [inputValue, setInputValue] = useState("");
  const [servings, setServings] = useState<number>(4);
  const [dietPreference, setDietPreference] = useState<string>("Vegetarian");
  const [cookingOil, setCookingOil] = useState<string>("Desi Ghee");

  // Output State: Multiple meals support!
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [recipes, setRecipes] = useState<AssistantRecipeResponse[]>([]);
  const [selectedMealIndex, setSelectedMealIndex] = useState<number>(0);

  // Active Cooking State
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});
  const [macroViewMode, setMacroViewMode] = useState<"perServing" | "total">("perServing");
  const [loggedNotification, setLoggedNotification] = useState<string | null>(null);
  const [currentServingsScale, setCurrentServingsScale] = useState<number>(4);

  const { addItem, addItems, isInCart, openCart } = useCart();

  // Favorites / Cookbook State
  const [savedFavorites, setSavedFavorites] = useState<AssistantRecipeResponse[]>([]);
  const [showFavoritesModal, setShowFavoritesModal] = useState<boolean>(false);

  // Feature 1: Interactive Cooking Mode & Timer State
  const [showCookingMode, setShowCookingMode] = useState<boolean>(false);
  const [activeCookStep, setActiveCookStep] = useState<number>(0);
  const [timerSeconds, setTimerSeconds] = useState<number>(300); // 5 mins default
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [showIngredientsSheet, setShowIngredientsSheet] = useState<boolean>(false);

  // Feature 2: Shopping List Modal State
  const [showShoppingModal, setShowShoppingModal] = useState<boolean>(false);
  const [shoppingChecked, setShoppingChecked] = useState<Record<number, boolean>>({});
  const [shoppingCopied, setShoppingCopied] = useState<boolean>(false);

  // AI Provider & API Key Settings State
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showKeyPassword, setShowKeyPassword] = useState<boolean>(false);
  const [aiSettings, setAiSettings] = useState<AISettings>({
    provider: "ollama",
    apiKey: "",
    model: "qwen2.5:3b",
  });
  const [settingsSavedBadge, setSettingsSavedBadge] = useState<string | null>(null);

  // Load API Key Settings & Saved Favorites from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("chefmate_ai_settings");
      if (saved) {
        const parsed = JSON.parse(saved);
        setAiSettings({
          provider: parsed.provider || "ollama",
          apiKey: parsed.apiKey || "",
          model: parsed.model || DEFAULT_MODELS[parsed.provider || "ollama"] || "qwen2.5:3b",
        });
      }
      const favs = localStorage.getItem(STORAGE_KEY_FAVORITES);
      if (favs) {
        setSavedFavorites(JSON.parse(favs));
      }
    } catch {}
  }, []);

  // Timer Tick Effect for Cooking Mode
  useEffect(() => {
    let interval: any = null;
    if (timerRunning && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev - 1);
      }, 1000);
    } else if (timerSeconds === 0 && timerRunning) {
      setTimerRunning(false);
      // Play brief audible alert or notification if supported
      try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5 note
        osc.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.6);
      } catch {}
    }
    return () => clearInterval(interval);
  }, [timerRunning, timerSeconds]);

  const saveAiSettings = (newSettings: AISettings) => {
    setAiSettings(newSettings);
    try {
      localStorage.setItem("chefmate_ai_settings", JSON.stringify(newSettings));
      setSettingsSavedBadge("Settings saved!");
      setTimeout(() => setSettingsSavedBadge(null), 3000);
    } catch {}
  };

  // Toggle Favorite
  const handleToggleFavorite = (recipeToSave: AssistantRecipeResponse) => {
    const isFav = savedFavorites.some((f) => f.title === recipeToSave.title);
    let updated: AssistantRecipeResponse[];
    if (isFav) {
      updated = savedFavorites.filter((f) => f.title !== recipeToSave.title);
    } else {
      updated = [recipeToSave, ...savedFavorites];
    }
    setSavedFavorites(updated);
    try {
      localStorage.setItem(STORAGE_KEY_FAVORITES, JSON.stringify(updated));
    } catch {}
  };

  // Add ingredient tag
  const handleAddIngredient = (itemToAdd?: string) => {
    const val = (itemToAdd || inputValue).trim();
    if (!val) return;

    const parts = val
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const updated = [...ingredients];
    for (const part of parts) {
      if (!updated.some((existing) => existing.toLowerCase() === part.toLowerCase())) {
        updated.push(part);
      }
    }

    setIngredients(updated);
    if (!itemToAdd) setInputValue("");
  };

  const handleRemoveIngredient = (indexToRemove: number) => {
    setIngredients(ingredients.filter((_, idx) => idx !== indexToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      handleAddIngredient();
    }
  };

  // Generate All Possible Recipes via API
  const handleGenerateRecipe = async () => {
    const pendingParts = inputValue
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    const effectiveIngredients = [...ingredients];
    for (const part of pendingParts) {
      if (!effectiveIngredients.some((existing) => existing.toLowerCase() === part.toLowerCase())) {
        effectiveIngredients.push(part);
      }
    }
    if (pendingParts.length > 0) {
      setIngredients(effectiveIngredients);
      setInputValue("");
    }

    if (effectiveIngredients.length === 0) {
      setError("Please add at least one ingredient you have on hand.");
      return;
    }

    setLoading(true);
    setError(null);
    setLoggedNotification(null);
    setCheckedIngredients({});
    setCompletedSteps({});

    try {
      const requestPayload: any = {
        ingredients: effectiveIngredients,
        servings,
        dietaryPreferences: dietPreference ? [dietPreference] : [],
        cookingOil,
      };

      if (aiSettings.apiKey && aiSettings.apiKey.trim().length > 0) {
        requestPayload.apiKey = aiSettings.apiKey.trim();
        requestPayload.provider = aiSettings.provider;
        requestPayload.model = aiSettings.model || DEFAULT_MODELS[aiSettings.provider];
      }

      const res = await fetch("/api/assistant/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestPayload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate recipes.");
      }

      const mealsList: AssistantRecipeResponse[] = Array.isArray(data.recipes) && data.recipes.length > 0
        ? data.recipes
        : data.recipe
        ? [data.recipe]
        : [];

      if (mealsList.length === 0) {
        throw new Error("No recipes were returned. Please try again.");
      }

      setRecipes(mealsList);
      setSelectedMealIndex(0);
      setCurrentServingsScale(mealsList[0].servings || servings);
    } catch (err: any) {
      setError(err?.message || "An error occurred while generating meals. Please check your connection or API key.");
    } finally {
      setLoading(false);
    }
  };

  // Currently active selected meal
  const activeRecipe: AssistantRecipeResponse | null =
    recipes.length > 0 ? recipes[selectedMealIndex] || recipes[0] : null;

  // Dynamic Scale on the fly without server call
  const handleScaleChange = (newServings: number) => {
    if (!activeRecipe) return;
    const clamped = Math.max(1, Math.min(20, newServings));
    setCurrentServingsScale(clamped);
  };

  const scaleRatio = activeRecipe ? currentServingsScale / (activeRecipe.servings || 1) : 1;

  const scaledTotalWeightGrams = activeRecipe
    ? Math.round((activeRecipe.totalWeightGrams || 800) * scaleRatio)
    : 0;

  const scaledIngredients = activeRecipe
    ? activeRecipe.ingredients.map((ing) => {
        const scaledQty = Math.round(ing.quantity * scaleRatio * 10) / 10;
        let display = ing.display;
        if (ing.unit) {
          display = `${scaledQty}${ing.unit ? ` ${ing.unit}` : ""} ${ing.name}${ing.notes ? `, ${ing.notes}` : ""}`;
        }
        const isMissing = isIngredientMissingFromPantry(
          ing.name,
          ingredients,
          cookingOil
        );
        return {
          ...ing,
          scaledQuantity: scaledQty,
          scaledDisplay: display,
          isMissing,
        };
      })
    : [];

  const missingRecipeIngredients = scaledIngredients.filter((ing) => ing.isMissing);

  const scaledNutrition = activeRecipe
    ? {
        total: {
          calories: Math.round(activeRecipe.nutrition.total.calories * scaleRatio),
          protein: Math.round(activeRecipe.nutrition.total.protein * scaleRatio * 10) / 10,
          carbs: Math.round(activeRecipe.nutrition.total.carbs * scaleRatio * 10) / 10,
          fat: Math.round(activeRecipe.nutrition.total.fat * scaleRatio * 10) / 10,
        },
        perServing: activeRecipe.nutrition.perServing,
      }
    : null;

  const handleSelectMeal = (idx: number) => {
    setSelectedMealIndex(idx);
    setCheckedIngredients({});
    setCompletedSteps({});
    if (recipes[idx]) {
      setCurrentServingsScale(recipes[idx].servings || servings);
    }
  };

  const handleLogMeal = (portionCount: number = 1) => {
    if (!activeRecipe || !scaledNutrition) return;

    logMeal({
      date: new Date().toISOString().split("T")[0],
      title: activeRecipe.title,
      servings: portionCount,
      totalWeightGrams: Math.round((scaledTotalWeightGrams / currentServingsScale) * portionCount),
      calories: Math.round(scaledNutrition.perServing.calories * portionCount),
      protein: Math.round(scaledNutrition.perServing.protein * portionCount * 10) / 10,
      carbs: Math.round(scaledNutrition.perServing.carbs * portionCount * 10) / 10,
      fat: Math.round(scaledNutrition.perServing.fat * portionCount * 10) / 10,
    });

    setLoggedNotification(
      `Logged ${portionCount} serving of "${activeRecipe.title}" (${Math.round(scaledNutrition.perServing.calories * portionCount)} kcal, ${scaledNutrition.perServing.protein * portionCount}g protein) to Daily Tracker!`
    );

    if (onMealLogged) onMealLogged();
    setTimeout(() => setLoggedNotification(null), 5000);
  };

  // Copy Grocery List to Clipboard
  const handleCopyShoppingList = () => {
    if (!activeRecipe) return;
    const text = `🛒 ChefMate Grocery List for ${activeRecipe.title} (${currentServingsScale} Servings):\n` +
      scaledIngredients.map((ing) => `- [ ] ${ing.scaledDisplay}`).join("\n") +
      `\n\nTotal Estimated Food: ~${scaledTotalWeightGrams}g`;
    navigator.clipboard.writeText(text);
    setShoppingCopied(true);
    setTimeout(() => setShoppingCopied(false), 3000);
  };

  // Format Timer mm:ss
  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const isCurrentFavorite = activeRecipe
    ? savedFavorites.some((f) => f.title === activeRecipe.title)
    : false;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-8 pb-16">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-amber-500/15 via-amber-100/50 to-amber-500/10 border border-amber-200 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold tracking-wide uppercase">
                <FontAwesomeIcon icon={faKitchenSet} className="text-amber-600" />
                Kitchen Assistant
              </span>
              {aiSettings.apiKey ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
                  <FontAwesomeIcon icon={faBolt} className="text-emerald-600" />
                  Cloud AI ({aiSettings.provider})
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
                  🏠 Local Ollama
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-amber-950 tracking-tight">
              Cook with What You Have
            </h1>
            <p className="text-amber-900/80 text-sm sm:text-base mt-1.5 max-w-2xl leading-relaxed">
              Enter your ingredients on hand, select your serving count, and ChefMate will discover <strong>all possible authentic meals</strong> you can make — with interactive step timer, grocery export, and nutrition tracking.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {savedFavorites.length > 0 && (
              <button
                onClick={() => setShowFavoritesModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-100/70 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-xs"
              >
                <FontAwesomeIcon icon={faHeart} className="text-rose-500" />
                <span>Cookbook ({savedFavorites.length})</span>
              </button>
            )}
            <button
              onClick={() => setShowSettings((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-amber-200 hover:bg-amber-50 text-amber-900 rounded-xl text-xs sm:text-sm font-semibold shadow-xs transition-all"
              title="Configure API Keys & AI Provider"
            >
              <FontAwesomeIcon icon={faGear} className="text-amber-600" />
              <span>AI Settings</span>
            </button>
            {onNavigateToTracker && (
              <button
                onClick={onNavigateToTracker}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-xs transition-all"
              >
                <FontAwesomeIcon icon={faChartPie} />
                <span>Daily Tracker</span>
              </button>
            )}
          </div>
        </div>

        {/* AI PROVIDER & API KEY DRAWER */}
        {showSettings && (
          <div className="mt-6 pt-6 border-t border-amber-200/80 bg-white/90 p-5 rounded-2xl border shadow-sm space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-950 font-bold text-sm sm:text-base">
                <FontAwesomeIcon icon={faKey} className="text-amber-600" />
                <span>AI Model & API Key Configuration</span>
              </div>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="text-stone-400 hover:text-stone-600 text-sm font-bold px-2 py-1"
              >
                ✕ Close
              </button>
            </div>
            <p className="text-xs text-stone-600">
              Run free with local Ollama on your machine or plug in an API key (Groq, OpenAI, Gemini, DeepSeek, etc.) for ultra-fast cloud meal generation. Keys are stored locally in your browser.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-amber-900 mb-1.5">
                  Provider
                </label>
                <select
                  value={aiSettings.provider}
                  onChange={(e) => {
                    const prov = e.target.value as any;
                    saveAiSettings({
                      ...aiSettings,
                      provider: prov,
                      model: DEFAULT_MODELS[prov] || "",
                    });
                  }}
                  className="w-full px-3 py-2 bg-amber-50/50 border border-amber-200 rounded-xl text-xs sm:text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="ollama">🏠 Local Ollama (qwen2.5:3b)</option>
                  <option value="groq">⚡ Groq (Ultra-Fast llama-3.3)</option>
                  <option value="openai">🤖 OpenAI (gpt-4o / gpt-4o-mini)</option>
                  <option value="google">💎 Google Gemini (gemini-3.5-flash-lite)</option>
                  <option value="deepseek">🐋 DeepSeek (deepseek-chat)</option>
                  <option value="anthropic">🧠 Anthropic (Claude 3.5 Sonnet)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-amber-900 mb-1.5 flex items-center justify-between">
                  <span>API Key {aiSettings.provider === "ollama" ? "(Optional for Local)" : "(Required for Cloud)"}</span>
                </label>
                <div className="relative">
                  <input
                    type={showKeyPassword ? "text" : "password"}
                    value={aiSettings.apiKey}
                    onChange={(e) =>
                      saveAiSettings({ ...aiSettings, apiKey: e.target.value })
                    }
                    placeholder={
                      aiSettings.provider === "groq"
                        ? "gsk_..."
                        : aiSettings.provider === "openai"
                        ? "sk-..."
                        : aiSettings.provider === "google"
                        ? "AIzaSy..."
                        : "Enter API Key"
                    }
                    className="w-full pl-3 pr-10 py-2 bg-amber-50/50 border border-amber-200 rounded-xl text-xs sm:text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKeyPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 text-xs"
                  >
                    <FontAwesomeIcon icon={showKeyPassword ? faEyeSlash : faEye} />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-amber-900 mb-1.5">
                  Model ID
                </label>
                <input
                  type="text"
                  value={aiSettings.model}
                  onChange={(e) =>
                    saveAiSettings({ ...aiSettings, model: e.target.value })
                  }
                  placeholder={DEFAULT_MODELS[aiSettings.provider]}
                  className="w-full px-3 py-2 bg-amber-50/50 border border-amber-200 rounded-xl text-xs sm:text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-emerald-700 font-semibold">
                {settingsSavedBadge || ""}
              </span>
              {aiSettings.apiKey && (
                <button
                  type="button"
                  onClick={() =>
                    saveAiSettings({
                      provider: "ollama",
                      apiKey: "",
                      model: "qwen2.5:3b",
                    })
                  }
                  className="text-xs text-rose-600 hover:underline font-medium"
                >
                  Reset to Local Ollama
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* CORE USER INPUT CARD */}
      <div className="bg-white border border-amber-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <h2 className="text-lg font-bold text-amber-950 flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-amber-500 text-white text-xs flex items-center justify-center font-bold">
            1
          </span>
          Enter Ingredients on Hand
        </h2>

        {/* Input Bar */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-grow">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g. Paneer, Tomatoes, Potatoes, Rice (press Enter or comma)"
              className="w-full px-4 py-3 bg-amber-50/40 border border-amber-200 rounded-2xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm sm:text-base transition-all"
            />
          </div>
          <button
            type="button"
            onClick={() => handleAddIngredient()}
            className="px-5 py-3 bg-amber-700 hover:bg-amber-800 text-white font-semibold rounded-2xl text-sm flex items-center justify-center gap-2 shadow-sm transition-all shrink-0"
          >
            <FontAwesomeIcon icon={faPlus} className="text-xs" />
            Add Ingredient
          </button>
        </div>

        {/* Current Ingredient Tags */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-900/70">
              Selected Ingredients ({ingredients.length})
            </span>
            {ingredients.length > 0 && (
              <button
                type="button"
                onClick={() => setIngredients([])}
                className="text-xs text-amber-700 hover:text-amber-900 underline font-medium"
              >
                Clear all
              </button>
            )}
          </div>
          {ingredients.length === 0 ? (
            <p className="text-xs italic text-stone-400 py-1">
              No ingredients added yet. Type an ingredient above or tap quick suggestions below.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {ingredients.map((ing, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-100/80 border border-amber-200 text-amber-950 font-medium rounded-xl text-xs sm:text-sm shadow-xs"
                >
                  {ing}
                  <button
                    type="button"
                    onClick={() => handleRemoveIngredient(idx)}
                    className="w-4 h-4 rounded-full flex items-center justify-center text-amber-700 hover:text-amber-950 hover:bg-amber-200/80 transition-colors"
                    aria-label={`Remove ${ing}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Quick Pantry Add Chips */}
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 block mb-2">
            Quick Add Staples & Produce
          </span>
          <div className="flex flex-wrap gap-1.5">
            {POPULAR_INGREDIENTS.map((item) => {
              const alreadyHas = ingredients.some(
                (i) => i.toLowerCase() === item.toLowerCase()
              );
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleAddIngredient(item)}
                  disabled={alreadyHas}
                  className={`text-xs px-2.5 py-1 rounded-lg border transition-all ${
                    alreadyHas
                      ? "bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed"
                      : "bg-white text-stone-700 border-amber-200/70 hover:bg-amber-50 hover:border-amber-300"
                  }`}
                >
                  + {item}
                </button>
              );
            })}
          </div>
        </div>

        <hr className="border-amber-100" />

        {/* Number of People & Preferences */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          {/* Servings Stepper */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-amber-900/80">
              Number of People (Serving Size)
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setServings((s) => Math.max(1, s - 1))}
                className="w-10 h-10 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 flex items-center justify-center font-bold text-base transition-colors"
                aria-label="Decrease servings"
              >
                <FontAwesomeIcon icon={faMinus} />
              </button>
              <div className="w-16 py-2 text-center text-xl font-extrabold text-amber-950 bg-amber-50/60 border border-amber-200 rounded-xl">
                {servings}
              </div>
              <button
                type="button"
                onClick={() => setServings((s) => Math.min(20, s + 1))}
                className="w-10 h-10 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 flex items-center justify-center font-bold text-base transition-colors"
                aria-label="Increase servings"
              >
                <FontAwesomeIcon icon={faPlus} />
              </button>
            </div>
            <div className="flex gap-1 pt-1">
              {[1, 2, 4, 6, 8].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setServings(num)}
                  className={`px-2 py-0.5 text-xs rounded-md border ${
                    servings === num
                      ? "bg-amber-700 text-white border-amber-700 font-semibold"
                      : "bg-white text-stone-600 border-stone-200 hover:bg-amber-50"
                  }`}
                >
                  {num}p
                </button>
              ))}
            </div>
          </div>

          {/* Diet Preferences */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-amber-900/80">
              Dietary Preference
            </label>
            <select
              value={dietPreference}
              onChange={(e) => setDietPreference(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-amber-50/40 border border-amber-200 rounded-xl text-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="Vegetarian">Vegetarian</option>
              <option value="Jain">Jain (No Onion/Garlic)</option>
              <option value="High-Protein">High-Protein</option>
              <option value="Low-Carb">Low-Carb / Keto</option>
              <option value="Dairy-Free">Dairy-Free</option>
              <option value="Any">Standard / No Restriction</option>
            </select>
            <span className="text-xs text-stone-500 block">
              Helps ChefMate tailor spices and preparation style.
            </span>
          </div>

          {/* Cooking Oil */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-amber-900/80">
              Pantry Cooking Fat
            </label>
            <select
              value={cookingOil}
              onChange={(e) => setCookingOil(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-amber-50/40 border border-amber-200 rounded-xl text-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="Desi Ghee">Desi Ghee</option>
              <option value="Mustard Oil">Mustard Oil</option>
              <option value="Olive Oil">Olive Oil</option>
              <option value="Coconut Oil">Coconut Oil</option>
              <option value="Butter">Butter</option>
              <option value="Vegetable Oil">Sunflower / Groundnut Oil</option>
            </select>
            <span className="text-xs text-stone-500 block">
              Used as the base tempering medium.
            </span>
          </div>
        </div>

        {/* Error Notice */}
        {error && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-sm">
            {error}
          </div>
        )}

        {/* Submit Button */}
        <div className="pt-2 space-y-3">
          <button
            type="button"
            onClick={handleGenerateRecipe}
            disabled={loading || (ingredients.length === 0 && inputValue.trim().length === 0)}
            className={`w-full py-4 px-5 rounded-2xl font-bold text-base sm:text-lg flex items-center justify-center gap-3 shadow-md transition-all ${
              loading
                ? "bg-amber-800 text-white cursor-wait shadow-amber-900/25"
                : ingredients.length === 0 && inputValue.trim().length === 0
                ? "bg-amber-100 text-amber-800/75 border border-amber-300 cursor-not-allowed shadow-none"
                : "bg-amber-700 hover:bg-amber-800 text-white active:scale-[0.99] shadow-amber-900/20"
            }`}
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
                <span>ChefMate is generating meals... Please wait</span>
              </>
            ) : (
              <>
                <FontAwesomeIcon icon={faUtensils} />
                <span>
                  {ingredients.length === 0 && inputValue.trim().length === 0
                    ? "Select or Add Ingredients to Generate Meals"
                    : `Generate All Possible Meals for ${servings} ${servings === 1 ? "Person" : "People"}`}
                </span>
              </>
            )}
          </button>

          {loading && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-2.5 shadow-sm"
            >
              <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-amber-950">
                <span className="flex items-center gap-2">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-600 animate-ping" />
                  Preparing your custom recipes...
                </span>
                <span className="text-amber-700 text-xs">Takes a few seconds</span>
              </div>
              <div className="w-full h-2 rounded-full bg-amber-200/80 overflow-hidden relative">
                <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 animate-shimmer" />
              </div>
              <p className="text-xs text-amber-800/80">
                Matching ingredients with {cookingOil} • Scaling for {servings}{" "}
                {servings === 1 ? "person" : "people"} • Estimating nutrition
              </p>
            </div>
          )}
        </div>
      </div>

      {/* SUCCESS LOGGED NOTIFICATION TOAST */}
      {loggedNotification && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-3 text-emerald-900 text-sm font-medium">
            <FontAwesomeIcon icon={faCircleCheck} className="text-emerald-600 text-lg" />
            <span>{loggedNotification}</span>
          </div>
          {onNavigateToTracker && (
            <button
              onClick={onNavigateToTracker}
              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors shrink-0"
            >
              Open Tracker →
            </button>
          )}
        </div>
      )}

      {/* ALL POSSIBLE MEALS SELECTOR LIST */}
      {recipes.length > 0 && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Menu Ideas ({recipes.length} Meals Found)
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-amber-950">
                All Meals You Can Create
              </h2>
            </div>
            <span className="text-xs text-stone-500 font-medium">
              Click any meal below to view scaled recipe & cooking steps
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {recipes.map((m, idx) => {
              const isSelected = idx === selectedMealIndex;
              return (
                <div
                  key={m.id || idx}
                  onClick={() => handleSelectMeal(idx)}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between text-left ${
                    isSelected
                      ? "bg-amber-50/90 border-amber-600 shadow-md ring-2 ring-amber-400/30"
                      : "bg-white border-amber-200/80 hover:border-amber-400 hover:bg-amber-50/30 shadow-xs"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                        {m.category || "Meal Option"}
                      </span>
                      <span className="text-xs text-stone-500 font-medium flex items-center gap-1">
                        <FontAwesomeIcon icon={faClock} className="text-stone-400 text-[10px]" />
                        {m.cookTime || "20 mins"}
                      </span>
                    </div>

                    <h3 className="font-bold text-amber-950 text-base leading-snug line-clamp-1">
                      {m.title}
                    </h3>
                    <p className="text-stone-600 text-xs line-clamp-2 leading-relaxed">
                      {m.description}
                    </p>
                  </div>

                  <div className="pt-3 mt-3 border-t border-amber-100 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-amber-950">
                        {m.nutrition.perServing.calories} kcal
                      </span>
                      <span className="text-stone-400">·</span>
                      <span className="font-semibold text-emerald-800">
                        {m.nutrition.perServing.protein}g P
                      </span>
                    </div>
                    <span
                      className={`font-bold flex items-center gap-1 ${
                        isSelected ? "text-amber-700" : "text-stone-500"
                      }`}
                    >
                      {isSelected ? "Cooking This" : "View"}
                      <FontAwesomeIcon icon={faChevronRight} className="text-[10px]" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* REQUIRED OUTPUT DISPLAY (3 CLEAR SECTIONS FOR SELECTED MEAL) */}
      {activeRecipe && scaledNutrition && (
        <div id="chefmate-recipe-card" className="bg-white border-2 border-amber-300 rounded-3xl p-6 sm:p-10 shadow-lg space-y-8 animate-fade-in">
          {/* Recipe Top Meta & Action Bar */}
          <div className="border-b border-amber-100 pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="text-xs font-bold tracking-wide uppercase px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                  {activeRecipe.category || "Main"}
                </span>
                <span className="text-xs font-bold tracking-wide uppercase px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800">
                  {activeRecipe.cuisine || "Indian"}
                </span>
                {activeRecipe.diet?.map((d, i) => (
                  <span
                    key={i}
                    className="text-xs font-bold tracking-wide uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800"
                  >
                    {d}
                  </span>
                ))}
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-amber-950">
                {activeRecipe.title}
              </h2>
              <p className="text-stone-600 text-sm sm:text-base mt-1">
                {activeRecipe.description}
              </p>
            </div>

            {/* Quick Actions (Cooking Mode, Grocery List, Print, Favorite, Log) */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Feature 1: Start Cooking Mode Button */}
              <button
                type="button"
                onClick={() => {
                  setActiveCookStep(0);
                  setTimerSeconds(300);
                  setTimerRunning(false);
                  setShowCookingMode(true);
                }}
                className="px-4 py-2.5 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm transition-all flex items-center gap-1.5"
                title="Start Guided Cooking Mode with Live Timer"
              >
                <FontAwesomeIcon icon={faExpand} />
                <span>Start Cooking Mode</span>
              </button>

              {/* Feature 2: Shopping List */}
              <button
                type="button"
                onClick={() => setShowShoppingModal(true)}
                className="px-3.5 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5"
                title="Generate Grocery List"
              >
                <FontAwesomeIcon icon={faCartShopping} className="text-amber-700" />
                <span className="hidden sm:inline">Shopping List</span>
              </button>

              {/* Feature 3: Print / Export Card */}
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-2.5 bg-white hover:bg-stone-50 text-stone-700 border border-stone-200 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5"
                title="Print or Export Recipe PDF"
              >
                <FontAwesomeIcon icon={faPrint} />
              </button>

              {/* Feature 4: Save to Favorites */}
              <button
                type="button"
                onClick={() => handleToggleFavorite(activeRecipe)}
                className={`px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all flex items-center gap-1.5 ${
                  isCurrentFavorite
                    ? "bg-rose-50 border-rose-300 text-rose-600"
                    : "bg-white border-stone-200 text-stone-600 hover:text-rose-600"
                }`}
                title={isCurrentFavorite ? "Saved to Favorites" : "Save to Favorites"}
              >
                <FontAwesomeIcon icon={faHeart} className={isCurrentFavorite ? "text-rose-600" : ""} />
              </button>

              {/* Log to Tracker Button */}
              <button
                type="button"
                onClick={() => handleLogMeal(1)}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm transition-all flex items-center gap-1.5"
              >
                <FontAwesomeIcon icon={faBookmark} />
                <span>Log to Tracker</span>
              </button>
            </div>
          </div>

          {/* Quick Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-amber-50/60 p-4 rounded-2xl border border-amber-100">
            <div>
              <span className="text-xs text-stone-500 uppercase tracking-wide font-semibold block">
                Serving Size
              </span>
              <span className="text-base font-bold text-amber-950">
                {currentServingsScale} {currentServingsScale === 1 ? "Person" : "People"}
              </span>
            </div>
            <div>
              <span className="text-xs text-stone-500 uppercase tracking-wide font-semibold block">
                Prep Time
              </span>
              <span className="text-base font-bold text-amber-950">{activeRecipe.prepTime}</span>
            </div>
            <div>
              <span className="text-xs text-stone-500 uppercase tracking-wide font-semibold block">
                Cook Time
              </span>
              <span className="text-base font-bold text-amber-950">{activeRecipe.cookTime}</span>
            </div>
            <div>
              <span className="text-xs text-stone-500 uppercase tracking-wide font-semibold block">
                Food Weight
              </span>
              <span className="text-base font-bold text-amber-950">
                ~{scaledTotalWeightGrams}g total
              </span>
            </div>
          </div>

          {/* SECTION 1: SCALED INGREDIENTS LIST */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-amber-600 text-white text-sm font-bold flex items-center justify-center">
                  1
                </span>
                <h3 className="text-xl font-bold text-amber-950">
                  Scaled Ingredients List
                </h3>
              </div>

              {/* Dynamic Serving Stepper on Recipe Output */}
              <div className="flex items-center gap-2 bg-amber-100/70 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold text-amber-900">
                <span>Scale for:</span>
                <button
                  type="button"
                  onClick={() => handleScaleChange(currentServingsScale - 1)}
                  className="w-6 h-6 rounded-md bg-white hover:bg-amber-200 text-amber-900 font-bold flex items-center justify-center transition-colors shadow-xs"
                  aria-label="Decrease serving size"
                >
                  -
                </button>
                <span className="font-extrabold w-4 text-center">{currentServingsScale}</span>
                <button
                  type="button"
                  onClick={() => handleScaleChange(currentServingsScale + 1)}
                  className="w-6 h-6 rounded-md bg-white hover:bg-amber-200 text-amber-900 font-bold flex items-center justify-center transition-colors shadow-xs"
                  aria-label="Increase serving size"
                >
                  +
                </button>
                <span className="text-stone-500 text-xs">people</span>
              </div>
            </div>

            {/* Combined Food Weight Highlight Badge & Missing Pantry Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 bg-amber-50 border border-amber-200 rounded-xl text-xs sm:text-sm font-medium text-amber-900">
              <div className="flex items-center gap-2.5">
                <FontAwesomeIcon icon={faWeightScale} className="text-amber-700 text-base" />
                <span>
                  <strong>Total Combined Prepared Food:</strong> ~{scaledTotalWeightGrams}g (approx.{" "}
                  {Math.round(scaledTotalWeightGrams / currentServingsScale)}g per person)
                </span>
              </div>

              {missingRecipeIngredients.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    addItems(
                      missingRecipeIngredients.map((ing) => ({
                        name: ing.name,
                        neededAmount: `${ing.scaledQuantity} ${ing.unit}`.trim(),
                        sourceRecipe: activeRecipe.title,
                      }))
                    );
                    openCart();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors shrink-0"
                >
                  <FontAwesomeIcon icon={faCartShopping} />
                  <span>
                    Order {missingRecipeIngredients.length} Missing on Blinkit / Zepto
                  </span>
                </button>
              )}
            </div>

            {/* Ingredient Checklist */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
              {scaledIngredients.map((ing, idx) => {
                const isChecked = !!checkedIngredients[idx];
                const inCart = isInCart(ing.name);
                return (
                  <div
                    key={idx}
                    onClick={() => setCheckedIngredients((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                    className={`flex items-center justify-between gap-2 p-3 rounded-xl border transition-all cursor-pointer ${
                      isChecked
                        ? "bg-stone-50 border-stone-200 text-stone-400"
                        : ing.isMissing
                        ? "bg-amber-50/70 border-amber-300 text-amber-950 hover:bg-amber-50"
                        : "bg-white border-amber-200/80 text-amber-950 hover:bg-amber-50/50"
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}}
                        className="mt-1 rounded text-amber-600 focus:ring-amber-500 w-4 h-4 cursor-pointer shrink-0"
                      />
                      <div className="min-w-0 text-sm">
                        <span className={`font-semibold block ${isChecked ? "line-through text-stone-400" : "text-amber-950"}`}>
                          {ing.scaledDisplay}
                        </span>
                        {ing.isMissing && !isChecked && (
                          <span className="inline-block text-[10px] font-bold text-amber-800 bg-amber-200/70 px-1.5 py-0.5 rounded mt-0.5">
                            Low / Not in pantry list
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (inCart) {
                          openCart();
                        } else {
                          addItem({
                            name: ing.name,
                            neededAmount: `${ing.scaledQuantity} ${ing.unit}`.trim(),
                            sourceRecipe: activeRecipe.title,
                          });
                        }
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors ${
                        inCart
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200"
                          : "bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300"
                      }`}
                      title={inCart ? "View in Grocery Cart" : "Ingredient kam hai? Cart me daalein"}
                    >
                      <FontAwesomeIcon icon={inCart ? faCheck : faCartShopping} className="text-[10px]" />
                      <span>{inCart ? "In Cart" : "+ Cart"}</span>
                    </button>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-stone-400 italic">
              Tap any ingredient to check it off, ya agar koi item kam hai to <strong>+ Cart</strong> dabakar Blinkit vs Zepto price compare karein.
            </p>
          </div>

          {/* SECTION 2: STEP-BY-STEP COOKING INSTRUCTIONS */}
          <div className="space-y-4 pt-4">
            <div className="flex items-center justify-between border-b border-amber-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-amber-600 text-white text-sm font-bold flex items-center justify-center">
                  2
                </span>
                <h3 className="text-xl font-bold text-amber-950">
                  Step-by-Step Cooking Instructions
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  setActiveCookStep(0);
                  setShowCookingMode(true);
                }}
                className="text-xs font-bold text-amber-700 hover:text-amber-950 flex items-center gap-1.5"
              >
                <FontAwesomeIcon icon={faExpand} />
                <span>Open Cooking Mode</span>
              </button>
            </div>

            <div className="space-y-3">
              {activeRecipe.instructions.map((step, idx) => {
                const isDone = !!completedSteps[idx];
                return (
                  <div
                    key={idx}
                    onClick={() => setCompletedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                    className={`flex items-start gap-3.5 p-4 rounded-2xl border transition-all cursor-pointer ${
                      isDone
                        ? "bg-emerald-50/40 border-emerald-200 text-stone-500"
                        : "bg-white border-amber-200/70 text-stone-800 hover:border-amber-400 shadow-xs"
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-xs font-bold transition-colors ${
                        isDone
                          ? "bg-emerald-600 text-white"
                          : "bg-amber-100 text-amber-900 border border-amber-300"
                      }`}
                    >
                      {isDone ? <FontAwesomeIcon icon={faCheck} /> : idx + 1}
                    </div>
                    <div className="flex-1 text-sm sm:text-base leading-relaxed pt-0.5">
                      <p className={isDone ? "line-through text-stone-400" : "font-normal"}>
                        {step}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-stone-400 italic">
              Tap any step when completed to keep your place while cooking.
            </p>
          </div>

          {/* SECTION 3: NUTRITION & MACRO BREAKDOWN */}
          <div className="space-y-4 pt-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-amber-600 text-white text-sm font-bold flex items-center justify-center">
                  3
                </span>
                <h3 className="text-xl font-bold text-amber-950">
                  Nutrition & Macro Breakdown
                </h3>
              </div>

              {/* View Toggle */}
              <div className="inline-flex rounded-xl bg-amber-100/70 p-1 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setMacroViewMode("perServing")}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                    macroViewMode === "perServing"
                      ? "bg-white text-amber-900 shadow-xs"
                      : "text-amber-800/80 hover:text-amber-950"
                  }`}
                >
                  Per Serving
                </button>
                <button
                  type="button"
                  onClick={() => setMacroViewMode("total")}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                    macroViewMode === "total"
                      ? "bg-white text-amber-900 shadow-xs"
                      : "text-amber-800/80 hover:text-amber-950"
                  }`}
                >
                  Total Recipe ({currentServingsScale}p)
                </button>
              </div>
            </div>

            {/* Macro Cards */}
            {(() => {
              const activeMacros =
                macroViewMode === "perServing"
                  ? scaledNutrition.perServing
                  : scaledNutrition.total;

              const totalCal = activeMacros.calories || 1;
              const pKcal = (activeMacros.protein || 0) * 4;
              const cKcal = (activeMacros.carbs || 0) * 4;
              const fKcal = (activeMacros.fat || 0) * 9;
              const sumKcal = pKcal + cKcal + fKcal || totalCal;

              const pPct = Math.round((pKcal / sumKcal) * 100);
              const cPct = Math.round((cKcal / sumKcal) * 100);
              const fPct = Math.max(0, 100 - pPct - cPct);

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 text-center">
                      <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-800 uppercase tracking-wide">
                        <FontAwesomeIcon icon={faFire} className="text-amber-600" />
                        Calories
                      </div>
                      <div className="text-2xl sm:text-3xl font-extrabold text-amber-950 mt-1">
                        {activeMacros.calories}
                      </div>
                      <span className="text-xs text-amber-800/70">kcal</span>
                    </div>

                    <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 text-center">
                      <div className="text-xs font-semibold text-emerald-800 uppercase tracking-wide">
                        🍗 Protein
                      </div>
                      <div className="text-2xl sm:text-3xl font-extrabold text-emerald-950 mt-1">
                        {activeMacros.protein}g
                      </div>
                      <span className="text-xs text-emerald-800/70">{pPct}% of calories</span>
                    </div>

                    <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-4 text-center">
                      <div className="text-xs font-semibold text-blue-800 uppercase tracking-wide">
                        🍞 Carbs
                      </div>
                      <div className="text-2xl sm:text-3xl font-extrabold text-blue-950 mt-1">
                        {activeMacros.carbs}g
                      </div>
                      <span className="text-xs text-blue-800/70">{cPct}% of calories</span>
                    </div>

                    <div className="bg-rose-50/80 border border-rose-200 rounded-2xl p-4 text-center">
                      <div className="text-xs font-semibold text-rose-800 uppercase tracking-wide">
                        🥑 Fat
                      </div>
                      <div className="text-2xl sm:text-3xl font-extrabold text-rose-950 mt-1">
                        {activeMacros.fat}g
                      </div>
                      <span className="text-xs text-rose-800/70">{fPct}% of calories</span>
                    </div>
                  </div>

                  <div className="bg-amber-50/60 p-3 rounded-xl border border-amber-100 space-y-1.5">
                    <div className="flex justify-between text-xs text-stone-600 font-medium">
                      <span>Macro Calorie Ratio</span>
                      <span>
                        {pPct}% Protein · {cPct}% Carbs · {fPct}% Fat
                      </span>
                    </div>
                    <div className="w-full h-3 bg-stone-200 rounded-full overflow-hidden flex">
                      <div style={{ width: `${pPct}%` }} className="bg-emerald-500 h-full" title={`Protein: ${pPct}%`} />
                      <div style={{ width: `${cPct}%` }} className="bg-blue-500 h-full" title={`Carbs: ${cPct}%`} />
                      <div style={{ width: `${fPct}%` }} className="bg-rose-500 h-full" title={`Fat: ${fPct}%`} />
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Bottom Log Meal Action Card */}
            <div className="bg-gradient-to-r from-amber-50 to-white border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
              <div>
                <h4 className="font-bold text-amber-950 text-base">
                  Track "{activeRecipe.title}" in Daily Tracker
                </h4>
                <p className="text-xs sm:text-sm text-stone-600">
                  Logs {scaledNutrition.perServing.calories} kcal, {scaledNutrition.perServing.protein}g protein, {scaledNutrition.perServing.carbs}g carbs, and {scaledNutrition.perServing.fat}g fat to your daily summary.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleLogMeal(1)}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-sm transition-all"
                >
                  Log 1 Serving
                </button>
                {currentServingsScale > 1 && (
                  <button
                    type="button"
                    onClick={() => handleLogMeal(currentServingsScale)}
                    className="px-4 py-2.5 bg-white border border-amber-300 hover:bg-amber-50 text-amber-900 rounded-xl text-sm font-semibold transition-all"
                  >
                    Log All ({currentServingsScale}p)
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FEATURE 1: INTERACTIVE COOKING MODE MODAL WITH BUILT-IN TIMER */}
      {showCookingMode && activeRecipe && (
        <div className="fixed inset-0 bg-stone-950/85 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-6 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-amber-200 overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-amber-50/90 border-b border-amber-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-amber-700 text-white flex items-center justify-center font-bold text-sm">
                  👨‍🍳
                </span>
                <div>
                  <h3 className="font-extrabold text-amber-950 text-base sm:text-lg line-clamp-1">
                    {activeRecipe.title}
                  </h3>
                  <span className="text-xs text-amber-900/70 font-semibold">
                    Step {activeCookStep + 1} of {activeRecipe.instructions.length} · {currentServingsScale} Servings
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCookingMode(false)}
                className="w-8 h-8 rounded-full bg-amber-200/60 hover:bg-amber-200 text-amber-950 flex items-center justify-center font-bold text-sm transition-colors"
                aria-label="Close cooking mode"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 sm:p-8 flex-1 overflow-y-auto space-y-6">
              {/* Step Progress Bar */}
              <div className="w-full bg-stone-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-amber-600 h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${((activeCookStep + 1) / activeRecipe.instructions.length) * 100}%`,
                  }}
                />
              </div>

              {/* Big Readable Step Instruction Card */}
              <div className="bg-amber-50/40 border-2 border-amber-300 rounded-3xl p-6 sm:p-8 text-center sm:text-left space-y-3">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-200/80 text-amber-950 text-xs font-bold uppercase tracking-wider">
                  Instruction #{activeCookStep + 1}
                </div>
                <p className="text-xl sm:text-2xl font-bold text-amber-950 leading-relaxed">
                  {activeRecipe.instructions[activeCookStep]}
                </p>
              </div>

              {/* Interactive Kitchen Timer */}
              <div className="bg-stone-50 border border-stone-200 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-xl font-bold">
                    ⏱️
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-stone-500 uppercase tracking-wide block">
                      Kitchen Timer
                    </span>
                    <span className={`text-3xl sm:text-4xl font-extrabold tracking-tight ${timerSeconds === 0 ? "text-rose-600 animate-pulse" : "text-amber-950"}`}>
                      {formatTimer(timerSeconds)}
                    </span>
                  </div>
                </div>

                {/* Timer Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTimerRunning(!timerRunning)}
                    className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${
                      timerRunning
                        ? "bg-amber-600 text-white hover:bg-amber-700"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    <FontAwesomeIcon icon={timerRunning ? faPause : faPlay} className="text-xs" />
                    <span>{timerRunning ? "Pause" : "Start Timer"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerSeconds(300);
                    }}
                    className="p-2.5 rounded-xl border border-stone-300 text-stone-600 hover:bg-stone-100 transition-colors"
                    title="Reset Timer"
                  >
                    <FontAwesomeIcon icon={faRotateLeft} className="text-xs" />
                  </button>
                  <div className="flex gap-1">
                    {[1, 3, 5, 10].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => {
                          setTimerSeconds(mins * 60);
                          setTimerRunning(true);
                        }}
                        className="px-2.5 py-1 text-xs rounded-lg border border-amber-200 bg-white hover:bg-amber-50 text-amber-900 font-semibold"
                      >
                        +{mins}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Ingredients Quick Sheet Toggle */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowIngredientsSheet(!showIngredientsSheet)}
                  className="text-xs font-bold text-amber-800 hover:text-amber-950 flex items-center gap-1.5 underline"
                >
                  <FontAwesomeIcon icon={faUtensils} className="text-xs" />
                  <span>{showIngredientsSheet ? "Hide Ingredient Reference" : "Peek Ingredients Quantities"}</span>
                </button>
                {showIngredientsSheet && (
                  <div className="mt-3 p-4 bg-amber-50/70 border border-amber-200 rounded-2xl grid grid-cols-2 gap-2 text-xs text-amber-950 font-medium animate-fade-in">
                    {scaledIngredients.map((ing, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                        <span>{ing.scaledDisplay}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer Controls */}
            <div className="px-6 py-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between">
              <button
                type="button"
                disabled={activeCookStep === 0}
                onClick={() => setActiveCookStep((s) => Math.max(0, s - 1))}
                className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 ${
                  activeCookStep === 0
                    ? "text-stone-400 cursor-not-allowed"
                    : "text-amber-950 hover:bg-amber-100"
                }`}
              >
                <FontAwesomeIcon icon={faChevronLeft} className="text-xs" />
                <span>Previous Step</span>
              </button>

              <div className="text-xs text-stone-500 font-semibold">
                {activeCookStep + 1} / {activeRecipe.instructions.length}
              </div>

              {activeCookStep < activeRecipe.instructions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setActiveCookStep((s) => s + 1)}
                  className="px-5 py-2.5 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-xs transition-colors"
                >
                  <span>Next Step</span>
                  <FontAwesomeIcon icon={faChevronRight} className="text-xs" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    handleLogMeal(1);
                    setShowCookingMode(false);
                  }}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-xs transition-colors"
                >
                  <FontAwesomeIcon icon={faCheck} className="text-xs" />
                  <span>Done & Log Meal</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FEATURE 2: GROCERY SHOPPING LIST MODAL */}
      {showShoppingModal && activeRecipe && (
        <div className="fixed inset-0 bg-stone-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-amber-200 space-y-4">
            <div className="flex items-center justify-between border-b border-amber-100 pb-3">
              <div className="flex items-center gap-2">
                <FontAwesomeIcon icon={faCartShopping} className="text-amber-700 text-lg" />
                <h3 className="font-extrabold text-amber-950 text-base sm:text-lg">
                  Grocery Shopping List
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowShoppingModal(false)}
                className="text-stone-400 hover:text-stone-600 text-base font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-stone-500">
              Scaled for <strong>{currentServingsScale} people</strong> (~{scaledTotalWeightGrams}g total food). Check off what you already have in your pantry:
            </p>

            <div className="space-y-2 max-h-60 overflow-y-auto divide-y divide-amber-50 pr-1">
              {scaledIngredients.map((ing, i) => {
                const isChecked = !!shoppingChecked[i];
                return (
                  <label
                    key={i}
                    onClick={() => setShoppingChecked((prev) => ({ ...prev, [i]: !prev[i] }))}
                    className={`flex items-center gap-3 py-2 px-1 cursor-pointer transition-colors ${
                      isChecked ? "text-stone-400 line-through" : "text-amber-950 font-medium"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {}}
                      className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4 cursor-pointer"
                    />
                    <span className="text-sm">{ing.scaledDisplay}</span>
                  </label>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-amber-100">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const unchecked = scaledIngredients.filter((_, idx) => !shoppingChecked[idx]);
                    if (unchecked.length > 0) {
                      addItems(
                        unchecked.map((ing) => ({
                          name: ing.name,
                          neededAmount: `${ing.scaledQuantity} ${ing.unit}`.trim(),
                          sourceRecipe: activeRecipe.title,
                        }))
                      );
                    }
                    setShowShoppingModal(false);
                    openCart();
                  }}
                  className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <FontAwesomeIcon icon={faCartShopping} className="text-xs" />
                  <span>Compare &amp; Order on Blinkit / Zepto</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyShoppingList}
                  className="px-3 py-2 bg-amber-100 hover:bg-amber-200 text-amber-950 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <FontAwesomeIcon icon={faCopy} className="text-xs" />
                  <span>{shoppingCopied ? "Copied!" : "Copy"}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowShoppingModal(false)}
                className="text-xs text-stone-500 hover:underline font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FAVORITES COOKBOOK MODAL */}
      {showFavoritesModal && (
        <div className="fixed inset-0 bg-stone-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-amber-200 space-y-4">
            <div className="flex items-center justify-between border-b border-amber-100 pb-3">
              <div className="flex items-center gap-2">
                <FontAwesomeIcon icon={faHeart} className="text-rose-500 text-lg" />
                <h3 className="font-extrabold text-amber-950 text-base sm:text-lg">
                  My Saved Cookbook ({savedFavorites.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowFavoritesModal(false)}
                className="text-stone-400 hover:text-stone-600 text-base font-bold"
              >
                ✕
              </button>
            </div>

            {savedFavorites.length === 0 ? (
              <p className="text-center py-8 text-stone-400 text-sm italic">
                No recipes saved yet. Click the heart icon on any recipe to save it here!
              </p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {savedFavorites.map((fav, i) => (
                  <div
                    key={i}
                    className="p-3.5 bg-amber-50/50 border border-amber-200 rounded-2xl flex items-center justify-between gap-3 hover:bg-amber-50 transition-colors"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">
                        {fav.category || "Recipe"}
                      </span>
                      <h4 className="font-bold text-amber-950 text-sm sm:text-base">
                        {fav.title}
                      </h4>
                      <span className="text-xs text-stone-500">
                        {fav.nutrition?.perServing?.calories} kcal · {fav.nutrition?.perServing?.protein}g protein
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRecipes([fav]);
                          setSelectedMealIndex(0);
                          setCurrentServingsScale(fav.servings || 4);
                          setShowFavoritesModal(false);
                        }}
                        className="px-3 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-xs font-bold transition-colors"
                      >
                        Cook This
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(fav)}
                        className="p-1.5 text-stone-400 hover:text-rose-600 transition-colors text-xs"
                        title="Remove from favorites"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
