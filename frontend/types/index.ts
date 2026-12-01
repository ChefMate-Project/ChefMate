export interface AssistantRecipeResponse {
  id: string;
  title: string;
  category: string;
  description: string;
  servings: number;
  prepTime: string;
  cookTime: string;
  difficulty?: string;
  tags?: string[];
  totalWeightGrams: number;
  totalWeightFormatted: string;
  ingredients: {
    name: string;
    quantity: number;
    unit: string;
    notes?: string;
    display: string;
    estimatedGrams?: number;
  }[];
  instructions: string[];
  nutrition: {
    servings: number;
    total: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
    };
    perServing: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
    };
  };
  cuisine?: string;
  diet?: string[];
}

export type { LoggedMeal, DailyMacroTarget, DaySummary } from "../stores/trackerStore";

