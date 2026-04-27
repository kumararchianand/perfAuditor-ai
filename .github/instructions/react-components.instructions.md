---
description: "Use when creating or editing React components and pages. Covers server vs client components, shadcn/ui usage, Tailwind styling, and props typing."
applyTo: ["components/**/*.tsx", "app/**/*.tsx"]
---

# React Component Standards

## Server vs Client
- Default to server components (no directive needed)
- Add `'use client'` ONLY when the component uses: hooks, event handlers, browser APIs, or Zustand store
- Keep client components small — extract server-renderable parts into separate server components

## Props
- Define props with `interface`, not `type`:
  ```typescript
  interface IssueCardProps {
    issue: PerformanceIssue;
    isSelected: boolean;
    onSelect: (id: string) => void;
  }
  ```
- Destructure props in the function signature
- Import shared types from `@/types`

## Styling
- Use Tailwind CSS utility classes exclusively — no `style={}` prop, no CSS modules
- Use `cn()` from `@/lib/utils` for conditional class merging
- Use shadcn/ui primitives from `@/components/ui/` for: Button, Card, Badge, Tabs, ScrollArea, Progress, Separator

## Exports
- Named exports only: `export function ComponentName()`
- Exception: `page.tsx` and `layout.tsx` use default exports (Next.js requirement)

## Patterns
- Prefer composition over prop drilling — use Zustand store for shared dashboard state
- Keep components focused — one responsibility per component
- Co-locate component-specific types in the same file if only used there
