---
description: "Scaffold a new performance analysis rule for the React/Next.js analyzer"
agent: "agent"
argument-hint: "Rule name and what it detects (e.g., 'excessive-state - detect components with too many useState hooks')"
---

Create a new performance analysis rule for perfAuditor-ai. Follow these steps exactly:

## 1. Create the rule file

Create `lib/analyzer/rules/{rule-name}.ts` with this structure:

```typescript
import { walkAST, getLineNumber, getSourceText } from '@/lib/analyzer/ast-parser';
import type { RuleContext, RuleResult, PerformanceIssue } from '@/types';

export function check{RuleName}(context: RuleContext): RuleResult {
  const issues: PerformanceIssue[] = [];

  walkAST(context.sourceFile, (node) => {
    // Detection logic here
  });

  return { ruleId: '{rule-name}', issues };
}
```

- `ruleId` must be kebab-case matching the filename
- Use `walkAST()`, `getLineNumber()`, `getSourceText()` from ast-parser
- Always include `codeSnippet` in every issue
- Set appropriate severity: high, medium, or low

## 2. Register in orchestrator

Add the rule to the rules array in `lib/analyzer/index.ts`.

## 3. Create the test file

Create `lib/analyzer/rules/{rule-name}.test.ts` with:
- At least one **positive case** (bad code that triggers the rule)
- At least one **negative case** (good code that does NOT trigger the rule)
- Use inline fixture strings, not real files

## 4. Run the test

```
npx vitest run lib/analyzer/rules/{rule-name}.test.ts
```
