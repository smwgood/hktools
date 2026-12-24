export interface CharStats {
  total: number;
  noSpaces: number;
}

export function countChars(text: string): CharStats {
  const total = text.length;
  const noSpaces = text.replace(/\s+/g, '').length;
  return { total, noSpaces };
}

export function fullWidthToHalfWidth(text: string): string {
  if (!text) return '';
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 0x3000) {
      out += ' ';
    } else if (code >= 0xff01 && code <= 0xff5e) {
      out += String.fromCharCode(code - 0xfee0);
    } else {
      out += text[i];
    }
  }
  return out;
}

export function trimAndCollapseBlankLines(text: string): string {
  if (!text) return '';
  const normalized = text.replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n').map((line) => line.trim());
  const result: string[] = [];
  let prevBlank = true;
  for (const line of lines) {
    const isBlank = line.length === 0;
    if (isBlank) {
      if (!prevBlank) result.push('');
      prevBlank = true;
    } else {
      result.push(line);
      prevBlank = false;
    }
  }
  while (result.length > 0 && result[result.length - 1] === '') {
    result.pop();
  }
  return result.join('\n');
}

function isAsciiWordChar(ch: string): boolean {
  return /[A-Za-z0-9.,;:!?'"()\-]/.test(ch);
}

export function mergeLinesToParagraph(text: string): string {
  if (!text) return '';
  const lines = text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return '';

  let merged = lines[0];
  for (let i = 1; i < lines.length; i++) {
    const prevLast = merged[merged.length - 1] ?? '';
    const nextFirst = lines[i][0] ?? '';
    const needsSpace = isAsciiWordChar(prevLast) && isAsciiWordChar(nextFirst);
    merged += (needsSpace ? ' ' : '') + lines[i];
  }
  return merged;
}

export function toUpperCaseText(text: string): string {
  return text.toUpperCase();
}

export function toLowerCaseText(text: string): string {
  return text.toLowerCase();
}

export function toTitleCaseText(text: string): string {
  if (!text) return '';
  return text.replace(/\b([A-Za-z])([A-Za-z']*)/g, (_, first: string, rest: string) => {
    return first.toUpperCase() + rest.toLowerCase();
  });
}

export function toSentenceCaseText(text: string): string {
  if (!text) return '';
  const lower = text.toLowerCase();
  return lower.replace(/(^|[.!?]\s+|\n+\s*)([a-z])/g, (_, prefix: string, ch: string) => {
    return prefix + ch.toUpperCase();
  });
}
