/**
 * Model definitions using OpenRouter AI SDK provider.
 *
 * OpenRouter provides access to multiple AI models through a unified API.
 * See: https://openrouter.ai/docs/models
 */

import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import type { LanguageModel } from 'ai';

export interface Model {
  name: string;
  modelId: string;
  model: LanguageModel;
}

// Create OpenRouter provider instance
// API key is read from OPENROUTER_API_KEY environment variable
const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});

/**
 * Available models via OpenRouter.
 * Add or remove models as needed.
 */
export const MODELS: Model[] = [
  {
    name: 'Claude 4 Sonnet',
    modelId: 'anthropic/claude-sonnet-4',
    model: openrouter.chat('anthropic/claude-sonnet-4'),
  },
  {
    name: 'Claude 3.5 Sonnet',
    modelId: 'anthropic/claude-3.5-sonnet',
    model: openrouter.chat('anthropic/claude-3.5-sonnet'),
  },
  {
    name: 'GPT-4o',
    modelId: 'openai/gpt-4o',
    model: openrouter.chat('openai/gpt-4o'),
  },
  {
    name: 'GPT-4o Mini',
    modelId: 'openai/gpt-4o-mini',
    model: openrouter.chat('openai/gpt-4o-mini'),
  },
  {
    name: 'Gemini 2.0 Flash',
    modelId: 'google/gemini-2.0-flash-001',
    model: openrouter.chat('google/gemini-2.0-flash-001'),
  },
  {
    name: 'DeepSeek V3',
    modelId: 'deepseek/deepseek-chat-v3-0324',
    model: openrouter.chat('deepseek/deepseek-chat-v3-0324'),
  },
];

/**
 * Get a model by name or model ID.
 */
export function getModel(nameOrId: string): Model | undefined {
  return MODELS.find(
    (m) => m.name.toLowerCase() === nameOrId.toLowerCase() ||
           m.modelId.toLowerCase() === nameOrId.toLowerCase()
  );
}

/**
 * Get all available model names.
 */
export function getModelNames(): string[] {
  return MODELS.map((m) => m.name);
}

/**
 * Create a custom model using OpenRouter.
 * Useful for models not in the predefined list.
 */
export function createModel(modelId: string, name?: string): Model {
  return {
    name: name || modelId,
    modelId,
    model: openrouter.chat(modelId),
  };
}
