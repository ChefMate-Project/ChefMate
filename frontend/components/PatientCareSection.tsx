"use client";

import React, { useEffect, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBookmark,
  faCartShopping,
  faCheck,
  faChevronDown,
  faChevronUp,
  faCircleCheck,
  faCircleExclamation,
  faClock,
  faCopy,
  faHeartPulse,
  faLeaf,
  faMagnifyingGlass,
  faPlus,
  faPrint,
  faRotateLeft,
  faShieldHalved,
  faWandMagicSparkles,
  faTrash,
  faTriangleExclamation,
  faUtensils,
} from "@fortawesome/free-solid-svg-icons";
import {
  ALL_PATIENT_DISEASES,
  DISEASE_CATEGORIES,
  type DietPreferenceType,
  type DiseaseProfile,
  type PatientDish,
} from "../../app/lib/patientDiets";
import { logMeal } from "../stores/trackerStore";
import { useCart } from "../../app/context/CartContext";

interface PatientCareSectionProps {
  onNavigateToTracker?: () => void;
}

interface CustomGeneratedPlan {
  summary: string;
  nutritionTarget: string;
  foodsToEat: string[];
  foodsToAvoid: string[];
  meals: PatientDish[];
}

interface SavedPatientPlan {
  id: string;
  savedAt: string;
  conditions: string[];
  dietPreference: DietPreferenceType;
  servings: number;
  plan: CustomGeneratedPlan;
}

const STORAGE_KEY_SAVED_PATIENT_PLANS = "chefmate_saved_patient_plans";

const DIET_OPTIONS: { id: DietPreferenceType; label: string }[] = [
  { id: "vegetarian", label: "Vegetarian" },
  { id: "eggetarian", label: "Eggetarian" },
  { id: "non-vegetarian", label: "Non-Vegetarian" },
  { id: "soft-recovery", label: "Soft / Light Recovery" },
];

