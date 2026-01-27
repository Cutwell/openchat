# Contributing to OpenChat CLI

## Development Setup

```bash
git clone https://github.com/zachary/openchat.git
cd openchat
npm install
```

## Scripts

```bash
# Development mode with auto-reload
npm run dev

# Build
npm run build

# Type check
npm run typecheck

# Watch mode
npm run watch
```

## Publishing to npm

1. Bump version in `package.json`.

2. Publish to NPM.

```bash
npm login
npm publish
```

## Architecture

- **Ink** (React for CLI) with hooks for UI
- **Multi-level autocomplete** with stage tracking (command → parameter → subparameter)
- **Persona system** with system prompt injection
- **Catppuccin Mocha** color palette via chalk
- **Static rendering** for completed messages to prevent terminal flickering
- **Custom markdown renderer** with syntax-highlighted code blocks
