import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import { Config, DEFAULT_CONFIG, Persona, DEFAULT_PERSONAS } from './types.js';

export class ConfigManager {
  private configPath: string;
  private configFile: string;
  private config: Config | null = null;

  constructor(configPath?: string) {
    this.configPath = configPath || path.join(os.homedir(), '.openchat');
    this.configFile = path.join(this.configPath, 'config.json');
  }

  async load(): Promise<Config> {
    try {
      // Ensure config directory exists
      await fs.mkdir(this.configPath, { recursive: true });

      // Check if config file exists
      try {
        await fs.access(this.configFile);
      } catch {
        // Config file doesn't exist, run first-time setup
        console.log('Welcome to OpenChat! Running first-time setup...\n');
        await this.runSetup();
      }

      // Read and parse config
      const data = await fs.readFile(this.configFile, 'utf-8');
      this.config = JSON.parse(data);

      return this.config!;
    } catch (error) {
      throw new Error(`Failed to load config: ${(error as Error).message}`);
    }
  }

  async runSetup(): Promise<void> {
    console.log('OpenChat stores configuration in:', this.configPath);
    console.log('You can add API keys later by editing config.json\n');
    console.log('Note: Ollama works without an API key if running locally.\n');

    // Create default config
    this.config = { ...DEFAULT_CONFIG };

    // Save config with default values
    await this.save(this.config);

    console.log('✓ Configuration file created successfully!\n');
    console.log('To add API keys, edit:', this.configFile);
    console.log('Or you can use Ollama without any API keys.\n');
  }

  async save(config: Config): Promise<void> {
    try {
      // Ensure directory exists
      await fs.mkdir(this.configPath, { recursive: true });

      // Write config file with pretty formatting
      await fs.writeFile(
        this.configFile,
        JSON.stringify(config, null, 2),
        { encoding: 'utf-8' }
      );

      // Set file permissions to 600 (owner read/write only)
      await fs.chmod(this.configFile, 0o600);

      this.config = config;
    } catch (error) {
      throw new Error(`Failed to save config: ${(error as Error).message}`);
    }
  }

  getConfig(): Config {
    if (!this.config) {
      throw new Error('Config not loaded. Call load() first.');
    }
    return this.config;
  }

  getApiKey(provider: string): string | undefined {
    if (!this.config) {
      throw new Error('Config not loaded. Call load() first.');
    }

    const normalizedProvider = provider.toLowerCase();
    if (normalizedProvider === 'anthropic' || normalizedProvider === 'claude') {
      return this.config.apiKeys.anthropic;
    }
    if (normalizedProvider === 'openai') {
      return this.config.apiKeys.openai;
    }
    if (normalizedProvider === 'google' || normalizedProvider === 'gemini') {
      return this.config.apiKeys.google;
    }
    if (normalizedProvider === 'ollama') {
      return undefined; // Ollama doesn't need an API key
    }

    return undefined;
  }

  getDefaultProvider(): string {
    if (!this.config) {
      throw new Error('Config not loaded. Call load() first.');
    }
    return this.config.defaultProvider;
  }

  getDefaultModel(provider: string): string {
    if (!this.config) {
      throw new Error('Config not loaded. Call load() first.');
    }

    const normalizedProvider = provider.toLowerCase();
    if (normalizedProvider === 'anthropic' || normalizedProvider === 'claude') {
      return this.config.defaultModels.anthropic;
    }
    if (normalizedProvider === 'openai') {
      return this.config.defaultModels.openai;
    }
    if (normalizedProvider === 'google' || normalizedProvider === 'gemini') {
      return this.config.defaultModels.google;
    }
    if (normalizedProvider === 'ollama') {
      return this.config.defaultModels.ollama;
    }

    throw new Error(`Unknown provider: ${provider}`);
  }

  getOllamaEndpoint(): string {
    if (!this.config) {
      throw new Error('Config not loaded. Call load() first.');
    }
    return this.config.ollamaEndpoint;
  }

