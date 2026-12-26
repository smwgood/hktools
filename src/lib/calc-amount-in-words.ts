/**
 * 中英文金額大寫核心引擎（純前端、BigInt/字串精確運算，無浮點數誤差）
 *
 * 格式例外說明：
 * 本工具定位為支票、合約、收據及發票等正式文件工具，港幣數字回顯統一使用「HK$」（例如 HK$123,456.78），
 * 屬全站一般日常工具「$」港幣金額格式規則之正式文件例外。
 */

export type AmountCurrencyCode =
  | 'HKD'
  | 'USD'
  | 'CNY'
  | 'JPY'
  | 'GBP'
  | 'EUR'
  | 'AUD'
  | 'CAD'
  | 'SGD'
  | 'TWD';

export interface AmountCurrencyMeta {
  code: AmountCurrencyCode;
  label: string;
  symbol: string;
  decimals: 0 | 2;
  zhPrefix: string;
  zhMajorUnit: string;
  zhMinorStyle: 'jiao-fen' | 'pence' | 'cents-word' | 'none';
  zhMinorWord?: string;
  enMajorPlural: string;
  enMajorSingular: string;
  enMinorPlural?: string;
  enMinorSingular?: string;
  isPrimary?: boolean;
}

export const AMOUNT_CURRENCIES: readonly AmountCurrencyMeta[] = [
  {
    code: 'HKD',
    label: '港幣',
    symbol: 'HK$',
    decimals: 2,
    zhPrefix: '港幣',
    zhMajorUnit: '元',
    zhMinorStyle: 'jiao-fen',
    enMajorPlural: 'Hong Kong Dollars',
    enMajorSingular: 'Hong Kong Dollar',
    enMinorPlural: 'Cents',
    enMinorSingular: 'Cent',
    isPrimary: true,
  },
  {
    code: 'USD',
    label: '美元',
    symbol: 'US$',
    decimals: 2,
    zhPrefix: '美元',
    zhMajorUnit: '元',
    zhMinorStyle: 'jiao-fen',
    enMajorPlural: 'US Dollars',
    enMajorSingular: 'US Dollar',
    enMinorPlural: 'Cents',
    enMinorSingular: 'Cent',
    isPrimary: true,
  },
  {
    code: 'CNY',
    label: '人民幣',
    symbol: 'RMB¥',
    decimals: 2,
    zhPrefix: '人民幣',
    zhMajorUnit: '元',
    zhMinorStyle: 'jiao-fen',
    enMajorPlural: 'Chinese Yuan',
    enMajorSingular: 'Chinese Yuan',
    enMinorPlural: 'Cents',
    enMinorSingular: 'Cent',
    isPrimary: true,
  },
  {
    code: 'JPY',
    label: '日圓',
    symbol: '¥',
    decimals: 0,
    zhPrefix: '日圓',
    zhMajorUnit: '圓',
    zhMinorStyle: 'none',
    enMajorPlural: 'Japanese Yen',
    enMajorSingular: 'Japanese Yen',
    isPrimary: true,
  },
  {
    code: 'GBP',
    label: '英鎊',
    symbol: '£',
    decimals: 2,
    zhPrefix: '英鎊',
    zhMajorUnit: '鎊',
    zhMinorStyle: 'pence',
    zhMinorWord: '便士',
    enMajorPlural: 'British Pounds',
    enMajorSingular: 'British Pound',
    enMinorPlural: 'Pence',
    enMinorSingular: 'Penny',
    isPrimary: true,
  },
  {
    code: 'EUR',
    label: '歐元',
    symbol: '€',
    decimals: 2,
    zhPrefix: '歐元',
    zhMajorUnit: '元',
    zhMinorStyle: 'cents-word',
    zhMinorWord: '歐分',
    enMajorPlural: 'Euros',
    enMajorSingular: 'Euro',
    enMinorPlural: 'Cents',
    enMinorSingular: 'Cent',
  },
  {
    code: 'AUD',
    label: '澳元',
    symbol: 'A$',
    decimals: 2,
    zhPrefix: '澳元',
    zhMajorUnit: '元',
    zhMinorStyle: 'jiao-fen',
    enMajorPlural: 'Australian Dollars',
    enMajorSingular: 'Australian Dollar',
    enMinorPlural: 'Cents',
    enMinorSingular: 'Cent',
  },
  {
    code: 'CAD',
    label: '加元',
    symbol: 'C$',
    decimals: 2,
    zhPrefix: '加元',
    zhMajorUnit: '元',
    zhMinorStyle: 'jiao-fen',
    enMajorPlural: 'Canadian Dollars',
    enMajorSingular: 'Canadian Dollar',
    enMinorPlural: 'Cents',
    enMinorSingular: 'Cent',
  },
  {
    code: 'SGD',
    label: '新加坡元',
    symbol: 'S$',
    decimals: 2,
    zhPrefix: '新加坡元',
    zhMajorUnit: '元',
    zhMinorStyle: 'jiao-fen',
    enMajorPlural: 'Singapore Dollars',
    enMajorSingular: 'Singapore Dollar',
    enMinorPlural: 'Cents',
    enMinorSingular: 'Cent',
  },
  {
    code: 'TWD',
    label: '新台幣',
    symbol: 'NT$',
    decimals: 2,
    zhPrefix: '新台幣',
    zhMajorUnit: '元',
    zhMinorStyle: 'jiao-fen',
    enMajorPlural: 'New Taiwan Dollars',
    enMajorSingular: 'New Taiwan Dollar',
    enMinorPlural: 'Cents',
    enMinorSingular: 'Cent',
  },
];

