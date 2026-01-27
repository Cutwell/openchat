import { StreamResponse, ProviderMessage } from './types.js';

export abstract class Provider {
  protected apiKey: string;
  protected model: string;

  constructor(apiKey: string, model: string) {
    this.apiKey = apiKey;
    this.model = model;
  }

  abstract streamMessage(
    messages: ProviderMessage[]
  ): AsyncGenerator<StreamResponse, void, unknown>;

  abstract getAvailableModels(): string[];

  getName(): string {
    return this.constructor.name.replace('Provider', '').toLowerCase();
  }

  getModel(): string {
    return this.model;
  }

  setModel(model: string): void {
    this.model = model;
  }
}
