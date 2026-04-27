# perfAuditor-ai — Project Guidelines

## Project
perfAuditor-ai is a web app that analyzes React/Next.js codebases for performance issues using TypeScript Compiler API (AST parsing) and LLM-powered explanations. Users paste a GitHub repo URL, the app fetches the source, runs static analysis rules, and displays issues in a dashboard with AI-generated fix suggestions.

## Tech Stack
- **Framework**: Next.js 15 (App Router), TypeScript (strict mode)
- **Styling**: Tailwind CSS + shadcn/ui components
- **State**: Zustand for client-side state
- **Validation**: Zod for all API input schemas
- **Testing**: Vitest with co-located `*.test.ts` files
- **AST Parsing**: TypeScript Compiler API (`typescript` package)
- **GitHub**: `@octokit/rest` for repository fetching
- **AI/LLM**: Provider-agnostic — Groq, Together AI, HuggingFace Inference, or local Ollama (all OpenAI-compatible `/v1/chat/completions`)

## Code Style
- Functional components only — no class components
- Named exports everywhere — no default exports except `page.tsx` and `layout.tsx`
- Explicit return types on all exported functions
- `@/*` import alias for project root imports
- Prefer `interface` over `type` for object shapes
- Use `const` by default, `let` only when reassignment is needed

## Architecture
- `lib/` — business logic (analyzer, github fetcher, ai provider)
- `app/api/` — Next.js API routes
- `components/` — React components (UI primitives in `components/ui/`)
- `types/` — shared TypeScript type definitions
- `lib/analyzer/rules/` — individual analysis rules (one file per rule)

## Critical Patterns

### LLM Integration
All LLM calls MUST go through `lib/ai/provider.ts`. Never import provider-specific SDKs directly. The provider module exposes a single `fetchCompletion()` function that routes to the configured provider. Model names come from `process.env.AI_MODEL`, never hardcoded.

### AST Parsing
All TypeScript Compiler API usage MUST go through `lib/analyzer/ast-parser.ts`. Rules must NOT call `ts.createSourceFile` directly. Use `parseFile()`, `walkAST()`, `getLineNumber()`, and `getSourceText()` from the ast-parser module.

### API Routes
- Validate all inputs with Zod schemas using `schema.safeParse()`
- Error responses: `{ error: string, details?: unknown }`
- Proper HTTP status codes: 400 (validation), 404 (not found), 429 (rate limit), 500 (server error)

### Analysis Rules
Each rule is a pure function: `(context: RuleContext) => RuleResult`. No side effects, no network calls, no file I/O inside rules. Import types from `@/types`.

## Testing
- Vitest for all unit tests
- Co-located test files: `foo.ts` → `foo.test.ts`
- Test analysis rules with inline fixture code strings, not real files
- Each rule test must have positive cases (rule fires) and negative cases (rule does not fire)

## Build & Run
```
npm run dev      # Start dev server with Turbopack
npm run build    # Production build
npm run test     # Run vitest
npm run lint     # ESLint
```
