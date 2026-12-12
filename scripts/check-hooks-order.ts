import fs from 'node:fs';
import path from 'node:path';

interface HookViolation {
  file: string;
  componentName: string;
  hookName: string;
  hookLine: number;
  earlyReturnLine: number;
}

/**
 * Strip comments and string/template contents while preserving exact line breaks
 * and character count so line numbers remain 100% accurate.
 */
function stripCommentsAndStrings(src: string): string {
  const out: string[] = [];
  let i = 0;
  const n = src.length;

  while (i < n) {
    const ch = src[i];
    const next = i + 1 < n ? src[i + 1] : '';

    // Line comment
    if (ch === '/' && next === '/') {
      while (i < n && src[i] !== '\n') {
        out.push(' ');
        i++;
      }
      continue;
    }

    // Block comment
    if (ch === '/' && next === '*') {
      out.push(' ', ' ');
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) {
        out.push(src[i] === '\n' ? '\n' : ' ');
        i++;
      }
      if (i < n) {
        out.push(' ', ' ');
        i += 2;
      }
      continue;
    }

    // Single / double quoted strings
    if (ch === "'" || ch === '"') {
      const quote = ch;
      out.push(' ');
      i++;
      while (i < n && src[i] !== quote) {
        if (src[i] === '\\' && i + 1 < n) {
          out.push(src[i] === '\n' ? '\n' : ' ');
          out.push(src[i + 1] === '\n' ? '\n' : ' ');
          i += 2;
          continue;
        }
        out.push(src[i] === '\n' ? '\n' : ' ');
        i++;
      }
      if (i < n) {
        out.push(' ');
        i++;
      }
      continue;
    }

    // Template literals (replace static chunks, keep ${...} expressions)
    if (ch === '`') {
      out.push(' ');
      i++;
      let exprDepth = 0;
      while (i < n) {
        if (src[i] === '\\' && i + 1 < n) {
          out.push(src[i] === '\n' ? '\n' : ' ');
          out.push(src[i + 1] === '\n' ? '\n' : ' ');
          i += 2;
          continue;
        }
        if (exprDepth === 0 && src[i] === '`') {
          out.push(' ');
          i++;
          break;
        }
        if (exprDepth === 0 && src[i] === '$' && src[i + 1] === '{') {
          out.push(' ', ' ');
          i += 2;
          exprDepth = 1;
          continue;
        }
        if (exprDepth > 0) {
          if (src[i] === '{') exprDepth++;
          else if (src[i] === '}') exprDepth--;
          out.push(src[i] === '\n' ? '\n' : exprDepth === 0 ? ' ' : src[i]);
          i++;
          continue;
        }
        out.push(src[i] === '\n' ? '\n' : ' ');
        i++;
      }
      continue;
    }

    out.push(ch);
    i++;
  }

  return out.join('');
}

function lineNumberAt(src: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < src.length; i++) {
    if (src[i] === '\n') line++;
  }
  return line;
}

