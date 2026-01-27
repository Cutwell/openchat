import { useState, useEffect } from 'react';
import { CommandSuggestion } from '../components/CommandSuggestions.js';
import { Provider } from '../../providers/Provider.js';
import { ProviderFactory } from '../../providers/ProviderFactory.js';
import { ConfigManager } from '../../config/ConfigManager.js';

const AVAILABLE_COMMANDS: CommandSuggestion[] = [
  { command: '/provider', description: 'Switch LLM provider' },
  { command: '/model', description: 'Switch model' },
  { command: '/persona', description: 'Manage AI personas' },
  { command: '/apikey', description: 'Set API key' },
  { command: '/new', description: 'Start new conversation' },
  { command: '/list', description: 'List conversations' },
  { command: '/clear', description: 'Clear chat history' },
  { command: '/help', description: 'Show help' },
];

const PERSONA_SUBCOMMANDS: CommandSuggestion[] = [
  { command: 'set', description: 'Set active persona' },
  { command: 'remove', description: 'Remove a custom persona' },
  { command: 'create', description: 'Create a new persona' },
];

// Commands that have submenus/parameters
const COMMANDS_WITH_PARAMS = new Set(['/provider', '/model', '/persona', '/apikey']);

type CompletionStage = 'command' | 'parameter' | 'subparameter';