export const MAX_INTEGER_DIGITS = 12; // 最高 999,999,999,999
export const MAX_INT_VALUE = BigInt('999999999999');
export const MAX_BATCH_ITEMS = 10;
export const MIN_BATCH_ITEMS = 1;

export function getCurrencyMeta(code: AmountCurrencyCode): AmountCurrencyMeta {
  return AMOUNT_CURRENCIES.find((c) => c.code === code) ?? AMOUNT_CURRENCIES[0];
}

// ── 繁體中文正式大寫轉換 ──
const ZH_DIGITS = ['零', '壹', '貳', '參', '肆', '伍', '陸', '柒', '捌', '玖'] as const;
const ZH_UNITS = ['', '拾', '佰', '仟'] as const;
const ZH_SECTIONS = ['', '萬', '億'] as const;

function convertZhSection(num: number): string {
  let result = '';
  let zeroPending = false;
  let pos = 0;
  let n = num;
  while (n > 0) {
    const d = n % 10;
    if (d === 0) {
      if (result.length > 0) zeroPending = true;
    } else {
      if (zeroPending) {
        result = '零' + result;
        zeroPending = false;
      }
      result = ZH_DIGITS[d] + ZH_UNITS[pos] + result;
    }
    n = Math.floor(n / 10);
    pos++;
  }
  return result;
}

function intBigIntToZh(value: bigint): string {
  if (value === 0n) return '零';
  let remaining = value;
  const sections: number[] = [];
  while (remaining > 0n) {
    sections.push(Number(remaining % 10000n));
    remaining /= 10000n;
  }

  let out = '';
  let needZeroBetween = false;
  for (let i = sections.length - 1; i >= 0; i--) {
    const sec = sections[i];
    if (sec === 0) {
      if (out.length > 0) needZeroBetween = true;
      continue;
    }
    if (needZeroBetween) {
      out += '零';
      needZeroBetween = false;
    } else if (out.length > 0 && sec < 1000) {
      out += '零';
    }
    out += convertZhSection(sec) + ZH_SECTIONS[i];
  }
  return out;
}

// ── 英文支票大寫轉換 ──
const EN_ONES = [
  'Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
] as const;
const EN_TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'] as const;
const EN_SCALES = ['', 'Thousand', 'Million', 'Billion'] as const;

