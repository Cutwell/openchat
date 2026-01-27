import React from 'react';
import { Box, Text, Static } from 'ink';
import Message from './Message.js';
import { Message as MessageType } from '../../conversation/types.js';
import { logo, welcomeText, theme, catppuccin } from '../theme.js';

interface ChatHistoryProps {
  messages: MessageType[];
  isStreaming?: boolean;
}

// Compact header shown when there are messages
function CompactHeader() {
  return (
    <Box flexDirection="column" marginBottom={1} paddingLeft={2}>
      <Text color={theme.primary}>{logo}</Text>
      <Text color={catppuccin.overlay1}>
        Type /help for commands • ↑↓ for history • Tab for autocomplete
      </Text>
    </Box>
  );
}

// Full welcome screen shown when no messages
function WelcomeScreen() {
  return (
    <Box flexDirection="column">
      <Text color={theme.primary}>{logo}</Text>
      <Box marginY={1}>
        <Text bold color={theme.secondary}>{welcomeText}</Text>
      </Box>
      <Box marginTop={1} flexDirection="column">
        <Text color={theme.subtext}>Quick Start:</Text>
        <Text color={catppuccin.overlay1}>  • Type a message to start chatting</Text>
        <Text color={catppuccin.overlay1}>  • Press Tab or type / to see available commands</Text>
        <Text color={catppuccin.overlay1}>  • Use ↑↓ arrows to navigate command history</Text>
        <Text color={catppuccin.overlay1}>  • Type /help for more information</Text>
      </Box>
    </Box>
  );
}

export default function ChatHistory({ messages, isStreaming = false }: ChatHistoryProps) {
  // Split messages: all completed messages go to Static, streaming message rendered normally
  const completedMessages = isStreaming && messages.length > 0
    ? messages.slice(0, -1)
    : messages;
  const streamingMessage = isStreaming && messages.length > 0
    ? messages[messages.length - 1]
    : null;

  // Create static items array with header as first item
  const staticItems = messages.length > 0
    ? [{ id: '__header__', type: 'header' as const }, ...completedMessages.map(m => ({ ...m, type: 'message' as const }))]
    : [];

  return (
    <Box flexDirection="column" paddingX={1} paddingY={1}>
      {messages.length === 0 ? (
        <WelcomeScreen />
      ) : (
        <>
          {/* Header + completed messages - rendered once, won't cause re-renders */}
          <Static items={staticItems}>
            {(item) => {
              if (item.type === 'header') {
                return <CompactHeader key={item.id} />;
              }
              const msg = item as MessageType & { type: 'message' };
              return (
                <Message
                  key={msg.id}
                  role={msg.role}
                  content={msg.content}
                  timestamp={msg.timestamp}
                />
              );
            }}
          </Static>

          {/* Currently streaming message - updates in real-time */}
          {streamingMessage && (
            <Message
              key={streamingMessage.id}
              role={streamingMessage.role}
              content={streamingMessage.content}
              timestamp={streamingMessage.timestamp}
            />
          )}
        </>
      )}
    </Box>
  );
}
