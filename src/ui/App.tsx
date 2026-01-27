import React, { useState, useCallback, useMemo } from 'react';
import { Box, useApp, useInput } from 'ink';
import StatusBar from './components/StatusBar.js';
import ChatHistory from './components/ChatHistory.js';
import InputBox from './components/InputBox.js';
import HelpBar from './components/HelpBar.js';
import ConversationList from './components/ConversationList.js';
import ApiKeyPrompt from './components/ApiKeyPrompt.js';
import CommandSuggestions from './components/CommandSuggestions.js';
import ProviderSelector from './components/ProviderSelector.js';
import { Provider } from '../providers/Provider.js';
import { ConfigManager } from '../config/ConfigManager.js';
import { ConversationManager } from '../conversation/ConversationManager.js';
import { ProviderFactory } from '../providers/ProviderFactory.js';
import { useChat } from './hooks/useChat.js';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts.js';
import { useCommandSuggestions } from './hooks/useCommandSuggestions.js';
import { useInputHistory } from './hooks/useInputHistory.js';
import { CommandParser } from '../commands/CommandParser.js';
import { CommandExecutor } from '../commands/CommandExecutor.js';
import { ConversationSummary } from '../conversation/types.js';

interface AppProps {
  conversationManager: ConversationManager;
  provider: Provider | null;
  configManager: ConfigManager;
  needsProviderSetup?: boolean;
}

