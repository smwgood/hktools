import { describe, it, expect } from 'vitest';
import {
  buildCharset,
  generatePassword,
  evaluatePasswordStrength,
  validateQrText,
} from './calc-qr-pass-gen';

describe('calcQrPassGen', () => {
  it('密碼長度邊界夾喺 4–64 之間且字元集符合設定', () => {
    const pin = generatePassword(
      { length: 6, uppercase: false, lowercase: false, numbers: true, symbols: false },
      (max) => 5 % max
    );
    expect(pin).toHaveLength(6);
    expect(/^[0-9]+$/.test(pin)).toBe(true);

    const minClamped = generatePassword(
      { length: 1, uppercase: true, lowercase: false, numbers: false, symbols: false },
      () => 0
    );
    expect(minClamped).toHaveLength(4);

    const maxClamped = generatePassword(
      { length: 200, uppercase: false, lowercase: true, numbers: false, symbols: false },
      () => 0
    );
    expect(maxClamped).toHaveLength(64);
  });

  it('未剔選任何字元集時回傳空字串', () => {
    const opts = { length: 12, uppercase: false, lowercase: false, numbers: false, symbols: false };
    expect(buildCharset(opts)).toBe('');
    expect(generatePassword(opts)).toBe('');
    expect(evaluatePasswordStrength('', opts).score).toBe(0);
  });

  it('強度評估與 QR 文字驗證', () => {
    expect(
      evaluatePasswordStrength('Abcdef1234!@#$56', {
        length: 16,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true,
      }).label
    ).toBe('極強');

    expect(validateQrText('   ').valid).toBe(false);
    expect(validateQrText('https://hktools.somywhat.workers.dev').valid).toBe(true);
    expect(validateQrText('a'.repeat(1001)).valid).toBe(false);
  });
});
