import React from 'react';
import { Box, Text } from 'ink';
import { theme, catppuccin } from '../theme.js';

export interface CommandSuggestion {
  command: string;
  description: string;
}

interface CommandSuggestionsProps {
  suggestions: CommandSuggestion[];
  selectedIndex: number;
  stage?: 'command' | 'parameter' | 'subparameter';
}

export default function CommandSuggestions({
  suggestions,
  selectedIndex,
  stage = 'command',
}: CommandSuggestionsProps) {
  if (suggestions.length === 0) {
    return null;
  }

  const title = stage === 'command' ? 'Commands' : 'Options';
  const helpText = stage === 'command'
    ? '↑↓: Navigate | Tab: Select | Esc: Cancel'
    : '↑↓: Navigate | Tab: Select | Esc: Cancel | Backspace: Back';

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={catppuccin.surface2}
      paddingX={1}
      marginBottom={1}
    >
      <Text bold color={theme.primary}>
        {title}:
      </Text>
      {suggestions.map((suggestion, index) => (
        <Box key={suggestion.command + index}>
          <Text
            color={index === selectedIndex ? theme.highlight : theme.text}
            bold={index === selectedIndex}
          >
            {index === selectedIndex ? '▶ ' : '  '}
            {suggestion.command}
            <Text color={catppuccin.overlay1}> - {suggestion.description}</Text>
          </Text>
        </Box>
      ))}
      <Box marginTop={1}>
        <Text color={catppuccin.overlay0}>{helpText}</Text>
      </Box>
    </Box>
  );
}