export default function App({
  conversationManager,
  provider: initialProvider,
  configManager,
  needsProviderSetup = false,
}: AppProps) {
  const { exit } = useApp();
  const [provider, setProvider] = useState<Provider | null>(initialProvider);
  const [showProviderSelector, setShowProviderSelector] = useState(needsProviderSetup);
  const [input, setInput] = useState('');
  const [showConversationList, setShowConversationList] = useState(false);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [showApiKeyPrompt, setShowApiKeyPrompt] = useState(false);
  const [apiKeyPromptInfo, setApiKeyPromptInfo] = useState<{
    provider: string;
    model: string;
  } | null>(null);

  // Handle initial provider selection
  const handleProviderSelect = useCallback(async (providerName: string) => {
    try {
      const apiKey = configManager.getApiKey(providerName) || '';
      const model = configManager.getDefaultModel(providerName);
      const ollamaEndpoint = configManager.getOllamaEndpoint();

      // Check if we need an API key
      if (providerName !== 'ollama' && !apiKey) {
        // Need to prompt for API key
        setApiKeyPromptInfo({ provider: providerName, model });
        setShowApiKeyPrompt(true);
        setShowProviderSelector(false);
        return;
      }

      // Create provider and save preference
      const newProvider = ProviderFactory.createProvider(
        providerName,
        apiKey,
        model,
        ollamaEndpoint
      );

      await configManager.setDefaultProvider(providerName);
      setProvider(newProvider);
      setShowProviderSelector(false);

      // Create initial conversation
      conversationManager.createConversation(providerName, model);
    } catch (error) {
      console.error('Error setting up provider:', error);
    }
  }, [configManager, conversationManager]);

  // Create a memoized fallback provider for hooks when none is selected yet
  const fallbackProvider = useMemo(
    () => ProviderFactory.createProvider('ollama', '', 'llama2', 'http://localhost:11434'),
    []
  );
  const activeProvider = provider || fallbackProvider;

  const { messages, status, isStreaming, sendMessage, addSystemMessage, clearMessages, setMessages } =
    useChat(conversationManager, activeProvider, configManager);

  const commandParser = useMemo(() => new CommandParser(), []);

  // Command suggestions
  const {
    suggestions,
    selectedIndex,
    showSuggestions,
    stage,
    moveUp: moveSuggestionUp,
    moveDown: moveSuggestionDown,
    selectCurrent: selectSuggestion,
    cancel: cancelSuggestions,
  } = useCommandSuggestions(input, activeProvider, configManager);

  // Input history
  const {
    addToHistory,
    navigateUp: navigateHistoryUp,
    navigateDown: navigateHistoryDown,
    reset: resetHistory,
  } = useInputHistory();

  const handleListChats = useCallback(async () => {
    const convos = await conversationManager.listConversations();
    setConversations(convos);
    setShowConversationList(true);
  }, [conversationManager]);

  const handleNewChat = useCallback(() => {
    if (!provider) return;
    conversationManager.createConversation(provider.getName(), provider.getModel());
    clearMessages();
    addSystemMessage('Started new conversation.');
  }, [conversationManager, provider, clearMessages, addSystemMessage]);

  const handleQuit = useCallback(async () => {
    await conversationManager.saveConversation();
    exit();
  }, [conversationManager, exit]);

  const handleLoadConversation = useCallback(
    async (id: string) => {
      try {
        const conversation = await conversationManager.loadConversation(id);
        // Clear current messages and load the conversation's messages
        setMessages(conversation.messages);
      } catch (error) {
        addSystemMessage(`Error loading conversation: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
      setShowConversationList(false);
    },
    [conversationManager, addSystemMessage, setMessages]
  );

  const handleDeleteConversation = useCallback(
    async (id: string) => {
      try {
        await conversationManager.deleteConversation(id);
        // Refresh the conversation list
        const convos = await conversationManager.listConversations();
        setConversations(convos);
        addSystemMessage('Conversation deleted.');

        // If no conversations left, close the list
        if (convos.length === 0) {
          setShowConversationList(false);
        }
      } catch (error) {
        addSystemMessage(`Error deleting conversation: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    },
    [conversationManager, addSystemMessage]
  );

  const handleCloseConversationList = useCallback(() => {
    setShowConversationList(false);
  }, []);

  const handlePromptForApiKey = useCallback((providerName: string, model: string) => {
    setApiKeyPromptInfo({ provider: providerName, model });
    setShowApiKeyPrompt(true);
  }, []);

  const handleApiKeySubmit = useCallback(
    async (apiKey: string) => {
      if (!apiKeyPromptInfo) return;

      const { provider: providerName, model } = apiKeyPromptInfo;
      const isInitialSetup = !provider;

      try {
        // Save the API key
        await configManager.updateApiKey(providerName, apiKey);

        // Now create the provider with the new key
        const ollamaEndpoint = configManager.getOllamaEndpoint();
        const newProvider = ProviderFactory.createProvider(
          providerName,
          apiKey,
          model,
          ollamaEndpoint
        );
        setProvider(newProvider);

        if (isInitialSetup) {
          // Initial setup - save as default and create conversation
          await configManager.setDefaultProvider(providerName);
          conversationManager.createConversation(providerName, model);
        } else {
          // Regular API key update
          addSystemMessage(`API key for ${providerName} saved successfully!`);
          addSystemMessage(`Switched to ${providerName} (${model})`);
        }
      } catch (error) {
        if (!isInitialSetup) {
          addSystemMessage(
            `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
          );
        }
      }

      setShowApiKeyPrompt(false);
      setApiKeyPromptInfo(null);
    },
    [apiKeyPromptInfo, configManager, provider, conversationManager, addSystemMessage]
  );

  const handleApiKeyCancel = useCallback(() => {
    const isInitialSetup = !provider;
    setShowApiKeyPrompt(false);
    setApiKeyPromptInfo(null);

    if (isInitialSetup) {
      // Go back to provider selector
      setShowProviderSelector(true);
    } else {
      addSystemMessage('API key entry cancelled.');
    }
  }, [provider, addSystemMessage]);

  const commandExecutor = useMemo(
    () => new CommandExecutor(
      configManager,
      setProvider,
      addSystemMessage,
      clearMessages,
      handleListChats,
      handleNewChat,
      activeProvider,
      handlePromptForApiKey
    ),
    [configManager, addSystemMessage, clearMessages, handleListChats, handleNewChat, activeProvider, handlePromptForApiKey]
  );

  const handleSubmit = useCallback(async () => {
    // Don't submit if suggestions are showing - Enter should only select from menu
    if (showSuggestions) return;

    if (!input.trim() || isStreaming) return;

    const trimmedInput = input.trim();

    // Add to history
    addToHistory(trimmedInput);
    resetHistory();

    setInput('');

    // Check if it's a slash command
    const command = commandParser.parse(trimmedInput);
    if (command) {
      await commandExecutor.execute(command);
    } else {
      await sendMessage(trimmedInput);
    }
  }, [input, isStreaming, showSuggestions, commandParser, commandExecutor, sendMessage, addToHistory, resetHistory]);

  // Handle keyboard input for suggestions and history
  useInput(
    (_inputChar: string, key: { upArrow?: boolean; downArrow?: boolean; tab?: boolean; escape?: boolean; return?: boolean; delete?: boolean; backspace?: boolean }) => {
      // Don't intercept if modal is open or provider selector is showing
      if (showConversationList || showApiKeyPrompt || showProviderSelector) return;

      // If streaming, don't allow input changes
      if (isStreaming) return;

      // Handle command suggestions
      if (showSuggestions) {
        if (key.upArrow) {
          moveSuggestionUp();
          return;
        }
        if (key.downArrow) {
          moveSuggestionDown();
          return;
        }
        if (key.tab || key.return) {
          const selected = selectSuggestion();
          if (selected) {
            setInput(selected);
            // Don't cancel suggestions - let the input change trigger next stage
          }
          return;
        }
        // Escape always closes the menu
        if (key.escape) {
          cancelSuggestions();
          setInput('');
          return;
        }
        // Backspace: In parameter stage, go back to command stage
        // In command stage, close the menu if we're at just '/'
        if (key.delete || key.backspace) {
          if (stage === 'parameter') {
            // Go back to command stage by removing parameter
            const commandPart = input.split(' ')[0];
            setInput(commandPart + ' ');
            return;
          } else if (input === '/' || input.length <= 1) {
            // In command stage at '/', close menu
            cancelSuggestions();
            setInput('');
            return;
          }
          // Otherwise let normal backspace behavior happen
        }
      }

      // Handle input history (only when not showing suggestions)
      if (!showSuggestions) {
        if (key.upArrow) {
          const historyValue = navigateHistoryUp(input);
          setInput(historyValue);
          return;
        }
        if (key.downArrow) {
          const historyValue = navigateHistoryDown(input);
          setInput(historyValue);
          return;
        }
      }
    }
  );

  useKeyboardShortcuts({
    onListChats: handleListChats,
    onNewChat: handleNewChat,
    onQuit: handleQuit,
    isInputFocused: false,
  });


  // Show provider selector on initial setup
  if (showProviderSelector) {
    return (
      <Box flexDirection="column" minHeight="100%">
        <ProviderSelector onSelect={handleProviderSelect} />
      </Box>
    );
  }

  // Show API key prompt during initial setup (no status bar)
  if (showApiKeyPrompt && apiKeyPromptInfo && !provider) {
    return (
      <Box flexDirection="column" minHeight="100%">
        <ApiKeyPrompt
          provider={apiKeyPromptInfo.provider}
          onSubmit={handleApiKeySubmit}
          onCancel={handleApiKeyCancel}
        />
      </Box>
    );
  }

  // Get current persona name for status bar
  const currentPersonaName = configManager.getActivePersonaName();

  return (
    <Box flexDirection="column">
      <Box flexDirection="column">
        {showApiKeyPrompt && apiKeyPromptInfo ? (
          <ApiKeyPrompt
            provider={apiKeyPromptInfo.provider}
            onSubmit={handleApiKeySubmit}
            onCancel={handleApiKeyCancel}
          />
        ) : showConversationList ? (
          <ConversationList
            conversations={conversations}
            onSelect={handleLoadConversation}
            onDelete={handleDeleteConversation}
            onClose={handleCloseConversationList}
          />
        ) : (
          <ChatHistory messages={messages} isStreaming={isStreaming} />
        )}
      </Box>

      {showSuggestions && (
        <CommandSuggestions suggestions={suggestions} selectedIndex={selectedIndex} stage={stage} />
      )}

      <StatusBar provider={activeProvider} status={status} persona={currentPersonaName} />

      <InputBox
        value={input}
        onChange={setInput}
        onSubmit={handleSubmit}
        disabled={isStreaming || showConversationList || showApiKeyPrompt}
      />

      <HelpBar />
    </Box>
  );
}