function findMatchingBrace(src: string, openBraceIdx: number): number {
  let depth = 0;
  for (let i = openBraceIdx; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/**
 * Find exported React components in a page file and return their body spans.
 */
function findExportedComponents(cleanSrc: string): Array<{
  name: string;
  bodyStart: number;
  bodyEnd: number;
}> {
  const results: Array<{ name: string; bodyStart: number; bodyEnd: number }> = [];

  // 1) export const Name... = (...) => {
  const constRe = /\bexport\s+const\s+([A-Z]\w*)\b/g;
  let m: RegExpExecArray | null;
  while ((m = constRe.exec(cleanSrc)) !== null) {
    const name = m[1];
    // Find the arrow '=>' at paren/angle/brace depth 0 after the '='
    let i = m.index + m[0].length;
    let foundEq = false;
    let parenDepth = 0;
    let braceDepth = 0;
    let bodyStart = -1;

    while (i < cleanSrc.length) {
      const ch = cleanSrc[i];
      if (!foundEq) {
        if (ch === '=' && cleanSrc[i + 1] !== '>') {
          foundEq = true;
          i++;
          continue;
        }
        if (ch === ';') break;
        i++;
        continue;
      }
      if (ch === '(') parenDepth++;
      else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
      else if (ch === '{' && parenDepth === 0 && braceDepth === 0) {
        // Object literal or function block without arrow
        braceDepth++;
      } else if (ch === '}' && parenDepth === 0) {
        braceDepth = Math.max(0, braceDepth - 1);
      } else if (ch === '=' && cleanSrc[i + 1] === '>' && parenDepth === 0 && braceDepth === 0) {
        let j = i + 2;
        while (j < cleanSrc.length && /\s/.test(cleanSrc[j])) j++;
        if (cleanSrc[j] === '{') {
          bodyStart = j;
        }
        break;
      } else if (ch === ';' && parenDepth === 0 && braceDepth === 0) {
        break;
      }
      i++;
    }

    if (bodyStart !== -1) {
      const bodyEnd = findMatchingBrace(cleanSrc, bodyStart);
      if (bodyEnd !== -1) {
        results.push({ name, bodyStart, bodyEnd });
      }
    }
  }

  // 2) export function Name(...) {
  const fnRe = /\bexport\s+(?:default\s+)?function\s+([A-Z]\w*)\s*\(/g;
  while ((m = fnRe.exec(cleanSrc)) !== null) {
    const name = m[1];
    let i = m.index + m[0].length - 1;
    let parenDepth = 0;
    while (i < cleanSrc.length) {
      if (cleanSrc[i] === '(') parenDepth++;
      else if (cleanSrc[i] === ')') {
        parenDepth--;
        if (parenDepth === 0) {
          i++;
          break;
        }
      }
      i++;
    }
    // Skip optional return type until '{'
    let angleDepth = 0;
    let bodyStart = -1;
    while (i < cleanSrc.length) {
      if (cleanSrc[i] === '<') angleDepth++;
      else if (cleanSrc[i] === '>') angleDepth = Math.max(0, angleDepth - 1);
      else if (cleanSrc[i] === '{' && angleDepth === 0) {
        bodyStart = i;
        break;
      } else if (cleanSrc[i] === ';' && angleDepth === 0) {
        break;
      }
      i++;
    }
    if (bodyStart !== -1) {
      const bodyEnd = findMatchingBrace(cleanSrc, bodyStart);
      if (bodyEnd !== -1) {
        results.push({ name, bodyStart, bodyEnd });
      }
    }
  }

  return results;
}

/**
 * Walk a component's top-level statements:
 * - Detect top-level conditional early returns (e.g. `if (...) { return ...; }` or `if (...) return ...;`).
 * - Ignore returns inside nested arrow/function bodies (event handlers, useMemo, useEffect, helpers).
 * - Detect any hook call (`use[A-Z]\w*(`) at component top-level AFTER an early return.
 */
function inspectComponentBody(
  fileRel: string,
  componentName: string,
  cleanSrc: string,
  bodyStart: number,
  bodyEnd: number,
  violations: HookViolation[]
): void {
  const body = cleanSrc.slice(bodyStart + 1, bodyEnd);
  let i = 0;
  let firstEarlyReturnLine: number | null = null;

  const isIdentChar = (c: string | undefined) => Boolean(c && /[A-Za-z0-9_$]/.test(c));

  const readWordAt = (idx: number): string | null => {
    if (idx > 0 && isIdentChar(body[idx - 1])) return null;
    let j = idx;
    while (j < body.length && isIdentChar(body[j])) j++;
    return j > idx ? body.slice(idx, j) : null;
  };

  let braceDepth = 0;
  let parenDepth = 0;
  // Stack of nested function scopes (arrow functions, function expressions/declarations)
  // so we do not confuse a `return` inside a callback with an early return of the component.
  const nestedFuncBraceDepths: number[] = [];
  const conditionalBraceDepths: number[] = [];

  while (i < body.length) {
    const ch = body[i];

    // Detect arrow function `=>` opening a nested function block `{`
    if (ch === '=' && body[i + 1] === '>') {
      let j = i + 2;
      while (j < body.length && /\s/.test(body[j])) j++;
      if (body[j] === '{') {
        braceDepth++;
        nestedFuncBraceDepths.push(braceDepth);
        i = j + 1;
        continue;
      }
      i += 2;
      continue;
    }

    // Detect `function` keyword opening a nested function
    if (ch === 'f' && readWordAt(i) === 'function') {
      let j = i + 8;
      // Skip until opening `{` of function body
      let pDepth = 0;
      while (j < body.length) {
        if (body[j] === '(') pDepth++;
        else if (body[j] === ')') pDepth = Math.max(0, pDepth - 1);
        else if (body[j] === '{' && pDepth === 0) {
          braceDepth++;
          nestedFuncBraceDepths.push(braceDepth);
          i = j + 1;
          break;
        }
        j++;
      }
      if (j >= body.length) break;
      continue;
    }

    // Track `if (...)` at component top level (outside nested functions)
    if (nestedFuncBraceDepths.length === 0 && braceDepth === 0 && parenDepth === 0 && ch === 'i' && readWordAt(i) === 'if') {
      let j = i + 2;
      while (j < body.length && /\s/.test(body[j])) j++;
      if (body[j] === '(') {
        let pDepth = 0;
        while (j < body.length) {
          if (body[j] === '(') pDepth++;
          else if (body[j] === ')') {
            pDepth--;
            if (pDepth === 0) {
              j++;
              break;
            }
          }
          j++;
        }
        while (j < body.length && /\s/.test(body[j])) j++;
        if (body[j] === '{') {
          braceDepth++;
          conditionalBraceDepths.push(braceDepth);
          i = j + 1;
          continue;
        }
        // Single-statement `if (...) return ...;`
        if (readWordAt(j) === 'return' && firstEarlyReturnLine === null) {
          firstEarlyReturnLine = lineNumberAt(cleanSrc, bodyStart + 1 + i);
        }
        i = j;
        continue;
      }
    }

    if (ch === '(') {
      parenDepth++;
      i++;
      continue;
    }
    if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      i++;
      continue;
    }
    if (ch === '{') {
      braceDepth++;
      i++;
      continue;
    }
    if (ch === '}') {
      if (
        nestedFuncBraceDepths.length > 0 &&
        nestedFuncBraceDepths[nestedFuncBraceDepths.length - 1] === braceDepth
      ) {
        nestedFuncBraceDepths.pop();
      }
      if (
        conditionalBraceDepths.length > 0 &&
        conditionalBraceDepths[conditionalBraceDepths.length - 1] === braceDepth
      ) {
        conditionalBraceDepths.pop();
      }
      braceDepth = Math.max(0, braceDepth - 1);
      i++;
      continue;
    }

    // Inside a top-level conditional block (not in a nested function), check for `return`
    if (
      nestedFuncBraceDepths.length === 0 &&
      conditionalBraceDepths.length > 0 &&
      ch === 'r' &&
      readWordAt(i) === 'return'
    ) {
      if (firstEarlyReturnLine === null) {
        firstEarlyReturnLine = lineNumberAt(cleanSrc, bodyStart + 1 + i);
      }
      i += 6;
      continue;
    }

    // Outside nested functions, check for React hook calls (`use[A-Z]\w*(`)
    if (nestedFuncBraceDepths.length === 0 && (ch === 'u' || ch === 'R')) {
      const word = readWordAt(i);
      let hookName: string | null = null;
      let afterIdx = i;

      if (word && /^use[A-Z]\w*$/.test(word)) {
        // Ensure not a property access like `foo.useEffect(` unless `React.useEffect(`
        let k = i - 1;
        while (k >= 0 && /\s/.test(body[k])) k--;
        if (k < 0 || body[k] !== '.') {
          hookName = word;
          afterIdx = i + word.length;
        }
      } else if (word === 'React' && body[i + 5] === '.') {
        const sub = readWordAt(i + 6);
        if (sub && /^use[A-Z]\w*$/.test(sub)) {
          hookName = `React.${sub}`;
          afterIdx = i + 6 + sub.length;
        }
      }

      if (hookName) {
        // Skip optional generic `<...>` then look for `(`
        let j = afterIdx;
        while (j < body.length && /\s/.test(body[j])) j++;
        if (body[j] === '<') {
          let aDepth = 0;
          while (j < body.length) {
            if (body[j] === '<') aDepth++;
            else if (body[j] === '>') {
              aDepth--;
              if (aDepth === 0) {
                j++;
                break;
              }
            }
            j++;
          }
          while (j < body.length && /\s/.test(body[j])) j++;
        }

        if (body[j] === '(') {
          if (firstEarlyReturnLine !== null || conditionalBraceDepths.length > 0) {
            const hookLine = lineNumberAt(cleanSrc, bodyStart + 1 + i);
            violations.push({
              file: fileRel,
              componentName,
              hookName,
              hookLine,
              earlyReturnLine: firstEarlyReturnLine ?? hookLine,
            });
          }
        }
        i = afterIdx;
        continue;
      }
    }

    i++;
  }
}

function main(): void {
  const rootDir = process.cwd();
  const pagesDir = path.join(rootDir, 'src', 'pages');
  const files = fs
    .readdirSync(pagesDir)
    .filter((f) => f.endsWith('.tsx'))
    .sort()
    .map((f) => path.join(pagesDir, f));

  const violations: HookViolation[] = [];
  let componentCount = 0;

  for (const file of files) {
    const raw = fs.readFileSync(file, 'utf8');
    const clean = stripCommentsAndStrings(raw);
    const fileRel = path.relative(rootDir, file);
    const components = findExportedComponents(clean);
    componentCount += components.length;
    for (const comp of components) {
      inspectComponentBody(fileRel, comp.name, clean, comp.bodyStart, comp.bodyEnd, violations);
    }
  }

  if (violations.length > 0) {
    console.error('❌ Phát hiện lỗi thứ tự React Hooks (nguy cơ React error #310):');
    for (const v of violations) {
      console.error(
        `  - ${v.file}:${v.hookLine} — ${v.componentName} gọi ${v.hookName}() sau câu lệnh return sớm ở dòng ${v.earlyReturnLine}`
      );
    }
    process.exit(1);
  }

  console.log(
    `✓ Hooks order check passed (${files.length} page files, ${componentCount} exported components inspected).`
  );
}

main();
