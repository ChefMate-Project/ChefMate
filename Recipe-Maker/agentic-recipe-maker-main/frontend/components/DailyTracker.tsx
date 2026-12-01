"use client";

import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChartPie,
  faFire,
  faPlus,
  faTrash,
  faChevronLeft,
  faChevronRight,
  faBullseye,
  faUtensils,
  faCalendarDay,
  faRotateRight,
  faCalculator,
  faPrint,
  faChartLine,
} from "@fortawesome/free-solid-svg-icons";
import {
  getDaySummary,
  getMacroTargets,
  saveMacroTargets,
  deleteLoggedMeal,
  logMeal,
  getPastDaysSummaries,
  TRACKER_UPDATE_EVENT,
  type DaySummary,
  type DailyMacroTarget,
  type LoggedMeal,
} from "../stores/trackerStore";

interface DailyTrackerProps {
  onNavigateToAssistant?: () => void;
}

export const DailyTracker: React.FC<DailyTrackerProps> = ({
  onNavigateToAssistant,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(
    () => new Date().toISOString().split("T")[0]
  );
  const [summary, setSummary] = useState<DaySummary>({
    date: selectedDate,
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    meals: [],
  });
  const [targets, setTargets] = useState<DailyMacroTarget>(getMacroTargets());
  const [showTargetModal, setShowTargetModal] = useState<boolean>(false);
  const [tempTargets, setTempTargets] = useState<DailyMacroTarget>(targets);

  // Quick Manual Add Meal Modal
  const [showQuickAddModal, setShowQuickAddModal] = useState<boolean>(false);
  const [quickMeal, setQuickMeal] = useState({
    title: "",
    calories: "",
    protein: "",
    carbs: "",
    fat: "",
    servings: 1,
  });

  // Scientific Macro Target Calculator (Mifflin-St Jeor + TDEE)
  const [showBmrModal, setShowBmrModal] = useState<boolean>(false);
  const [bmrForm, setBmrForm] = useState({
    gender: "male" as "male" | "female",
    age: 23,
    weightKg: 70,
    heightCm: 175,
    activity: 1.375, // Lightly active
    goal: "maintain" as "cut" | "maintain" | "bulk",
  });

  // Past 7 Days Trends
  const [pastWeek, setPastWeek] = useState<DaySummary[]>([]);

  // BMR & TDEE Scientific Calculations
  const calculatedBmr = Math.round(
    bmrForm.gender === "male"
      ? 10 * bmrForm.weightKg + 6.25 * bmrForm.heightCm - 5 * bmrForm.age + 5
      : 10 * bmrForm.weightKg + 6.25 * bmrForm.heightCm - 5 * bmrForm.age - 161
  );
  const calculatedTdee = Math.round(calculatedBmr * bmrForm.activity);
  const goalMultiplier =
    bmrForm.goal === "cut" ? 0.8 : bmrForm.goal === "bulk" ? 1.1 : 1.0;
  const calculatedTargetCalories = Math.round(calculatedTdee * goalMultiplier);
  const calculatedProtein = Math.round(bmrForm.weightKg * 2.0); // 2.0g per kg bodyweight
  const calculatedFat = Math.round((calculatedTargetCalories * 0.25) / 9); // 25% of energy
  const calculatedCarbs = Math.max(
    0,
    Math.round(
      (calculatedTargetCalories - calculatedProtein * 4 - calculatedFat * 9) / 4
    )
  );

  const applyCalculatedTargets = () => {
    const newTargets: DailyMacroTarget = {
      calories: calculatedTargetCalories,
      protein: calculatedProtein,
      carbs: calculatedCarbs,
      fat: calculatedFat,
    };
    saveMacroTargets(newTargets);
    setTargets(newTargets);
    setShowBmrModal(false);
  };

  const refreshData = () => {
    setSummary(getDaySummary(selectedDate));
    setTargets(getMacroTargets());
    setPastWeek(getPastDaysSummaries(7));
  };

  useEffect(() => {
    refreshData();
  }, [selectedDate]);

  useEffect(() => {
    const handleUpdate = () => refreshData();
    window.addEventListener(TRACKER_UPDATE_EVENT, handleUpdate);
    return () => window.removeEventListener(TRACKER_UPDATE_EVENT, handleUpdate);
  }, [selectedDate]);

  // Date Navigation
  const changeDate = (daysDelta: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + daysDelta);
    setSelectedDate(d.toISOString().split("T")[0]);
  };

  const isToday = selectedDate === new Date().toISOString().split("T")[0];

  // Save targets
  const handleSaveTargets = () => {
    saveMacroTargets(tempTargets);
    setTargets(tempTargets);
    setShowTargetModal(false);
  };

  // Quick Add Meal
  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickMeal.title.trim()) return;

    logMeal({
      date: selectedDate,
      title: quickMeal.title.trim(),
      servings: Number(quickMeal.servings) || 1,
      calories: Number(quickMeal.calories) || 0,
      protein: Number(quickMeal.protein) || 0,
      carbs: Number(quickMeal.carbs) || 0,
      fat: Number(quickMeal.fat) || 0,
    });

    setQuickMeal({
      title: "",
      calories: "",
      protein: "",
      carbs: "",
      fat: "",
      servings: 1,
    });
    setShowQuickAddModal(false);
  };

  const handleDelete = (id: string) => {
    deleteLoggedMeal(id);
    refreshData();
  };

  // Calculate Progress Percentages
  const calPercent = Math.min(100, Math.round((summary.calories / (targets.calories || 1)) * 100));
  const proPercent = Math.min(100, Math.round((summary.protein / (targets.protein || 1)) * 100));
  const carbPercent = Math.min(100, Math.round((summary.carbs / (targets.carbs || 1)) * 100));
  const fatPercent = Math.min(100, Math.round((summary.fat / (targets.fat || 1)) * 100));

  // Past 7 Days Averages
  const pastWeekDaysWithMeals = pastWeek.filter((d) => d.meals.length > 0);
  const avgWeekCalories = pastWeekDaysWithMeals.length
    ? Math.round(
        pastWeekDaysWithMeals.reduce((acc, d) => acc + d.calories, 0) /
          pastWeekDaysWithMeals.length
      )
    : 0;
  const avgWeekProtein = pastWeekDaysWithMeals.length
    ? Math.round(
        pastWeekDaysWithMeals.reduce((acc, d) => acc + d.protein, 0) /
          pastWeekDaysWithMeals.length
      )
    : 0;
  const totalWeekMeals = pastWeek.reduce((acc, d) => acc + d.meals.length, 0);

  return (
    <div className="w-full max-w-5xl mx-auto space-y-8 pb-16">
      {/* Top Banner with Date Selector */}
      <div className="bg-gradient-to-r from-amber-500/15 via-amber-100/50 to-amber-500/10 border border-amber-200 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold tracking-wide uppercase mb-3">
              <FontAwesomeIcon icon={faChartPie} className="text-amber-600" />
              Daily Nutrition Tracker
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-amber-950 tracking-tight">
              Macro & Calorie Summary
            </h1>
            <p className="text-amber-900/80 text-sm sm:text-base mt-1.5 max-w-2xl leading-relaxed">
              Track your daily calories, protein, carbs, and fats. Log generated meals with one tap from the Kitchen Assistant or add custom foods below.
            </p>
          </div>

          {/* Date Selector Controls */}
          <div className="flex items-center gap-2 bg-white border border-amber-200 rounded-2xl p-1.5 shadow-xs self-stretch sm:self-auto justify-between sm:justify-start">
            <button
              type="button"
              onClick={() => changeDate(-1)}
              className="w-9 h-9 rounded-xl hover:bg-amber-100 text-amber-900 flex items-center justify-center transition-colors"
              aria-label="Previous day"
            >
              <FontAwesomeIcon icon={faChevronLeft} className="text-xs" />
            </button>
            <div className="px-3 text-center">
              <div className="text-xs font-bold text-amber-900 flex items-center justify-center gap-1.5">
                <FontAwesomeIcon icon={faCalendarDay} className="text-amber-600 text-[11px]" />
                {isToday ? "Today" : selectedDate}
              </div>
              <span className="text-[11px] text-stone-500">
                {new Date(selectedDate).toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </div>
            <button
              type="button"
              onClick={() => changeDate(1)}
              className="w-9 h-9 rounded-xl hover:bg-amber-100 text-amber-900 flex items-center justify-center transition-colors"
              aria-label="Next day"
            >
              <FontAwesomeIcon icon={faChevronRight} className="text-xs" />
            </button>
          </div>
        </div>
      </div>

      {/* TARGET & PROGRESS SUMMARY CARDS */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-amber-950 flex items-center gap-2">
            <FontAwesomeIcon icon={faBullseye} className="text-amber-600" />
            Daily Targets & Progress
          </h2>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowBmrModal(true)}
              className="px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <FontAwesomeIcon icon={faCalculator} className="text-amber-700 text-xs" />
              BMR / TDEE Calculator
            </button>
            <button
              type="button"
              onClick={() => {
                setTempTargets(targets);
                setShowTargetModal(true);
              }}
              className="px-3 py-1.5 bg-white border border-amber-200 hover:bg-amber-50 text-amber-900 rounded-xl text-xs font-semibold transition-colors"
            >
              Manual Targets
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors print:hidden"
              title="Print or Save PDF Summary"
            >
              <FontAwesomeIcon icon={faPrint} className="text-xs" />
              Print Log
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Calories */}
          <div className="bg-white border-2 border-amber-200/80 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-amber-800">
                <span className="flex items-center gap-1.5">
                  <FontAwesomeIcon icon={faFire} className="text-amber-600" />
                  Calories
                </span>
                <span className="text-stone-400 font-semibold">{calPercent}%</span>
              </div>
              <div className="text-3xl font-extrabold text-amber-950 mt-2">
                {summary.calories}
                <span className="text-xs text-stone-500 font-normal ml-1">/ {targets.calories} kcal</span>
              </div>
            </div>
            <div className="mt-4">
              <div className="w-full h-2.5 bg-amber-100 rounded-full overflow-hidden">
                <div
                  style={{ width: `${calPercent}%` }}
                  className="h-full bg-amber-500 rounded-full transition-all duration-500"
                />
              </div>
              <div className="flex justify-between text-[11px] text-stone-500 mt-1 font-medium">
                <span>{Math.max(0, targets.calories - summary.calories)} left</span>
                <span>Goal: {targets.calories}</span>
              </div>
            </div>
          </div>

          {/* Protein */}
          <div className="bg-white border-2 border-emerald-200/80 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-emerald-800">
                <span>🍗 Protein</span>
                <span className="text-stone-400 font-semibold">{proPercent}%</span>
              </div>
              <div className="text-3xl font-extrabold text-emerald-950 mt-2">
                {summary.protein}g
                <span className="text-xs text-stone-500 font-normal ml-1">/ {targets.protein}g</span>
              </div>
            </div>
            <div className="mt-4">
              <div className="w-full h-2.5 bg-emerald-100 rounded-full overflow-hidden">
                <div
                  style={{ width: `${proPercent}%` }}
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                />
              </div>
              <div className="flex justify-between text-[11px] text-stone-500 mt-1 font-medium">
                <span>{Math.max(0, targets.protein - summary.protein)}g left</span>
                <span>Goal: {targets.protein}g</span>
              </div>
            </div>
          </div>

          {/* Carbs */}
          <div className="bg-white border-2 border-blue-200/80 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-blue-800">
                <span>🍞 Carbs</span>
                <span className="text-stone-400 font-semibold">{carbPercent}%</span>
              </div>
              <div className="text-3xl font-extrabold text-blue-950 mt-2">
                {summary.carbs}g
                <span className="text-xs text-stone-500 font-normal ml-1">/ {targets.carbs}g</span>
              </div>
            </div>
            <div className="mt-4">
              <div className="w-full h-2.5 bg-blue-100 rounded-full overflow-hidden">
                <div
                  style={{ width: `${carbPercent}%` }}
                  className="h-full bg-blue-500 rounded-full transition-all duration-500"
                />
              </div>
              <div className="flex justify-between text-[11px] text-stone-500 mt-1 font-medium">
                <span>{Math.max(0, targets.carbs - summary.carbs)}g left</span>
                <span>Goal: {targets.carbs}g</span>
              </div>
            </div>
          </div>

          {/* Fat */}
          <div className="bg-white border-2 border-rose-200/80 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-rose-800">
                <span>🥑 Fat</span>
                <span className="text-stone-400 font-semibold">{fatPercent}%</span>
              </div>
              <div className="text-3xl font-extrabold text-rose-950 mt-2">
                {summary.fat}g
                <span className="text-xs text-stone-500 font-normal ml-1">/ {targets.fat}g</span>
              </div>
            </div>
            <div className="mt-4">
              <div className="w-full h-2.5 bg-rose-100 rounded-full overflow-hidden">
                <div
                  style={{ width: `${fatPercent}%` }}
                  className="h-full bg-rose-500 rounded-full transition-all duration-500"
                />
              </div>
              <div className="flex justify-between text-[11px] text-stone-500 mt-1 font-medium">
                <span>{Math.max(0, targets.fat - summary.fat)}g left</span>
                <span>Goal: {targets.fat}g</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 7-DAY WEEKLY TRENDS & CONSISTENCY */}
      <div className="bg-gradient-to-r from-amber-500/10 via-amber-100/40 to-emerald-500/10 border border-amber-200/80 rounded-3xl p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center text-sm shadow-xs">
              <FontAwesomeIcon icon={faChartLine} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-amber-950">
                7-Day Nutrition Consistency
              </h3>
              <p className="text-xs text-amber-900/70">
                {pastWeekDaysWithMeals.length} active tracking days this week • {totalWeekMeals} total meals logged
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="bg-white/80 border border-amber-200/60 rounded-xl px-3 py-2 text-center">
              <span className="block text-[10px] uppercase font-bold text-stone-400">Avg Calories</span>
              <span className="font-extrabold text-amber-950 text-sm">
                {avgWeekCalories} <span className="text-[10px] font-normal">kcal/day</span>
              </span>
            </div>
            <div className="bg-white/80 border border-amber-200/60 rounded-xl px-3 py-2 text-center">
              <span className="block text-[10px] uppercase font-bold text-stone-400">Avg Protein</span>
              <span className="font-extrabold text-emerald-800 text-sm">
                {avgWeekProtein}g <span className="text-[10px] font-normal">/day</span>
              </span>
            </div>
          </div>
        </div>

        {/* 7-Day Mini Bar Graph */}
        <div className="grid grid-cols-7 gap-2 mt-4 pt-3 border-t border-amber-200/40">
          {pastWeek.map((day) => {
            const dayDate = new Date(day.date);
            const dayName = dayDate.toLocaleDateString(undefined, { weekday: "narrow" });
            const isSelected = day.date === selectedDate;
            const pct =
              targets.calories > 0
                ? Math.min(100, Math.round((day.calories / targets.calories) * 100))
                : 0;
            return (
              <button
                key={day.date}
                type="button"
                onClick={() => setSelectedDate(day.date)}
                className={`flex flex-col items-center gap-1.5 p-2 rounded-xl transition-all ${
                  isSelected
                    ? "bg-amber-200/70 border border-amber-400 font-bold"
                    : "hover:bg-amber-100/50"
                }`}
                title={`${day.date}: ${day.calories} kcal (${day.meals.length} meals)`}
              >
                <span className="text-[11px] text-amber-900 font-semibold">{dayName}</span>
                <div className="w-full h-8 bg-amber-100 rounded-md overflow-hidden flex items-end">
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full rounded-xs transition-all ${
                      pct >= 90 && pct <= 110
                        ? "bg-emerald-500"
                        : pct > 110
                        ? "bg-rose-400"
                        : "bg-amber-500"
                    }`}
                  />
                </div>
                <span className="text-[9px] text-stone-600 truncate max-w-full font-medium">
                  {day.calories > 0 ? `${day.calories}` : "—"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* LOGGED MEALS LIST */}
      <div className="bg-white border border-amber-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-amber-100 pb-4">
          <div>
            <h2 className="text-xl font-bold text-amber-950 flex items-center gap-2">
              <FontAwesomeIcon icon={faUtensils} className="text-amber-600" />
              Logged Meals ({summary.meals.length})
            </h2>
            <p className="text-xs sm:text-sm text-stone-500">
              Meals logged for {isToday ? "today" : selectedDate}.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowQuickAddModal(true)}
              className="px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <FontAwesomeIcon icon={faPlus} className="text-xs" />
              Quick Add Food
            </button>
            {onNavigateToAssistant && (
              <button
                type="button"
                onClick={onNavigateToAssistant}
                className="px-4 py-2 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors"
              >
                Generate Recipe
              </button>
            )}
          </div>
        </div>

        {summary.meals.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-700 mx-auto flex items-center justify-center text-xl">
              <FontAwesomeIcon icon={faUtensils} />
            </div>
            <h3 className="text-base font-bold text-amber-950">
              No meals logged yet for this date
            </h3>
            <p className="text-xs sm:text-sm text-stone-500 max-w-md mx-auto">
              Cook a dish with the Kitchen Assistant and click "Log to Tracker", or use "Quick Add Food" above to record any item.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-amber-100">
            {summary.meals.map((meal) => (
              <div
                key={meal.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-amber-50/30 px-2 rounded-2xl transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-stone-400 font-semibold">{meal.time}</span>
                    <h4 className="font-bold text-amber-950 text-base">{meal.title}</h4>
                    {meal.servings > 1 && (
                      <span className="text-xs px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-semibold">
                        {meal.servings} servings
                      </span>
                    )}
                  </div>
                  {meal.totalWeightGrams && (
                    <span className="text-xs text-stone-400">
                      Approx. {meal.totalWeightGrams}g food
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="flex items-center gap-3 text-xs font-semibold">
                    <span className="text-amber-900 font-bold bg-amber-100/70 px-2.5 py-1 rounded-lg">
                      {meal.calories} kcal
                    </span>
                    <span className="text-emerald-800">
                      🍗 {meal.protein}g
                    </span>
                    <span className="text-blue-800">
                      🍞 {meal.carbs}g
                    </span>
                    <span className="text-rose-800">
                      🥑 {meal.fat}g
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(meal.id)}
                    className="w-8 h-8 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors"
                    title="Delete meal"
                    aria-label={`Delete ${meal.title}`}
                  >
                    <FontAwesomeIcon icon={faTrash} className="text-xs" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CUSTOMIZE TARGETS MODAL */}
      {showTargetModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-scale-in border border-amber-200">
            <div className="flex items-center justify-between border-b border-amber-100 pb-3">
              <h3 className="text-lg font-bold text-amber-950 flex items-center gap-2">
                <FontAwesomeIcon icon={faBullseye} className="text-amber-600" />
                Customize Daily Targets
              </h3>
              <button
                type="button"
                onClick={() => setShowTargetModal(false)}
                className="text-stone-400 hover:text-stone-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-amber-900 mb-1">
                  Daily Calorie Goal (kcal)
                </label>
                <input
                  type="number"
                  value={tempTargets.calories}
                  onChange={(e) =>
                    setTempTargets({ ...tempTargets, calories: Number(e.target.value) || 0 })
                  }
                  className="w-full px-3.5 py-2.5 border border-amber-200 rounded-xl bg-amber-50/40 text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-emerald-900 mb-1">
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    value={tempTargets.protein}
                    onChange={(e) =>
                      setTempTargets({ ...tempTargets, protein: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 border border-emerald-200 rounded-xl bg-emerald-50/30 text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-blue-900 mb-1">
                    Carbs (g)
                  </label>
                  <input
                    type="number"
                    value={tempTargets.carbs}
                    onChange={(e) =>
                      setTempTargets({ ...tempTargets, carbs: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 border border-blue-200 rounded-xl bg-blue-50/30 text-stone-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-rose-900 mb-1">
                    Fat (g)
                  </label>
                  <input
                    type="number"
                    value={tempTargets.fat}
                    onChange={(e) =>
                      setTempTargets({ ...tempTargets, fat: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 border border-rose-200 rounded-xl bg-rose-50/30 text-stone-900 focus:outline-none focus:ring-2 focus:ring-rose-500 font-bold"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowTargetModal(false)}
                className="px-4 py-2 border border-stone-200 text-stone-600 rounded-xl text-sm font-semibold hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveTargets}
                className="px-5 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-sm font-bold shadow-xs"
              >
                Save Targets
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK ADD FOOD MODAL */}
      {showQuickAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleQuickAdd}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-scale-in border border-amber-200"
          >
            <div className="flex items-center justify-between border-b border-amber-100 pb-3">
              <h3 className="text-lg font-bold text-amber-950 flex items-center gap-2">
                <FontAwesomeIcon icon={faPlus} className="text-amber-600" />
                Quick Add Food / Meal
              </h3>
              <button
                type="button"
                onClick={() => setShowQuickAddModal(false)}
                className="text-stone-400 hover:text-stone-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-amber-900 mb-1">
                Meal / Food Name
              </label>
              <input
                type="text"
                required
                value={quickMeal.title}
                onChange={(e) => setQuickMeal({ ...quickMeal, title: e.target.value })}
                placeholder="e.g. 2 Boiled Eggs, Protein Shake, Roti"
                className="w-full px-3.5 py-2.5 border border-amber-200 rounded-xl bg-amber-50/40 text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-amber-900 mb-1">
                  Calories (kcal)
                </label>
                <input
                  type="number"
                  value={quickMeal.calories}
                  onChange={(e) => setQuickMeal({ ...quickMeal, calories: e.target.value })}
                  placeholder="250"
                  className="w-full px-3 py-2 border border-amber-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-emerald-900 mb-1">
                  Protein (g)
                </label>
                <input
                  type="number"
                  value={quickMeal.protein}
                  onChange={(e) => setQuickMeal({ ...quickMeal, protein: e.target.value })}
                  placeholder="15"
                  className="w-full px-3 py-2 border border-emerald-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-blue-900 mb-1">
                  Carbs (g)
                </label>
                <input
                  type="number"
                  value={quickMeal.carbs}
                  onChange={(e) => setQuickMeal({ ...quickMeal, carbs: e.target.value })}
                  placeholder="30"
                  className="w-full px-3 py-2 border border-blue-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-rose-900 mb-1">
                  Fat (g)
                </label>
                <input
                  type="number"
                  value={quickMeal.fat}
                  onChange={(e) => setQuickMeal({ ...quickMeal, fat: e.target.value })}
                  placeholder="8"
                  className="w-full px-3 py-2 border border-rose-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3">
              <button
                type="button"
                onClick={() => setShowQuickAddModal(false)}
                className="px-4 py-2 border border-stone-200 text-stone-600 rounded-xl text-sm font-semibold hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-sm font-bold shadow-xs"
              >
                Add Meal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SCIENTIFIC BMR & TDEE TARGET CALCULATOR MODAL */}
      {showBmrModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5 animate-scale-in border border-amber-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-amber-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-amber-950 flex items-center gap-2">
                  <FontAwesomeIcon icon={faCalculator} className="text-amber-600" />
                  Mifflin-St Jeor Target Calculator
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Scientifically calculates your BMR, TDEE, and optimal macronutrient split.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBmrModal(false)}
                className="text-stone-400 hover:text-stone-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {/* Input Parameters */}
            <div className="space-y-4 text-xs">
              {/* Gender & Age */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-stone-600 mb-1">
                    Biological Gender
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-amber-50 rounded-xl border border-amber-200">
                    <button
                      type="button"
                      onClick={() => setBmrForm({ ...bmrForm, gender: "male" })}
                      className={`py-1.5 rounded-lg font-bold text-xs transition-colors ${
                        bmrForm.gender === "male"
                          ? "bg-amber-600 text-white shadow-2xs"
                          : "text-amber-900 hover:bg-amber-100"
                      }`}
                    >
                      Male
                    </button>
                    <button
                      type="button"
                      onClick={() => setBmrForm({ ...bmrForm, gender: "female" })}
                      className={`py-1.5 rounded-lg font-bold text-xs transition-colors ${
                        bmrForm.gender === "female"
                          ? "bg-amber-600 text-white shadow-2xs"
                          : "text-amber-900 hover:bg-amber-100"
                      }`}
                    >
                      Female
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold uppercase text-stone-600 mb-1">
                    Age (Years)
                  </label>
                  <input
                    type="number"
                    min={12}
                    max={100}
                    value={bmrForm.age}
                    onChange={(e) =>
                      setBmrForm({ ...bmrForm, age: Number(e.target.value) || 20 })
                    }
                    className="w-full px-3 py-2 border border-amber-200 rounded-xl bg-amber-50/30 text-stone-900 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm"
                  />
                </div>
              </div>

              {/* Height & Weight */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-stone-600 mb-1">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    min={100}
                    max={250}
                    value={bmrForm.heightCm}
                    onChange={(e) =>
                      setBmrForm({ ...bmrForm, heightCm: Number(e.target.value) || 170 })
                    }
                    className="w-full px-3 py-2 border border-amber-200 rounded-xl bg-amber-50/30 text-stone-900 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-stone-600 mb-1">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={250}
                    value={bmrForm.weightKg}
                    onChange={(e) =>
                      setBmrForm({ ...bmrForm, weightKg: Number(e.target.value) || 60 })
                    }
                    className="w-full px-3 py-2 border border-amber-200 rounded-xl bg-amber-50/30 text-stone-900 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm"
                  />
                </div>
              </div>

              {/* Activity Level */}
              <div>
                <label className="block font-semibold uppercase text-stone-600 mb-1">
                  Activity Level
                </label>
                <select
                  value={bmrForm.activity}
                  onChange={(e) =>
                    setBmrForm({ ...bmrForm, activity: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-amber-200 rounded-xl bg-white text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value={1.2}>Sedentary (Desk job, minimal exercise)</option>
                  <option value={1.375}>Lightly Active (Light exercise 1-3 days/week)</option>
                  <option value={1.55}>Moderately Active (Moderate exercise 3-5 days/week)</option>
                  <option value={1.725}>Very Active (Hard training 6-7 days/week)</option>
                </select>
              </div>

              {/* Fitness Goal */}
              <div>
                <label className="block font-semibold uppercase text-stone-600 mb-1">
                  Primary Fitness Goal
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "cut", label: "Fat Loss (-20%)" },
                    { id: "maintain", label: "Maintain" },
                    { id: "bulk", label: "Muscle Gain (+10%)" },
                  ].map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setBmrForm({ ...bmrForm, goal: g.id as any })}
                      className={`py-2 px-1 text-center rounded-xl font-bold text-xs transition-colors border ${
                        bmrForm.goal === g.id
                          ? "bg-amber-600 border-amber-600 text-white shadow-2xs"
                          : "bg-white border-amber-200 text-amber-900 hover:bg-amber-50"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Scientific Calculation Results Box */}
            <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-2xl space-y-3">
              <div className="flex items-center justify-between text-xs text-amber-900 font-semibold border-b border-amber-200/60 pb-2">
                <span>
                  Base Metabolic Rate (BMR): <strong className="text-amber-950">{calculatedBmr} kcal</strong>
                </span>
                <span>
                  TDEE: <strong className="text-amber-950">{calculatedTdee} kcal</strong>
                </span>
              </div>

              <div>
                <div className="text-xs uppercase font-bold text-amber-900 tracking-wider">
                  Target Daily Energy
                </div>
                <div className="text-3xl font-extrabold text-amber-950">
                  {calculatedTargetCalories}{" "}
                  <span className="text-sm font-normal text-stone-500">kcal/day</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center pt-1">
                <div className="p-2 bg-emerald-100/70 border border-emerald-200 rounded-xl">
                  <div className="text-[10px] uppercase font-bold text-emerald-800">Protein</div>
                  <div className="text-base font-extrabold text-emerald-950">{calculatedProtein}g</div>
                  <div className="text-[9px] text-emerald-700">2.0g/kg body</div>
                </div>
                <div className="p-2 bg-blue-100/70 border border-blue-200 rounded-xl">
                  <div className="text-[10px] uppercase font-bold text-blue-800">Carbs</div>
                  <div className="text-base font-extrabold text-blue-950">{calculatedCarbs}g</div>
                  <div className="text-[9px] text-blue-700">Balanced fuel</div>
                </div>
                <div className="p-2 bg-rose-100/70 border border-rose-200 rounded-xl">
                  <div className="text-[10px] uppercase font-bold text-rose-800">Fat</div>
                  <div className="text-base font-extrabold text-rose-950">{calculatedFat}g</div>
                  <div className="text-[9px] text-rose-700">25% total cal</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowBmrModal(false)}
                className="px-4 py-2 border border-stone-200 text-stone-600 rounded-xl text-sm font-semibold hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyCalculatedTargets}
                className="px-5 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-sm font-bold shadow-xs transition-colors"
              >
                Apply as My Daily Targets
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
