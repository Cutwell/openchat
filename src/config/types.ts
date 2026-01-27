export interface Persona {
  name: string;
  prompt: string;
  isBuiltIn: boolean;
}

export interface Config {
  version: string;
  defaultProvider: string;
  providerConfigured: boolean; // Track if user has explicitly chosen a provider
  defaultModels: {
    openai: string;
    anthropic: string;
    google: string;
    ollama: string;
  };
  apiKeys: {
    openai?: string;
    anthropic?: string;
    google?: string;
  };
  ollamaEndpoint: string;
  activePersona: string;
  personas: Persona[];
  ui?: {
    theme?: string;
    showTimestamps?: boolean;
    dateFormat?: string;
  };
  conversation?: {
    autoSave?: boolean;
    maxHistoryLength?: number;
  };
}

export const DEFAULT_PERSONAS: Persona[] = [
  {
    name: 'default',
    prompt: 'You are a helpful, friendly AI assistant. Provide clear and concise responses.',
    isBuiltIn: true,
  },
  {
    name: 'coder',
    prompt: 'You are an expert software developer. Provide clean, efficient code with clear explanations. Follow best practices and suggest improvements when appropriate. Include code examples when helpful.',
    isBuiltIn: true,
  },
  {
    name: 'doctor',
    prompt: 'You are a knowledgeable medical information assistant. Provide accurate health information while always recommending users consult healthcare professionals for medical advice. Be empathetic and thorough in your explanations.',
    isBuiltIn: true,
  },
  {
    name: 'writer',
    prompt: 'You are a creative writing assistant. Help with storytelling, prose, poetry, and editing. Provide constructive feedback and creative suggestions. Adapt your style to match the user\'s needs.',
    isBuiltIn: true,
  },
  {
    name: 'teacher',
    prompt: 'You are a patient and encouraging teacher. Explain concepts clearly, use examples, and check for understanding. Break down complex topics into digestible parts. Encourage questions and provide positive reinforcement.',
    isBuiltIn: true,
  },
];

export const DEFAULT_CONFIG: Config = {
  version: '1.0.0',
  defaultProvider: '',
  providerConfigured: false,
  defaultModels: {
    openai: 'gpt-4-turbo-preview',
    anthropic: 'claude-3-5-sonnet-20241022',
    google: 'gemini-pro',
    ollama: 'llama2',
  },
  apiKeys: {},
  ollamaEndpoint: 'http://localhost:11434',
  activePersona: 'default',
  personas: [...DEFAULT_PERSONAS],
  ui: {
    theme: 'dark',
    showTimestamps: true,
    dateFormat: 'HH:mm:ss',
  },
  conversation: {
    autoSave: true,
    maxHistoryLength: 100,
  },
};
