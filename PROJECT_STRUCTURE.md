# ChefMate - Architecture & Folder Structure

This repository is organized into distinct **Frontend** and **Backend** directories for clear separation of concerns, maintainability, and clean code architecture.

---

## 📁 Root Directory Layout

```text
ChefMate/
├── 📁 frontend/                     # All Client-Side UI & State Management
│   ├── components/                 # React UI Components
│   │   ├── KitchenAssistant.tsx    # Ingredient tags, serving stepper, AI recipe UI
│   │   └── DailyTracker.tsx        # Daily macro summary, meal log, target customization
│   ├── stores/                     # Client State & Local Storage Stores
│   │   └── trackerStore.ts         # Nutrition tracking, meal logs, daily macro targets
│   ├── types/                      # Frontend TypeScript Interfaces & Models
│   │   └── index.ts                # Recipe & nutrition type definitions
│   └── index.ts                    # Clean barrel export for frontend modules
│
├── 📁 backend/                      # All Server-Side Services, AI, & Database
│   ├── ai/                         # AI Model Connections & Providers
│   │   ├── ai-config.ts            # Ollama, Groq, OpenAI, Gemini, Anthropic configs
│   │   └── ai-model.ts             # LangChain model factory & JSON response streaming
│   ├── services/                   # Business Logic & Core Domain Services
│   │   └── recipeService.ts        # AI recipe generation, scaling logic & macros
│   └── index.ts                    # Clean barrel export for backend modules
│
└── 📁 Recipe-Maker/                 # Application Engine & Next.js Runtime
    └── agentic-recipe-maker-main/  # Next.js App Router, routing, & native stack
        ├── app/
        │   ├── assistant/page.tsx  # Kitchen Assistant Page Route
        │   ├── tracker/page.tsx    # Daily Tracker Page Route
        │   └── api/                # Next.js API Routes (Route Handlers)
        │       ├── assistant/generate/route.ts  # Calls backend/services/recipeService
        │       └── tracker/log/route.ts         # Logs meals to user profile
        ├── frontend/               # Mirror of frontend/
        ├── backend/                # Mirror of backend/
        ├── .env.local              # Local AI & service configuration
        └── package.json            # Scripts & dependencies
```

---

## 🚀 Key Modules Summary

### 1. `frontend/`
- **`components/KitchenAssistant.tsx`**: Interactive chef assistant with tag-based ingredient entry, serving count selector, AI provider/key settings drawer, and 3-section output cards.
- **`components/DailyTracker.tsx`**: Daily nutrition overview with progress bars against calorie, protein, carb, and fat goals.
- **`stores/trackerStore.ts`**: Client-side localStorage nutrition store with event notifications and sync.

### 2. `backend/`
- **`services/recipeService.ts`**: Core recipe orchestration that formats prompts, handles multi-meal generation (curries, stir-fries, snacks), scales quantities, and calculates nutrition.
- **`ai/ai-config.ts` & `ai/ai-model.ts`**: Multi-provider LLM connector supporting local Ollama (`qwen2.5:3b`) and cloud APIs (`Groq`, `OpenAI`, `Google Gemini`, `DeepSeek`, `Anthropic`).

---

## 🏃 Running the Application
```bash
cd "Recipe-Maker/agentic-recipe-maker-main"
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

