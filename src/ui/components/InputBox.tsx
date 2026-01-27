import React from 'react';
import { Box, Text } from 'ink';
import TextInput from 'ink-text-input';
import { theme, catppuccin } from '../theme.js';

interface InputBoxProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
}

export default function InputBox({
  value,
  onChange,
  onSubmit,
  disabled = false,
}: InputBoxProps) {
  return (
    <Box paddingX={1} borderStyle="single" borderColor={catppuccin.surface2}>
      <Text color={theme.success}>&gt; </Text>
      <TextInput
        value={value}
        onChange={onChange}
        onSubmit={onSubmit}
        placeholder={disabled ? 'Waiting for response...' : 'Type a message...'}
        showCursor={!disabled}
        focus={!disabled}
      />
    </Box>
  );
}
