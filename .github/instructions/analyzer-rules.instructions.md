---
description: "Use when creating or editing performance analysis rules in lib/analyzer/rules/. Covers the rule function signature, AST walker usage, severity levels, and testing patterns."
applyTo: "lib/analyzer/rules/**/*.ts"
---

# Analysis Rule Standards

## Rule Function Signature
Every rule file exports a single check function:

```typescript
import { walkAST, getLineNumber, getSourceText } from '@/lib/analyzer/ast-parser';
import type { RuleContext, RuleResult, PerformanceIssue } from '@/types';

export function checkRuleName(context: RuleContext): RuleResult {
  const issues: PerformanceIssue[] = [];

  walkAST(context.sourceFile, (node) => {
    // detect the anti-pattern
    if (/* condition */) {
      issues.push({
        id: `rule-name-${getLineNumber(node, context.sourceFile)}`,
        ruleId: 'rule-name',
        severity: 'medium',
        title: 'Descriptive issue title',
        description: 'Why this is a problem and what to do about it.',
        filePath: context.filePath,
        lineNumber: getLineNumber(node, context.sourceFile),
        componentName: '...',
        codeSnippet: getSourceText(node, context.sourceFile),
      });
    }
  });

  return { ruleId: 'rule-name', issues };
}
```

## Rules
- `ruleId` must be kebab-case matching the filename (e.g., `large-component` for `large-component.ts`)
- Always include a `codeSnippet` — extract via `getSourceText(node, sourceFile)`
- Use `walkAST()` from `@/lib/analyzer/ast-parser` — never call `ts.forEachChild` directly
- Rules must be **pure functions**: no network calls, no file I/O, no global state
- Set severity based on impact: `high` (causes visible jank/bugs), `medium` (performance cost), `low` (code quality)

## Testing
- Co-located test file: `rule-name.test.ts`
- Use inline fixture strings, not real files:
  ```typescript
  const badCode = `
    function HugeComponent() {
      // 200 lines of code...
      return <div />;
    }
  `;
  ```
- Every test must have both positive (rule fires) and negative (rule stays silent) cases
