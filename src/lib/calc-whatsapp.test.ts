import { describe, it, expect } from 'vitest';
import {
  buildWhatsAppLink,
  cleanPhoneDigits,
  buildHtmlButtonCode,
  buildStructuredTemplateMessage,
  MAX_MESSAGE_LENGTH,
} from './calc-whatsapp';

describe('calcWhatsApp v2', () => {
  it('1. 香港正常號碼、空格 hyphen 及 +852 前綴', () => {
    expect(cleanPhoneDigits('+852 9123-4567', '852')).toBe('91234567');
    expect(cleanPhoneDigits('852 6123 4567', '852')).toBe('61234567');
    expect(cleanPhoneDigits('00852-5123-4567', '852')).toBe('51234567');

    const res = buildWhatsAppLink('9123 4567', '852', '你好，想問一問⋯⋯');
    expect(res.valid).toBe(true);
    expect(res.fullNumber).toBe('85291234567');
    expect(res.url).toBe(
      `https://wa.me/85291234567?text=${encodeURIComponent('你好，想問一問⋯⋯')}`
    );
  });

  it('2. 重複國家碼會被拒絕並提示', () => {
    const dup1 = buildWhatsAppLink('+852 852 91234567', '852');
    expect(dup1.valid).toBe(false);
    expect(dup1.error).toContain('重複區號');

    const dup2 = buildWhatsAppLink('85285291234567', '852');
    expect(dup2.valid).toBe(false);
    expect(dup2.error).toContain('重複區號');
  });

  it('3. 香港 0 開頭唔可以生成 85209123456，要拒絕並容許確認後刪走 0', () => {
    const hkZero = buildWhatsAppLink('09123456', '852');
    expect(hkZero.valid).toBe(false);
    expect(hkZero.canStripLeadingZero).toBe(true);
    expect(hkZero.error).toContain('0');
  });

  it('4. 台灣 +886 輸入 0912345678 自動刪走開頭 0', () => {
    const tw = buildWhatsAppLink('0912345678', '886');
    expect(tw.valid).toBe(true);
    expect(tw.fullNumber).toBe('886912345678');
    expect(tw.url).toBe('https://wa.me/886912345678');

    const twIntl = buildWhatsAppLink('+886 0912-345-678', '852');
    expect(twIntl.valid).toBe(true);
    expect(twIntl.countryCode).toBe('886');
    expect(twIntl.url).toBe('https://wa.me/886912345678');
  });

  it('5. 貼上 +86 自動切換區號；唔支援國家碼明確拒絕', () => {
    const cn = buildWhatsAppLink('+86 138 0013 8000', '852');
    expect(cn.valid).toBe(true);
    expect(cn.countryCode).toBe('86');
    expect(cn.detectedCountryCode).toBe('86');
    expect(cn.url).toBe('https://wa.me/8613800138000');

    const unsupported = buildWhatsAppLink('+351 912345678', '852');
    expect(unsupported.valid).toBe(false);
    expect(unsupported.error).toContain('唔支援');
  });

  it('6. 短號及空值拒絕', () => {
    expect(buildWhatsAppLink('', '852').valid).toBe(false);
    const shortHk = buildWhatsAppLink('9123456', '852');
    expect(shortHk.valid).toBe(false);
    expect(shortHk.error).toContain('8位');
  });

  it('7. 香港 2/3 開頭座機唔封鎖，只顯示低調提示', () => {
    const land2 = buildWhatsAppLink('2345 6789', '852');
    expect(land2.valid).toBe(true);
    expect(land2.landlineNotice).toContain('固網電話');

    const land3 = buildWhatsAppLink('3123 4567', '852');
    expect(land3.valid).toBe(true);
    expect(land3.landlineNotice).toContain('固網電話');

    const mobile = buildWhatsAppLink('9123 4567', '852');
    expect(mobile.landlineNotice).toBeUndefined();
  });

  it('8. 支援 1,000 字訊息；超出時明確回報截短字數', () => {
    const exact = 'a'.repeat(MAX_MESSAGE_LENGTH);
    const resExact = buildWhatsAppLink('91234567', '852', exact);
    expect(resExact.valid).toBe(true);
    expect(resExact.truncatedChars).toBe(0);
    expect(resExact.usedMessage.length).toBe(1000);

    const over = 'b'.repeat(1025);
    const resOver = buildWhatsAppLink('91234567', '852', over);
    expect(resOver.valid).toBe(true);
    expect(resOver.truncatedChars).toBe(25);
    expect(resOver.usedMessage.length).toBe(1000);
  });

  it('9. 特殊字元 & ? # % +、中文、emoji、換行正確編碼', () => {
    const msg = '你好👋\n訂單#123?a=1&b=2 折扣50%+贈品';
    const res = buildWhatsAppLink('91234567', '852', msg);
    expect(res.valid).toBe(true);
    const queryPart = res.url.split('?text=')[1];
    expect(queryPart).toBeDefined();
    expect(decodeURIComponent(queryPart)).toBe(msg);
    expect(queryPart).not.toContain('#');
    expect(queryPart).not.toContain('&');
  });

  it('10. HTML 按鈕碼正確 escape；欄位式範本省略空欄', () => {
    const html = buildHtmlButtonCode(
      'https://wa.me/85291234567?text=a%26b',
      '聯絡 <店長> "A&B"'
    );
    expect(html).toContain('href="https://wa.me/85291234567?text=a%26b"');
    expect(html).toContain('&lt;店長&gt; &quot;A&amp;B&quot;');
    expect(html).not.toContain('<店長>');

    const tmpl = buildStructuredTemplateMessage({
      product: '摺疊枱',
      orderNo: 'ORD-01',
      address: '',
    });
    expect(tmpl).toContain('產品：摺疊枱');
    expect(tmpl).toContain('訂單編號：ORD-01');
    expect(tmpl).not.toContain('地址');
  });
});
