'use client';

import { type ReactElement, type ReactNode } from 'react';

function renderInline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const regex = /\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) {
      parts.push(text.slice(last, m.index));
    }
    if (typeof m[1] === 'string') {
      parts.push(<strong key={`b${String(key++)}`}>{m[1]}</strong>);
    } else if (typeof m[2] === 'string') {
      parts.push(<em key={`i${String(key++)}`}>{m[2]}</em>);
    } else if (typeof m[3] === 'string') {
      parts.push(
        <code key={`c${String(key++)}`} className="px-1 py-0.5 rounded bg-muted text-xs">
          {m[3]}
        </code>,
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) {
    parts.push(text.slice(last));
  }
  return parts;
}

interface Block {
  kind: 'h1' | 'h2' | 'h3' | 'p' | 'ul' | 'ol' | 'table';
  lines: string[];
}

function classifyLine(line: string): Block['kind'] | null {
  if (line.startsWith('# ')) {
    return 'h1';
  }
  if (line.startsWith('## ')) {
    return 'h2';
  }
  if (line.startsWith('### ')) {
    return 'h3';
  }
  if (/^[-*]\s/.test(line)) {
    return 'ul';
  }
  if (/^\d+\.\s/.test(line)) {
    return 'ol';
  }
  if (line.startsWith('|') && line.endsWith('|')) {
    return 'table';
  }
  if (line.trim().length === 0) {
    return null;
  }
  return 'p';
}

function pushBlock(blocks: Block[], current: Block | null): null {
  if (current) {
    blocks.push(current);
  }
  return null;
}

function appendBlock(raw: string, kind: Block['kind'], current: Block | null, blocks: Block[]): Block | null {
  if (kind === 'h1' || kind === 'h2' || kind === 'h3') {
    pushBlock(blocks, current);
    blocks.push({ kind, lines: [raw] });
    return null;
  }
  if (current && current.kind === kind) {
    current.lines.push(raw);
    return current;
  }
  pushBlock(blocks, current);
  return { kind, lines: [raw] };
}

function groupBlocks(src: string): Block[] {
  const blocks: Block[] = [];
  let current: Block | null = null;
  for (const raw of src.split('\n')) {
    const kind = classifyLine(raw);
    if (kind === null) {
      current = pushBlock(blocks, current);
      continue;
    }
    current = appendBlock(raw, kind, current, blocks);
  }
  pushBlock(blocks, current);
  return blocks;
}

function renderHeading(block: Block, key: string): ReactNode {
  const raw = block.lines[0] ?? '';
  if (block.kind === 'h1') {
    return (
      <h2 key={key} className="text-lg font-bold mt-3 mb-2">
        {renderInline(raw.replace(/^#\s+/, ''))}
      </h2>
    );
  }
  if (block.kind === 'h2') {
    return (
      <h3 key={key} className="text-base font-semibold mt-3 mb-1.5">
        {renderInline(raw.replace(/^##\s+/, ''))}
      </h3>
    );
  }
  return (
    <h4 key={key} className="text-sm font-semibold mt-2 mb-1">
      {renderInline(raw.replace(/^###\s+/, ''))}
    </h4>
  );
}

function renderList(block: Block, key: string): ReactNode {
  const stripped = block.lines.map((l) => l.replace(/^[-*]\s+|^\d+\.\s+/, ''));
  if (block.kind === 'ul') {
    return (
      <ul key={key} className="list-disc list-outside ml-5 my-2 space-y-1">
        {stripped.map((l, i) => (
          <li key={`${key}-${String(i)}`}>{renderInline(l)}</li>
        ))}
      </ul>
    );
  }
  return (
    <ol key={key} className="list-decimal list-outside ml-5 my-2 space-y-1">
      {stripped.map((l, i) => (
        <li key={`${key}-${String(i)}`}>{renderInline(l)}</li>
      ))}
    </ol>
  );
}

function parseTableCells(lines: string[]): string[][] {
  const rows = lines.filter((l) => !/^\|\s*[-:]+\s*\|/.test(l));
  return rows.map((r) =>
    r
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim()),
  );
}

function renderTable(block: Block, key: string): ReactNode {
  const cells = parseTableCells(block.lines);
  if (cells.length === 0) {
    return null;
  }
  const [head, ...body] = cells;
  return (
    <table key={key} className="text-sm my-2 border-collapse w-full">
      {head && (
        <thead>
          <tr className="border-b">
            {head.map((c, i) => (
              <th key={`${key}-h${String(i)}`} className="text-left py-1 pr-2 font-semibold">
                {renderInline(c)}
              </th>
            ))}
          </tr>
        </thead>
      )}
      <tbody>
        {body.map((row, i) => (
          <tr key={`${key}-r${String(i)}`} className="border-b last:border-0">
            {row.map((c, j) => (
              <td key={`${key}-r${String(i)}c${String(j)}`} className="py-1 pr-2">
                {renderInline(c)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function renderBlock(block: Block, idx: number): ReactNode {
  const key = `b${String(idx)}`;
  if (block.kind === 'h1' || block.kind === 'h2' || block.kind === 'h3') {
    return renderHeading(block, key);
  }
  if (block.kind === 'ul' || block.kind === 'ol') {
    return renderList(block, key);
  }
  if (block.kind === 'table') {
    return renderTable(block, key);
  }
  return (
    <p key={key} className="my-1.5 leading-relaxed">
      {renderInline(block.lines.join(' '))}
    </p>
  );
}

export function MarkdownRender({ source }: { source: string }): ReactElement {
  const blocks = groupBlocks(source);
  return <div className="text-sm">{blocks.map((b, i) => renderBlock(b, i))}</div>;
}
