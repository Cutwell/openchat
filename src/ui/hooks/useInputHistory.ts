import { useState, useCallback } from 'react';

export function useInputHistory() {
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [currentInput, setCurrentInput] = useState('');

  const addToHistory = useCallback((input: string) => {
    if (input.trim()) {
      setHistory((prev) => {
        // Don't add duplicates of the last command
        if (prev.length > 0 && prev[prev.length - 1] === input) {
          return prev;
        }
        // Keep last 50 commands
        const newHistory = [...prev, input];
        return newHistory.slice(-50);
      });
      setHistoryIndex(-1);
      setCurrentInput('');
    }
  }, []);

  const navigateUp = useCallback(
    (currentValue: string): string => {
      if (history.length === 0) return currentValue;

      // Store current input if we're at the bottom
      if (historyIndex === -1) {
        setCurrentInput(currentValue);
      }

      const newIndex =
        historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1);

      setHistoryIndex(newIndex);
      return history[newIndex] || currentValue;
    },
    [history, historyIndex]
  );

  const navigateDown = useCallback(
    (currentValue: string): string => {
      if (history.length === 0 || historyIndex === -1) return currentValue;

      if (historyIndex === history.length - 1) {
        // Back to current input
        setHistoryIndex(-1);
        return currentInput;
      }

      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      return history[newIndex] || currentValue;
    },
    [history, historyIndex, currentInput]
  );

  const reset = useCallback(() => {
    setHistoryIndex(-1);
    setCurrentInput('');
  }, []);

  return {
    addToHistory,
    navigateUp,
    navigateDown,
    reset,
  };
}
