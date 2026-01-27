import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import { theme, catppuccin } from '../theme.js';

interface ApiKeyPromptProps {
  provider: string;
  onSubmit: (apiKey: string) => void;
  onCancel: () => void;
}

export default function ApiKeyPrompt({
  provider,
  onSubmit,
  onCancel,
}: ApiKeyPromptProps) {
  const [apiKey, setApiKey] = useState('');

  // Handle ESC key to cancel
  useInput((_input: string, key: { escape?: boolean }) => {
    if (key.escape) {
      onCancel();
    }
  });

  const handleSubmit = () => {
    if (apiKey.trim()) {
      onSubmit(apiKey.trim());
    }
  };

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={catppuccin.yellow}
      padding={1}
    >
      <Text bold color={catppuccin.yellow}>
        API Key Required
      </Text>
      <Box marginTop={1}>
        <Text color={theme.text}>
          {provider.charAt(0).toUpperCase() + provider.slice(1)} requires an API key.
        </Text>
      </Box>
      <Text color={catppuccin.overlay1}>
        {provider === 'openai' && 'Get your key at: https://platform.openai.com/api-keys'}
        {provider === 'anthropic' && 'Get your key at: https://console.anthropic.com/'}
        {provider === 'google' && 'Get your key at: https://makersuite.google.com/app/apikey'}
      </Text>
      <Box marginTop={1}>
        <Text color={theme.primary}>Enter API key: </Text>
      </Box>
      <Box paddingX={1} borderStyle="single" borderColor={catppuccin.surface2}>
        <TextInput
          value={apiKey}
          onChange={setApiKey}
          onSubmit={handleSubmit}
          placeholder="sk-..."
          mask="*"
        />
      </Box>
      <Box marginTop={1}>
        <Text color={catppuccin.overlay0}>Press Enter to save, Escape to cancel</Text>
      </Box>
    </Box>
  );
}
