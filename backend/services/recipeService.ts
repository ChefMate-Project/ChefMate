import { createChatModel, messageText } from "../ai/ai-model";
import { getAIConfig, requireAIConfig } from "../ai/ai-config";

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

export interface GenerateRecipesInput {
  ingredients: string[];
  servings?: number;
  dietaryPreferences?: string[];
  cookingOil?: string;
  apiKey?: string;
  provider?: string;
  model?: string;
}

const SYSTEM_PROMPT = `You are ChefMate, an expert culinary chef and sports nutritionist.
Your mission is to formulate ALL possible distinct authentic meal creations (aim for 3 distinct meal styles) using strictly what the user has on hand plus basic pantry staples (water, cooking oil/ghee, salt, black pepper, and basic spices).

Distinct Meal Styles to provide:
1. Main Curry / Gravy (Hearty, saucy dish)
2. Dry Sookhi Sabzi / Roasted Stir-Fry (Crisp, spiced saute)
3. Quick Bhurji, Patty, or One-Pot / Snack (Fast, creative preparation)

CRITICAL RULES:
- Strictly use ONLY the user's ingredients + staples. Do not invent unlisted major items.
- Scale ingredient quantities realistically for EXACTLY the requested servings count using authentic Indian culinary proportions (e.g., for 4 servings: ~250-350g primary protein/veg like paneer or potatoes, ~150-200g onions/tomatoes, and ONLY ~10-20g aromatics like ginger/garlic/chilies or 5-15g whole spices—NEVER equal weights across main items and aromatics).
- Keep cooking instructions concise, clear, and numbered (3-5 steps per meal).
- Compute accurate total & per-serving calories, protein, carbs, and fat.

RETURN ONLY RAW VALID JSON. No markdown fences, no conversational filler.

Required JSON format:
{
  "meals": [
    {
      "id": "meal-1",
      "title": "Dish Name",
      "category": "Main Curry / Gravy",
      "description": "Short appetizing description",
      "servings": 4,
      "prepTime": "15 mins",
      "cookTime": "20 mins",
      "difficulty": "Easy",
      "tags": ["Rich Gravy", "High Protein"],
      "totalWeightGrams": 850,
      "totalWeightFormatted": "850g (~212g per serving)",
      "ingredients": [
        {
          "name": "ingredient name",
          "quantity": 300,
          "unit": "g",
          "notes": "cubed",
          "display": "300g ingredient, cubed",
          "estimatedGrams": 300
        }
      ],
      "instructions": [
        "Heat oil and temper whole spices and aromatics.",
        "Add main ingredients and simmer until tender.",
        "Garnish and serve hot."
      ],
      "nutrition": {
        "servings": 4,
        "total": { "calories": 1120, "protein": 56, "carbs": 44, "fat": 80 },
        "perServing": { "calories": 280, "protein": 14, "carbs": 11, "fat": 20 }
      },
      "cuisine": "Indian",
      "diet": ["Vegetarian"]
    }
  ]
}`;

