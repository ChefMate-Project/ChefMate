import { NextResponse } from "next/server";
import {
  generateAllRecipes,
  type AssistantRecipeResponse,
} from "../../../../backend/services/recipeService";

export type { AssistantRecipeResponse };

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = await generateAllRecipes(body);
    return NextResponse.json(result);
  } catch (err: any) {
    console.error("Assistant generate recipe error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to generate recipes" },
      { status: 500 }
    );
  }
}
