#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'fs';
import { execSync } from 'child_process';

let result;
try {
  result = execSync('npx eslint src/ -f json 2>/dev/null', { maxBuffer: 10 * 1024 * 1024 }).toString();
} catch (e) {
  result = e.stdout.toString();
}
const data = JSON.parse(result);
let totalFixed = 0;

for (const file of data) {
  if (file.errorCount === 0) continue;

  let content = readFileSync(file.filePath, 'utf8');
  let lines = content.split('\n');
  let changed = false;
  const removedLines = new Set();

  const byRule = {};
  for (const msg of file.messages) {
    if (!byRule[msg.ruleId]) byRule[msg.ruleId] = [];
    byRule[msg.ruleId].push(msg);
  }

  // Fix restrict-template-expressions - wrap ${number} with ${String(number)}
  if (byRule['@typescript-eslint/restrict-template-expressions']) {
    for (const msg of byRule['@typescript-eslint/restrict-template-expressions']) {
      const lineIdx = msg.line - 1;
      const line = lines[lineIdx];
      if (!line) continue;
      // Find the exact column position template expression
      const col = msg.column - 1;
      // Replace ${expr} around that column with ${String(expr)}
      const before = line.substring(0, Math.max(0, col - 20));
      const around = line.substring(Math.max(0, col - 20));
      const fixed = around.replace(/\$\{([^}]+)\}/, (match, expr) => {
        if (expr.trim().startsWith('String(')) return match;
        return '${String(' + expr + ')}';
      });
      if (fixed !== around) {
        lines[lineIdx] = before + fixed;
        changed = true;
        totalFixed++;
      }
    }
  }

  // Fix no-deprecated (FormEvent → SyntheticEvent)
  if (byRule['@typescript-eslint/no-deprecated']) {
    for (const msg of byRule['@typescript-eslint/no-deprecated']) {
      if (msg.message.includes('FormEvent')) {
        const lineIdx = msg.line - 1;
        lines[lineIdx] = lines[lineIdx].replace(/\bFormEvent\b/g, 'SyntheticEvent');
        changed = true;
        totalFixed++;
      }
    }
  }

  // Fix eqeqeq
  if (byRule['eqeqeq']) {
    for (const msg of byRule['eqeqeq']) {
      const lineIdx = msg.line - 1;
      lines[lineIdx] = lines[lineIdx].replace(/([^!=])={2}([^=])/g, '$1===$2').replace(/!=([^=])/g, '!==$1');
      changed = true;
      totalFixed++;
    }
  }

  // Fix no-unnecessary-condition: remove ?? fallback where left side can't be null
  // Pattern: value !== null or value ?? default where value is always defined
  if (byRule['@typescript-eslint/no-unnecessary-condition']) {
    for (const msg of byRule['@typescript-eslint/no-unnecessary-condition']) {
      const lineIdx = msg.line - 1;
      const line = lines[lineIdx];
      if (!line) continue;

      if (msg.message.includes('types have no overlap')) {
        // if (v !== null) { ... } — the check is unnecessary
        // Replace: if (v !== null) {setForm(...)} with setForm(...)
        const ifMatch = line.match(/if\s*\([^)]+!==?\s*null\)\s*\{([^}]+)\}/);
        if (ifMatch) {
          lines[lineIdx] = line.replace(/if\s*\([^)]+!==?\s*null\)\s*\{([^}]+)\}/, '$1');
          changed = true;
          totalFixed++;
        }
      } else if (msg.message.includes('left-hand side of `??`')) {
        // value ?? default where value can't be null — remove the ?? default
        const qqMatch = line.match(/(\S+)\s*\?\?\s*(['"][^'"]*['"]|[^\s,;)]+)/);
        if (qqMatch) {
          lines[lineIdx] = line.replace(/(\S+)\s*\?\?\s*(['"][^'"]*['"]|[^\s,;)]+)/, '$1');
          changed = true;
          totalFixed++;
        }
      }
    }
  }

  // Fix unused imports
  if (byRule['@typescript-eslint/no-unused-vars']) {
    for (const msg of byRule['@typescript-eslint/no-unused-vars']) {
      const match = msg.message.match(/^'(\w+)' is defined but never used/);
      if (!match) continue;
      const name = match[1];
      const lineIdx = msg.line - 1;
      const line = lines[lineIdx];
      if (!line || !line.includes('import')) continue;

      // Handle multi-line imports: check if this is a continuation
      // Single-line: import { A, B, C } from '...'
      const importMatch = line.match(/^(import\s+(?:type\s+)?\{)([^}]+)(\}\s+from\s+.+)$/);
      if (importMatch) {
        const specs = importMatch[2]
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const filtered = specs.filter((s) => {
          const cleanName = s
            .replace(/^type\s+/, '')
            .replace(/\s+as\s+\w+$/, '')
            .trim();
          return cleanName !== name;
        });
        if (filtered.length === 0) {
          removedLines.add(lineIdx);
        } else if (filtered.length < specs.length) {
          lines[lineIdx] = importMatch[1] + ' ' + filtered.join(', ') + ' ' + importMatch[3];
        }
        changed = true;
        totalFixed++;
        continue;
      }

      // Default import: import Name from '...'
      const defaultMatch = line.match(/^import\s+(\w+)\s+from/);
      if (defaultMatch && defaultMatch[1] === name) {
        removedLines.add(lineIdx);
        changed = true;
        totalFixed++;
        continue;
      }
    }

    // Handle assigned but never used
    for (const msg of byRule['@typescript-eslint/no-unused-vars']) {
      const assignMatch = msg.message.match(/^'(\w+)' is assigned a value but never used/);
      if (!assignMatch) continue;
      const name = assignMatch[1];
      if (name.startsWith('_')) continue;
      const lineIdx = msg.line - 1;
      const line = lines[lineIdx];
      if (!line) continue;
      const re = new RegExp(`\\b${name}\\b`);
      if (line.includes('import')) continue; // skip imports
      lines[lineIdx] = line.replace(re, `_${name}`);
      changed = true;
      totalFixed++;
    }
  }

  // Fix duplicate imports
  if (byRule['no-duplicate-imports']) {
    const importsBySource = {};
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^import\s+\{([^}]+)\}\s+from\s+(['"][^'"]+['"])/);
      if (m) {
        const source = m[2];
        if (!importsBySource[source]) importsBySource[source] = [];
        importsBySource[source].push({ lineIdx: i, specs: m[1].trim() });
      }
    }
    for (const [source, imports] of Object.entries(importsBySource)) {
      if (imports.length <= 1) continue;
      const allSpecs = imports.map((imp) => imp.specs).join(', ');
      const unique = [
        ...new Set(
          allSpecs
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        ),
      ];
      lines[imports[0].lineIdx] = `import { ${unique.join(', ')} } from ${source};`;
      for (let i = 1; i < imports.length; i++) {
        removedLines.add(imports[i].lineIdx);
      }
      changed = true;
      totalFixed += imports.length - 1;
    }
  }

  // Fix no-require-imports
  if (byRule['@typescript-eslint/no-require-imports']) {
    for (const msg of byRule['@typescript-eslint/no-require-imports']) {
      const lineIdx = msg.line - 1;
      const line = lines[lineIdx];
      if (!line) continue;
      // const x = require('y') → import x from 'y'
      const reqMatch = line.match(/const\s+(\w+)\s*=\s*require\(['"]([^'"]+)['"]\)/);
      if (reqMatch) {
        lines[lineIdx] = `import ${reqMatch[1]} from '${reqMatch[2]}';`;
        changed = true;
        totalFixed++;
      }
    }
  }

  if (changed) {
    const newContent = lines.filter((_, i) => !removedLines.has(i)).join('\n');
    writeFileSync(file.filePath, newContent);
  }
}

console.log(`Fixed ${totalFixed} issues`);