  async updateApiKey(provider: string, apiKey: string): Promise<void> {
    if (!this.config) {
      throw new Error('Config not loaded. Call load() first.');
    }

    const normalizedProvider = provider.toLowerCase();
    if (normalizedProvider === 'anthropic' || normalizedProvider === 'claude') {
      this.config.apiKeys.anthropic = apiKey;
    } else if (normalizedProvider === 'openai') {
      this.config.apiKeys.openai = apiKey;
    } else if (normalizedProvider === 'google' || normalizedProvider === 'gemini') {
      this.config.apiKeys.google = apiKey;
    } else {
      throw new Error(`Unknown provider: ${provider}`);
    }

    await this.save(this.config);
  }

  getConfigPath(): string {
    return this.configPath;
  }

  isProviderConfigured(): boolean {
    if (!this.config) {
      throw new Error('Config not loaded. Call load() first.');
    }
    return this.config.providerConfigured === true;
  }

  async setDefaultProvider(provider: string): Promise<void> {
    if (!this.config) {
      throw new Error('Config not loaded. Call load() first.');
    }
    this.config.defaultProvider = provider;
    this.config.providerConfigured = true;
    await this.save(this.config);
  }

  // Persona methods
  getPersonas(): Persona[] {
    if (!this.config) {
      throw new Error('Config not loaded. Call load() first.');
    }
    // Ensure personas exist (for backwards compatibility with old configs)
    if (!this.config.personas) {
      this.config.personas = [...DEFAULT_PERSONAS];
    }
    return this.config.personas;
  }

  getActivePersona(): Persona | undefined {
    if (!this.config) {
      throw new Error('Config not loaded. Call load() first.');
    }
    const personas = this.getPersonas();
    const activeName = this.config.activePersona || 'default';
    return personas.find(p => p.name === activeName);
  }

  getActivePersonaName(): string {
    if (!this.config) {
      throw new Error('Config not loaded. Call load() first.');
    }
    return this.config.activePersona || 'default';
  }

  async setActivePersona(name: string): Promise<void> {
    if (!this.config) {
      throw new Error('Config not loaded. Call load() first.');
    }
    const personas = this.getPersonas();
    const persona = personas.find(p => p.name === name);
    if (!persona) {
      throw new Error(`Persona not found: ${name}`);
    }
    this.config.activePersona = name;
    await this.save(this.config);
  }

  async createPersona(name: string, prompt: string): Promise<void> {
    if (!this.config) {
      throw new Error('Config not loaded. Call load() first.');
    }
    const personas = this.getPersonas();

    // Check if name already exists
    if (personas.some(p => p.name.toLowerCase() === name.toLowerCase())) {
      throw new Error(`Persona already exists: ${name}`);
    }

    // Validate name (alphanumeric and hyphens only)
    if (!/^[a-zA-Z0-9-]+$/.test(name)) {
      throw new Error('Persona name can only contain letters, numbers, and hyphens');
    }

    const newPersona: Persona = {
      name: name.toLowerCase(),
      prompt,
      isBuiltIn: false,
    };

    this.config.personas.push(newPersona);
    await this.save(this.config);
  }

  async removePersona(name: string): Promise<void> {
    if (!this.config) {
      throw new Error('Config not loaded. Call load() first.');
    }
    const personas = this.getPersonas();
    const persona = personas.find(p => p.name === name);

    if (!persona) {
      throw new Error(`Persona not found: ${name}`);
    }

    if (persona.isBuiltIn) {
      throw new Error(`Cannot remove built-in persona: ${name}`);
    }

    this.config.personas = personas.filter(p => p.name !== name);

    // If active persona was removed, switch to default
    if (this.config.activePersona === name) {
      this.config.activePersona = 'default';
    }

    await this.save(this.config);
  }

  getPersonaNames(): string[] {
    return this.getPersonas().map(p => p.name);
  }

  getRemovablePersonaNames(): string[] {
    return this.getPersonas().filter(p => !p.isBuiltIn).map(p => p.name);
  }
}
