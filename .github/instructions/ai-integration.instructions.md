---
description: "Use when creating or editing AI/LLM integration code in lib/ai/. Covers the provider-agnostic completion client, prompt construction, JSON response parsing, and model configuration."
applyTo: "lib/ai/**/*.ts"
---

# AI Integration Standards

## Provider Client
All LLM calls go through `fetchCompletion()` in `lib/ai/provider.ts`:

```typescript
import { fetchCompletion } from './provider';
import type { ChatMessage } from '@/types';

const messages: ChatMessage[] = [
  { role: 'system', content: 'You are a React performance expert.' },
  { role: 'user', content: `Analyze this component:\n\`\`\`tsx\n${code}\n\`\`\`` },
];

const response = await fetchCompletion(messages);
```

## Configuration
- Provider and model come from environment variables: `AI_PROVIDER`, `AI_MODEL`
- API keys from: `GROQ_API_KEY`, `TOGETHER_API_KEY`, `HF_TOKEN`
- Ollama base URL from: `OLLAMA_BASE_URL`
- Never hardcode model names or API keys in source code

## Prompts
- Set `temperature: 0.1` for code analysis (deterministic, consistent output)
- Always include in the prompt: **"Respond ONLY with valid JSON. No markdown fencing, no explanatory text before or after the JSON."**
- Define the expected JSON shape in the prompt so the model knows the structure

## Response Parsing
Always parse LLM responses defensively:

```typescript
function parseJSON<T>(raw: string): T | null {
  try {
    return JSON.parse(raw);
  } catch {
    // Fallback: extract JSON from markdown fencing or surrounding text
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) {
      try { return JSON.parse(match[0]); } catch { /* ignore */ }
    }
    return null;
  }
}
```

## Rules
- Never import provider-specific SDKs (no `groq-sdk`, no `openai`, etc.)
- All providers use the same OpenAI-compatible `/v1/chat/completions` endpoint
- Handle provider errors gracefully: timeout (504), rate limit (429), unavailable (503)
