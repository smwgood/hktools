export type CurrencyCode =
  | 'HKD'
  | 'CNY'
  | 'MOP'
  | 'JPY'
  | 'TWD'
  | 'THB'
  | 'KRW'
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'AUD'
  | 'SGD';

export interface CurrencyMeta {
  code: CurrencyCode;
  name: string;
  flag: string;
  defaultRateToHkd: number; // 1單位外幣兌幾多HKD
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'HKD', name: '港元', flag: '🇭🇰', defaultRateToHkd: 1 },
  { code: 'CNY', name: '人民幣', flag: '🇨🇳', defaultRateToHkd: 1.08 },
  { code: 'MOP', name: '澳門幣', flag: '🇲🇴', defaultRateToHkd: 0.97 },
  { code: 'JPY', name: '日圓', flag: '🇯🇵', defaultRateToHkd: 0.052 },
  { code: 'TWD', name: '新台幣', flag: '🇹🇼', defaultRateToHkd: 0.24 },
  { code: 'THB', name: '泰銖', flag: '🇹🇭', defaultRateToHkd: 0.22 },
  { code: 'KRW', name: '韓圜', flag: '🇰🇷', defaultRateToHkd: 0.0057 },
  { code: 'USD', name: '美元', flag: '🇺🇸', defaultRateToHkd: 7.78 },
  { code: 'EUR', name: '歐元', flag: '🇪🇺', defaultRateToHkd: 8.42 },
  { code: 'GBP', name: '英鎊', flag: '🇬🇧', defaultRateToHkd: 9.85 },
  { code: 'AUD', name: '澳元', flag: '🇦🇺', defaultRateToHkd: 5.05 },
  { code: 'SGD', name: '新加坡元', flag: '🇸🇬', defaultRateToHkd: 5.82 },
];

export const DEFAULT_RATES_TO_HKD: Record<CurrencyCode, number> = Object.fromEntries(
  CURRENCIES.map((c) => [c.code, c.defaultRateToHkd])
) as Record<CurrencyCode, number>;

export interface EvalResult {
  valid: boolean;
  value: number;
  error?: string;
}

function roundTo(v: number, decimals = 6): number {
  const f = Math.pow(10, decimals);
  return Math.round(v * f) / f;
}

/**
 * 安全計算四則算式(無eval)，支援 + - * / × ÷ 及百分比 %
 */
