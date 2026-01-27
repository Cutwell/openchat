import { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Provider } from '../../providers/Provider.js';
import { ConversationManager } from '../../conversation/ConversationManager.js';
import { ConfigManager } from '../../config/ConfigManager.js';
import { Message } from '../../conversation/types.js';
import { MessageFactory } from '../../conversation/Message.js';

interface UseChatReturn {
  messages: Message[];
  status: string;
  isStreaming: boolean;
  sendMessage: (text: string) => Promise<void>;
  addSystemMessage: (content: string) => void;
  clearMessages: () => void;
  setMessages: (messages: Message[]) => void;
}

export function useChat(
  conversationManager: ConversationManager,
  provider: Provider,
  configManager?: ConfigManager
): UseChatReturn {
  const [messages, setMessages] = useState<Message[]>(
    conversationManager.getMessages()
  );
  const [status, setStatus] = useState('Ready');
  const [isStreaming, setIsStreaming] = useState(false);

  const sendMessage = useCallback(
    async (text: string) => {
      if (isStreaming) return;

      // Add user message
      const userMessage = MessageFactory.create('user', text);
      setMessages((prev) => [...prev, userMessage]);
      conversationManager.addMessage(userMessage);

      // Start streaming
      setStatus('Thinking...');
      setIsStreaming(true);

      const assistantId = uuidv4();
      let assistantContent = '';

      try {
        // Get conversation messages
        let providerMessages = conversationManager.getMessagesForProvider();

        // Prepend persona system prompt if configured
        if (configManager) {
          const persona = configManager.getActivePersona();
          if (persona) {
            providerMessages = [
              { role: 'system', content: persona.prompt },
              ...providerMessages,
            ];
          }
        }

        for await (const chunk of provider.streamMessage(providerMessages)) {
          assistantContent += chunk.content;

          // Update the last message (assistant) with streaming content
          setMessages((prev) => {
            const lastMsg = prev[prev.length - 1];

            if (lastMsg?.id === assistantId) {
              // Update existing message immutably
              return [
                ...prev.slice(0, -1),
                { ...lastMsg, content: assistantContent },
              ];
            } else {
              // Add new assistant message
              return [
                ...prev,
                {
                  id: assistantId,
                  role: 'assistant' as const,
                  content: assistantContent,
                  timestamp: new Date().toISOString(),
                },
              ];
            }
          });
        }

        // Save assistant message to conversation manager
        const assistantMessage: Message = {
          id: assistantId,
          role: 'assistant',
          content: assistantContent,
          timestamp: new Date().toISOString(),
        };
        conversationManager.addMessage(assistantMessage);

        // Trigger conversation file save (creates file on first message)
        await conversationManager.saveConversation();

        setStatus('Ready');
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setStatus(`Error: ${errorMessage}`);

        // Add error message to chat
        const errorMsg = MessageFactory.create('system', `Error: ${errorMessage}`);
        setMessages((prev) => [...prev, errorMsg]);
      } finally {
        setIsStreaming(false);
      }
    },
    [conversationManager, provider, configManager, isStreaming]
  );

  const addSystemMessage = useCallback((content: string) => {
    const systemMessage = MessageFactory.create('system', content);
    setMessages((prev) => [...prev, systemMessage]);
  }, []);

  const clearMessages = useCallback(() => {
    conversationManager.clearMessages();
    setMessages([]);
  }, [conversationManager]);

  return {
    messages,
    status,
    isStreaming,
    sendMessage,
    addSystemMessage,
    clearMessages,
    setMessages,
  };
}
