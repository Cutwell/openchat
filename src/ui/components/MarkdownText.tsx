import React, { useMemo } from 'react';
import { Box, Text } from 'ink';
import chalk from 'chalk';
import { highlight } from 'cli-highlight';
import { catppuccin } from '../theme.js';

interface MarkdownTextProps {
  children: string;
}

// Chalk styles for inline elements
const styles = {
  bold: chalk.hex(catppuccin.peach).bold,
  italic: chalk.hex(catppuccin.pink).italic,
  code: chalk.hex(catppuccin.peach).bgHex(catppuccin.surface0),
  link: chalk.hex(catppuccin.sapphire).underline,
  heading: chalk.hex(catppuccin.mauve).bold,
  listBullet: chalk.hex(catppuccin.lavender),
  blockquote: chalk.hex(catppuccin.overlay1).italic,
  hr: chalk.hex(catppuccin.surface2),
};

// Render inline tokens to styled string
function renderInline(text: string): string {
  // Process inline markdown patterns
  let result = text;

  // Bold **text** or __text__
  result = result.replace(/\*\*(.+?)\*\*/g, (_, p1) => styles.bold(p1));
  result = result.replace(/__(.+?)__/g, (_, p1) => styles.bold(p1));

  // Italic *text* or _text_ (but not inside words)
  result = result.replace(/(?<![*_])\*([^*]+?)\*(?![*_])/g, (_, p1) => styles.italic(p1));
  result = result.replace(/(?<![*_])_([^_]+?)_(?![*_])/g, (_, p1) => styles.italic(p1));

  // Inline code `code`
  result = result.replace(/`([^`]+?)`/g, (_, p1) => styles.code(` ${p1} `));

  // Links [text](url)
  result = result.replace(/\[([^\]]+?)\]\(([^)]+?)\)/g, (_, text, url) =>
    styles.link(text) + chalk.hex(catppuccin.overlay0)(` (${url})`)
  );

  return result;
}

interface ParsedBlock {
  type: 'paragraph' | 'code' | 'heading' | 'list' | 'blockquote' | 'hr';
  content: string;
  language?: string;
  level?: number;
  items?: string[];
  ordered?: boolean;
}

// Parse markdown into blocks
function parseMarkdown(text: string): ParsedBlock[] {
  const blocks: ParsedBlock[] = [];
  const lines = text.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Code block ```
    if (line.startsWith('```')) {
      const language = line.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      blocks.push({
        type: 'code',
        content: codeLines.join('\n'),
        language: language || undefined,
      });
      i++;
      continue;
    }

    // Heading #
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        content: headingMatch[2],
        level: headingMatch[1].length,
      });
      i++;
      continue;
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(line.trim())) {
      blocks.push({ type: 'hr', content: '' });
      i++;
      continue;
    }

    // Blockquote >
    if (line.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i].startsWith('>') || (lines[i].trim() && quoteLines.length > 0 && !lines[i].startsWith('#')))) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({
        type: 'blockquote',
        content: quoteLines.join('\n'),
      });
      continue;
    }

    // Unordered list - or *
    if (/^[\s]*[-*+]\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[\s]*[-*+]\s/.test(lines[i])) {
        items.push(lines[i].replace(/^[\s]*[-*+]\s/, ''));
        i++;
      }
      blocks.push({
        type: 'list',
        content: '',
        items,
        ordered: false,
      });
      continue;
    }

    // Ordered list 1.
    if (/^[\s]*\d+\.\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[\s]*\d+\.\s/.test(lines[i])) {
        items.push(lines[i].replace(/^[\s]*\d+\.\s/, ''));
        i++;
      }
      blocks.push({
        type: 'list',
        content: '',
        items,
        ordered: true,
      });
      continue;
    }

    // Empty line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Paragraph - collect consecutive non-empty lines
    const paraLines: string[] = [];
    while (i < lines.length && lines[i].trim() &&
           !lines[i].startsWith('```') &&
           !lines[i].startsWith('#') &&
           !lines[i].startsWith('>') &&
           !/^[-*_]{3,}$/.test(lines[i].trim()) &&
           !/^[\s]*[-*+]\s/.test(lines[i]) &&
           !/^[\s]*\d+\.\s/.test(lines[i])) {
      paraLines.push(lines[i]);
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({
        type: 'paragraph',
        content: paraLines.join(' '),
      });
    }
  }

  return blocks;
}

// Code block component with border - full terminal width
function CodeBlock({ content, language }: { content: string; language?: string }) {
  // Get terminal width, default to 80 if unavailable
  // Account for: ChatHistory paddingX (2), Message paddingLeft (2), plus margin (2)
  const terminalWidth = process.stdout.columns || 80;
  const totalWidth = terminalWidth - 8;

  // Apply syntax highlighting
  let highlighted = content;
  if (language && content.trim()) {
    try {
      highlighted = highlight(content, { language, ignoreIllegals: true });
    } catch {
      highlighted = content;
    }
  }

  const highlightedLines = highlighted.split('\n');

  const borderColor = catppuccin.surface2;
  const langColor = catppuccin.overlay0;

  const topBorder = chalk.hex(borderColor)('╭' + '─'.repeat(totalWidth - 2) + '╮');
  const bottomBorder = chalk.hex(borderColor)('╰' + '─'.repeat(totalWidth - 2) + '╯');

  return (
    <Box flexDirection="column" marginY={1}>
      {language && <Text color={langColor}>{language}</Text>}
      <Text>{topBorder}</Text>
      {highlightedLines.map((line, idx) => (
        <Text key={idx}>
          {chalk.hex(borderColor)('│ ')}{line}
        </Text>
      ))}
      <Text>{bottomBorder}</Text>
    </Box>
  );
}

export default function MarkdownText({ children }: MarkdownTextProps) {
  // Parse markdown into blocks - memoized to prevent unnecessary re-parsing
  const blocks = useMemo(() => parseMarkdown(children), [children]);

  return (
    <Box flexDirection="column">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'code':
            return <CodeBlock key={idx} content={block.content} language={block.language} />;

          case 'heading':
            const headingPrefix = '#'.repeat(block.level || 1) + ' ';
            return (
              <Box key={idx} marginY={1}>
                <Text>{styles.heading(headingPrefix + block.content)}</Text>
              </Box>
            );

          case 'list':
            return (
              <Box key={idx} flexDirection="column" marginY={1}>
                {block.items?.map((item, itemIdx) => (
                  <Text key={itemIdx}>
                    {block.ordered
                      ? styles.listBullet(`${itemIdx + 1}. `)
                      : styles.listBullet('  • ')}
                    {renderInline(item)}
                  </Text>
                ))}
              </Box>
            );

          case 'blockquote':
            return (
              <Box key={idx} marginY={1} paddingLeft={1}>
                <Text>{styles.listBullet('│ ')}</Text>
                <Text>{styles.blockquote(renderInline(block.content))}</Text>
              </Box>
            );

          case 'hr':
            return (
              <Box key={idx} marginY={1}>
                <Text>{styles.hr('─'.repeat(40))}</Text>
              </Box>
            );

          case 'paragraph':
          default:
            return (
              <Text key={idx}>{renderInline(block.content)}</Text>
            );
        }
      })}
    </Box>
  );
}
