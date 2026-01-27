import Anthropic from '@anthropic-ai/sdk';
import { Provider } from './Provider.js';
import { StreamResponse, ProviderMessage } from './types.js';

export class AnthropicProvider extends Provider {
  private client: Anthropic;

  constructor(apiKey: string, model: string) {
    super(apiKey, model);
    this.client = new Anthropic({ apiKey });
  }

  async *streamMessage(
    messages: ProviderMessage[]
  ): AsyncGenerator<StreamResponse, void, unknown> {
    // Separate system messages from user/assistant messages
    const systemMessages = messages.filter((m) => m.role === 'system');
    const conversationMessages = messages.filter((m) => m.role !== 'system');

    const stream = await this.client.messages.stream({
      model: this.model,
      max_tokens: 4096,
      system: systemMessages.length > 0 ? systemMessages[0].content : undefined,
      messages: conversationMessages.map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    });

    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
        yield {
          content: chunk.delta.text,
          done: false,
        };
      } else if (chunk.type === 'message_stop') {
        yield {
          content: '',
          done: true,
          metadata: { model: this.model },
        };
      }
    }
  }

  getAvailableModels(): string[] {
    return [
      'claude-3-5-sonnet-20241022',
      'claude-3-opus-20240229',
      'claude-3-sonnet-20240229',
      'claude-3-haiku-20240307',
    ];
  }
}
