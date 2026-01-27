import React from 'react';
import { Box, Text } from 'ink';
import { theme, catppuccin } from '../theme.js';

export default function HelpBar() {
  return (
    <Box paddingX={1}>
      <Text backgroundColor={catppuccin.surface0} color={theme.subtext}>
        {' '}
        Ctrl+L: List | Ctrl+N: New | Ctrl+Q: Quit | ↑↓: History | /: Commands{' '}
      </Text>
    </Box>
  );
}