export const PatientCareSection: React.FC<PatientCareSectionProps> = ({
  onNavigateToTracker,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedIds, setSelectedIds] = useState<string[]>([ALL_PATIENT_DISEASES[0].id]);
  const [dietPreference, setDietPreference] = useState<DietPreferenceType>("vegetarian");
  const [servings, setServings] = useState<number>(1);
  const [patientAge, setPatientAge] = useState<string>("");
  const [patientNotes, setPatientNotes] = useState<string>("");

  const [expandedMealIdx, setExpandedMealIdx] = useState<number | null>(0);
  const [loggedMealsMap, setLoggedMealsMap] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedPlan, setCopiedPlan] = useState(false);

  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [customAiPlan, setCustomAiPlan] = useState<CustomGeneratedPlan | null>(null);

  const [savedPlans, setSavedPlans] = useState<SavedPatientPlan[]>([]);
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);
  const { addItem, addItems, isInCart, openCart } = useCart();

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SAVED_PATIENT_PLANS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedPlans(parsed);
      }
    } catch {
      // ignore invalid saved state
    }
  }, []);

  const persistSavedPlans = (next: SavedPatientPlan[]) => {
    setSavedPlans(next);
    try {
      localStorage.setItem(STORAGE_KEY_SAVED_PATIENT_PLANS, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const filteredDiseases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_PATIENT_DISEASES.filter((disease) => {
      const catMatch = selectedCategory === "All" || disease.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        disease.name.toLowerCase().includes(q) ||
        disease.summary.toLowerCase().includes(q) ||
        disease.aliases.some((alias) => alias.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, selectedCategory]);

  const selectedProfiles: DiseaseProfile[] = useMemo(() => {
    const map = new Map(ALL_PATIENT_DISEASES.map((d) => [d.id, d]));
    return selectedIds.map((id) => map.get(id)).filter((d): d is DiseaseProfile => Boolean(d));
  }, [selectedIds]);

  const primaryProfile = selectedProfiles[0] || ALL_PATIENT_DISEASES[0];

  const activePlan: CustomGeneratedPlan = useMemo(() => {
    if (customAiPlan) return customAiPlan;
    if (selectedProfiles.length <= 1) {
      return {
        summary: primaryProfile.summary,
        nutritionTarget: primaryProfile.nutritionTarget,
        foodsToEat: primaryProfile.foodsToEat,
        foodsToAvoid: primaryProfile.foodsToAvoid,
        meals: primaryProfile.meals,
      };
    }

    // Combined multi-condition preview before/alongside AI generation
    const eatSet = Array.from(new Set(selectedProfiles.flatMap((p) => p.foodsToEat))).slice(0, 8);
    const avoidSet = Array.from(new Set(selectedProfiles.flatMap((p) => p.foodsToAvoid))).slice(0, 8);
    return {
      summary: `Combined guidance for ${selectedProfiles.map((p) => p.name).join(" + ")}. Tap "Generate AI Custom Plan" below for a unified multi-condition meal chart tailored to every restriction simultaneously.`,
      nutritionTarget: selectedProfiles.map((p) => p.nutritionTarget.split("•")[0].trim()).join(" • "),
      foodsToEat: eatSet,
      foodsToAvoid: avoidSet,
      meals: primaryProfile.meals,
    };
  }, [customAiPlan, primaryProfile, selectedProfiles]);

  const toggleDiseaseSelection = (id: string) => {
    setCustomAiPlan(null);
    setAiError(null);
    setExpandedMealIdx(0);
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const selectSingleDisease = (id: string) => {
    setCustomAiPlan(null);
    setAiError(null);
    setExpandedMealIdx(0);
    setSelectedIds([id]);
  };

  const dailyTotals = useMemo(() => {
    return activePlan.meals.reduce(
      (acc, meal) => ({
        calories: acc.calories + Math.round((meal.macros?.calories || 0) * servings),
        protein: Math.round((acc.protein + (meal.macros?.protein || 0) * servings) * 10) / 10,
        carbs: Math.round((acc.carbs + (meal.macros?.carbs || 0) * servings) * 10) / 10,
        fat: Math.round((acc.fat + (meal.macros?.fat || 0) * servings) * 10) / 10,
        fiber: Math.round((acc.fiber + (meal.macros?.fiber || 0) * servings) * 10) / 10,
        sodiumMg: acc.sodiumMg + Math.round((meal.macros?.sodiumMg || 0) * servings),
        sugarG: Math.round((acc.sugarG + (meal.macros?.sugarG || 0) * servings) * 10) / 10,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sodiumMg: 0, sugarG: 0 }
    );
  }, [activePlan.meals, servings]);

  const handleGenerateAiPlan = async () => {
    setIsGeneratingAi(true);
    setAiError(null);
    try {
      const res = await fetch("/api/patient-diet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conditions: selectedProfiles.map((p) => p.name),
          dietPreference,
          servings,
          age: patientAge,
          notes: patientNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.plan) {
        throw new Error(data?.error || "Could not generate custom patient diet plan.");
      }
      setCustomAiPlan(data.plan);
      setExpandedMealIdx(0);
      setToastMessage("Custom AI patient diet plan ready!");
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Failed to generate custom plan.");
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleLogMealToTracker = (meal: PatientDish, idx: number) => {
    const cal = Math.round(meal.macros.calories * servings);
    const pro = Math.round(meal.macros.protein * servings * 10) / 10;
    const carb = Math.round(meal.macros.carbs * servings * 10) / 10;
    const fat = Math.round(meal.macros.fat * servings * 10) / 10;

    logMeal({
      date: new Date().toISOString().split("T")[0],
      title: `${meal.name} (${meal.slot})`,
      servings,
      calories: cal,
      protein: pro,
      carbs: carb,
      fat,
    });

    const key = `${meal.slot}-${meal.name}-${idx}`;
    setLoggedMealsMap((prev) => ({ ...prev, [key]: true }));
    setToastMessage(`Logged "${meal.name}" (${cal} kcal, ${pro}g protein) to Daily Tracker.`);
  };

  const handleSaveCurrentPlan = () => {
    const newEntry: SavedPatientPlan = {
      id: `patient-${Date.now().toString(36)}`,
      savedAt: new Date().toLocaleDateString(),
      conditions: selectedProfiles.map((p) => p.name),
      dietPreference,
      servings,
      plan: activePlan,
    };
    persistSavedPlans([newEntry, ...savedPlans].slice(0, 15));
    setToastMessage("Patient diet plan saved for quick access.");
  };

  const handleCopyPlan = async () => {
    const lines = [
      `CHEFMATE PATIENT DIET PLAN (${selectedProfiles.map((p) => p.name).join(" + ")})`,
      `Diet: ${dietPreference} | Servings: ${servings}x`,
      `Target: ${activePlan.nutritionTarget}`,
      `Daily Totals: ${dailyTotals.calories} kcal | Protein: ${dailyTotals.protein}g | Carbs: ${dailyTotals.carbs}g | Fat: ${dailyTotals.fat}g | Fiber: ${dailyTotals.fiber}g | Sodium: ${dailyTotals.sodiumMg}mg`,
      "",
      "DAILY MEAL SCHEDULE:",
      ...activePlan.meals.map(
        (m) =>
          `- ${m.slot}: ${m.name} (${Math.round(m.macros.calories * servings)} kcal, P:${(m.macros.protein * servings).toFixed(1)}g, C:${(m.macros.carbs * servings).toFixed(1)}g, F:${(m.macros.fat * servings).toFixed(1)}g) - ${m.portionNote}`
      ),
      "",
      `Foods to Eat: ${activePlan.foodsToEat.join("; ")}`,
      `Foods to Avoid: ${activePlan.foodsToAvoid.join("; ")}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedPlan(true);
      setTimeout(() => setCopiedPlan(false), 2500);
    } catch {
      setToastMessage("Clipboard copy blocked by browser; use Print instead.");
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Header & Medical Disclaimer */}
      <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-teal-900 to-amber-950 text-white p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3 py-1 text-xs font-semibold text-emerald-200">
              <FontAwesomeIcon icon={faHeartPulse} className="text-emerald-300" />
              <span>ChefMate Patient Care &amp; Clinical Nutrition</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Disease-Specific Indian Diet Planner
            </h1>
            <p className="text-sm text-emerald-100/85 max-w-2xl leading-relaxed">
              Apni bimari ya health condition select karein aur patient-safe Indian dishes ke saath poora din ka diet chart, exact protein, carbs, fiber, sodium aur recipes dekhein.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowSavedDrawer((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold flex items-center gap-2 transition-colors"
            >
              <FontAwesomeIcon icon={faBookmark} />
              <span>Saved Plans ({savedPlans.length})</span>
            </button>
            <button
              type="button"
              onClick={handleCopyPlan}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold flex items-center gap-2 transition-colors"
            >
              <FontAwesomeIcon icon={copiedPlan ? faCheck : faCopy} />
              <span>{copiedPlan ? "Copied!" : "Copy Plan"}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold flex items-center gap-2 transition-colors"
            >
              <FontAwesomeIcon icon={faPrint} />
              <span>Print</span>
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-black/25 border border-amber-300/30 px-4 py-2.5 text-xs text-amber-100 flex items-start gap-2.5">
          <FontAwesomeIcon icon={faShieldHalved} className="text-amber-300 mt-0.5 shrink-0" />
          <span>
            <strong>Medical Disclaimer:</strong> Yeh diet plans educational aur home-nutrition guidance ke liye hain. Critical ya severe medical condition (e.g. CKD dialysis, insulin dosing, pregnancy complications) me apne doctor ya clinical dietitian se zaroor consult karein.
          </span>
        </div>
      </div>

      {/* Saved Plans Drawer */}
      {showSavedDrawer && (
        <div className="rounded-3xl bg-white border border-amber-200 p-5 shadow-md space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-amber-950">Saved Patient Diet Plans</h2>
            <button
              type="button"
              onClick={() => setShowSavedDrawer(false)}
              className="text-xs font-semibold text-amber-700 hover:text-amber-950"
            >
              Close
            </button>
          </div>
          {savedPlans.length === 0 ? (
            <p className="text-xs text-stone-500">
              Abhi koi saved plan nahi hai. Neeche &ldquo;Save Plan&rdquo; par click karke kisi bhi condition ka diet chart save kar sakte hain.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {savedPlans.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-amber-100 bg-amber-50/40 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-amber-950 truncate">
                      {item.conditions.join(" + ")}
                    </div>
                    <div className="text-xs text-stone-500">
                      {item.dietPreference} • {item.servings}× • Saved {item.savedAt}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setCustomAiPlan(item.plan);
                        setServings(item.servings);
                        setDietPreference(item.dietPreference);
                        setShowSavedDrawer(false);
                        setToastMessage(`Loaded saved plan: ${item.conditions.join(" + ")}`);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold"
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() => persistSavedPlans(savedPlans.filter((p) => p.id !== item.id))}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      aria-label="Delete saved plan"
                    >
                      <FontAwesomeIcon icon={faTrash} className="text-xs" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Toast Notice */}
      {toastMessage && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-3.5 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5 text-emerald-950 text-sm font-medium">
            <FontAwesomeIcon icon={faCircleCheck} className="text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onNavigateToTracker && (
              <button
                type="button"
                onClick={onNavigateToTracker}
                className="px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
              >
                Open Daily Tracker →
              </button>
            )}
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-xs text-emerald-800 hover:underline px-1"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Step 1: Disease Search & Selection */}
      <div className="rounded-3xl bg-white border border-amber-200/80 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-amber-950">
              1. Select Disease / Health Condition
            </h2>
            <p className="text-xs text-stone-500">
              Kisi bhi bimari par click karein ya multiple conditions select karke combined diet banayein.
            </p>
          </div>
          <div className="relative w-full md:w-72">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-700/60 text-sm"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search: sugar, bp, thyroid, pathri..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-amber-200 bg-amber-50/40 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {DISEASE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                selectedCategory === cat
                  ? "bg-amber-700 text-white shadow-xs"
                  : "bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Disease List Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
          {filteredDiseases.map((disease) => {
            const isSelected = selectedIds.includes(disease.id);
            return (
              <div
                key={disease.id}
                className={`rounded-2xl border p-3 transition-all flex items-start justify-between gap-2 ${
                  isSelected
                    ? "bg-emerald-50/90 border-emerald-500 shadow-xs"
                    : "bg-white border-amber-200/70 hover:border-amber-400 hover:bg-amber-50/30"
                }`}
              >
                <button
                  type="button"
                  onClick={() => selectSingleDisease(disease.id)}
                  className="text-left flex-1 min-w-0"
                >
                  <div className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
                    {disease.category}
                  </div>
                  <div className="text-sm font-bold text-stone-900 mt-0.5 leading-snug">
                    {disease.name}
                  </div>
                  <div className="text-[11px] text-stone-500 mt-1 line-clamp-1">
                    {disease.aliases.slice(0, 3).join(", ")}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => toggleDiseaseSelection(disease.id)}
                  title={isSelected ? "Remove condition" : "Add to combined diet"}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold border transition-colors ${
                    isSelected
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                  }`}
                >
                  <FontAwesomeIcon icon={isSelected ? faCheck : faPlus} />
                </button>
              </div>
            );
          })}
          {filteredDiseases.length === 0 && (
            <div className="col-span-full py-6 text-center text-sm text-stone-500">
              No condition matched &ldquo;{searchQuery}&rdquo;. Try typing another name like &ldquo;diabetes&rdquo;, &ldquo;thyroid&rdquo;, or &ldquo;acidity&rdquo;.
            </div>
          )}
        </div>

        {/* Selected Conditions Bar + Patient Options */}
        <div className="pt-3 border-t border-amber-100 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Active Patient Condition(s):
            </span>
            {selectedProfiles.map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 px-3 py-1 text-xs font-bold"
              >
                {p.name}
                {selectedProfiles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => toggleDiseaseSelection(p.id)}
                    className="hover:text-rose-700 font-extrabold ml-0.5"
                    aria-label={`Remove ${p.name}`}
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                Patient Diet Type
              </label>
              <select
                value={dietPreference}
                onChange={(e) => setDietPreference(e.target.value as DietPreferenceType)}
                className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-amber-50/40 text-sm text-stone-800"
              >
                {DIET_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                Portion Multiplier
              </label>
              <div className="flex items-center justify-between px-3 py-1.5 rounded-xl border border-amber-200 bg-amber-50/40">
                <button
                  type="button"
                  onClick={() => setServings((s) => Math.max(1, s - 1))}
                  className="w-7 h-7 rounded-lg bg-white border border-amber-200 font-bold text-amber-900 hover:bg-amber-100"
                >
                  −
                </button>
                <span className="text-sm font-bold text-stone-800">
                  {servings}× {servings === 1 ? "Patient" : "Servings"}
                </span>
                <button
                  type="button"
                  onClick={() => setServings((s) => Math.min(4, s + 1))}
                  className="w-7 h-7 rounded-lg bg-white border border-amber-200 font-bold text-amber-900 hover:bg-amber-100"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                Patient Age (Optional)
              </label>
              <input
                type="number"
                min={1}
                max={110}
                value={patientAge}
                onChange={(e) => setPatientAge(e.target.value)}
                placeholder="e.g. 52 yrs"
                className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-amber-50/40 text-sm text-stone-800"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                Allergies / Notes (Optional)
              </label>
              <input
                type="text"
                value={patientNotes}
                onChange={(e) => setPatientNotes(e.target.value)}
                placeholder="e.g. no dairy, soft food"
                className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-amber-50/40 text-sm text-stone-800"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleGenerateAiPlan}
              disabled={isGeneratingAi}
              className={`px-5 py-2.5 rounded-xl font-bold text-sm text-white flex items-center gap-2 shadow-sm transition-all ${
                isGeneratingAi
                  ? "bg-emerald-800 cursor-wait"
                  : "bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99]"
              }`}
            >
              {isGeneratingAi ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Generating Personalized Patient Plan...</span>
                </>
              ) : (
                <>
                  <FontAwesomeIcon icon={faWandMagicSparkles} />
                  <span>
                    {selectedProfiles.length > 1
                      ? "Generate Combined AI Patient Diet Plan"
                      : "Customize with ChefMate AI"}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSaveCurrentPlan}
              className="px-4 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-sm flex items-center gap-2 border border-amber-300 transition-colors"
            >
              <FontAwesomeIcon icon={faBookmark} />
              <span>Save Diet Plan</span>
            </button>

            {customAiPlan && (
              <button
                type="button"
                onClick={() => setCustomAiPlan(null)}
                className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-sm flex items-center gap-2"
              >
                <FontAwesomeIcon icon={faRotateLeft} />
                <span>Reset to Standard Curated Plan</span>
              </button>
            )}
          </div>

          {isGeneratingAi && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-2">
              <div className="text-xs font-bold text-emerald-900 flex items-center justify-between">
                <span>Balancing restrictions &amp; calculating exact dish macros...</span>
                <span>ChefMate Clinical AI</span>
              </div>
              <div className="w-full h-2 rounded-full bg-emerald-200 overflow-hidden">
                <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500 animate-shimmer" />
              </div>
            </div>
          )}

          {aiError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex items-center gap-2">
              <FontAwesomeIcon icon={faCircleExclamation} />
              <span>{aiError}</span>
            </div>
          )}
        </div>
      </div>

      {/* Daily Totals & Summary */}
      <div className="rounded-3xl bg-white border border-amber-200/80 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              {customAiPlan ? "AI Personalized Patient Chart" : "Clinically Curated Patient Chart"}
            </span>
            <h2 className="text-xl font-extrabold text-stone-900">
              {selectedProfiles.map((p) => p.name).join(" + ")}
            </h2>
          </div>
          <span className="inline-flex items-center rounded-full bg-amber-100 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-900">
            {activePlan.nutritionTarget}
          </span>
        </div>

        <p className="text-sm text-stone-600 leading-relaxed">{activePlan.summary}</p>

        {/* Daily Macro Totals */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {[
            { label: "Total Calories", value: `${dailyTotals.calories} kcal`, cls: "bg-amber-50 border-amber-200 text-amber-950" },
            { label: "Protein", value: `${dailyTotals.protein} g`, cls: "bg-emerald-50 border-emerald-200 text-emerald-950" },
            { label: "Carbs", value: `${dailyTotals.carbs} g`, cls: "bg-orange-50 border-orange-200 text-orange-950" },
            { label: "Healthy Fat", value: `${dailyTotals.fat} g`, cls: "bg-yellow-50 border-yellow-200 text-yellow-950" },
            { label: "Fiber", value: `${dailyTotals.fiber} g`, cls: "bg-teal-50 border-teal-200 text-teal-950" },
            { label: "Sodium", value: `${dailyTotals.sodiumMg} mg`, cls: "bg-sky-50 border-sky-200 text-sky-950" },
            { label: "Natural Sugar", value: `${dailyTotals.sugarG} g`, cls: "bg-rose-50 border-rose-200 text-rose-950" },
          ].map((stat) => (
            <div key={stat.label} className={`rounded-2xl border p-3 text-center ${stat.cls}`}>
              <div className="text-[11px] font-semibold opacity-75">{stat.label}</div>
              <div className="text-sm sm:text-base font-extrabold mt-0.5">{stat.value}</div>
            </div>
          ))}
        </div>

        {/* Eat vs Avoid Guidance */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-2">
              <FontAwesomeIcon icon={faLeaf} />
              <span>Recommended Foods to Eat</span>
            </div>
            <ul className="space-y-1.5 text-xs sm:text-sm text-emerald-950">
              {activePlan.foodsToEat.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <FontAwesomeIcon icon={faCircleCheck} className="text-emerald-600 mt-1 shrink-0 text-xs" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-rose-50/70 border border-rose-200 p-4 space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-rose-800 flex items-center gap-2">
              <FontAwesomeIcon icon={faTriangleExclamation} />
              <span>Foods to Limit / Strictly Avoid</span>
            </div>
            <ul className="space-y-1.5 text-xs sm:text-sm text-rose-950">
              {activePlan.foodsToAvoid.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <FontAwesomeIcon icon={faCircleExclamation} className="text-rose-600 mt-1 shrink-0 text-xs" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Meal-by-Meal Patient Dishes with Full Macros & Recipes */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg sm:text-xl font-extrabold text-amber-950">
            Patient Daily Meal Schedule &amp; Dish Nutrition ({activePlan.meals.length} Meals)
          </h3>
          <span className="text-xs text-stone-500">
            Scaled for {servings}× portion
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {activePlan.meals.map((meal, idx) => {
            const isExpanded = expandedMealIdx === idx;
            const logKey = `${meal.slot}-${meal.name}-${idx}`;
            const isLogged = Boolean(loggedMealsMap[logKey]);
            const scaledCal = Math.round(meal.macros.calories * servings);
            const scaledPro = (meal.macros.protein * servings).toFixed(1);
            const scaledCarb = (meal.macros.carbs * servings).toFixed(1);
            const scaledFat = (meal.macros.fat * servings).toFixed(1);
            const scaledFiber = (meal.macros.fiber * servings).toFixed(1);
            const scaledSodium = Math.round(meal.macros.sodiumMg * servings);
            const scaledSugar = (meal.macros.sugarG * servings).toFixed(1);

            return (
              <div
                key={logKey}
                className="rounded-3xl bg-white border border-amber-200/80 p-5 shadow-sm hover:border-amber-300 transition-all space-y-3.5"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-amber-700 text-white px-3 py-0.5 text-xs font-bold">
                        {meal.slot}
                      </span>
                      <span className="text-xs font-semibold text-stone-500 flex items-center gap-1">
                        <FontAwesomeIcon icon={faClock} className="text-amber-600" />
                        {meal.prepTime}
                      </span>
                      <span className="text-xs text-stone-500">• {meal.portionNote}</span>
                    </div>
                    <h4 className="text-lg font-extrabold text-stone-900">{meal.name}</h4>
                    <p className="text-xs sm:text-sm text-emerald-800 font-medium">
                      {meal.benefitForPatient}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLogMealToTracker(meal, idx)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                        isLogged
                          ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                          : "bg-amber-700 hover:bg-amber-800 text-white shadow-xs"
                      }`}
                    >
                      <FontAwesomeIcon icon={isLogged ? faCheck : faPlus} />
                      <span>{isLogged ? "Logged to Tracker" : "Log to Daily Tracker"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedMealIdx(isExpanded ? null : idx)}
                      className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-950 text-xs font-bold flex items-center gap-1.5"
                    >
                      <FontAwesomeIcon icon={faUtensils} />
                      <span>{isExpanded ? "Hide Recipe" : "Recipe & Ingredients"}</span>
                      <FontAwesomeIcon icon={isExpanded ? faChevronUp : faChevronDown} />
                    </button>
                  </div>
                </div>

                {/* Dish Nutritional Breakdown Grid */}
                <div className="grid grid-cols-3 sm:grid-cols-7 gap-2 rounded-2xl bg-amber-50/50 border border-amber-100 p-3 text-center">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-stone-500">Calories</div>
                    <div className="text-sm font-extrabold text-amber-950">{scaledCal} kcal</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-bold text-stone-500">Protein</div>
                    <div className="text-sm font-extrabold text-emerald-700">{scaledPro} g</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-bold text-stone-500">Carbs</div>
                    <div className="text-sm font-extrabold text-orange-700">{scaledCarb} g</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-bold text-stone-500">Fat</div>
                    <div className="text-sm font-extrabold text-yellow-700">{scaledFat} g</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-bold text-stone-500">Fiber</div>
                    <div className="text-sm font-extrabold text-teal-700">{scaledFiber} g</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-bold text-stone-500">Sodium</div>
                    <div className="text-sm font-extrabold text-sky-700">{scaledSodium} mg</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-bold text-stone-500">Sugar</div>
                    <div className="text-sm font-extrabold text-rose-700">{scaledSugar} g</div>
                  </div>
                </div>

                {/* Key Micronutrients Chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-stone-500 mr-1">Key Nutrients:</span>
                  {meal.keyNutrients.map((nut) => (
                    <span
                      key={nut}
                      className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800"
                    >
                      {nut}
                    </span>
                  ))}
                </div>

                {/* Expandable Ingredients & Preparation */}
                {isExpanded && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-amber-100">
                    <div className="rounded-2xl bg-amber-50/40 p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h5 className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
                          Ingredients (for {servings}× serving)
                        </h5>
                        <button
                          type="button"
                          onClick={() => {
                            addItems(
                              meal.ingredients.map((ing) => ({
                                name: ing,
                                sourceRecipe: meal.name,
                              }))
                            );
                            openCart();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold flex items-center gap-1"
                        >
                          <FontAwesomeIcon icon={faCartShopping} className="text-[10px]" />
                          <span>Order All</span>
                        </button>
                      </div>
                      <ul className="space-y-1.5 text-xs sm:text-sm text-stone-700">
                        {meal.ingredients.map((ing, i) => {
                          const inCart = isInCart(ing);
                          return (
                            <li
                              key={i}
                              className="flex items-center justify-between gap-2 bg-white/80 border border-amber-100 rounded-xl px-2.5 py-1.5"
                            >
                              <span>{ing}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  inCart
                                    ? openCart()
                                    : addItem({ name: ing, sourceRecipe: meal.name })
                                }
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                                  inCart
                                    ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                    : "bg-amber-100 hover:bg-amber-200 text-amber-950"
                                }`}
                              >
                                {inCart ? "In Cart ✓" : "+ Cart"}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                    <div className="rounded-2xl bg-emerald-50/40 p-4 space-y-2">
                      <h5 className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                        Patient-Safe Preparation
                      </h5>
                      <ol className="space-y-1.5 text-xs sm:text-sm text-stone-700 list-decimal pl-4">
                        {meal.steps.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
