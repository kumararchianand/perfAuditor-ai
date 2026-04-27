# perfAuditor-ai — Architecture & Purpose

## Project Purpose

**perfAuditor-ai** is a web application that analyzes React/Next.js codebases for performance issues. It parses source files using the TypeScript Compiler API (AST), runs static analysis rules to detect common performance anti-patterns, displays results in an interactive dashboard, and uses LLMs to explain issues and suggest fixes.

### What It Does

1. **Accepts a GitHub repository URL** — fetches the source code via the GitHub Contents API
2. **Parses the codebase** — uses the TypeScript Compiler API to build ASTs for every `.tsx`, `.ts`, `.jsx`, `.js` file
3. **Detects React components** — identifies function components, arrow function components, memo-wrapped components, and forwardRef usage
4. **Runs 5 performance rules** — flags large components, missing memoization, inline functions in JSX, missing keys in lists, and suboptimal imports
5. **Scores the codebase** — produces a 0–100 performance score based on weighted issue counts
6. **Explains issues with AI** — on-demand LLM explanations and fix suggestions for each detected issue

### Who It's For

- React/Next.js developers who want to audit their codebase for performance problems
- Teams doing code reviews who want automated performance feedback
- Developers learning React performance best practices through concrete examples

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Framework** | Next.js 15 (App Router) | Full-stack React framework with API routes |
| **Language** | TypeScript (strict mode) | Type safety across the entire codebase |
| **Styling** | Tailwind CSS + shadcn/ui | Utility-first CSS with accessible component primitives |
| **AST Parsing** | TypeScript Compiler API (`typescript`) | Parse TSX/JSX files and walk AST nodes |
| **GitHub** | `@octokit/rest` | Fetch repository files via GitHub Contents API |
| **AI/LLM** | DeepSeek R1 / Llama 3 70B / 8B | Code analysis explanations and fix suggestions |
| **LLM Inference** | Groq, Together AI, HuggingFace Inference, Ollama | Provider-agnostic — all use OpenAI-compatible `/v1/chat/completions` |
| **Embeddings** | BGE / Instructor (future) | Semantic search of components (not in MVP) |
| **Client State** | Zustand | Lightweight store for dashboard UI state |
| **Validation** | Zod | Schema validation for all API inputs |
| **Testing** | Vitest | Unit tests for analysis rules and component detector |

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser                               │
│                                                              │
│   ┌──────────────┐  ┌──────────────────┐  ┌──────────────┐  │
│   │  Landing Page │  │ Analysis Dashboard│  │ Issue Detail  │  │
│   │  (RepoInput) │→ │ (ScoreGauge,     │→ │ (AI Explain   │  │
│   │              │  │  IssueCards,      │  │  button)      │  │
│   │              │  │  ComponentTree)   │  │              │  │
│   └──────┬───────┘  └────────┬─────────┘  └──────┬───────┘  │
│          │                   │                    │          │
│          │           Zustand Store                │          │
└──────────┼───────────────────┼────────────────────┼──────────┘
           │                   │                    │
           ▼                   ▼                    ▼
┌──────────────────────────────────────────────────────────────┐
│                    Next.js API Routes                         │
│                                                              │
│   POST /api/analyze      GET /api/results/[id]               │
│   (trigger analysis)     (fetch results)                     │
│                                                              │
│   POST /api/ai-explain                                       │
│   (get AI explanation)                                       │
└──────┬───────────────────────┬────────────────────┬──────────┘
       │                       │                    │
       ▼                       ▼                    ▼
