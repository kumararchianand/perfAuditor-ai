---
name: react-perf-rules
description: "Reference for React/Next.js performance anti-patterns and how to detect them via TypeScript Compiler API AST analysis. Use when writing, debugging, or extending analysis rules in lib/analyzer/rules/."
---

# React Performance Rules — Skill

## When to Use
- Writing a new analysis rule in `lib/analyzer/rules/`
- Debugging false positives or false negatives in existing rules
- Understanding which AST node types to match for a React pattern
- Extending detection strategies for existing rules

## Overview

perfAuditor-ai detects 5 categories of React performance anti-patterns via static AST analysis:

| Rule | File | What It Detects |
|------|------|-----------------|
| Large Component | `large-component.ts` | Components >150 lines or >5 hooks |
| Missing Memo | `missing-memo.ts` | Components without React.memo, missing useMemo/useCallback |
| Inline Functions | `inline-functions.ts` | Arrow functions and object literals in JSX props |
| Missing Keys | `missing-keys.ts` | `.map()` returning JSX without key prop |
| Bundle Impact | `bundle-impact.ts` | Full-library imports of large packages |

## Architecture

```
RuleContext { sourceFile, filePath, components, sourceCode }
         │
         ▼
   Rule Function: (context) => RuleResult { ruleId, issues[] }
         │
         ▼
   Orchestrator: collects all issues, calculates score
```

## References

- [TypeScript Compiler API Patterns](./references/ast-patterns.md) — node types, visitors, detection code
- [React Anti-pattern Catalog](./references/react-antipatterns.md) — why each pattern is bad + AST detection strategy

## Procedure

When creating a new rule:

1. Identify the anti-pattern and which AST nodes to match
2. Check [ast-patterns.md](./references/ast-patterns.md) for the relevant `ts.is*` checks
3. Check [react-antipatterns.md](./references/react-antipatterns.md) for severity guidelines
4. Create the rule file following the `(RuleContext) => RuleResult` pattern
5. Write tests with inline fixture strings
6. Register the rule in `lib/analyzer/index.ts`
