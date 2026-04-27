---
description: "Scaffold a new Next.js API route with Zod validation and error handling"
agent: "agent"
argument-hint: "Route path and HTTP methods (e.g., 'app/api/repos - GET and POST')"
---

Create a new Next.js API route for perfAuditor-ai. Follow these steps:

## 1. Create the route file

Create `app/api/{path}/route.ts` with this structure:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import type { ErrorResponse } from '@/types';

const RequestSchema = z.object({
  // Define expected request body fields
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const parsed = RequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: parsed.error.flatten() } satisfies ErrorResponse,
        { status: 400 }
      );
    }

    const { /* destructure fields */ } = parsed.data;

    // Handler logic here

    return NextResponse.json({ /* response */ });
  } catch (error) {
    console.error('[POST /api/{path}]', error);
    return NextResponse.json(
      { error: 'Internal server error' } satisfies ErrorResponse,
      { status: 500 }
    );
  }
}
```

## 2. Key requirements

- Validate ALL request body fields with Zod
- Return proper HTTP status codes (200, 201, 400, 404, 429, 500)
- Error shape: `{ error: string, details?: unknown }`
- Log errors with route context: `console.error('[METHOD /api/path]', error)`
- Import types from `@/types`
- Never expose stack traces to the client
