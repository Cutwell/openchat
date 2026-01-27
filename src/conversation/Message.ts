import { v4 as uuidv4 } from 'uuid';
import { Message } from './types.js';

export class MessageFactory {
  static create(
    role: 'user' | 'assistant' | 'system',
    content: string
  ): Message {
    return {
      id: uuidv4(),
      role,
      content,
      timestamp: new Date().toISOString(),
    };
  }
}
