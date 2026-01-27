import OpenAI from 'openai';
import { Provider } from './Provider.js';
import { StreamResponse, ProviderMessage } from './types.js';

export class OpenAIProvider extends Provider {
  private client: OpenAI;

  constructor(apiKey: string, model: string) {
    super(apiKey, model);
    this.client = new OpenAI({ apiKey });
  }

  async *streamMessage(
    messages: ProviderMessage[]
  ): AsyncGenerator<StreamResponse, void, unknown> {
    const stream = await this.client.chat.completions.create({
      model: this.model,
      messages: messages as OpenAI.Chat.Completions.ChatCompletionMessageParam[],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      const done = chunk.choices[0]?.finish_reason !== null;

      yield {
        content,
        done,
        metadata: done ? { model: this.model } : undefined,
      };
    }
  }

  getAvailableModels(): string[] {
    return [
      'gpt-4-turbo-preview',
      'gpt-4',
      'gpt-4o',
      'gpt-3.5-turbo',
      'gpt-3.5-turbo-16k',
    ];
  }
}
