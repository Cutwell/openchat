import React from 'react';
import { Box, Text } from 'ink';
import { format } from 'date-fns';
import { theme } from '../theme.js';
import MarkdownText from './MarkdownText.js';

interface MessageProps {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
}

export default function Message({ role, content, timestamp }: MessageProps) {
  const formattedTime = format(new Date(timestamp), 'HH:mm:ss');

  const roleColor = role === 'user'
    ? theme.user
    : role === 'assistant'
    ? theme.assistant
    : theme.system;

  const roleName = role === 'user' ? 'You' : role === 'assistant' ? 'Assistant' : 'System';

  return (
    <Box flexDirection="column" marginBottom={1} paddingLeft={2}>
      <Text bold color={roleColor}>
        {roleName}:
      </Text>
      {role === 'assistant' ? (
        <MarkdownText>{content}</MarkdownText>
      ) : (
        <Text>{content}</Text>
      )}
      <Text dimColor>{formattedTime}</Text>
    </Box>
  );
}
