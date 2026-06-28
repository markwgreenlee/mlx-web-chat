import type { Settings } from '../types';

export const MODELS: string[] = [
  'mlx-community/Qwen2.5-7B-Instruct-4bit',
  'mlx-community/Llama-3.2-3B-Instruct-4bit',
  'mlx-community/Qwen2.5-1.5B-Instruct-4bit',
];

export const DEFAULT_SETTINGS: Settings = {
  model: MODELS[0],
  systemPrompt: '',
  temperature: 0.7,
  maxTokens: 1024,
};
