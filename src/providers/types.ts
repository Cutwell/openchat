export interface StreamResponse {
  content: string;
  done: boolean;
  metadata?: {
    tokensUsed?: number;
    model?: string;
  };
}

export interface ProviderMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}
