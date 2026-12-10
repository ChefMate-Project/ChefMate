# ChefMate

AI-Powered Smart Kitchen Assistant for Ingredient-Based Indian Recipe Generation, Serving-Size Scaling, Interactive Cooking Mode, and Daily Nutrition & Macro Tracking. Built with Next.js, LangChain/LangGraph, SpacetimeDB, and PostgreSQL/pgvector. Licensed under [MIT](LICENSE).

## Key Features

- **Kitchen Assistant (`/assistant`)**: Enter available pantry ingredients, select the number of servings, and generate multiple authentic Indian recipes with automatic portion scaling and total combined dish weight.
- **Interactive Cooking Mode & Live Timer**: Full-screen distraction-free step-by-step guide with built-in countdown timer presets (`+1m`, `+3m`, `+5m`, `+10m`), completion chime, and ingredient peek drawer.
- **Daily Nutrition & Macro Tracker (`/tracker`)**: Log generated meals or custom foods with real-time progress against Calorie, Protein, Carbohydrate, and Fat targets.
- **Scientific BMR & TDEE Target Calculator**: Built-in Mifflin-St Jeor calculator to personalize daily calorie and macro targets based on age, gender, height, weight, activity level, and fitness goal, plus 7-day consistency trends.
- **Smart Shopping List & Cookbook**: Generate pantry checklists, copy formatted shopping lists to clipboard, save favorite recipes to your local cookbook, and export/print clean PDF-ready cards.
- **AI Chat Companion (`/`)**: LangGraph ReAct agent with structured LangChain tools for recipes, substitutions, servings, timers, nutrition, and meal planning.
- **[Admin AI explorer](http://127.0.0.1:3000/admin/ai)**: Compiled graph topology, registered tools, model settings, and live backend health.

## Quick start

Install **Node.js 22+** and [SpacetimeDB 2.10.2](https://spacetimedb.com/install). Docker is optional.

```sh
npm ci
```

Copy [`.env.example`](.env.example) to `.env.local`. Choose a cloud or local AI provider using the [provider setup guide](docs/AI_PROVIDERS.md), then:

```sh
npm run dev
```

Open **[127.0.0.1:3000](http://127.0.0.1:3000)** (or **[127.0.0.1:3000/assistant](http://127.0.0.1:3000/assistant)** and **[127.0.0.1:3000/tracker](http://127.0.0.1:3000/tracker)**). Startup launches the local databases, builds the database module, and seeds a developer account and sample Indian recipes.

You can use cloud AI providers (Google Gemini, OpenAI, Anthropic, Groq, DeepSeek, Mistral, Cohere, Bedrock, Azure) or run local models through native Ollama (`AI_PROVIDER=ollama`, e.g. `qwen2.5:3b`). See [all providers, credentials and model settings](docs/AI_PROVIDERS.md).

## Local architecture

```mermaid
flowchart LR
  Browser --> Next[Next.js UI and API]
  Next --> AppData[SpacetimeDB: private app documents]
  Next --> Vectors[PostgreSQL + pgvector: semantic stores]
  Next --> Files[Local image files]
  Next --> AI[Cloud provider or local inference server]
```

The default PostgreSQL runtime is **[PGlite](https://pglite.dev/)**, a WebAssembly build of PostgreSQL with pgvector exposed through the PostgreSQL wire protocol. For a regular PostgreSQL server with pgvector installed, set `LOCAL_POSTGRES_URL` in `.env.local`.

| Service | Default address | Data |
| --- | --- | --- |
| Next.js | `127.0.0.1:3000` | Application UI and API |
| SpacetimeDB | `127.0.0.1:3100` | `.local/spacetimedb` |
| PostgreSQL/pgvector | `127.0.0.1:5433` | `.local/postgres` with PGlite |
| Image storage | Served by Next.js | `.local/uploads` |

Everything under `.local/` is private runtime state and ignored by Git. Restarting preserves your data.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local stack and development server |
| `npm run build` | Build the Next.js app |
| `npm start` | Serve an existing production build |
| `npm run start:local` | Start the local stack and serve an existing production build |
| `npm run typecheck` | Check app and script types |
| `npm test` | Run offline unit and repository checks |
| `npm run test:integration` | Test the running local backend and pgvector |

Use Ctrl+C to stop services started by the launcher. See [local development](docs/LOCAL_DEVELOPMENT.md) for native executables, ports, optional Docker, external databases, and troubleshooting.

## Repository guide

```text
frontend/               Client-side UI components, nutrition stores, and types
backend/                Server-side AI configs, model factory, and recipe services
app/
  assistant/            Kitchen Assistant UI route
  tracker/              Daily Nutrition & Macro Tracker UI route
  admin/ai/             AI architecture explorer
  api/                  Next.js API routes
  lib/backend/          Sessions, documents, timestamps, and local files
  lib/chatGraph.ts      ReAct chat orchestration
  lib/recipeGraph.ts    Recipe generation graph
  lib/stores/           Semantic caches, retrieval, memory, and recipe index
scripts/local/          Service startup, original fixtures, and tests
spacetimedb/src/        Private document tables and transactional reducer
docs/                   Setup and architecture documentation
```

Providers, credentials, and per-task model names are configured through `.env.local` and [`app/lib/ai-config.ts`](app/lib/ai-config.ts). Read the [AI architecture notes](docs/LANGCHAIN_VECTOR_CACHE_ARCHITECTURE.md) for routing, cache thresholds, and retrieval behavior.

## Contributing and license

See [CONTRIBUTING.md](CONTRIBUTING.md) for the development workflow and [SECURITY.md](SECURITY.md) for reporting vulnerabilities. Never include credentials, database snapshots, user uploads, or private data in an issue or pull request.

Distributed under the [MIT License](LICENSE).
