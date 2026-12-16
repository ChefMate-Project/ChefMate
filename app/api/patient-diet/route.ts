import { NextResponse } from "next/server";
import { createChatModel, messageText } from "../../lib/ai-model";
import { getAIConfig, requireAIConfig } from "../../lib/ai-config";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const conditions: string[] = Array.isArray(body?.conditions)
      ? body.conditions.map((c: unknown) => String(c).trim()).filter(Boolean)
      : [];
    const dietPreference = String(body?.dietPreference || "vegetarian");
    const age = body?.age ? String(body.age).trim() : "";
    const notes = body?.notes ? String(body.notes).trim() : "";
    const servings = Math.max(1, Math.min(6, Number(body?.servings) || 1));

    if (conditions.length === 0) {
      return NextResponse.json({ error: "Please select at least one health condition." }, { status: 400 });
    }

    requireAIConfig();
    const config = getAIConfig();
    const model = createChatModel(
      "recipeGeneration",
      {
        temperature: 0.4,
        maxTokens: 3500,
        json: true,
      },
      config
    );

    const systemPrompt = `You are ChefMate Clinical Nutrition Planner. Create a safe, practical, patient-friendly Indian full-day diet plan tailored specifically to the patient's medical conditions and diet preference.
Communicate professionally and include exact, realistic nutritional macros for each dish.
Return ONLY valid JSON matching this exact structure (no markdown code fences):
{
  "summary": "Brief clinical nutrition summary for the selected condition(s)",
  "nutritionTarget": "e.g. Low GI • Sodium <1500mg/day • Protein 75g+",
  "foodsToEat": ["item 1", "item 2", "item 3", "item 4"],
  "foodsToAvoid": ["item 1", "item 2", "item 3", "item 4"],
  "meals": [
    {
      "slot": "Early Morning" | "Breakfast" | "Mid-Morning" | "Lunch" | "Evening Snack" | "Dinner",
      "name": "Dish Name",
      "prepTime": "15 min",
      "servings": ${servings},
      "portionNote": "e.g. 1 bowl (250g)",
      "macros": {
        "calories": 320,
        "protein": 18,
        "carbs": 42,
        "fat": 8,
        "fiber": 7,
        "sodiumMg": 220,
        "sugarG": 3
      },
      "keyNutrients": ["Nutrient 1", "Nutrient 2", "Nutrient 3"],
      "benefitForPatient": "Why this dish specifically helps the patient's condition(s)",
      "ingredients": ["exact ingredient with qty 1", "ingredient 2"],
      "steps": ["Step 1", "Step 2"]
    }
  ]
}
Include all 6 meal slots: Early Morning, Breakfast, Mid-Morning, Lunch, Evening Snack, Dinner. Scale ingredient quantities for ${servings} serving(s).`;

    const userPrompt = `Patient Health Condition(s): ${conditions.join(", ")}
Dietary Preference: ${dietPreference}
Servings: ${servings}${age ? `\nPatient Age: ${age}` : ""}${notes ? `\nAllergies / Doctor Notes / Preferences: ${notes}` : ""}

Ensure zero conflict across conditions if multiple conditions are listed (for example, respect both sugar and sodium or potassium limits simultaneously).`;

    const response = await model.invoke([
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ]);

    const raw = messageText(response)
      .replace(/^\s*```(?:json)?\s*/i, "")
      .replace(/\s*```\s*$/, "")
      .trim();

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.meals) || parsed.meals.length === 0) {
      throw new Error("AI response did not include meals.");
    }

    return NextResponse.json({ plan: parsed });
  } catch (err) {
    console.error("Patient diet generation error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate custom patient diet plan." },
      { status: 500 }
    );
  }
}
