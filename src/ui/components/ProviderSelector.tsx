import React from 'react';
import { Box, Text } from 'ink';
import SelectInput from 'ink-select-input';
import { theme, catppuccin, logo } from '../theme.js';
import { ProviderFactory } from '../../providers/ProviderFactory.js';

interface ProviderSelectorProps {
  onSelect: (provider: string) => void;
}

interface SelectItem {
  label: string;
  value: string;
}

export default function ProviderSelector({ onSelect }: ProviderSelectorProps) {
  const providers = ProviderFactory.getProviderNames();

  const items: SelectItem[] = providers.map((name) => ({
    label: getProviderLabel(name),
    value: name,
  }));

  const handleSelect = (item: SelectItem) => {
    onSelect(item.value);
  };

  return (
    <Box flexDirection="column" paddingX={2} paddingY={1}>
      <Text color={theme.primary}>{logo}</Text>

      <Box marginY={1}>
        <Text bold color={theme.secondary}>
          Welcome to OpenChat!
        </Text>
      </Box>

      <Box marginBottom={1}>
        <Text color={theme.text}>Please select a provider to get started:</Text>
      </Box>

      <Box
        flexDirection="column"
        borderStyle="round"
        borderColor={catppuccin.surface2}
        paddingX={1}
        paddingY={1}
      >
        <SelectInput
          items={items}
          onSelect={handleSelect}
          indicatorComponent={({ isSelected }) => (
            <Text color={isSelected ? theme.highlight : catppuccin.overlay0}>
              {isSelected ? '▶ ' : '  '}
            </Text>
          )}
          itemComponent={({ isSelected, label }) => (
            <Text
              color={isSelected ? theme.highlight : theme.text}
              bold={isSelected}
            >
              {label}
            </Text>
          )}
        />
      </Box>

      <Box marginTop={1}>
        <Text color={catppuccin.overlay0}>
          Use ↑↓ arrows to navigate, Enter to select
        </Text>
      </Box>

      <Box marginTop={1}>
        <Text color={catppuccin.overlay1}>
          Note: Ollama works locally without an API key.
        </Text>
      </Box>
      <Box>
        <Text color={catppuccin.overlay1}>
          Other providers will prompt for an API key.
        </Text>
      </Box>
    </Box>
  );
}

function getProviderLabel(name: string): string {
  switch (name) {
    case 'openai':
      return 'OpenAI (GPT-4, GPT-3.5)';
    case 'anthropic':
      return 'Anthropic (Claude)';
    case 'google':
      return 'Google (Gemini)';
    case 'ollama':
      return 'Ollama (Local, no API key needed)';
    default:
      return name;
  }
}
