"use client";

export interface LoggedMeal {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  title: string;
  servings: number;
  totalWeightGrams?: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface DailyMacroTarget {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface DaySummary {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  meals: LoggedMeal[];
}

const STORAGE_KEY_MEALS = "chefmate_logged_meals";
const STORAGE_KEY_TARGETS = "chefmate_macro_targets";
export const TRACKER_UPDATE_EVENT = "chefmate_tracker_updated";

export const DEFAULT_TARGETS: DailyMacroTarget = {
  calories: 2200,
  protein: 130,
  carbs: 240,
  fat: 65,
};

export function getMacroTargets(): DailyMacroTarget {
  if (typeof window === "undefined") return DEFAULT_TARGETS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TARGETS);
    if (!raw) return DEFAULT_TARGETS;
    const parsed = JSON.parse(raw);
    return {
      calories: Number(parsed.calories) || DEFAULT_TARGETS.calories,
      protein: Number(parsed.protein) || DEFAULT_TARGETS.protein,
      carbs: Number(parsed.carbs) || DEFAULT_TARGETS.carbs,
      fat: Number(parsed.fat) || DEFAULT_TARGETS.fat,
    };
  } catch {
    return DEFAULT_TARGETS;
  }
}

export function saveMacroTargets(targets: DailyMacroTarget): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY_TARGETS, JSON.stringify(targets));
    window.dispatchEvent(new CustomEvent(TRACKER_UPDATE_EVENT));
  } catch (e) {
    console.error("Failed to save macro targets to localStorage", e);
  }
}

export function getAllLoggedMeals(): LoggedMeal[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_MEALS);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function logMeal(meal: Omit<LoggedMeal, "id" | "time"> & { time?: string }): LoggedMeal {
  const all = getAllLoggedMeals();
  const now = new Date();
  const timeStr =
    meal.time ||
    now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  const dateStr = meal.date || now.toISOString().split("T")[0];

  const newEntry: LoggedMeal = {
    ...meal,
    id: `meal-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
    date: dateStr,
    time: timeStr,
    calories: Math.round(meal.calories),
    protein: Math.round(meal.protein * 10) / 10,
    carbs: Math.round(meal.carbs * 10) / 10,
    fat: Math.round(meal.fat * 10) / 10,
  };

  const updated = [newEntry, ...all];
  try {
    localStorage.setItem(STORAGE_KEY_MEALS, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent(TRACKER_UPDATE_EVENT, { detail: newEntry }));

    fetch("/api/tracker/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newEntry),
    }).catch(() => {});
  } catch (e) {
    console.error("Failed to save logged meal to localStorage", e);
  }

  return newEntry;
}

export function deleteLoggedMeal(id: string): void {
  const all = getAllLoggedMeals();
  const updated = all.filter((m) => m.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY_MEALS, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent(TRACKER_UPDATE_EVENT));
  } catch (e) {
    console.error("Failed to delete logged meal from localStorage", e);
  }
}

export function getDaySummary(dateStr: string): DaySummary {
  const all = getAllLoggedMeals();
  const dayMeals = all.filter((m) => m.date === dateStr);

  const summary = dayMeals.reduce(
    (acc, m) => {
      acc.calories += m.calories || 0;
      acc.protein += m.protein || 0;
      acc.carbs += m.carbs || 0;
      acc.fat += m.fat || 0;
      return acc;
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return {
    date: dateStr,
    calories: Math.round(summary.calories),
    protein: Math.round(summary.protein * 10) / 10,
    carbs: Math.round(summary.carbs * 10) / 10,
    fat: Math.round(summary.fat * 10) / 10,
    meals: dayMeals,
  };
}

export function getTodayDateString(): string {
  return new Date().toISOString().split("T")[0];
}

export const saveMacroGoals = saveMacroTargets;
export const getMacroGoals = getMacroTargets;

export function getPastDaysSummaries(numDays: number = 7): DaySummary[] {
  const result: DaySummary[] = [];
  const today = new Date();
  for (let i = numDays - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    result.push(getDaySummary(dateStr));
  }
  return result;
}



