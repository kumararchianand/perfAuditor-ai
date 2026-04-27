---
description: "Use when creating or editing Next.js API route handlers under app/api/. Covers request validation, response patterns, error handling, and HTTP status codes."
applyTo: "app/api/**/*.ts"
---

# API Route Standards

## Handler Pattern
Export named async functions for each HTTP method:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const RequestSchema = z.object({
  // define expected fields
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const parsed = RequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // ... handler logic ...

    return NextResponse.json({ data: result });
  } catch (error) {
    console.error('[POST /api/route]', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

## Rules
- Always validate request body with Zod `safeParse()` — never trust raw input
- Return proper HTTP status codes: 200 (success), 201 (created), 400 (bad request), 404 (not found), 429 (rate limited), 500 (server error)
- Error response shape: `{ error: string, details?: unknown }`
- Log errors server-side with context: `console.error('[METHOD /api/path]', error)`
- Never expose stack traces or internal error details to the client
- Import types from `@/types`
