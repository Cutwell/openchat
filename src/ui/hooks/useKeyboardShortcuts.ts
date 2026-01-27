import { useInput } from 'ink';

interface KeyboardShortcutsHandlers {
  onListChats: () => void;
  onNewChat: () => void;
  onQuit: () => void;
  isInputFocused?: boolean;
}

export function useKeyboardShortcuts({
  onListChats,
  onNewChat,
  onQuit,
  isInputFocused = false,
}: KeyboardShortcutsHandlers) {
  useInput((input: string, key: { ctrl?: boolean }) => {
    // Don't intercept when typing in input box
    if (isInputFocused) return;

    if (key.ctrl && input === 'l') {
      onListChats();
    }
    if (key.ctrl && input === 'n') {
      onNewChat();
    }
    if (key.ctrl && (input === 'q' || input === 'c')) {
      onQuit();
    }
  });
}
