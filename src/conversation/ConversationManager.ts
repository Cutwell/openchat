import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import { v4 as uuidv4 } from 'uuid';
import { Conversation, ConversationSummary, Message } from './types.js';
import { ProviderMessage } from '../providers/types.js';

export class ConversationManager {
  private conversationsPath: string;
  private currentConversation: Conversation | null = null;
  private hasUnsavedMessages: boolean = false;

  constructor(configPath?: string) {
    const basePath = configPath || path.join(os.homedir(), '.openchat');
    this.conversationsPath = path.join(basePath, 'conversations');
  }

  async initialize(): Promise<void> {
    // Ensure conversations directory exists
    await fs.mkdir(this.conversationsPath, { recursive: true });
  }

  createConversation(provider: string, model: string): Conversation {
    const conversation: Conversation = {
      id: uuidv4(),
      title: 'New Conversation',
      provider,
      model,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [],
      metadata: {
        totalMessages: 0,
      },
    };

    this.currentConversation = conversation;
    this.hasUnsavedMessages = false;

    return conversation;
  }

  addMessage(message: Message): void {
    if (!this.currentConversation) {
      throw new Error('No active conversation');
    }

    this.currentConversation.messages.push(message);
    this.currentConversation.updatedAt = new Date().toISOString();
    this.currentConversation.metadata = {
      totalMessages: this.currentConversation.messages.length,
    };

    this.hasUnsavedMessages = true;

    // Auto-generate title from first user message
    if (
      this.currentConversation.title === 'New Conversation' &&
      message.role === 'user'
    ) {
      this.currentConversation.title = this.generateTitle(message.content);
    }
  }

  private generateTitle(content: string): string {
    // Take first 50 characters or first sentence
    const firstSentence = content.split(/[.!?]/)[0];
    const title = firstSentence.length > 50
      ? firstSentence.slice(0, 47) + '...'
      : firstSentence;
    return title.trim() || 'New Conversation';
  }

  async saveConversation(): Promise<void> {
    if (!this.currentConversation) {
      throw new Error('No active conversation to save');
    }

    if (!this.hasUnsavedMessages) {
      return; // Nothing to save
    }

    await this.initialize();

    const filePath = path.join(
      this.conversationsPath,
      `${this.currentConversation.id}.json`
    );

    // Write to temp file first (atomic write)
    const tempPath = `${filePath}.tmp`;
    await fs.writeFile(
      tempPath,
      JSON.stringify(this.currentConversation, null, 2),
      { encoding: 'utf-8' }
    );

    // Rename temp file to actual file (atomic operation)
    await fs.rename(tempPath, filePath);

    this.hasUnsavedMessages = false;
  }

  async loadConversation(id: string): Promise<Conversation> {
    await this.initialize();

    const filePath = path.join(this.conversationsPath, `${id}.json`);

    try {
      const data = await fs.readFile(filePath, 'utf-8');
      const conversation: Conversation = JSON.parse(data);
      this.currentConversation = conversation;
      this.hasUnsavedMessages = false;
      return conversation;
    } catch (error) {
      throw new Error(`Failed to load conversation: ${(error as Error).message}`);
    }
  }

  async loadLatestConversation(): Promise<Conversation | null> {
    await this.initialize();

    const summaries = await this.listConversations();
    if (summaries.length === 0) {
      return null;
    }

    // Load the most recent conversation
    return await this.loadConversation(summaries[0].id);
  }

  async listConversations(): Promise<ConversationSummary[]> {
    await this.initialize();

    try {
      const files = await fs.readdir(this.conversationsPath);
      const jsonFiles = files.filter((f) => f.endsWith('.json'));

      const summaries: ConversationSummary[] = [];

      for (const file of jsonFiles) {
        try {
          const filePath = path.join(this.conversationsPath, file);
          const data = await fs.readFile(filePath, 'utf-8');
          const conversation: Conversation = JSON.parse(data);

          summaries.push({
            id: conversation.id,
            title: conversation.title,
            updatedAt: conversation.updatedAt,
          });
        } catch (error) {
          // Skip invalid files
          continue;
        }
      }

      // Sort by updatedAt descending (most recent first)
      summaries.sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );

      return summaries;
    } catch (error) {
      return [];
    }
  }

  async deleteConversation(id: string): Promise<void> {
    await this.initialize();

    const filePath = path.join(this.conversationsPath, `${id}.json`);

    try {
      await fs.unlink(filePath);
    } catch (error) {
      throw new Error(`Failed to delete conversation: ${(error as Error).message}`);
    }
  }

  getCurrentConversation(): Conversation | null {
    return this.currentConversation;
  }

  setCurrentConversation(conversation: Conversation): void {
    this.currentConversation = conversation;
    this.hasUnsavedMessages = false;
  }

  getMessages(): Message[] {
    if (!this.currentConversation) {
      return [];
    }
    // Return a copy to avoid reference issues with React state
    return [...this.currentConversation.messages];
  }

  getMessagesForProvider(): ProviderMessage[] {
    return this.getMessages().map((m) => ({
      role: m.role,
      content: m.content,
    }));
  }

  clearMessages(): void {
    if (this.currentConversation) {
      this.currentConversation.messages = [];
      this.currentConversation.metadata = {
        totalMessages: 0,
      };
      this.hasUnsavedMessages = true;
    }
  }
}
