import React from 'react';
import { Box, Text } from 'ink';
import { Provider } from '../../providers/Provider.js';
import { theme, catppuccin } from '../theme.js';

interface StatusBarProps {
  provider: Provider;
  status: string;
  persona?: string;
}

export default function StatusBar({ provider, status, persona }: StatusBarProps) {
  const personaDisplay = persona && persona !== 'default' ? ` | persona: ${persona}` : '';

  return (
    <Box paddingX={1}>
      <Text backgroundColor={catppuccin.surface0} color={theme.primary}>
        {' '}
        OpenChat{' '}
      </Text>
      <Text backgroundColor={catppuccin.surface1} color={theme.text}>
        {' '}{provider.getName()} ({provider.getModel()}){personaDisplay}{' '}
      </Text>
      <Text backgroundColor={catppuccin.surface0} color={theme.accent}>
        {' '}{status}{' '}
      </Text>
    </Box>
  );
}
