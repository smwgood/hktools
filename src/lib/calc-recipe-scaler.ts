export interface ScaleRecipeResult {
  valid: boolean;
  factor: number;
  outputText: string;
}

function formatScaledNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return String(rounded);
  // 移除尾端多餘嘅 0
  return rounded.toFixed(2).replace(/\.?0+$/, '');
}

function scaleSingleLine(line: string, factor: number): string {
  // 匹配：1) 簡單分數 (如 1/2、3/4) 或 2) 小數 / 整數
  // 避免錯誤縮放 URL 或純括號內不相關文字，一般食譜行數值皆可正常縮放
  return line.replace(/(\d+)\s*\/\s*(\d+)|\d+(?:\.\d+)?/g, (match, num, den) => {
    if (num !== undefined && den !== undefined) {
      const n = Number(num);
      const d = Number(den);
      if (d === 0) return match;
      return formatScaledNumber((n / d) * factor);
    }
    const val = Number(match);
    if (!Number.isFinite(val)) return match;
    return formatScaledNumber(val * factor);
  });
}

export function scaleRecipe(
  ingredientsText: string,
  originalServings: number,
  targetServings: number
): ScaleRecipeResult {
  if (
    !Number.isFinite(originalServings) ||
    !Number.isFinite(targetServings) ||
    originalServings <= 0 ||
    targetServings <= 0
  ) {
    return {
      valid: false,
      factor: 0,
      outputText: ingredientsText || '',
    };
  }

  const factor = targetServings / originalServings;
  const lines = (ingredientsText || '').split(/\r?\n/);
  const scaledLines = lines.map((line) => (line.trim() === '' ? line : scaleSingleLine(line, factor)));

  return {
    valid: true,
    factor: Math.round(factor * 1000) / 1000,
    outputText: scaledLines.join('\n'),
  };
}
