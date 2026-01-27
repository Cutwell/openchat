import { Ollama } from 'ollama';
import { Provider } from './Provider.js';
import { StreamResponse, ProviderMessage } from './types.js';

export class OllamaProvider extends Provider {
  private client: Ollama;

  constructor(endpoint: string, model: string) {
    super('', model); // No API key needed for Ollama
    this.client = new Ollama({ host: endpoint });
  }

  async *streamMessage(
    messages: ProviderMessage[]
  ): AsyncGenerator<StreamResponse, void, unknown> {
    const response = await this.client.chat({
      model: this.model,
      messages: messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      stream: true,
    });

    for await (const chunk of response) {
      yield {
        content: chunk.message.content,
        done: chunk.done,
        metadata: chunk.done ? { model: this.model } : undefined,
      };
    }
  }

  getAvailableModels(): string[] {
    return [
      'llama2',
      'llama3',
      'mistral',
      'mixtral',
      'codellama',
      'phi',
      'neural-chat',
      'starling-lm',
    ];
  }
}
