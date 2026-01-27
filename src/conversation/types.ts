export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  metadata?: {
    tokensUsed?: number;
    responseTime?: number;
  };
}

export interface Conversation {
  id: string;
  title: string;
  provider: string;
  model: string;
  createdAt: string;
  updatedAt: string;
  messages: Message[];
  metadata?: {
    totalMessages: number;
    totalTokens?: number;
  };
}

export interface ConversationSummary {
  id: string;
  title: string;
  updatedAt: string;
}
