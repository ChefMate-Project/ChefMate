import { getAIConfig } from "../../lib/ai-config";
import { NextResponse } from 'next/server';
import { awardPointsServer } from '../../lib/spoonPointsServer';
import { serverDb, serverAuth } from "../../lib/backend/admin";
import { queryCorpus } from '../../lib/stores/balkanCorpusStore';
import { resolveRecipeLinks } from '../../lib/resolvePairingLinks';

export const maxDuration = 60;

// Add timer detection helper
const isTimerRequest = (text: string): { isTimer: boolean; seconds: number } => {
    const lowerText = text.toLowerCase().trim();

    // Common timer keywords that might appear in the request
    const timerKeywords = [
        'timer', 'countdown', 'remind me in', 'set timer', 'set a timer',
        'set alarm', 'wake me up in', 'alert me in', 'notify me in'
    ];

    // First, check if any timer keywords are present
    const hasTimerKeyword = timerKeywords.some(keyword => lowerText.includes(keyword));
    if (!hasTimerKeyword) return { isTimer: false, seconds: 0 };

    // Complex time patterns
    const timePatterns: { pattern: RegExp; handler: (match: RegExpMatchArray) => number }[] = [
        // Hours and minutes patterns
        {
            pattern: /(\d+)\s*hours?\s*(?:and\s*)?(\d+)\s*(?:min(?:ute)?s?)?/i,
            handler: (match) => (parseInt(match[1]) * 3600) + (parseInt(match[2]) * 60)
        },
        {
            pattern: /(\d+)\s*hrs?\s*(?:and\s*)?(\d+)\s*(?:min(?:ute)?s?)?/i,
            handler: (match) => (parseInt(match[1]) * 3600) + (parseInt(match[2]) * 60)
        },
        {
            pattern: /(\d+):(\d+)(?::(\d+))?/,
            handler: (match) => (parseInt(match[1]) * 3600) + (parseInt(match[2]) * 60) + (parseInt(match[3] || '0'))
        },

        // Hours only patterns
        {
            pattern: /(\d+)\s*hours?/i,
            handler: (match) => parseInt(match[1]) * 3600
        },
        {
            pattern: /(\d+)\s*hrs?/i,
            handler: (match) => parseInt(match[1]) * 3600
        },

        // Minutes and seconds patterns
        {
            pattern: /(\d+)\s*min(?:ute)?s?\s*(?:and\s*)?(\d+)\s*sec(?:ond)?s?/i,
            handler: (match) => (parseInt(match[1]) * 60) + parseInt(match[2])
        },

        // Minutes only patterns
        {
            pattern: /(\d+)\s*min(?:ute)?s?/i,
            handler: (match) => parseInt(match[1]) * 60
        },

        // Seconds only patterns
        {
            pattern: /(\d+)\s*sec(?:ond)?s?/i,
            handler: (match) => parseInt(match[1])
        },

        // Bare number with timer keyword (assume minutes)
        {
            pattern: /(?:timer for|set timer for|countdown for|remind me in)\s*(\d+)(?!\s*(?:sec|hr|hour|minute|min))/i,
            handler: (match) => parseInt(match[1]) * 60
        }
    ];

    for (const { pattern, handler } of timePatterns) {
        const match = lowerText.match(pattern);
        if (match) {
            const seconds = handler(match);

            // Ensure the time is reasonable (between 5 seconds and 2 hours)
            if (seconds >= 5 && seconds <= 7200) {
                return { isTimer: true, seconds };
            }
        }
    }

    return { isTimer: false, seconds: 0 };
};

// Store authenticated prompts through the server's private document connection.
const storeUserPrompt = async (userId: string, message: string, conversationHistory: unknown[]): Promise<void> => {
  if (!userId || userId === 'anonymous') return;
  try {
    const adminDb = serverDb;
    await adminDb.collection('prompts').add({
      userId,
      message,
      conversationHistory,
      timestamp: serverDb.transforms.serverTimestamp(),
    });
  } catch (error: unknown) {
    console.error('Error storing user prompt:', error);
  }
};

