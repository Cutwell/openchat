import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import { ConversationSummary } from '../../conversation/types.js';
import { theme, catppuccin } from '../theme.js';

interface ConversationListProps {
  conversations: ConversationSummary[];
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export default function ConversationList({
  conversations,
  onSelect,
  onDelete,
  onClose,
}: ConversationListProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useInput((input, key) => {
    if (confirmDelete) {
      // In delete confirmation mode
      if (input.toLowerCase() === 'y') {
        onDelete(confirmDelete);
        setConfirmDelete(null);
      } else if (input.toLowerCase() === 'n' || key.escape) {
        setConfirmDelete(null);
      }
      return;
    }

    if (key.upArrow) {
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : conversations.length - 1));
    } else if (key.downArrow) {
      setSelectedIndex((prev) => (prev < conversations.length - 1 ? prev + 1 : 0));
    } else if (key.return) {
      if (conversations.length > 0) {
        onSelect(conversations[selectedIndex].id);
      }
    } else if (key.escape) {
      onClose();
    } else if ((input.toLowerCase() === 'd' || input.toLowerCase() === 'x') && conversations.length > 0) {
      // Trigger delete confirmation
      setConfirmDelete(conversations[selectedIndex].id);
    }
  });

  if (conversations.length === 0) {
    return (
      <Box
        flexDirection="column"
        borderStyle="round"
        borderColor={catppuccin.surface2}
        padding={1}
      >
        <Text bold color={theme.primary}>No conversations found</Text>
        <Text color={catppuccin.overlay0}>Press ESC to close</Text>
      </Box>
    );
  }

  // Show delete confirmation
  if (confirmDelete) {
    const conversation = conversations.find((c) => c.id === confirmDelete);
    return (
      <Box
        flexDirection="column"
        borderStyle="round"
        borderColor={catppuccin.red}
        padding={1}
      >
        <Text bold color={catppuccin.red}>Delete Conversation?</Text>
        <Box marginY={1}>
          <Text color={theme.text}>Are you sure you want to delete:</Text>
        </Box>
        <Text color={theme.highlight}>"{conversation?.title}"</Text>
        <Box marginTop={1}>
          <Text color={catppuccin.overlay1}>Press </Text>
          <Text color={catppuccin.green} bold>Y</Text>
          <Text color={catppuccin.overlay1}> to confirm, </Text>
          <Text color={catppuccin.red} bold>N</Text>
          <Text color={catppuccin.overlay1}> or ESC to cancel</Text>
        </Box>
      </Box>
    );
  }

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={catppuccin.surface2}
      padding={1}
    >
      <Text bold color={theme.primary}>Conversations</Text>
      <Box flexDirection="column" marginY={1}>
        {conversations.map((conv, index) => (
          <Box key={conv.id}>
            <Text
              color={index === selectedIndex ? theme.highlight : theme.text}
              bold={index === selectedIndex}
            >
              {index === selectedIndex ? '▶ ' : '  '}
              {conv.title}
              <Text color={catppuccin.overlay1}> ({new Date(conv.updatedAt).toLocaleDateString()})</Text>
            </Text>
          </Box>
        ))}
      </Box>
      <Box marginTop={1} flexDirection="column">
        <Text color={catppuccin.overlay0}>↑↓: Navigate | Enter: Load | D: Delete | ESC: Cancel</Text>
      </Box>
    </Box>
  );
}
