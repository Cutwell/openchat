import { Command } from './CommandParser.js';
import { Provider } from '../providers/Provider.js';
import { ProviderFactory } from '../providers/ProviderFactory.js';
import { ConfigManager } from '../config/ConfigManager.js';

export interface CommandResult {
  message?: string;
  needsApiKey?: {
    provider: string;
    model: string;
  };
}

export class CommandExecutor {
  private commands: Map<string, (args: string[]) => Promise<CommandResult>>;

  constructor(
    private configManager: ConfigManager,
    private setProvider: (provider: Provider) => void,
    private addSystemMessage: (message: string) => void,
    private clearMessages: () => void,
    private showConversationList: () => void,
    private startNewConversation: () => void,
    private currentProvider: Provider,
    private promptForApiKey: (provider: string, model: string) => void
  ) {
    this.commands = new Map([
      ['provider', this.switchProvider.bind(this)],
      ['model', this.switchModel.bind(this)],
      ['persona', this.managePersona.bind(this)],
      ['apikey', this.setApiKey.bind(this)],
      ['help', this.showHelp.bind(this)],
      ['clear', this.clear.bind(this)],
      ['list', this.list.bind(this)],
      ['new', this.newConversation.bind(this)],
    ]);
  }

  async execute(command: Command): Promise<void> {
    const handler = this.commands.get(command.name);

    if (handler) {
      const result = await handler(command.args);
      if (result.message) {
        this.addSystemMessage(result.message);
      }
      if (result.needsApiKey) {
        this.promptForApiKey(result.needsApiKey.provider, result.needsApiKey.model);
      }
    } else {
      this.addSystemMessage(`Unknown command: /${command.name}\nType /help for available commands.`);
    }
  }

