// Catppuccin Mocha Color Palette
// https://github.com/catppuccin/palette
export const catppuccin = {
  // Accent colors
  rosewater: '#f5e0dc',
  flamingo: '#f2cdcd',
  pink: '#f5c2e7',
  mauve: '#cba6f7',
  red: '#f38ba8',
  maroon: '#eba0ac',
  peach: '#fab387',
  yellow: '#f9e2af',
  green: '#a6e3a1',
  teal: '#94e2d5',
  sky: '#89dceb',
  sapphire: '#74c7ec',
  blue: '#89b4fa',
  lavender: '#b4befe',
  // Base colors
  text: '#cdd6f4',
  subtext1: '#bac2de',
  subtext0: '#a6adc8',
  overlay2: '#9399b2',
  overlay1: '#7f849c',
  overlay0: '#6c7086',
  surface2: '#585b70',
  surface1: '#45475a',
  surface0: '#313244',
  base: '#1e1e2e',
  mantle: '#181825',
  crust: '#11111b',
} as const;

export const theme = {
  primary: catppuccin.mauve,
  secondary: catppuccin.lavender,
  accent: catppuccin.sapphire,
  success: catppuccin.green,
  warning: catppuccin.yellow,
  error: catppuccin.red,
  muted: catppuccin.overlay1,
  text: catppuccin.text,
  subtext: catppuccin.subtext0,
  surface: catppuccin.surface0,
  base: catppuccin.base,
  // Additional semantic colors
  user: catppuccin.sky,
  assistant: catppuccin.mauve,
  system: catppuccin.yellow,
  highlight: catppuccin.peach,
  border: catppuccin.surface2,
} as const;

export const logo = `
 _______  _______  _______  __    _    _______  __   __  _______  _______ 
|       ||       ||       ||  |  | |  |       ||  | |  ||   _   ||       |
|   _   ||    _  ||    ___||   |_| |  |       ||  |_|  ||  |_|  ||_     _|
|  | |  ||   |_| ||   |___ |       |  |       ||       ||       |  |   |  
|  |_|  ||    ___||    ___||  _    |  |      _||       ||       |  |   |  
|       ||   |    |   |___ | | |   |  |     |_ |   _   ||   _   |  |   |  
|_______||___|    |_______||_|  |__|  |_______||__| |__||__| |__|  |___|
`;

export const welcomeText = `Welcome to OpenChat - Your Multi-Provider AI Chat CLI

Chat with multiple AI providers from one beautiful terminal interface.
Supports: OpenAI, Anthropic (Claude), Google (Gemini), and Ollama`;
