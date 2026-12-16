import { NextRequest, NextResponse } from "next/server";
import {
  buildCartComparisonSummary,
  cleanIngredientSearchName,
  compareGroceryItem,
  findCatalogMatch,
} from "@/app/lib/groceryCatalog";
import { lazyAIClient } from "@/app/lib/ai-client";
import { getAIConfig, requireAIConfig } from "@/app/lib/ai-config";

interface IncomingCartItem {
  name: string;
  quantity?: number;
}

interface AiPriceGuess {
  name: string;
  packSize?: string;
  searchQuery?: string;
  blinkitPrice?: number;
  zeptoPrice?: number;
  category?: string;
}

async function fetchAiEstimatesForUnknown(
  unknownNames: string[]
): Promise<Record<string, AiPriceGuess>> {
  const aiStatus = getAIConfig();
  if (unknownNames.length === 0 || !aiStatus.configured) {
    return {};
  }

  try {
    const config = requireAIConfig("text");
    const client = lazyAIClient("text");
    const response = await client.chat.completions.create({
      model: config.models.enrichment,
      temperature: 0.2,
      max_tokens: 700,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You estimate typical Indian quick-commerce (Blinkit and Zepto) INR retail prices and standard pack sizes for cooking ingredients.",
        },
        {
          role: "user",
          content: `Return a JSON object with key "items" as an array matching these ingredients: ${JSON.stringify(
            unknownNames
          )}. Each element must have: "name" (exact input string), "packSize" (e.g. "200 g pack" or "500 ml"), "searchQuery" (concise Blinkit/Zepto search keyword), "blinkitPrice" (integer INR), "zeptoPrice" (integer INR), "category" (short category). Keep prices realistic for India in INR.`,
        },
      ],
    });

    const rawContent = response.choices[0]?.message?.content;
    if (!rawContent) return {};
    const parsed = JSON.parse(rawContent);
    const list: AiPriceGuess[] = Array.isArray(parsed?.items) ? parsed.items : [];
    const map: Record<string, AiPriceGuess> = {};
    for (const entry of list) {
      if (entry && typeof entry.name === "string") {
        map[entry.name.toLowerCase().trim()] = entry;
      }
    }
    return map;
  } catch (err) {
    console.warn("AI grocery estimate fallback skipped:", err);
    return {};
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawItems: IncomingCartItem[] = Array.isArray(body?.items) ? body.items : [];
    const pincode = typeof body?.pincode === "string" ? body.pincode.trim() : "";

    const validItems = rawItems
      .filter((item) => item && typeof item.name === "string" && item.name.trim().length > 0)
      .slice(0, 40);

    if (validItems.length === 0) {
      return NextResponse.json({
        items: [],
        summary: buildCartComparisonSummary([]),
        pincode,
        pricingNote:
          "Prices shown are estimated Indian quick-commerce retail ranges (INR). Click Blinkit or Zepto on any item to check live dark-store pricing & order.",
      });
    }

    const unknownNames: string[] = [];
    for (const item of validItems) {
      if (!findCatalogMatch(item.name)) {
        const clean = cleanIngredientSearchName(item.name);
        if (clean && !unknownNames.includes(clean)) {
          unknownNames.push(clean);
        }
      }
    }

    const aiOverrides = await fetchAiEstimatesForUnknown(unknownNames.slice(0, 10));

    const comparedItems = validItems.map((item) => {
      const clean = cleanIngredientSearchName(item.name);
      const aiOverride = aiOverrides[clean.toLowerCase()];
      return compareGroceryItem(item.name, item.quantity ?? 1, aiOverride);
    });

    const summary = buildCartComparisonSummary(comparedItems);

    return NextResponse.json({
      items: comparedItems,
      summary,
      pincode,
      pricingNote:
        "Estimated Indian retail prices (₹) for quick comparison. Click Blinkit or Zepto to confirm live pincode price and place your order directly.",
    });
  } catch (err) {
    console.error("Error in /api/grocery/compare:", err);
    return NextResponse.json(
      { error: "Failed to compare grocery prices." },
      { status: 500 }
    );
  }
}