function convertEnUnder1000(num: number): string {
  const parts: string[] = [];
  let n = num;
  if (n >= 100) {
    parts.push(`${EN_ONES[Math.floor(n / 100)]} Hundred`);
    n %= 100;
  }
  if (n >= 20) {
    const ten = EN_TENS[Math.floor(n / 10)];
    const one = n % 10;
    parts.push(one > 0 ? `${ten}-${EN_ONES[one].toLowerCase()}` : ten);
  } else if (n > 0) {
    parts.push(EN_ONES[n]);
  }
  return parts.join(' ');
}

function intBigIntToEn(value: bigint): string {
  if (value === 0n) return 'Zero';
  let remaining = value;
  const groups: number[] = [];
  while (remaining > 0n) {
    groups.push(Number(remaining % 1000n));
    remaining /= 1000n;
  }
  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g === 0) continue;
    const words = convertEnUnder1000(g);
    parts.push(EN_SCALES[i] ? `${words} ${EN_SCALES[i]}` : words);
  }
  return parts.join(' ');
}

function formatGroupedInt(value: bigint): string {
  const s = value.toString();
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatCurrencyEcho(
  intVal: bigint,
  minorVal: number,
  currency: AmountCurrencyMeta,
  showZeroDecimals = false
): string {
  const intText = formatGroupedInt(intVal);
  if (currency.decimals === 0) {
    return `${currency.symbol}${intText}`;
  }
  if (minorVal === 0 && !showZeroDecimals) {
    return `${currency.symbol}${intText}`;
  }
  return `${currency.symbol}${intText}.${String(minorVal).padStart(2, '0')}`;
}

export interface AmountInWordsResult {
  status: 'empty' | 'ok' | 'error';
  error?: string;
  currency: AmountCurrencyMeta;
  intVal?: bigint;
  minorVal?: number;
  scaledMinorUnits?: bigint; // intVal * 10^decimals + minorVal
  displayNumeric?: string; // e.g. HK$123,456.78
  zhWords?: string;
  enWords?: string;
  wasRounded?: boolean;
  roundingWarning?: string;
}

export function convertAmountToWords(
  rawInput: string,
  currencyCode: AmountCurrencyCode = 'HKD'
): AmountInWordsResult {
  const currency = getCurrencyMeta(currencyCode);
  const cleaned = (rawInput ?? '').replace(/[\s,]/g, '');

  if (!cleaned) {
    return { status: 'empty', currency };
  }

  if (cleaned.startsWith('-')) {
    return { status: 'error', currency, error: '金額唔可以係負數。' };
  }

  if (!/^\d+(?:\.\d+)?$/.test(cleaned)) {
    return {
      status: 'error',
      currency,
      error: '請輸入有效正數或0(支援千分位逗號及小數點)。',
    };
  }

  const [rawIntPart, rawFracPart = ''] = cleaned.split('.');
  const intNormalized = rawIntPart.replace(/^0+/, '') || '0';

  if (intNormalized.length > MAX_INTEGER_DIGITS) {
    const maxLabel =
      currency.decimals === 0 ? '999,999,999,999' : '999,999,999,999.99';
    return {
      status: 'error',
      currency,
      error: `金額超出上限(最高${maxLabel})，請檢查輸入或分拆多張支票。`,
    };
  }

  let intVal = BigInt(intNormalized);
  let minorVal = 0;
  let wasRounded = false;
  let roundingWarning: string | undefined;

  if (currency.decimals === 0) {
    if (rawFracPart.length > 0 && /[1-9]/.test(rawFracPart)) {
      wasRounded = true;
      const firstFrac = Number(rawFracPart[0] || '0');
      if (firstFrac >= 5) {
        intVal += 1n;
      }
      roundingWarning = `日圓無小數單位，已按四捨五入顯示為${formatCurrencyEcho(intVal, 0, currency)}，請核對或手動改輸入整數。`;
    } else if (rawFracPart.length > 0) {
      // trailing .0 or .00
      wasRounded = true;
      roundingWarning = '日圓無小數單位，已忽略小數點後的0。';
    }
  } else {
    const padded = rawFracPart.padEnd(2, '0');
    minorVal = Number(padded.slice(0, 2));
    if (rawFracPart.length > 2) {
      const extra = rawFracPart.slice(2);
      const hasNonZero = /[1-9]/.test(extra);
      if (hasNonZero) {
        wasRounded = true;
        if (Number(extra[0]) >= 5) {
          minorVal += 1;
          if (minorVal >= 100) {
            minorVal = 0;
            intVal += 1n;
          }
        }
        roundingWarning = `輸入超過小數2位(${currency.label}最小單位)，已四捨五入至${formatCurrencyEcho(intVal, minorVal, currency, true)}，請核對或手動修改。`;
      } else {
        wasRounded = true;
        roundingWarning = '輸入包含多餘尾隨0，已按2位小數格式顯示。';
      }
    }
  }

  if (intVal > MAX_INT_VALUE) {
    const maxLabel =
      currency.decimals === 0 ? '999,999,999,999' : '999,999,999,999.99';
    return {
      status: 'error',
      currency,
      error: `捨入後金額超出上限(最高${maxLabel})，請檢查輸入。`,
    };
  }

  // Build Traditional Chinese formal wording
  const zhInt = intBigIntToZh(intVal);
  let zhWords = `${currency.zhPrefix}${zhInt}${currency.zhMajorUnit}`;

  if (currency.decimals === 0 || minorVal === 0) {
    zhWords += '正';
  } else if (currency.zhMinorStyle === 'jiao-fen') {
    const jiao = Math.floor(minorVal / 10);
    const fen = minorVal % 10;
    if (jiao > 0 && fen === 0) {
      zhWords += `${ZH_DIGITS[jiao]}角`;
    } else if (jiao === 0 && fen > 0) {
      zhWords += `零${ZH_DIGITS[fen]}分`;
    } else {
      zhWords += `${ZH_DIGITS[jiao]}角${ZH_DIGITS[fen]}分`;
    }
  } else {
    // GBP (便士) / EUR (歐分)
    const minorWord = currency.zhMinorWord ?? '分';
    if (minorVal < 10) {
      zhWords += `零${ZH_DIGITS[minorVal]}${minorWord}`;
    } else {
      const tens = Math.floor(minorVal / 10);
      const ones = minorVal % 10;
      const tensText = tens === 1 ? '壹拾' : `${ZH_DIGITS[tens]}拾`;
      const onesText = ones > 0 ? ZH_DIGITS[ones] : '';
      zhWords += `${tensText}${onesText}${minorWord}`;
    }
  }

  // Build English cheque format wording
  const enInt = intBigIntToEn(intVal);
  const enMajorName = intVal === 1n ? currency.enMajorSingular : currency.enMajorPlural;
  let enWords = '';
  if (currency.decimals === 0 || minorVal === 0) {
    enWords = `${enMajorName} ${enInt} Only`;
  } else {
    const enMinorName = minorVal === 1 ? currency.enMinorSingular : currency.enMinorPlural;
    const enMinorNum = convertEnUnder1000(minorVal);
    enWords = `${enMajorName} ${enInt} and ${enMinorName} ${enMinorNum} Only`;
  }

  const scaledMinorUnits =
    currency.decimals === 0 ? intVal : intVal * 100n + BigInt(minorVal);

  return {
    status: 'ok',
    currency,
    intVal,
    minorVal,
    scaledMinorUnits,
    displayNumeric: formatCurrencyEcho(intVal, minorVal, currency, minorVal > 0),
    zhWords,
    enWords,
    wasRounded,
    roundingWarning,
  };
}

export interface BatchRowInput {
  id: string;
  memo: string;
  amount: string;
}

export interface BatchRowComputed {
  id: string;
  memo: string;
  rawAmount: string;
  result: AmountInWordsResult;
}

export const AMOUNT_IN_WORDS_SHARE_URL =
  'https://www.852kit.com/tools/amount-in-words/?utm_source=share&utm_medium=referral&utm_campaign=amount-in-words';

export interface BatchComputation {
  currency: AmountCurrencyMeta;
  rows: BatchRowComputed[];
  validCount: number;
  invalidRowNumbers: number[]; // 1-based indices where status === 'error'
  totalScaledMinorUnits: bigint;
  totalDisplayNumeric: string;
  totalZhWords: string;
  totalEnWords: string;
}

export function computeBatchList(
  rows: BatchRowInput[],
  currencyCode: AmountCurrencyCode
): BatchComputation {
  const currency = getCurrencyMeta(currencyCode);
  let totalScaled = 0n;
  let validCount = 0;
  const invalidRowNumbers: number[] = [];

  const computed: BatchRowComputed[] = rows.map((row, idx) => {
    const result = convertAmountToWords(row.amount, currencyCode);
    if (result.status === 'ok' && result.scaledMinorUnits !== undefined) {
      totalScaled += result.scaledMinorUnits;
      validCount += 1;
    } else if (result.status === 'error') {
      invalidRowNumbers.push(idx + 1);
    }
    return {
      id: row.id,
      memo: row.memo ?? '',
      rawAmount: row.amount ?? '',
      result,
    };
  });

  const totalInt = currency.decimals === 0 ? totalScaled : totalScaled / 100n;
  const totalMinor = currency.decimals === 0 ? 0 : Number(totalScaled % 100n);
  const totalPlain =
    currency.decimals === 0
      ? totalInt.toString()
      : `${totalInt.toString()}.${String(totalMinor).padStart(2, '0')}`;
  const totalWordsRes = convertAmountToWords(totalPlain, currencyCode);

  return {
    currency,
    rows: computed,
    validCount,
    invalidRowNumbers,
    totalScaledMinorUnits: totalScaled,
    totalDisplayNumeric: formatCurrencyEcho(totalInt, totalMinor, currency, totalMinor > 0),
    totalZhWords: totalWordsRes.status === 'ok' ? totalWordsRes.zhWords ?? '' : '',
    totalEnWords: totalWordsRes.status === 'ok' ? totalWordsRes.enWords ?? '' : '',
  };
}

export function buildSingleShareText(res: AmountInWordsResult): string {
  if (res.status !== 'ok') return '';
  return [
    res.displayNumeric ?? '',
    res.zhWords ?? '',
    res.enWords ?? '',
    `中英文金額大寫｜852Kit：${AMOUNT_IN_WORDS_SHARE_URL}`,
  ].join('\n');
}

export function buildBatchCopyText(batch: BatchComputation): string {
  const lines: string[] = ['中英文金額大寫清單'];
  let idx = 0;
  for (const row of batch.rows) {
    if (row.result.status !== 'ok') continue;
    idx += 1;
    const label = row.memo.trim() ? row.memo.trim() : `第${idx}筆`;
    lines.push(`${idx}. ${label} ${row.result.displayNumeric}`);
    lines.push(`   中文：${row.result.zhWords}`);
    lines.push(`   英文：${row.result.enWords}`);
  }
  lines.push(`支票總額(共${batch.validCount}筆)：${batch.totalDisplayNumeric}`);
  if (batch.totalZhWords) lines.push(`總額中文：${batch.totalZhWords}`);
  if (batch.totalEnWords) lines.push(`總額英文：${batch.totalEnWords}`);
  return lines.join('\n');
}

export function buildBatchShareText(batch: BatchComputation): string {
  if (batch.validCount === 0 || batch.invalidRowNumbers.length > 0) return '';
  return `${buildBatchCopyText(batch)}\n中英文金額大寫｜852Kit：${AMOUNT_IN_WORDS_SHARE_URL}`;
}