export function useCommandSuggestions(
  input: string,
  currentProvider?: Provider,
  configManager?: ConfigManager
) {
  const [suggestions, setSuggestions] = useState<CommandSuggestion[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [stage, setStage] = useState<CompletionStage>('command');
  const [baseCommand, setBaseCommand] = useState('');

  useEffect(() => {
    if (!input.startsWith('/')) {
      setSuggestions([]);
      setShowSuggestions(false);
      setSelectedIndex(0);
      setStage('command');
      setBaseCommand('');
      return;
    }

    const parts = input.split(' ');
    const commandPart = parts[0];

    // Stage 1: Completing the command itself
    if (parts.length === 1) {
      // Check if this is an exact match with a command that has parameters
      const exactMatch = AVAILABLE_COMMANDS.find(
        (cmd) => cmd.command.toLowerCase() === commandPart.toLowerCase()
      );

      if (exactMatch && COMMANDS_WITH_PARAMS.has(exactMatch.command)) {
        // Exact match with a command that has parameters - show parameter options immediately
        const paramSuggestions = getParameterSuggestions(exactMatch.command, currentProvider, configManager);
        if (paramSuggestions.length > 0) {
          setSuggestions(paramSuggestions);
          setShowSuggestions(true);
          setSelectedIndex(0);
          setStage('parameter');
          setBaseCommand(exactMatch.command);
        } else {
          setShowSuggestions(false);
        }
      } else {
        // Still typing command, show filtered list
        const filtered = AVAILABLE_COMMANDS.filter((cmd) =>
          cmd.command.toLowerCase().startsWith(commandPart.toLowerCase())
        );
        setSuggestions(filtered);
        setShowSuggestions(filtered.length > 0);
        setSelectedIndex(0);
        setStage('command');
        setBaseCommand('');
      }
    }
    // Stage 2: Command is complete, show parameter options
    else if (parts.length === 2 && parts[1] === '') {
      // Just typed space after command, show parameter options
      const paramSuggestions = getParameterSuggestions(commandPart, currentProvider, configManager);
      if (paramSuggestions.length > 0) {
        setSuggestions(paramSuggestions);
        setShowSuggestions(true);
        setSelectedIndex(0);
        setStage('parameter');
        setBaseCommand(commandPart);
      } else {
        setShowSuggestions(false);
      }
    }
    // Stage 3: Filtering parameter options or showing subparameters
    else if (parts.length === 2 && parts[1] !== '') {
      const paramValue = parts[1];
      const allParams = getParameterSuggestions(commandPart, currentProvider, configManager);

      // Check if we have an exact match with a valid parameter
      const exactMatch = allParams.some(
        (param) => param.command.toLowerCase() === paramValue.toLowerCase()
      );

      if (exactMatch) {
        // For /persona set|remove, immediately show persona names
        if (commandPart === '/persona' && (paramValue.toLowerCase() === 'set' || paramValue.toLowerCase() === 'remove')) {
          const personaSuggestions = getSubParameterSuggestions(commandPart, paramValue.toLowerCase(), configManager);
          if (personaSuggestions.length > 0) {
            setSuggestions(personaSuggestions);
            setShowSuggestions(true);
            setSelectedIndex(0);
            setStage('subparameter');
            setBaseCommand(commandPart + ' ' + paramValue.toLowerCase());
          } else {
            setShowSuggestions(false);
          }
        } else if (commandPart === '/persona' && paramValue.toLowerCase() === 'create') {
          // For create, close suggestions - user types the name directly
          setShowSuggestions(false);
          setSuggestions([]);
          setStage('command');
          setBaseCommand('');
        } else {
          // Parameter is complete, close suggestions so user can submit
          setShowSuggestions(false);
          setSuggestions([]);
          setStage('command');
          setBaseCommand('');
        }
      } else {
        // Still filtering, show matching options
        const filtered = allParams.filter((param) =>
          param.command.toLowerCase().startsWith(paramValue.toLowerCase())
        );
        if (filtered.length > 0) {
          setSuggestions(filtered);
          setShowSuggestions(true);
          setSelectedIndex(0);
          setStage('parameter');
          setBaseCommand(commandPart);
        } else {
          setShowSuggestions(false);
        }
      }
    }
    // Stage 4: Third level for /persona set|remove (showing persona names)
    else if (parts.length === 3 && commandPart === '/persona') {
      const subCommand = parts[1];
      const personaFilter = parts[2];

      if (subCommand === 'set' || subCommand === 'remove') {
        const personaSuggestions = getSubParameterSuggestions(commandPart, subCommand, configManager);

        if (personaFilter === '') {
          // Show all personas
          setSuggestions(personaSuggestions);
          setShowSuggestions(personaSuggestions.length > 0);
          setSelectedIndex(0);
          setStage('subparameter');
          setBaseCommand(commandPart + ' ' + subCommand);
        } else {
          // Check for exact match
          const exactMatch = personaSuggestions.some(
            (p) => p.command.toLowerCase() === personaFilter.toLowerCase()
          );

          if (exactMatch) {
            setShowSuggestions(false);
            setSuggestions([]);
            setStage('command');
            setBaseCommand('');
          } else {
            // Filter personas
            const filtered = personaSuggestions.filter((p) =>
              p.command.toLowerCase().startsWith(personaFilter.toLowerCase())
            );
            setSuggestions(filtered);
            setShowSuggestions(filtered.length > 0);
            setSelectedIndex(0);
            setStage('subparameter');
            setBaseCommand(commandPart + ' ' + subCommand);
          }
        }
      } else {
        // For 'create', no suggestions - user types the name and prompt
        setShowSuggestions(false);
      }
    } else {
      setShowSuggestions(false);
    }
  }, [input, currentProvider, configManager]);

  const getParameterSuggestions = (
    command: string,
    provider?: Provider,
    _config?: ConfigManager
  ): CommandSuggestion[] => {
    switch (command) {
      case '/provider':
        return ProviderFactory.getProviderNames().map((name) => ({
          command: name,
          description: `Use ${name.charAt(0).toUpperCase() + name.slice(1)}`,
        }));

      case '/model':
        if (provider) {
          return provider.getAvailableModels().map((model) => ({
            command: model,
            description: `Switch to ${model}`,
          }));
        }
        return [];

      case '/apikey':
        return ProviderFactory.getProviderNames()
          .filter((name) => name !== 'ollama') // Ollama doesn't need API key
          .map((name) => ({
            command: name,
            description: `Set ${name.charAt(0).toUpperCase() + name.slice(1)} API key`,
          }));

      case '/persona':
        return PERSONA_SUBCOMMANDS;

      default:
        return [];
    }
  };

  const getSubParameterSuggestions = (
    command: string,
    subCommand: string,
    config?: ConfigManager
  ): CommandSuggestion[] => {
    if (command === '/persona' && config) {
      if (subCommand === 'set') {
        // Show all personas for set
        const activePersona = config.getActivePersonaName();
        return config.getPersonaNames().map((name) => ({
          command: name,
          description: name === activePersona ? `${name} (active)` : `Switch to ${name}`,
        }));
      } else if (subCommand === 'remove') {
        // Show only removable (non-built-in) personas
        const removable = config.getRemovablePersonaNames();
        if (removable.length === 0) {
          return [{ command: '(none)', description: 'No custom personas to remove' }];
        }
        return removable.map((name) => ({
          command: name,
          description: `Remove ${name}`,
        }));
      }
    }
    return [];
  };

  const moveUp = () => {
    setSelectedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
  };

  const moveDown = () => {
    setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
  };

  const selectCurrent = (): string | null => {
    if (suggestions.length > 0 && selectedIndex < suggestions.length) {
      const selected = suggestions[selectedIndex].command;

      // Don't select placeholder items
      if (selected === '(none)') {
        return null;
      }

      if (stage === 'command') {
        // Return command with a space to trigger parameter suggestions
        return selected + ' ';
      } else if (stage === 'parameter') {
        // Check if this command needs a third level (persona set/remove)
        const fullCommand = baseCommand + ' ' + selected;
        if (baseCommand === '/persona' && (selected === 'set' || selected === 'remove')) {
          // Add space to trigger third level
          return fullCommand + ' ';
        }
        // Return full command with parameter
        return fullCommand;
      } else if (stage === 'subparameter') {
        // Return full command with both parameters
        return baseCommand + ' ' + selected;
      }
    }
    return null;
  };

  const cancel = () => {
    setShowSuggestions(false);
    setSuggestions([]);
    setSelectedIndex(0);
    setStage('command');
    setBaseCommand('');
  };

  return {
    suggestions,
    selectedIndex,
    showSuggestions,
    stage,
    moveUp,
    moveDown,
    selectCurrent,
    cancel,
  };
}
