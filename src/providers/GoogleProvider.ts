import { GoogleGenerativeAI } from '@google/generative-ai';
import { Provider } from './Provider.js';
import { StreamResponse, ProviderMessage } from './types.js';

export class GoogleProvider extends Provider {
  private client: GoogleGenerativeAI;

  constructor(apiKey: string, model: string) {
    super(apiKey, model);
    this.client = new GoogleGenerativeAI(apiKey);
  }

  async *streamMessage(
    messages: ProviderMessage[]
  ): AsyncGenerator<StreamResponse, void, unknown> {
    const model = this.client.getGenerativeModel({ model: this.model });

    // Convert messages to Gemini format
    // Gemini uses a chat history format
    const history = messages.slice(0, -1).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const lastMessage = messages[messages.length - 1];
    if (!lastMessage) {
      return;
    }

    const chat = model.startChat({
      history: history as any,
    });

    const result = await chat.sendMessageStream(lastMessage.content);

    for await (const chunk of result.stream) {
      const text = chunk.text();
      yield {
        content: text,
        done: false,
      };
    }

    yield {
      content: '',
      done: true,
      metadata: { model: this.model },
    };
  }

  getAvailableModels(): string[] {
    return [
      'gemini-pro',
      'gemini-pro-vision',
      'gemini-1.5-pro',
      'gemini-1.5-flash',
    ];
  }
}
