---
description: "Create a new dashboard component using shadcn/ui and Tailwind CSS"
agent: "agent"
argument-hint: "Component name and purpose (e.g., 'FilterBar - filter issues by severity and file')"
---

Create a new React component for the perfAuditor-ai dashboard. Follow these steps:

## 1. Create the component file

Create `components/{ComponentName}.tsx`:

```typescript
import { cn } from '@/lib/utils';
// Import shadcn/ui components as needed:
// import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
// import { Badge } from '@/components/ui/badge';
// import { Button } from '@/components/ui/button';

interface {ComponentName}Props {
  // Define props with proper types
  // Import shared types from '@/types' if needed
}

export function {ComponentName}({ /* destructured props */ }: {ComponentName}Props) {
  return (
    <div className="...">
      {/* Component JSX using Tailwind classes */}
    </div>
  );
}
```

## 2. Key requirements

- Add `'use client'` ONLY if the component uses hooks, event handlers, or browser APIs
- Use `interface` for props (not `type`)
- Named export only: `export function ComponentName()`
- Style with Tailwind utility classes — no `style={}` prop
- Use `cn()` from `@/lib/utils` for conditional classes
- Use shadcn/ui primitives from `@/components/ui/` where applicable
- Import shared types from `@/types` (AnalysisResult, PerformanceIssue, Severity, etc.)
