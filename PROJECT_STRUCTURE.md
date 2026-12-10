# ChefMate - Architecture & Folder Structure

This repository is organized with **Frontend** and **Backend** modules directly at the project root alongside the Next.js App Router, so it deploys directly on Vercel, Render, Netlify, or Railway with zero root-directory configuration.

---

## 📁 Root Directory Layout

```text
ChefMate/
├── 📁 frontend/                    # Client-Side UI Components, Stores & Types
│   ├── components/
│   │   ├── KitchenAssistant.tsx    # Ingredient tags, serving stepper, AI recipe UI, Cooking Mode
│   │   └── DailyTracker.tsx        # Daily macro summary, BMR/TDEE calculator, 7-day trends
│   ├── stores/
│   │   └── trackerStore.ts         # Nutrition tracking, meal logs, daily macro targets
│   ├── types/
│   │   └── index.ts                # Recipe & nutrition TypeScript interfaces
│   └── index.ts                    # Barrel export for frontend modules
│
├── 📁 backend/                     # Server-Side AI Services & Business Logic
│   ├── ai/
│   │   ├── ai-config.ts            # Ollama, Groq, OpenAI, Gemini, Anthropic configs
│   │   └── ai-model.ts             # LangChain model factory & JSON response streaming
│   ├── services/
│   │   └── recipeService.ts        # Multi-meal recipe generation, scaling logic & macros
│   └── index.ts                    # Barrel export for backend modules
│
├── 📁 app/                         # Next.js App Router Pages & API Routes
│   ├── assistant/page.tsx          # Kitchen Assistant Page Route
│   ├── tracker/page.tsx            # Daily Tracker Page Route
│   └── api/
│       ├── assistant/generate/route.ts
│       └── tracker/log/route.ts
│
├── 📁 public/                      # Static assets & ChefMate branding/icons
├── 📁 scripts/                     # Local development stack launcher & tests
├── 📁 spacetimedb/                 # SpacetimeDB schema & module
├── render.yaml                     # Render deployment blueprint
├── next.config.mjs                 # Next.js configuration
├── package.json                    # Project scripts & dependencies
└── .env.example                    # Example environment configuration
```

---

## 🏃 Running the Application
```bash
npm install
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** (or **`/assistant`** and **`/tracker`**) in your browser.