┌──────────────┐   ┌───────────────────┐   ┌───────────────────┐
│   GitHub     │   │   Analysis Engine  │   │   AI Provider     │
│   Fetcher    │   │                    │   │                   │
│              │   │  ┌──────────────┐  │   │  fetchCompletion()│
│  @octokit/   │   │  │  AST Parser  │  │   │                   │
│  rest        │──▶│  │  (ts.create  │  │   │  Groq / Together  │
│              │   │  │  SourceFile) │  │   │  HuggingFace /    │
│  Contents    │   │  └──────┬───────┘  │   │  Ollama           │
│  API         │   │         │          │   │                   │
│              │   │  ┌──────▼───────┐  │   │  OpenAI-compatible│
│  Map<path,   │   │  │  Component   │  │   │  /v1/chat/        │
│   content>   │   │  │  Detector    │  │   │  completions      │
│              │   │  └──────┬───────┘  │   └───────────────────┘
└──────────────┘   │         │          │
                   │  ┌──────▼───────┐  │
                   │  │    Rules     │  │
                   │  │              │  │
                   │  │ • large-comp │  │
                   │  │ • missing-   │  │
                   │  │   memo       │  │
                   │  │ • inline-fn  │  │
                   │  │ • missing-   │  │
                   │  │   keys       │  │
                   │  │ • bundle-    │  │
                   │  │   impact     │  │
                   │  └──────┬───────┘  │
                   │         │          │
                   │  ┌──────▼───────┐  │
                   │  │ Orchestrator │  │
                   │  │ (score calc) │  │
                   │  └──────────────┘  │
                   └───────────────────┘
                            │
                            ▼
                   ┌───────────────────┐
                   │  In-Memory Store  │
                   │  Map<id, Result>  │
                   └───────────────────┘
```

---

## Folder Structure

```
codebase-ai/
├── app/
│   ├── layout.tsx                        # Root layout with providers
│   ├── page.tsx                          # Landing page with repo input form
│   ├── globals.css                       # Tailwind base styles
│   ├── analyze/
│   │   └── [id]/
│   │       └── page.tsx                  # Analysis dashboard for a scan
│   └── api/
│       ├── analyze/
│       │   └── route.ts                  # POST: trigger repo analysis
│       ├── results/
│       │   └── [id]/
│       │       └── route.ts              # GET: fetch analysis results
│       └── ai-explain/
│           └── route.ts                  # POST: get AI explanation for an issue
├── components/
│   ├── ui/                               # shadcn/ui primitives (Button, Card, Badge, etc.)
│   ├── RepoInput.tsx                     # GitHub URL input form
│   ├── AnalysisDashboard.tsx             # Main results layout
│   ├── IssueCard.tsx                     # Issue summary card
│   ├── IssueDetail.tsx                   # Expanded issue with AI explanation
│   ├── SeverityBadge.tsx                 # Color-coded severity indicator
│   ├── ComponentTree.tsx                 # File/component tree sidebar
│   └── ScoreGauge.tsx                    # Overall performance score (0–100)
├── lib/
│   ├── analyzer/
│   │   ├── index.ts                      # Analysis orchestrator
│   │   ├── ast-parser.ts                 # TypeScript Compiler API wrapper
│   │   ├── component-detector.ts         # React component detection from AST
│   │   ├── types.ts                      # RuleContext, RuleResult, AnalyzerConfig
│   │   └── rules/
│   │       ├── large-component.ts        # Flag components >150 lines or >5 hooks
│   │       ├── missing-memo.ts           # Missing React.memo / useMemo / useCallback
│   │       ├── inline-functions.ts       # Arrow functions / object literals in JSX props
│   │       ├── missing-keys.ts           # .map() returning JSX without key prop
│   │       └── bundle-impact.ts          # Full-library imports of large packages
│   ├── github/
│   │   └── fetcher.ts                    # Fetch repo via Octokit Contents API
│   ├── ai/
│   │   ├── provider.ts                   # Provider-agnostic LLM completion client
│   │   └── explainer.ts                  # Build prompts and parse AI explanations
│   ├── store.ts                          # Zustand store for dashboard UI state
│   └── utils.ts                          # Shared utilities
├── types/
│   └── index.ts                          # Core type definitions (AnalysisResult, PerformanceIssue, etc.)
├── docs/
│   ├── ARCHITECTURE.md                   # This file
│   └── IMPLEMENTATION_PLAN.md            # Phase-wise implementation plan
├── .github/
│   ├── copilot-instructions.md           # Project-wide Copilot agent instructions
│   ├── instructions/                     # File-specific Copilot instructions
│   ├── agents/                           # Custom Copilot agents
│   ├── prompts/                          # Reusable Copilot prompts
│   └── skills/                           # Copilot skills with reference docs
├── .env.local.example                    # Environment variables template
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.ts
```

---

## Data Flow

### 1. Analysis Pipeline

```
User pastes GitHub URL
        │
        ▼
POST /api/analyze { repoUrl }
        │
        ▼
GitHub Fetcher: parse URL → owner/repo → Octokit Contents API
        │
        ▼
Map<filePath, fileContent> (filtered to .tsx/.ts/.jsx/.js)
        │
        ▼
