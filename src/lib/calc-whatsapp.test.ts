import { describe, it, expect } from 'vitest';
import { buildWhatsAppLink, cleanPhoneDigits } from './calc-whatsapp';

describe('calcWhatsApp', () => {
  it('自動清除空格、hyphen 同 +852 前綴', () => {
    expect(cleanPhoneDigits('+852 9123-4567', '852')).toBe('91234567');
    expect(cleanPhoneDigits('852 6123 4567', '852')).toBe('61234567');
    expect(cleanPhoneDigits('00852-5123-4567', '852')).toBe('51234567');
  });

  it('預設補返 852 並產生正確 wa.me 連結（含開場訊息）', () => {
    const res = buildWhatsAppLink('9123 4567', '852', '你好，想問一問⋯⋯');
    expect(res.valid).toBe(true);
    expect(res.fullNumber).toBe('85291234567');
    expect(res.url).toBe(
      `https://wa.me/85291234567?text=${encodeURIComponent('你好，想問一問⋯⋯')}`
    );
  });

  it('冇輸入訊息時唔加 text query parameter', () => {
    const res = buildWhatsAppLink('6123-4567', '852', '   ');
    expect(res.valid).toBe(true);
    expect(res.url).toBe('https://wa.me/85261234567');
  });

  it('支援切換其他區號（例如台灣 +886）', () => {
    const res = buildWhatsAppLink('912345678', '886', '');
    expect(res.valid).toBe(true);
    expect(res.fullNumber).toBe('886912345678');
    expect(res.url).toBe('https://wa.me/886912345678');
  });

  it('空值同唔夠 8 位香港號碼會回傳錯誤提示', () => {
    expect(buildWhatsAppLink('', '852').valid).toBe(false);
    const shortHk = buildWhatsAppLink('9123456', '852');
    expect(shortHk.valid).toBe(false);
    expect(shortHk.error).toContain('8 位');
  });
});