function buildFallbackVariations(
  base: any,
  cleanIngredients: string[],
  numServings: number,
  cookingOil: string,
  dietaryPreferences: string[]
): any[] {
  const primary = cleanIngredients[0] || "Special";
  const secondary = cleanIngredients[1] || "";

  return [
    {
      title: base?.title || `Homestyle ${primary} ${secondary ? `& ${secondary}` : ""} Curry`,
      category: "Main Curry / Gravy",
      description: "A comforting, fragrant spiced gravy simmered to perfection with your fresh ingredients.",
      prepTime: "15 mins",
      cookTime: "25 mins",
      difficulty: "Easy",
      tags: ["Rich Gravy", "Comfort Food"],
      instructions: [
        `Heat ${cookingOil} in a deep pan, saute aromatics until fragrant and golden.`,
        `Add ${cleanIngredients.join(" and ")}, stirring to coat evenly in the spices.`,
        "Add a splash of water, cover with lid, and simmer on gentle heat until tender.",
        "Garnish with freshly cracked pepper and serve piping hot.",
      ],
      nutrition: {
        total: {
          calories: numServings * 320,
          protein: numServings * 16,
          carbs: numServings * 34,
          fat: numServings * 14,
        },
        perServing: {
          calories: 320,
          protein: 16,
          carbs: 34,
          fat: 14,
        },
      },
    },
    {
      title: `Spiced ${primary} Sookhi Sabzi (Crispy Stir-Fry)`,
      category: "Dry Sabzi / Stir-Fry",
      description: "A fast, high-heat roasted dry sabzi with concentrated spices and caramelized edges.",
      prepTime: "10 mins",
      cookTime: "15 mins",
      difficulty: "Quick & Easy",
      tags: ["Quick Prep", "Crisp & Spiced"],
      instructions: [
        `Heat ${cookingOil} in a wide skillet over medium-high flame until sizzling.`,
        `Toss in ${cleanIngredients.join(", ")} cut into uniform pieces for even cooking.`,
        "Saute uncovered on medium-high for 10-12 minutes until lightly browned and crisp at the edges.",
        "Season with salt and pepper, take off heat, and serve immediately.",
      ],
      nutrition: {
        total: {
          calories: numServings * 240,
          protein: numServings * 14,
          carbs: numServings * 24,
          fat: numServings * 10,
        },
        perServing: {
          calories: 240,
          protein: 14,
          carbs: 24,
          fat: 10,
        },
      },
    },
    {
      title: `Quick ${primary} Masala Bhurji / Snack Tawa Fry`,
      category: "Quick Snack / Bhurji",
      description: "A crushed, scrambled spiced medley perfect as a high-protein bowl, wrap filler, or quick snack.",
      prepTime: "10 mins",
      cookTime: "12 mins",
      difficulty: "Easy",
      tags: ["High Protein", "Snack / Light Meal"],
      instructions: [
        `Grate or finely chop ${cleanIngredients.join(" and ")}.`,
        `Warm ${cookingOil} on a flat tawa or skillet and briefly temper aromatics.`,
        "Add the chopped ingredients and stir continuously for 7-10 minutes on medium heat.",
        "Remove from heat once golden and aromatic. Enjoy warm as a light meal or snack.",
      ],
      nutrition: {
        total: {
          calories: numServings * 260,
          protein: numServings * 18,
          carbs: numServings * 20,
          fat: numServings * 12,
        },
        perServing: {
          calories: 260,
          protein: 18,
          carbs: 20,
          fat: 12,
        },
      },
    },
  ];
}

function estimateSmartIngredient(name: string, numServings: number) {
  const lower = name.toLowerCase();
  let perServingGrams = 80;
  let notes = "prepped evenly";

  if (/(ginger|garlic|adrak|lahsun|lehsun|chili|chilli|mirch|jalapeno)/i.test(lower)) {
    perServingGrams = 5;
    notes = "finely minced or grated";
  } else if (/(turmeric|haldi|cumin|jeera|garam masala|masala|spice|pepper|salt|methi|coriander powder|dhaniya|hing|mustard seed|rai|curry leaf|cardamom|cinnamon|clove)/i.test(lower)) {
    perServingGrams = 3;
    notes = "for tempering & seasoning";
  } else if (/(coriander|cilantro|mint|pudina|lemon|lime)/i.test(lower)) {
    perServingGrams = 6;
    notes = "fresh garnish";
  } else if (/(ghee|oil|butter|cream|malai)/i.test(lower)) {
    perServingGrams = 7;
    notes = "for sauteing";
  } else if (/(onion|pyaz|tomato|tamatar|capsicum|bell pepper|carrot|gajar|peas|matar)/i.test(lower)) {
    perServingGrams = 45;
    notes = "finely chopped";
  } else if (/(paneer|tofu|chicken|fish|egg|potato|aloo|cauliflower|gobhi|broccoli|spinach|palak|dal|lentil|rice|chana|rajma|beans)/i.test(lower)) {
    perServingGrams = 80;
    notes = "cut / measured for cooking";
  }

  const quantity = Math.max(2, Math.round(perServingGrams * numServings));
  return {
    name,
    quantity,
    unit: "g",
    notes,
    display: `${quantity}g ${name} (${notes})`,
    estimatedGrams: quantity,
  };
}

