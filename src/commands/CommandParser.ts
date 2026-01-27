export interface Command {
  name: string;
  args: string[];
}

export class CommandParser {
  parse(input: string): Command | null {
    if (!input.startsWith('/')) {
      return null;
    }

    const trimmed = input.slice(1).trim();
    if (trimmed.length === 0) {
      return null;
    }

    const parts = trimmed.split(/\s+/);
    const name = parts[0].toLowerCase();
    const args = parts.slice(1);

    return { name, args };
  }
}