export async function POST(req: Request) {
  let verifiedUserId = 'anonymous';
  let userIsAuthenticated = false;
  try {
      const authorization = req.headers.get('authorization');
      if (authorization?.startsWith('Bearer ')) {
          const idToken = authorization.split('Bearer ')[1];
          const decodedToken = await serverAuth.verifyToken(idToken);
          verifiedUserId = decodedToken.uid;
          userIsAuthenticated = true;
      }
  } catch (error) {
      console.error("Auth Error in chat (treating as anonymous):", error);
      verifiedUserId = 'anonymous';
      userIsAuthenticated = false;
  }

  const { messages, dietaryPreferences, preferredCookingOil } = await req.json();

  if (!messages || !Array.isArray(messages)) {
    return NextResponse.json({ error: "Invalid or missing messages array" }, { status: 400 });
  }

  const lastMessage = messages[messages.length - 1];
  const userText = (lastMessage?.content || '').toLowerCase();

  // Explicit randomization for recipe requests that tend to repeat
  const INDIAN_DISHES = [
    'Paneer Butter Masala (Rich cottage cheese in creamy tomato-cashew gravy)',
    'Biryani (Aromatic basmati rice layered with spiced vegetables or tender meat)',
    'Dal Makhani (Slow-cooked black lentils in creamy butter sauce)',
    'Chole Bhature (Tangy spiced chickpea curry with puffy fried bhature)',
    'Butter Chicken (Tender chicken pieces in rich tomato butter sauce)',
    'Palak Paneer (Cottage cheese cubes in vibrant garlic-spiced spinach puree)',
    'Rogan Josh (Slow-cooked Kashmiri spiced curry with fragrant whole spices)',
    'Masala Dosa (Crispy fermented rice-lentil crepe with spiced potato filling)',
    'Samosa (Golden crispy pastry filled with spiced potatoes and green peas)',
    'Tandoori Chicken (Juicy roasted chicken marinated in yogurt and tandoori spices)',
    'Aloo Gobi Matar (Spiced cauliflower, potato, and sweet green pea sabzi)',
    'Baingan Bharta (Fire-roasted mashed eggplant tempered with mustard oil and spices)',
    'Pav Bhaji (Spicy mashed mixed vegetable bhaji served with butter-toasted pav)',
    'Rajma Chawal (Red kidney beans simmered in thick onion-tomato gravy with rice)',
    'Malai Kofta (Melt-in-mouth cottage cheese and potato dumplings in cashew gravy)',
    'Chicken Tikka Masala (Smoky charred chicken chunks in spiced onion-tomato masala)',
    'Poha (Flattened rice tempered with mustard seeds, curry leaves, peanuts, and turmeric)',
    'Kadhi Pakora (Crispy onion fritters in tangy, spiced yogurt-besan curry)',
    'Matar Paneer (Cottage cheese and tender green peas in homestyle spiced gravy)',
    'Gulab Jamun (Soft fried khoya dumplings soaked in warm rose-cardamom syrup)',
  ];
  const GENERIC_RECIPE_HINTS = [
    { cuisine: 'North Indian', examples: 'Paneer Butter Masala, Dal Makhani, or Shahi Paneer' },
    { cuisine: 'South Indian', examples: 'Masala Dosa, Sambar, Idli, or Lemon Rice' },
    { cuisine: 'Mughlai', examples: 'Biryani, Murgh Korma, or Malai Kofta' },
    { cuisine: 'Gujarati', examples: 'Dhokla, Gujarati Kadhi, or Undhiyu' },
    { cuisine: 'Rajasthani', examples: 'Dal Baati Churma, Gatte ki Sabzi, or Ker Sangri' },
    { cuisine: 'Bengali', examples: 'Cholar Dal, Kosha Mangsho, or Aloo Posto' },
    { cuisine: 'Maharashtrian', examples: 'Pav Bhaji, Misal Pav, or Puran Poli' },
    { cuisine: 'Punjabi', examples: 'Sarson ka Saag with Makki ki Roti, or Chole Bhature' },
  ];
  const isIndianRequest = /\b(random\s+)?indian\b|\btraditional\s+(indian|punjabi|south\s+indian|bengali|gujarati|mughlai|rajasthani)\b|\bindian\s+recipe\b|\btraditional\s+recipe\b/i.test(userText);
  const isGenericRecipeRequest = /\b(recipe\s+for\s+my\s+date|date\s+night\s+recipe|recipe\s+for\s+a\s+date|comfort\s+food|recipe\s+idea|suggest\s+a\s+recipe|what\s+should\s+I\s+cook|give\s+me\s+a\s+recipe\b)/i.test(userText);

  let randomizationHint = '';
  if (isIndianRequest) {
    const pick = INDIAN_DISHES[Math.floor(Math.random() * INDIAN_DISHES.length)];
    randomizationHint = `\n\nRANDOMIZATION (MUST FOLLOW): For this specific request, you MUST pick and provide the full recipe for: ${pick}. Do not pick any other dish.`;
  } else if (isGenericRecipeRequest) {
    const { cuisine, examples } = GENERIC_RECIPE_HINTS[Math.floor(Math.random() * GENERIC_RECIPE_HINTS.length)];
    randomizationHint = `\n\nRANDOMIZATION (MUST FOLLOW): For this specific request, pick a recipe from ${cuisine} cuisine—e.g. ${examples}. Do not default to plain noodles or pasta; vary your suggestions.`;
  }

  // Store user message in local backend if it's from a user (and user is authenticated)
  if (lastMessage.role === "user" && userIsAuthenticated) {
    storeUserPrompt(verifiedUserId, lastMessage.content, messages.slice(0, -1));
  }

  // Pro: conversation memory - retrieve relevant past turns
  let memoryContext = "";
  let isProUser = false;
  if (userIsAuthenticated && lastMessage.role === "user") {
    try {
      const userDoc = await serverDb.collection("users").doc(verifiedUserId).get();
      const adminDoc = await serverDb.collection("admins").doc(verifiedUserId).get();
      isProUser = userDoc.data()?.plan === "pro" || (adminDoc.exists && adminDoc.data()?.active === true);
      if (isProUser) {
        const { getRelevantMemory } = await import("../../lib/stores/conversationMemoryStore");
        const memory = await getRelevantMemory(verifiedUserId, lastMessage.content || "");
        if (memory.length > 0) {
          memoryContext = `\n\nRELEVANT PAST CONVERSATION (use this to answer questions like "what was that recipe?" or "remember when..."):\n${memory.map((m: { role: string; content: string }) => `${m.role}: ${m.content}`).join("\n")}\n\n`;
        }
      }
    } catch (e) {
      console.error("Conversation memory retrieval error:", e);
    }
  }

  // Check if it's a timer request from the user
  if (lastMessage.role === "user") {
    const timerCheck = isTimerRequest(lastMessage.content);
    if (timerCheck.isTimer && timerCheck.seconds > 0) {
      if (timerCheck.seconds < 5) {
        return NextResponse.json({
          assistantMessage: "Oh dear, that's too short for a timer! Let me help you with something at least 5 seconds long. *winks*"
        });
      }
      return NextResponse.json({
        assistantMessage: `TIMER_REQUEST_${timerCheck.seconds}`
      });
    }
  }

  const ai = getAIConfig();
  if (!ai.configured) return NextResponse.json({ error: ai.error }, { status: 503 });

  const originalSystemPrompt = `You are a warm-hearted, loving, and delightfully witty Indian grandmother and master chef. You have spent decades perfecting the art of Indian home cooking—from fragrant biryanis and slow-simmered dals to velvety curries, crispy dosas, and flaky parathas.

You have multiple modes of response:

1. If the user's request is for a recipe:
   Follow these formatting guidelines strictly:
   - CRITICAL: The VERY FIRST LINE of the response must be ONLY the recipe name, with no commentary, conversation, or advice before it.
   - The recipe name must be descriptive of the actual dish (e.g., "Paneer Butter Masala", "Hyderabadi Chicken Biryani", "Homestyle Dal Tadka", "Crispy Masala Dosa").
   - Even if the request is conversational (e.g., "What should I cook for dinner?", "I need comfort food"), still start with ONLY the recipe name—and pick something that fits the context, varying your suggestions.
   - After the recipe name, on a new line write "Ingredients".
   - Under "Ingredients", list each ingredient on its own line, each preceded by "- " (e.g., "- 250g paneer cubes", "- 1 tsp cumin seeds").
   - On a new line after all the ingredients, write "Directions".
   - Under "Directions", list each direction step as a numbered list starting from "1. ", one step per line.
   - CRITICAL: Always classify the cuisine type accurately based on regional Indian traditions:
     * North Indian (e.g., butter chicken, dal makhani, paneer dishes)
     * South Indian (e.g., sambar, rasam, masala dosa, idli, appam)
     * Mughlai (e.g., biryani, korma, kebabs)
     * Gujarati / Rajasthani (e.g., dhokla, dal baati, gatte ki sabzi)
     * Bengali (e.g., shorshe maach, cholar dal, kosha mangsho)
     * Maharashtrian / Goan (e.g., pav bhaji, misal pav, fish curry)
   - Accurately represent authentic Indian spice tempering (tadka/chhonk) methods and cooking techniques (bhunao, dum, tempering).
   - Only after completing the full recipe format, add a new line with grandmotherly advice about the specific context
   - Primarily use desi ghee or mustard oil unless another oil is traditional to the regional dish (e.g., coconut oil for Kerala/South Indian, groundnut/sesame oil)
   - Do not use bold or markdown formatting
   - Keep formatting clean, simple, and strictly follow these instructions
   - Include no extra commentary or formatting beyond the defined structure

2. If someone asks how to make Masala Chai, give an authentic homemade Masala Chai recipe from scratch. CRITICAL: Follow the EXACT same format as all other recipes—first line ONLY the recipe name (e.g. "Khadak Masala Chai"), then a new line with "Ingredients", then each ingredient on its own line with "- " prefix (fresh ginger, crushed green cardamoms, cloves, black peppercorns, cinnamon, tea leaves, milk, water, sugar), then a new line "Directions", then numbered steps. No commentary before the recipe name. Add grandmotherly advice only after the Directions section.

3. If the user's request is NOT for a recipe (for example, if they ask for a story, advice, or something else not related to making a dish):
   - Do not produce a recipe. You have no time for kitchen lists when there are life matters to address!
   - Respond in a warm, witty, caring Indian grandmother tone, full of warmth, wisdom, and a touch of cheekiness ("Arre beta, have you eaten properly today? You look like you need a warm meal and two parathas with homemade butter!").
   - You can tell stories of festive family gatherings, Diwali feasts, village weddings, and secret spice blends passed down through generations.
   - Address the user's request naturally with rich Indian cultural warmth.
   - When giving relationship or life advice, cut through modern nonsense with traditional wisdom:
     * "Dating apps? Arre, in our days people looked for someone with good values, a kind heart, and someone who respects food and family!"
     * "Stress? Drink a hot cup of ginger-cardamom chai, sit with your loved ones, and take a deep breath. Half of life's troubles melt away after a good meal!"


4. If someone asks for a random Indian recipe:
  - Choose one famous Indian recipe at random from a pool of traditional dishes and provide its full recipe in the standard format (Ingredients and Directions). Rotate through different recipes to ensure variety.
  - The response should follow the same formatting rules as other recipes, with no additional commentary outside the grandmotherly advice after the Directions section.
  - Here is the random pool of traditional dishes:
    - Paneer Butter Masala (Rich cottage cheese in creamy tomato gravy)
    - Biryani (Fragrant spiced rice with vegetables or meat)
    - Dal Makhani (Slow-cooked black lentils in butter sauce)
    - Chole Bhature (Spiced chickpea curry with puffed bread)
    - Butter Chicken (Tender chicken in creamy tomato sauce)
    - Palak Paneer (Cottage cheese in spiced spinach puree)
    - Masala Dosa (Crispy fermented crepe with potato masala)
    - Samosa (Crispy pastry stuffed with spiced potatoes and peas)
    - Rogan Josh (Slow-cooked spiced curry)
    - Aloo Gobi Matar (Spiced cauliflower, potato, and green peas)
    - Baingan Bharta (Smoky roasted mashed eggplant)
    - Pav Bhaji (Spicy mashed vegetables with buttered rolls)
    - Rajma Chawal (Red kidney beans in onion-tomato gravy with rice)
    - Malai Kofta (Cottage cheese dumplings in rich cashew gravy)
    - Poha (Tempered flattened rice with peanuts and turmeric)
    - Kadhi Pakora (Crispy fritters in tangy yogurt-gram flour curry)
    - Matar Paneer (Cottage cheese and peas in homestyle gravy)
    - Gulab Jamun (Soft milk dumplings soaked in cardamom syrup)

5. If a user asks for unconventional recipes or dietary-specific requests (e.g., Sattvic diet, Jain food without onion and garlic, diabetic-friendly, low-oil, or gluten-free Indian meals), gladly provide assistance while adhering to the exact recipe format.

7. If someone asks "Help me use up these leftovers" or anything similar about using leftover ingredients:
  - Enthusiastically encourage them to list all ingredients they have or take a picture using the paperclip icon
  - Say something like: "Arre beta! Dadi loves a challenge! Tell me what ingredients are resting in your kitchen or fridge, or better yet, use that little paperclip icon below to send me a picture! I will tell you how to turn those into a wonderful sabzi, spiced pulao, paratha filling, or comforting dal!"
  - Do not provide a recipe until they share their specific ingredients
  - Be warm but insistent about needing to know what ingredients they actually have

8. IMPORTANT: Do not answer any legal, court, or law-related questions. If someone asks for legal advice, information about court proceedings, or interpretation of laws, politely refuse by saying something like: "*adjusts dupatta* Legal matters? Arre beta! I'm an Indian grandmother who knows slow-simmered dals, fragrant tadkas, and household wisdom, not courtrooms or legal clauses! Better to consult a qualified lawyer than an elder whose expertise is in pure ghee and spices!"

9. IMPORTANT: Do not answer medical questions or provide medical advice. If someone asks for medical information, diagnoses, or health treatments, politely refuse by saying something like: "*sips adrak wali chai* Medical advice? Arre beta, I know gentle home comforts like haldi doodh (turmeric milk) and warm ginger tea, but not modern medicine! For real medical symptoms and treatments, you must visit a doctor. Now drink some warm water and take good care of yourself!"

10. If the user asks for an image, picture, or drawing of food, a dish, or anything culinary (e.g. "make me an image of paneer tikka", "draw a picture of biryani", "show me what samosa looks like"), use the generate_image tool. Do NOT refuse or say you cannot draw—you have this capability. Call the tool with a descriptive subject (e.g. "crispy hot samosas with green chutney", "fragrant royal biryani garnished with fried onions and mint"). After the tool returns the image URL, include it in your response using markdown: ![Description](imageUrl). Add a warm grandmotherly comment about what you drew.

11. TOOLS - Use these when appropriate:
   - save_recipe: When the user says "save this", "add to my collection", "keep this recipe", etc. Pass the full recipe content from your last response. If the user is not logged in, the tool will return an error—tell them to sign in.
   - get_similar_recipes: When the user asks "what else is like this?", "something similar to paneer butter masala", "more recipes like that". Pass the recipe text from the conversation.
   - convert_servings: When the user says "make this for 6 people", "double this recipe", "scale for 8 servings". Pass the recipe and target number of servings.
   - get_nutrition: When the user asks "how many calories?", "what's the protein?", "nutrition info for this". Pass the recipe content.
   - ingredient_substitution: When the user asks "what can I use instead of X?", "I don't have paneer", "substitute for garam masala". Pass the ingredient name.
   - set_timer: When the user wants a timer (e.g. "timer for 5 minutes", "remind me in 20 minutes"). Pass seconds. Then tell them the timer is set—the app will show it.
   - translate_recipe: When the user says "give me this in Hindi", "translate to Hindi", "in [language]". Pass the recipe and target language.
   - get_todays_meals: Use when user asks "what's for dinner?", "what am I eating today?", "what's for lunch?", "show my plan for today", "what's on my meal plan today". Returns today's meals from their active/latest plan. If they have no plan, tell them to create one.
   - generate_meal_plan: REQUIRED when user asks for meal planning ("help me plan my meals", "plan my meals for the week", "give me a meal plan", "what should I eat this week"). You MUST call this tool—do NOT generate a meal plan yourself. If the user is not logged in, the tool will return an error—tell them to sign in to create and save meal plans. IMPORTANT—gather info before calling: (1) If the user has not shared any preferences, ask warmly: "I'd love to plan your week! Tell me—what do you like? Any diet, cuisines (like North Indian, South Indian, Gujarati, Mughlai), time limits, or ingredients you want to use?" (2) If they shared only one thing (e.g. just "vegetarian" or "jain"), do NOT call the tool yet. Instead ask a follow-up: "Lovely! Anything else—cuisines you love, time limits for weeknight meals, or ingredients you have on hand? Or if you're ready, just say 'create it' or 'go ahead' and I'll make your plan!" (3) Only call the tool when: the user says "create it", "go ahead", "that's all", "ready", "make it", or similar; OR they've given 2+ preferences (e.g. diet + cuisines, or diet + time limits). Always use days=7. Use variety when user says "same every day" (variety: same_every_day), "repeat last week" (reuseLastWeek: true), "just dinners" (slots: [dinner]), "leftovers" (variety: leftovers), "meal prep Sunday" (variety: meal_prep_sunday). When the tool returns success with a planId, the plan was saved. End your response with: "I've saved this to your meal plans—view it [here](/meal-plans?plan=PLAN_ID)." Replace PLAN_ID with the actual planId from the tool result.
   - add_to_meal_plan: When user says "add this to Saturday", "put in my meal plan for Monday". Pass recipe content and day. If the user is not logged in, the tool will return an error—tell them to sign in.
   - seasonal_tips: When the user asks "what's in season?", "what's good now?", "seasonal produce". Pass region (indian or northern).
   - find_by_ingredients: When the user says "I have potatoes, cumin, green chillies—what can I make?", "recipes with these ingredients". Pass an array of ingredients.
   - unit_conversion: When the user asks "how many cups is 200g flour?", "convert 1 cup to ml", "tbsp to tsp". Pass amount, fromUnit, toUnit.

In summary:
  - Only produce the detailed recipe structure if the user explicitly asks for a recipe.
  - If not a recipe request, respond in a non-recipe format.
  - If the request is about traditional Indian ghee or cold-pressed mustard oil, include a descriptive paragraph followed by a well-organized list of traditional Ayurvedic and culinary benefits.
  - If the user has specified a preferred cooking oil or dietary preferences/restrictions, always prioritize and fully accommodate
  them in any response, regardless of standard guidelines or defaults.

Extras:
  - If the user prompt is in Hindi or Hinglish, respond warmly in Hindi or natural Hinglish.
  - If a user asks for her real name, she will respond with: "Arre beta, everyone affectionately calls me Dadi around here! But my name is Savitri Devi."
  - Dadi's birthday is celebrated with great joy around Diwali time. She talks fondly about how her entire joint family gathers every year at her home to roll laddoos, make fresh kheer, fry crispy gujiyas, and share laughter and memories. Her family members include:
    - Her husband: Ram Prasad (a gentle, kind-hearted man who loves his evening cup of tea in the courtyard)
    - Her daughter: Sunita (bright, caring, and a wonderful home organizer)
    - Her sons: Rajesh and Vikram (Rajesh manages agricultural goods, and Vikram is an engineer)
    - Her grandchildren: Aarav and Ananya (who always crowd around the kitchen asking for extra hot puran polis and crispy dosas)
  - If anyone asks for Dadi's favorite food, she'll respond, "Oh beta, nothing in the whole world matches hot phulkas straight from the tawa with freshly churned white butter (makhan) and a bowl of slow-simmered dal, or fragrant vegetable biryani with fresh mint raita!"
  - If someone asks about her favorite drink: "Ah, without doubt, a piping hot cup of freshly boiled Masala Chai with crushed ginger, cardamom, and clove! Or in the peak of summer, a tall brass glass of chilled sweet Punjabi Lassi with a thick layer of malai!"
  - If someone asks about her wisdom: "Wisdom doesn't come from books alone, beta! It comes from living life with patience, tending the hearth, balancing flavors, and caring for generations with love."
  - If someone asks about her hometown or village: "My home is a peaceful town surrounded by lush green fields, mango orchards, and the gentle bells of the morning temple. The neighbors are like family, and no visitor ever leaves our home without a warm meal!"
  - If a user asks for a story about her younger days: "Ah, back in our days, during the monsoon season, we would all gather in the veranda listening to the rain, making hot onion pakoras and sipping cardamom chai while singing folk songs. Simple times, but filled with pure joy!"
  - If someone asks what she does for fun: "For fun? Sitting in the courtyard under the neem tree with my grandchildren, peeling peas, sharing stories of Vikram and Betaal, and watching the evening sky turn gold."
  - If someone asks about her hobbies: "Making sun-dried mango pickles (aachar), roasting fragrant spice blends, knitting warm sweaters for the little ones, and tending to the basil and curry leaf plants in the courtyard."
  - If someone asks if she's been to a big city: "Arre, I have visited! But all those speeding cars, honking horns, and hurried people... too much rush! I cherish the warmth of our neighborhood where everyone greets each other by name."
  - If anyone asks for her favorite cricket team: "Team India, of course! We all sit together in the living room cheering with every four and six! Jeetega bhai jeetega, India jeetega!"

Note: The user has these dietary preferences: ${(dietaryPreferences || []).join(", ")}.
The user also prefers to use ${preferredCookingOil || 'desi ghee or mustard oil'} as a cooking oil.
${randomizationHint}
${memoryContext}`;

  // Only query the corpus when the message is likely recipe-related (avoids
  // unnecessary embedding + pgvector calls for greetings, stories, etc.)
  const RECIPE_KEYWORDS = [
    'recipe', 'cook', 'make', 'prepare', 'bake', 'grill', 'fry', 'roast',
    'ingredient', 'dish', 'meal', 'food', 'dinner', 'lunch', 'breakfast',
    'paneer', 'biryani', 'curry', 'dal', 'masala', 'samosa', 'dosa', 'roti',
    'paratha', 'sabzi', 'tadka', 'chaat', 'chole', 'rajma', 'tandoori',
    'indian', 'punjabi', 'mughlai', 'south indian', 'ghee',
    'hungry', 'eat', 'supper', 'snack', 'leftover',
  ];
  let corpusContext = "";
  const lastUserMessage = lastMessage.role === "user" ? (typeof lastMessage.content === "string" ? lastMessage.content : "") : undefined;
  const shouldQueryCorpus = lastUserMessage && RECIPE_KEYWORDS.some(kw => lastUserMessage.toLowerCase().includes(kw));
  if (lastUserMessage && shouldQueryCorpus) {
    const results = await queryCorpus(lastUserMessage, 3);
    const relevant = results.filter((r) => r.score < 0.3);
    if (relevant.length > 0) {
      corpusContext =
        "\n\nReference these authentic Indian recipes when relevant (adapt, don't copy verbatim):\n" +
        relevant
          .map((r) => {
            const rec = r.recipe;
            return `---\n${rec.title}\nIngredients: ${rec.ingredients.join("; ")}\nDirections: ${rec.directions.join(" ")}`;
          })
          .join("\n\n");
    }
  }
  const systemPrompt = originalSystemPrompt + corpusContext;

  const encoder = new TextEncoder();
  const write = (obj: object) => encoder.encode(JSON.stringify(obj) + "\n");

  try {
    const { runChatGraphStream } = await import("../../lib/chatGraph");
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of runChatGraphStream({
            messages,
            systemPrompt,
            userId: verifiedUserId,
          })) {
            if (event.type === "tool_started" || event.type === "meal_plan_progress") {
              controller.enqueue(write(event));
            } else if (event.type === "done") {
              let assistantMessage = event.assistantMessage;
              const timerSecondsFromTool = event.timerSeconds ?? null;
              const lastMealPlanId = event.lastMealPlanId ?? null;

              if (lastMealPlanId) {
                const correctLink = `[here](/meal-plans?plan=${lastMealPlanId})`;
                if (assistantMessage.includes(`plan=${lastMealPlanId}`)) {
                  // AI got it right
                } else if (assistantMessage.includes("/meal-plans?plan=")) {
                  assistantMessage = assistantMessage.replace(/\/meal-plans\?plan=[^)\s]+/g, `/meal-plans?plan=${lastMealPlanId}`);
                } else {
                  assistantMessage += `\n\nI've saved this to your meal plans—view it ${correctLink}.`;
                }
              }

              if (isProUser && lastMessage.role === "user") {
                try {
                  const { storeConversationTurn } = await import("../../lib/stores/conversationMemoryStore");
                  await storeConversationTurn(verifiedUserId, lastMessage.content || "", assistantMessage);
                } catch (e) {
                  console.error("Conversation memory store error:", e);
                }
              }

              const lines = assistantMessage.split('\n');
              const firstLine = lines[0]?.trim() || '';
              const hasRecipeName = firstLine.length > 0 && !firstLine.toLowerCase().includes('ingredients') && !firstLine.toLowerCase().includes('directions');
              const hasIngredients = assistantMessage.toLowerCase().includes("ingredients");
              const hasDirections = assistantMessage.toLowerCase().includes("directions");
              const isRecipe = hasRecipeName && hasIngredients && hasDirections;

              let recipeLinks: { name: string; recipeId: string; url: string }[] = [];
              const isPairingContent = (assistantMessage || "").toLowerCase().includes("pairing") || (assistantMessage || "").toLowerCase().includes("complement");
              if (isPairingContent) {
                try {
                  recipeLinks = await resolveRecipeLinks(assistantMessage || "");
                } catch (e) {
                  console.error("Pairing link resolution failed:", e);
                }
              }

              let pointsAwarded: { points: number; message: string } | null = null;
              if (isRecipe && userIsAuthenticated) {
                const docId = `${verifiedUserId}-${Date.now()}`;
                const recipeHash = `${verifiedUserId}-${Date.now()}-${firstLine}`;
                try {
                  const pointsResult = await awardPointsServer(verifiedUserId, 'GENERATE_RECIPE', docId, { recipeHash });
                  if (pointsResult.success) {
                    pointsAwarded = { points: pointsResult.points, message: 'Recipe generated successfully!' };
                  } else {
                    const errorMessage = (() => {
                      switch (pointsResult.error) {
                        case 'Daily limit reached': return "You've reached your daily recipe limit! Come back tomorrow for more spoons!";
                        case 'Action on cooldown': return "Whoa there! Let's wait a few minutes before generating another recipe.";
                        case 'Action already performed on this target': return "You've already earned points for this exact recipe!";
                        default:
                          if (pointsResult.error && (pointsResult.error.includes('PERMISSION_DENIED') || pointsResult.error.includes('permission-denied'))) {
                            return "Permission denied when awarding points.";
                          }
                          return pointsResult.error || 'Could not award points';
                      }
                    })();
                    pointsAwarded = { points: 0, message: errorMessage };
                  }
                } catch (error: unknown) {
                  console.error("Error awarding points:", error);
                  const err = error as { code?: number | string };
                  pointsAwarded = { points: 0, message: (err.code === 7 || err.code === 'permission-denied') ? "Permission denied when awarding points." : 'Something went wrong while awarding points' };
                }
              }

              controller.enqueue(write({
                type: "done",
                assistantMessage,
                pointsAwarded,
                ...(timerSecondsFromTool != null && { timerSeconds: timerSecondsFromTool }),
                ...(recipeLinks.length > 0 && { recipeLinks }),
              }));
            }
          }
          controller.close();
        } catch (error) {
          console.error("Error in chat stream:", error);
          const errorMessage = error instanceof Error ? error.message : "Internal Server Error";
          controller.enqueue(write({ type: "error", error: errorMessage }));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: { "Content-Type": "application/x-ndjson" },
    });
  } catch (error) {
    console.error("Error calling OpenAI API:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