export function evaluateExpression(rawExpr: string): EvalResult {
  const cleaned = (rawExpr || '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\s+/g, '');

  if (!cleaned) {
    return { valid: true, value: 0 };
  }

  // 若尾巴係運算符，先去掉以便輸入期間即時預覽
  const trimmed = cleaned.replace(/[+\-*/]+$/, '');
  if (!trimmed) {
    return { valid: true, value: 0 };
  }

  // 只允許數字、小數點、+ - * / %
  if (!/^[0-9+\-*/.%]+$/.test(trimmed)) {
    return { valid: false, value: 0, error: '算式無效' };
  }

  // Tokenize
  const tokens: string[] = [];
  let i = 0;
  while (i < trimmed.length) {
    const ch = trimmed[i];
    if (/[0-9.]/.test(ch)) {
      let num = '';
      while (i < trimmed.length && /[0-9.]/.test(trimmed[i])) {
        num += trimmed[i++];
      }
      if ((num.match(/\./g) || []).length > 1 || num === '.') {
        return { valid: false, value: 0, error: '數字格式無效' };
      }
      tokens.push(num);
    } else if (ch === '%') {
      if (tokens.length === 0) return { valid: false, value: 0, error: '算式無效' };
      tokens.push('%');
      i++;
    } else if (/[+\-*/]/.test(ch)) {
      // 支援負號起首
      if (ch === '-' && (tokens.length === 0 || /[+\-*/]/.test(tokens[tokens.length - 1]))) {
        let num = '-';
        i++;
        while (i < trimmed.length && /[0-9.]/.test(trimmed[i])) {
          num += trimmed[i++];
        }
        if (num === '-' || num === '-.') {
          return { valid: false, value: 0, error: '算式無效' };
        }
        tokens.push(num);
      } else {
        tokens.push(ch);
        i++;
      }
    } else {
      return { valid: false, value: 0, error: '算式無效' };
    }
  }

  // Convert percentage tokens into numeric values:
  // For + / -, apply % to the running total so "6000+4000-10%" => 10000 - 1000 = 9000
  const values: number[] = [];
  const ops: string[] = [];

  for (let idx = 0; idx < tokens.length; idx++) {
    const t = tokens[idx];
    if (t === '%') {
      if (values.length === 0) return { valid: false, value: 0, error: '算式無效' };
      const last = values.pop()!;
      const prevOp = ops[ops.length - 1];
      if ((prevOp === '+' || prevOp === '-') && values.length > 0) {
        const running = evalSimple(values, ops.slice(0, -1));
        values.push(running * (last / 100));
      } else {
        values.push(last / 100);
      }
    } else if (/[+\-*/]/.test(t) && t.length === 1) {
      ops.push(t);
    } else {
      const n = Number(t);
      if (!Number.isFinite(n)) return { valid: false, value: 0, error: '數值無效' };
      values.push(n);
    }
  }

  function evalSimple(vals: number[], operators: string[]): number {
    const av: number[] = [vals[0]];
    const ao: string[] = [];
    for (let k = 0; k < operators.length; k++) {
      const op = operators[k];
      const rhs = vals[k + 1];
      if (op === '*') av[av.length - 1] *= rhs;
      else if (op === '/') av[av.length - 1] = rhs === 0 ? 0 : av[av.length - 1] / rhs;
      else {
        ao.push(op);
        av.push(rhs);
      }
    }
    let acc = av[0];
    for (let k = 0; k < ao.length; k++) {
      acc = ao[k] === '+' ? acc + av[k + 1] : acc - av[k + 1];
    }
    return acc;
  }

  if (values.length !== ops.length + 1) {
    return { valid: false, value: 0, error: '算式無效' };
  }

  // Pass 1: * and /
  const addValues: number[] = [values[0]];
  const addOps: string[] = [];
  for (let k = 0; k < ops.length; k++) {
    const op = ops[k];
    const rhs = values[k + 1];
    if (op === '*') {
      addValues[addValues.length - 1] = addValues[addValues.length - 1] * rhs;
    } else if (op === '/') {
      if (rhs === 0) {
        return { valid: false, value: 0, error: '唔可以除以0' };
      }
      addValues[addValues.length - 1] = addValues[addValues.length - 1] / rhs;
    } else {
      addOps.push(op);
      addValues.push(rhs);
    }
  }

  // Pass 2: + and -
  let total = addValues[0];
  for (let k = 0; k < addOps.length; k++) {
    total = addOps[k] === '+' ? total + addValues[k + 1] : total - addValues[k + 1];
  }

  if (!Number.isFinite(total)) {
    return { valid: false, value: 0, error: '數值超出範圍' };
  }

  return { valid: true, value: roundTo(total, 6) };
}

export function convertCurrency(
  amount: number,
  fromRateToHkd: number,
  toRateToHkd: number
): number {
  if (!Number.isFinite(amount) || amount === 0) return 0;
  const fRate = Number.isFinite(fromRateToHkd) && fromRateToHkd > 0 ? fromRateToHkd : 0;
  const tRate = Number.isFinite(toRateToHkd) && toRateToHkd > 0 ? toRateToHkd : 0;
  if (fRate === 0 || tRate === 0) return 0;
  return Math.round(((amount * fRate) / tRate) * 100) / 100;
}

export function formatCurrencyValue(val: number): string {
  if (!Number.isFinite(val)) return '0';
  return val.toLocaleString('en-HK', {
    minimumFractionDigits: Math.abs(val - Math.round(val)) < 1e-6 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export function formatPlainNumber(val: number): string {
  if (!Number.isFinite(val) || val === 0) return '0';
  const rounded = Math.round(val * 100) / 100;
  return String(rounded);
}