function clampSuspiciousAromaticWeight(ing: any, numServings: number) {
  const name = String(ing?.name || "Ingredient");
  const lower = name.toLowerCase();
  const qty = Number(ing?.quantity) || 1;
  const unit = String(ing?.unit || "").toLowerCase();
  const isGramUnit = unit === "g" || unit === "gm" || unit === "grams" || unit === "gram" || unit === "";

  if (isGramUnit && /(ginger|garlic|adrak|lahsun|lehsun|chili|chilli|mirch)/i.test(lower) && qty > numServings * 15) {
    const fixedQty = Math.max(5, Math.round(numServings * 5));
    return {
      ...ing,
      quantity: fixedQty,
      unit: ing?.unit || "g",
      display: `${fixedQty}g ${name}${ing?.notes ? `, ${ing.notes}` : ""}`,
      estimatedGrams: fixedQty,
    };
  }
  return ing;
}

function normalizeMeal(
  raw: any,
  idx: number,
  numServings: number,
  cleanIngredients: string[],
  cookingOil: string,
  dietaryPreferences: string[]
): AssistantRecipeResponse {
  const defaultCategories = [
    "Main Curry / Gravy",
    "Dry Sabzi / Stir-Fry",
    "Quick Snack / Bhurji",
    "One-Pot Meal / Rice",
    "Comfort Soup / Shorba",
  ];

  const title =
    raw.title || `ChefMate ${cleanIngredients[0] || "Special"} Creation #${idx + 1}`;

  const rawIngredients = Array.isArray(raw.ingredients) && raw.ingredients.length
    ? raw.ingredients.map((item: any) => clampSuspiciousAromaticWeight(item, numServings))
    : cleanIngredients.map((name) => estimateSmartIngredient(name, numServings));

  const ingredients = rawIngredients.map((ing: any) => ({
    name: ing.name || "Ingredient",
    quantity: Number(ing.quantity) || 1,
    unit: ing.unit || "",
    notes: ing.notes || "",
    display:
      ing.display ||
      `${ing.quantity || ""} ${ing.unit || ""} ${ing.name || ""}`.trim(),
    estimatedGrams: Number(ing.estimatedGrams) || undefined,
  }));

  const summedIngredientGrams = ingredients.reduce(
    (sum: number, item: any) => sum + (Number(item.estimatedGrams) || (String(item.unit).toLowerCase().startsWith("g") ? Number(item.quantity) || 0 : 0)),
    0
  );
  const totalWeightGrams =
    summedIngredientGrams > 0
      ? Math.round(summedIngredientGrams)
      : Number(raw.totalWeightGrams) || Math.round(numServings * 220);

  const instructions =
    Array.isArray(raw.instructions) && raw.instructions.length
      ? raw.instructions.map((step: any) =>
          typeof step === "string"
            ? step.replace(/^\d+[\.\)]\s*/, "")
            : String(step)
        )
      : [
          "Prepare all ingredients by washing, peeling, and chopping as needed.",
          `Heat ${cookingOil} in a pan over medium heat and temper with whole spices and aromatics.`,
          "Add the main ingredients and cook until tender, fragrant, and fully incorporated.",
          "Season to taste with salt and pepper, garnish nicely, and serve hot!",
        ];

  const totalCals =
    Math.round(Number(raw.nutrition?.total?.calories)) ||
    Math.round(numServings * (280 + idx * 30));
  const totalProt =
    Math.round(Number(raw.nutrition?.total?.protein)) ||
    Math.round(numServings * 15);
  const totalCarbs =
    Math.round(Number(raw.nutrition?.total?.carbs)) ||
    Math.round(numServings * 30);
  const totalFat =
    Math.round(Number(raw.nutrition?.total?.fat)) ||
    Math.round(numServings * 12);

  const perServingCals =
    Math.round(Number(raw.nutrition?.perServing?.calories)) ||
    Math.round(totalCals / numServings);
  const perServingProt =
    Math.round(Number(raw.nutrition?.perServing?.protein)) ||
    Math.round(totalProt / numServings);
  const perServingCarbs =
    Math.round(Number(raw.nutrition?.perServing?.carbs)) ||
    Math.round(totalCarbs / numServings);
  const perServingFat =
    Math.round(Number(raw.nutrition?.perServing?.fat)) ||
    Math.round(totalFat / numServings);

  return {
    id: raw.id || `meal-${idx + 1}-${Date.now().toString(36)}`,
    title,
    category:
      raw.category || defaultCategories[idx % defaultCategories.length],
    description:
      raw.description ||
      "A flavorful, authentic homestyle dish created strictly with your on-hand ingredients.",
    servings: numServings,
    prepTime: raw.prepTime || `${10 + (idx % 3) * 5} mins`,
    cookTime: raw.cookTime || `${15 + (idx % 4) * 5} mins`,
    difficulty: raw.difficulty || (idx === 0 ? "Easy" : "Quick & Easy"),
    tags: Array.isArray(raw.tags) && raw.tags.length ? raw.tags : ["Nutritious", "Homestyle"],
    totalWeightGrams,
    totalWeightFormatted:
      raw.totalWeightFormatted ||
      `${totalWeightGrams}g (~${Math.round(totalWeightGrams / numServings)}g per serving)`,
    ingredients,
    instructions,
    nutrition: {
      servings: numServings,
      total: {
        calories: totalCals,
        protein: totalProt,
        carbs: totalCarbs,
        fat: totalFat,
      },
      perServing: {
        calories: perServingCals,
        protein: perServingProt,
        carbs: perServingCarbs,
        fat: perServingFat,
      },
    },
    cuisine: raw.cuisine || "Indian",
    diet:
      Array.isArray(raw.diet) && raw.diet.length
        ? raw.diet
        : dietaryPreferences.length
        ? dietaryPreferences
        : ["Vegetarian"],
  };
}

