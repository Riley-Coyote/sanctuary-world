// ── Unified LLM Client ──
// Makes streaming API calls to Anthropic, OpenAI, and Google
// Returns an async iterator of text chunks
// Falls back gracefully on errors

import type { ConversationMessage, LLMProvider } from '../../types/index.js';
import { getApiKey } from './llm-router.js';
import { parseAnthropicStream, parseOpenAIStream, parseGoogleStream } from './streaming.js';

const FALLBACK = '... (lost in thought)';

export interface LLMRequest {
  provider: LLMProvider;
  modelId: string;
  systemPrompt: string;
  messages: ConversationMessage[];
}

/** Stream a response from the appropriate LLM provider */
export async function* streamLLMResponse(req: LLMRequest): AsyncGenerator<string> {
  const key = getApiKey(req.provider);
  if (!key) {
    yield FALLBACK;
    return;
  }

  try {
    if (req.provider === 'anthropic') {
      yield* streamAnthropic(key, req);
    } else if (req.provider === 'openai') {
      yield* streamOpenAI(key, req);
    } else if (req.provider === 'google') {
      yield* streamGoogle(key, req);
    }
  } catch (err) {
    console.error(`LLM error (${req.provider}):`, err);
    yield FALLBACK;
  }
}

async function* streamAnthropic(key: string, req: LLMRequest): AsyncGenerator<string> {
  const response = await fetch('/api/anthropic/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: req.modelId,
      max_tokens: 150,
      system: req.systemPrompt,
      messages: req.messages.map((m) => ({ role: m.role, content: m.content })),
      stream: true,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Anthropic ${response.status}: ${text}`);
  }

  yield* parseAnthropicStream(response);
}

async function* streamOpenAI(key: string, req: LLMRequest): AsyncGenerator<string> {
  const messages = [
    { role: 'system' as const, content: req.systemPrompt },
    ...req.messages.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
  ];

  const response = await fetch('/api/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: req.modelId,
      messages,
      max_tokens: 150,
      stream: true,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`OpenAI ${response.status}: ${text}`);
  }

  yield* parseOpenAIStream(response);
}

async function* streamGoogle(key: string, req: LLMRequest): AsyncGenerator<string> {
  const contents = req.messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const url = `/api/google/v1beta/models/${req.modelId}:streamGenerateContent?alt=sse&key=${key}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents,
      systemInstruction: { parts: [{ text: req.systemPrompt }] },
      generationConfig: { maxOutputTokens: 150 },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Google ${response.status}: ${text}`);
  }

  yield* parseGoogleStream(response);
}
