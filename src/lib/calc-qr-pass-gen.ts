export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
}

export interface PasswordStrength {
  label: '弱' | '中' | '強' | '極強';
  score: number; // 0-4
}

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{}?';

export function buildCharset(opts: PasswordOptions): string {
  let pool = '';
  if (opts.uppercase) pool += UPPER;
  if (opts.lowercase) pool += LOWER;
  if (opts.numbers) pool += DIGITS;
  if (opts.symbols) pool += SYMBOLS;
  return pool;
}

export function generatePassword(
  opts: PasswordOptions,
  randomIndex: (max: number) => number = (max) => {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const arr = new Uint32Array(1);
      crypto.getRandomValues(arr);
      return arr[0] % max;
    }
    return Math.floor(Math.random() * max);
  }
): string {
  const safeLen = Math.min(64, Math.max(4, Math.floor(Number.isFinite(opts.length) ? opts.length : 12)));
  const pool = buildCharset(opts);
  if (!pool) return '';

  const chars: string[] = [];
  for (let i = 0; i < safeLen; i++) {
    chars.push(pool[randomIndex(pool.length)]);
  }
  return chars.join('');
}

export function evaluatePasswordStrength(password: string, opts: PasswordOptions): PasswordStrength {
  if (!password) return { label: '弱', score: 0 };
  const varieties = [opts.uppercase, opts.lowercase, opts.numbers, opts.symbols].filter(Boolean).length;
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (varieties >= 2) score++;
  if (varieties >= 3 && password.length >= 14) score++;

  const label = score <= 1 ? '弱' : score === 2 ? '中' : score === 3 ? '強' : '極強';
  return { label, score };
}

export function validateQrText(raw: string): { valid: boolean; text: string; error?: string } {
  const text = (raw || '').trim();
  if (!text) {
    return { valid: false, text: '', error: '請輸入網址或文字內容' };
  }
  if (text.length > 1000) {
    return { valid: false, text, error: '內容過長（建議 1000 字元以內）' };
  }
  return { valid: true, text };
}
