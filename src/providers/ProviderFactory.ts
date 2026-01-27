import { Provider } from './Provider.js';
import { OpenAIProvider } from './OpenAIProvider.js';
import { AnthropicProvider } from './AnthropicProvider.js';
import { GoogleProvider } from './GoogleProvider.js';
import { OllamaProvider } from './OllamaProvider.js';

export class ProviderFactory {
  static createProvider(
    providerName: string,
    apiKey: string,
    model: string,
    ollamaEndpoint?: string
  ): Provider {
    const normalized = providerName.toLowerCase();

    switch (normalized) {
      case 'openai':
        if (!apiKey) {
          throw new Error('OpenAI API key is required. Please add it to ~/.openchat/config.json');
        }
        return new OpenAIProvider(apiKey, model);

      case 'anthropic':
      case 'claude':
        if (!apiKey) {
          throw new Error('Anthropic API key is required. Please add it to ~/.openchat/config.json');
        }
        return new AnthropicProvider(apiKey, model);

      case 'google':
      case 'gemini':
        if (!apiKey) {
          throw new Error('Google API key is required. Please add it to ~/.openchat/config.json');
        }
        return new GoogleProvider(apiKey, model);

      case 'ollama':
        return new OllamaProvider(ollamaEndpoint || 'http://localhost:11434', model);

      default:
        throw new Error(`Unknown provider: ${providerName}`);
    }
  }

  static getProviderNames(): string[] {
    return ['openai', 'anthropic', 'google', 'ollama'];
  }
}