export async function generateAllRecipes(input: GenerateRecipesInput): Promise<{
  success: boolean;
  recipes: AssistantRecipeResponse[];
  recipe: AssistantRecipeResponse;
  count: number;
}> {
  const {
    ingredients,
    servings = 2,
    dietaryPreferences = [],
    cookingOil = "desi ghee or mustard oil",
    apiKey,
    provider,
    model: requestedModel,
  } = input;

  const numServings = Math.max(1, Math.min(20, parseInt(String(servings), 10) || 2));
  const cleanIngredients = ingredients
    .map((i) => String(i).trim())
    .filter((i) => i.length > 0);

  if (cleanIngredients.length === 0) {
    throw new Error("Please provide valid ingredient names.");
  }

  // Configure AI model - supports custom API key or server configuration
  let aiConfig;
  if (apiKey && typeof apiKey === "string" && apiKey.trim().length > 0) {
    const chosenProvider = (provider || "openai").toLowerCase();
    const defaultCloudModel =
      requestedModel ||
      (chosenProvider === "openai"
        ? "gpt-4o-mini"
        : chosenProvider === "google"
        ? "gemini-3.5-flash-lite"
        : chosenProvider === "groq"
        ? "llama-3.3-70b-versatile"
        : chosenProvider === "deepseek"
        ? "deepseek-chat"
        : chosenProvider === "anthropic"
        ? "claude-3-5-sonnet-20241022"
        : "gpt-4o-mini");

    aiConfig = getAIConfig({
      ...process.env,
      AI_PROVIDER: chosenProvider,
      AI_API_KEY: apiKey.trim(),
      AI_MODEL: defaultCloudModel,
      AI_RECIPE_MODEL: defaultCloudModel,
      OPENAI_API_KEY: chosenProvider === "openai" ? apiKey.trim() : process.env.OPENAI_API_KEY,
      GOOGLE_API_KEY: chosenProvider === "google" ? apiKey.trim() : process.env.GOOGLE_API_KEY,
      GEMINI_API_KEY: chosenProvider === "google" ? apiKey.trim() : process.env.GEMINI_API_KEY,
      GROQ_API_KEY: chosenProvider === "groq" ? apiKey.trim() : process.env.GROQ_API_KEY,
      DEEPSEEK_API_KEY: chosenProvider === "deepseek" ? apiKey.trim() : process.env.DEEPSEEK_API_KEY,
      ANTHROPIC_API_KEY: chosenProvider === "anthropic" ? apiKey.trim() : process.env.ANTHROPIC_API_KEY,
    });
  } else {
    requireAIConfig();
    aiConfig = getAIConfig();
  }

  const chatModel = createChatModel(
    "recipeGeneration",
    {
      temperature: 0.7,
      maxTokens: 4096,
      json: true,
      model: requestedModel,
    },
    aiConfig
  );

  const userPrompt = `Formulate ALL possible distinct authentic meal creations (provide 3 diverse meal options) for EXACTLY ${numServings} people (servings: ${numServings}).

Ingredients available on hand:
${cleanIngredients.map((ing) => `- ${ing}`).join("\n")}

Preferred cooking fat: ${cookingOil}
Dietary requirements: ${dietaryPreferences.length ? dietaryPreferences.join(", ") : "Standard"}

Remember:
- Provide 3 distinct meal styles (1: Main Curry/Gravy, 2: Dry Sabzi/Stir-Fry, 3: Quick Bhurji/Patty/Snack).
- Strictly use ONLY the listed ingredients + staples (water, salt, ${cookingOil}, pepper).
- Return ONLY valid JSON matching the schema with the "meals" array.`;

  let rawMealsList: any[] = [];
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);

  try {
    const response = await chatModel.invoke(
      [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);

    let rawText = messageText(response).trim();
    rawText = rawText
      .replace(/^\s*```(?:json)?\s*/i, "")
      .replace(/\s*```\s*$/i, "")
      .trim();

    let parsed: any;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const match = rawText.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
      if (match) {
        parsed = JSON.parse(match[0]);
      }
    }

    if (parsed) {
      if (Array.isArray(parsed)) {
        rawMealsList = parsed;
      } else if (Array.isArray(parsed.meals)) {
        rawMealsList = parsed.meals;
      } else if (Array.isArray(parsed.recipes)) {
        rawMealsList = parsed.recipes;
      } else if (parsed.title) {
        rawMealsList = [parsed];
      } else {
        const possibleArray = Object.values(parsed).find((val) => Array.isArray(val));
        if (Array.isArray(possibleArray) && possibleArray.length > 0) {
          rawMealsList = possibleArray;
        }
      }
    }
  } catch (llmErr) {
    clearTimeout(timeoutId);
    console.warn("LLM generation warning or timeout, using culinary variations:", llmErr);
  }

  // If model returned fewer than 3 meals, supplement with culinary style variations
  if (rawMealsList.length < 3) {
    const fallbacks = buildFallbackVariations(
      rawMealsList[0],
      cleanIngredients,
      numServings,
      cookingOil,
      dietaryPreferences
    );

    for (const fb of fallbacks) {
      if (rawMealsList.length >= 3) break;
      if (!rawMealsList.some((m) => m.category === fb.category)) {
        rawMealsList.push(fb);
      }
    }
    if (rawMealsList.length < 3) {
      rawMealsList = fallbacks;
    }
  }

  // Normalize each meal in the list
  const normalizedMeals: AssistantRecipeResponse[] = rawMealsList.map((m, idx) =>
    normalizeMeal(
      m,
      idx,
      numServings,
      cleanIngredients,
      cookingOil,
      dietaryPreferences
    )
  );

  return {
    success: true,
    count: normalizedMeals.length,
    recipes: normalizedMeals,
    recipe: normalizedMeals[0],
  };
}