  private async switchProvider(args: string[]): Promise<CommandResult> {
    if (args.length === 0) {
      const providers = ProviderFactory.getProviderNames();
      return {
        message: `Available providers: ${providers.join(', ')}\nUsage: /provider <name>`,
      };
    }

    const providerName = args[0].toLowerCase();

    // Check if provider needs an API key
    if (providerName !== 'ollama') {
      const apiKey = this.configManager.getApiKey(providerName);
      if (!apiKey) {
        const model = this.configManager.getDefaultModel(providerName);
        return {
          needsApiKey: { provider: providerName, model },
        };
      }
    }

    const apiKey = this.configManager.getApiKey(providerName) || '';
    const model = this.configManager.getDefaultModel(providerName);
    const ollamaEndpoint = this.configManager.getOllamaEndpoint();

    try {
      const provider = ProviderFactory.createProvider(
        providerName,
        apiKey,
        model,
        ollamaEndpoint
      );
      this.setProvider(provider);
      return { message: `Switched to ${providerName} (${model})` };
    } catch (error) {
      return {
        message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  private async switchModel(args: string[]): Promise<CommandResult> {
    if (args.length === 0) {
      const models = this.currentProvider.getAvailableModels();
      return {
        message: `Available models for ${this.currentProvider.getName()}:\n  ${models.join('\n  ')}\n\nUsage: /model <name>`,
      };
    }

    const model = args[0];
    this.currentProvider.setModel(model);
    return { message: `Switched to model: ${model}` };
  }

  private async setApiKey(args: string[]): Promise<CommandResult> {
    if (args.length < 2) {
      return {
        message: `Usage: /apikey <provider> <key>\n\nExample: /apikey openai sk-...`,
      };
    }

    const providerName = args[0].toLowerCase();
    const apiKey = args.slice(1).join(' ').trim();

    try {
      await this.configManager.updateApiKey(providerName, apiKey);
      return {
        message: `API key for ${providerName} saved successfully!\nYou can now use: /provider ${providerName}`,
      };
    } catch (error) {
      return {
        message: `Error saving API key: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  private async showHelp(): Promise<CommandResult> {
    return {
      message: `Available Commands:
  /provider <name>     - Switch LLM provider (openai, anthropic, google, ollama)
  /model <name>        - Switch model for current provider
  /persona             - Manage AI personas (set, create, remove)
  /apikey <provider> <key> - Set API key for a provider
  /new                 - Start new conversation
  /list                - List all conversations
  /clear               - Clear current chat history
  /help                - Show this help message

Keyboard Shortcuts:
  Ctrl+L               - List and select conversations
  Ctrl+N               - Start new conversation
  Ctrl+Q               - Quit application

Examples:
  /provider anthropic  - Switch to Claude (will prompt for API key if needed)
  /apikey openai sk-... - Set OpenAI API key
  /model gpt-4         - Use GPT-4 model
  /persona set coder   - Switch to coder persona
  /persona create chef You are a professional chef...
  /new                 - Start fresh conversation`,
    };
  }

  private async clear(): Promise<CommandResult> {
    this.clearMessages();
    return { message: 'Chat history cleared.' };
  }

  private async list(): Promise<CommandResult> {
    this.showConversationList();
    return { message: '' };
  }

  private async newConversation(): Promise<CommandResult> {
    this.startNewConversation();
    return { message: 'Started new conversation.' };
  }

  private async managePersona(args: string[]): Promise<CommandResult> {
    // No args - show current persona and list available
    if (args.length === 0) {
      const activePersona = this.configManager.getActivePersona();
      const allPersonas = this.configManager.getPersonas();

      let message = `Current persona: ${activePersona?.name || 'default'}\n\n`;
      message += `Available personas:\n`;
      allPersonas.forEach((p) => {
        const marker = p.name === activePersona?.name ? ' (active)' : '';
        const builtIn = p.isBuiltIn ? ' [built-in]' : '';
        message += `  • ${p.name}${marker}${builtIn}\n`;
      });
      message += `\nUsage:\n`;
      message += `  /persona set <name>         - Set active persona\n`;
      message += `  /persona create <name> <prompt> - Create custom persona\n`;
      message += `  /persona remove <name>      - Remove custom persona`;

      return { message };
    }

    const subCommand = args[0].toLowerCase();

    switch (subCommand) {
      case 'set':
        return this.setPersona(args.slice(1));
      case 'create':
        return this.createPersona(args.slice(1));
      case 'remove':
        return this.removePersona(args.slice(1));
      default:
        return {
          message: `Unknown persona command: ${subCommand}\nAvailable: set, create, remove`,
        };
    }
  }

  private async setPersona(args: string[]): Promise<CommandResult> {
    if (args.length === 0) {
      const personas = this.configManager.getPersonaNames();
      return {
        message: `Available personas: ${personas.join(', ')}\n\nUsage: /persona set <name>`,
      };
    }

    const name = args[0].toLowerCase();

    try {
      await this.configManager.setActivePersona(name);
      const persona = this.configManager.getActivePersona();
      return {
        message: `Persona set to: ${name}\n\n"${persona?.prompt}"`,
      };
    } catch (error) {
      return {
        message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  private async createPersona(args: string[]): Promise<CommandResult> {
    if (args.length < 2) {
      return {
        message: `Usage: /persona create <name> <prompt>\n\nExample: /persona create chef You are a professional chef who helps with cooking advice and recipes.`,
      };
    }

    const name = args[0].toLowerCase();
    const prompt = args.slice(1).join(' ');

    try {
      await this.configManager.createPersona(name, prompt);
      return {
        message: `Persona '${name}' created successfully!\n\nUse '/persona set ${name}' to activate it.`,
      };
    } catch (error) {
      return {
        message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  private async removePersona(args: string[]): Promise<CommandResult> {
    if (args.length === 0) {
      const removable = this.configManager.getRemovablePersonaNames();
      if (removable.length === 0) {
        return { message: 'No custom personas to remove. Built-in personas cannot be removed.' };
      }
      return {
        message: `Custom personas: ${removable.join(', ')}\n\nUsage: /persona remove <name>`,
      };
    }

    const name = args[0].toLowerCase();

    try {
      await this.configManager.removePersona(name);
      return {
        message: `Persona '${name}' removed successfully.`,
      };
    } catch (error) {
      return {
        message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }
}