For each file:
  ├── AST Parser: ts.createSourceFile(content, ScriptKind.TSX)
  ├── Component Detector: walk AST → ComponentInfo[]
  └── Rules Engine: run 5 rules against each component → PerformanceIssue[]
        │
        ▼
Orchestrator: aggregate issues, calculate weighted score (0–100)
        │
        ▼
Store in memory: Map<analysisId, AnalysisResult>
        │
        ▼
Return { id } → redirect to /analyze/[id]
```

### 2. AI Explanation (On-Demand)

```
User clicks "Explain with AI" on an issue
        │
        ▼
POST /api/ai-explain { issue: PerformanceIssue }
        │
        ▼
Explainer: build structured prompt with code snippet + issue context
        │
        ▼
Provider: route to Groq / Together / HuggingFace / Ollama
        │
        ▼
LLM returns JSON: { explanation, suggestedFix, fixedCode }
        │
        ▼
Cache in Zustand store → render in IssueDetail
```

---

## Analysis Rules (MVP)

| Rule | Detects | Severity | Threshold |
|------|---------|----------|-----------|
| `large-component` | Components with too many lines or hooks | Medium (150–300 lines), High (300+) | Configurable: `maxLines`, `maxHooks` |
| `missing-memo` | Components without `React.memo` when receiving object/function props; expensive computations without `useMemo`; handlers without `useCallback` | Medium–High | Heuristic-based |
| `inline-functions` | Arrow functions and object literals directly in JSX props | Low (event handlers), Medium (in mapped lists) | Pattern-based |
| `missing-keys` | `.map()` calls returning JSX without a `key` prop | High | AST pattern match |
| `bundle-impact` | Full-library imports of known large packages (lodash, moment, etc.) | Medium–High | Known-size database |

---

## AI Provider Architecture

All providers expose an OpenAI-compatible `/v1/chat/completions` endpoint, so a single `fetchCompletion()` function handles all of them:

```
┌─────────────────────────────────────────────┐
│            lib/ai/provider.ts                │
│                                              │
│  fetchCompletion(messages, config)           │
│         │                                    │
│         ├─── config.provider === 'groq'      │
│         │    → https://api.groq.com/...      │
│         │                                    │
│         ├─── config.provider === 'together'   │
│         │    → https://api.together.xyz/...   │
│         │                                    │
│         ├─── config.provider === 'huggingface'│
│         │    → https://api-inference.hf.co/..│
│         │                                    │
│         └─── config.provider === 'ollama'     │
│              → http://localhost:11434/...     │
└─────────────────────────────────────────────┘
```

**Model Selection**:
- **DeepSeek R1** — detailed code analysis (stronger chain-of-thought reasoning)
- **Llama 3 70B** — quick issue summaries and fix suggestions
- **Llama 3 8B** — local fallback when no API keys are configured

---

## Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| **In-memory result storage** | No database for MVP. `Map<id, AnalysisResult>` in the API process. Upgrade to SQLite/Postgres when persistence is needed. |
| **GitHub Contents API over git clone** | Avoids disk I/O and git dependency. Faster for small-to-medium repos. Trade-off: slower for very large repos (many API calls). |
| **API routes over Server Actions** | More explicit, debuggable, and testable for the analysis pipeline. Server Actions can be added later for form mutations. |
| **On-demand AI explanations** | Fetched per-issue when user clicks, not batch pre-computed. Saves LLM API costs and reduces initial analysis latency. |
| **Provider-agnostic AI layer** | Single interface supports 4 providers. User picks via env var. No vendor lock-in. |
| **TypeScript Compiler API over Babel** | Native TSX support, better type information, no extra parser dependencies. |
| **5 focused rules for MVP** | Extensible via the `(RuleContext) → RuleResult[]` pattern. New rules can be added without touching the orchestrator. |

---

## Scope Boundaries

### Included (MVP)
- Static analysis of React/Next.js codebases
- GitHub public repository analysis
- 5 performance detection rules
- On-demand LLM explanations and fix suggestions
- Interactive dashboard with file tree, issue cards, and severity filtering

### Excluded (Future)
- File upload (direct zip/folder upload)
- Private repo OAuth flow
- Real bundle size measurement (requires actual build)
- Runtime re-render detection (requires instrumentation)
- CI/CD integration (GitHub Actions, webhooks)
- User accounts and analysis history persistence
- Embeddings-based semantic component search
