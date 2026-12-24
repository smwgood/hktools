export interface ListDiffOptions {
  ignoreCase: boolean;
  trimWhitespace: boolean;
}

export interface ListDiffResult {
  both: string[];
  onlyA: string[];
  onlyB: string[];
  countA: number;
  countB: number;
}

function normalizeItems(raw: string, opts: ListDiffOptions): { displayMap: Map<string, string>; orderedKeys: string[] } {
  const displayMap = new Map<string, string>();
  const orderedKeys: string[] = [];
  const lines = raw.replace(/\r\n?/g, '\n').split('\n');

  for (const line of lines) {
    const display = opts.trimWhitespace ? line.trim() : line;
    if (opts.trimWhitespace ? display.length === 0 : line.trim().length === 0) continue;
    const key = opts.ignoreCase ? display.toLowerCase() : display;
    if (!displayMap.has(key)) {
      displayMap.set(key, display);
      orderedKeys.push(key);
    }
  }
  return { displayMap, orderedKeys };
}

export function calcListDiff(
  textA: string,
  textB: string,
  opts: ListDiffOptions = { ignoreCase: true, trimWhitespace: true }
): ListDiffResult {
  const a = normalizeItems(textA, opts);
  const b = normalizeItems(textB, opts);

  const both: string[] = [];
  const onlyA: string[] = [];
  const onlyB: string[] = [];

  for (const key of a.orderedKeys) {
    if (b.displayMap.has(key)) {
      both.push(a.displayMap.get(key)!);
    } else {
      onlyA.push(a.displayMap.get(key)!);
    }
  }

  for (const key of b.orderedKeys) {
    if (!a.displayMap.has(key)) {
      onlyB.push(b.displayMap.get(key)!);
    }
  }

  return {
    both,
    onlyA,
    onlyB,
    countA: a.orderedKeys.length,
    countB: b.orderedKeys.length,
  };
}
