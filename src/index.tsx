#!/usr/bin/env -S node --no-deprecation

import React from 'react';
import { render } from 'ink';
import { Command } from 'commander';
import App from './ui/App.js';
import { ConfigManager } from './config/ConfigManager.js';
import { ConversationManager } from './conversation/ConversationManager.js';
import { ProviderFactory } from './providers/ProviderFactory.js';

const program = new Command();

program
  .name('openchat')
  .description('A CLI chat application supporting multiple LLM providers')
  .version('1.0.0')
  .option('-c, --continue', 'Continue the latest conversation')
  .option('-p, --provider <name>', 'Specify LLM provider (openai, anthropic, google, ollama)')
  .option('-m, --model <name>', 'Specify model to use')
  .option('--config-path <path>', 'Custom config directory path')
  .parse(process.argv);

async function main() {
  const options = program.opts();

  try {
    // Initialize configuration manager
    const configManager = new ConfigManager(options.configPath);
    await configManager.load();

    // Initialize conversation manager
    const conversationManager = new ConversationManager(options.configPath);
    await conversationManager.initialize();

    // Check if provider needs to be set up
    const needsProviderSetup = !configManager.isProviderConfigured() && !options.provider;

    let provider = null;

    if (!needsProviderSetup) {
      // Determine provider and model
      const providerName = options.provider || configManager.getDefaultProvider();
      const modelName = options.model || configManager.getDefaultModel(providerName);

      // Load or create conversation
      if (options.continue) {
        const latestConversation = await conversationManager.loadLatestConversation();
        if (latestConversation) {
          console.log(`Continuing conversation: ${latestConversation.title}\n`);
        } else {
          console.log('No previous conversation found. Starting new conversation.\n');
          conversationManager.createConversation(providerName, modelName);
        }
      } else {
        conversationManager.createConversation(providerName, modelName);
      }

      // Create provider instance
      const apiKey = configManager.getApiKey(providerName) || '';
      const ollamaEndpoint = configManager.getOllamaEndpoint();

      provider = ProviderFactory.createProvider(
        providerName,
        apiKey,
        modelName,
        ollamaEndpoint
      );
    }

    // Render Ink app
    const { waitUntilExit } = render(
      <App
        conversationManager={conversationManager}
        provider={provider}
        configManager={configManager}
        needsProviderSetup={needsProviderSetup}
      />
    );

    // Wait for app to exit
    await waitUntilExit();

    // Cleanup
    await conversationManager.saveConversation();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error instanceof Error ? error.message : 'Unknown error');
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
