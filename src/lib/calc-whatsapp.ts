export interface WhatsAppLinkResult {
  valid: boolean;
  fullNumber: string;
  localNumber: string;
  url: string;
  error?: string;
}

export const COUNTRY_CODES = [
  { code: '852', label: '香港 (+852)' },
  { code: '853', label: '澳門 (+853)' },
  { code: '886', label: '台灣 (+886)' },
  { code: '86', label: '內地 (+86)' },
  { code: '81', label: '日本 (+81)' },
  { code: '44', label: '英國 (+44)' },
  { code: '65', label: '新加坡 (+65)' },
  { code: '61', label: '澳洲 (+61)' },
  { code: '1', label: '美國／加拿大 (+1)' },
] as const;

export function cleanPhoneDigits(raw: string, countryCode: string): string {
  const codeDigits = (countryCode || '852').replace(/\D/g, '') || '852';
  let digits = (raw || '').replace(/\D/g, '');

  // 清走開頭重複輸入嘅 00 / 區號前綴
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (codeDigits === '852' && digits.startsWith('852') && digits.length > 8) {
    digits = digits.slice(3);
  } else if (codeDigits !== '852' && digits.startsWith(codeDigits) && digits.length > 8) {
    digits = digits.slice(codeDigits.length);
  }

  return digits;
}

export function buildWhatsAppLink(
  rawPhone: string,
  countryCode = '852',
  message = ''
): WhatsAppLinkResult {
  const codeDigits = (countryCode || '852').replace(/\D/g, '') || '852';
  const localNumber = cleanPhoneDigits(rawPhone, codeDigits);

  if (!localNumber) {
    return {
      valid: false,
      fullNumber: '',
      localNumber: '',
      url: '',
      error: '請輸入電話號碼',
    };
  }

  if (codeDigits === '852' && localNumber.length !== 8) {
    return {
      valid: false,
      fullNumber: '',
      localNumber,
      url: '',
      error: '香港電話號碼應為 8 位數字',
    };
  }

  if (localNumber.length < 6 || localNumber.length > 15) {
    return {
      valid: false,
      fullNumber: '',
      localNumber,
      url: '',
      error: '請輸入有效嘅電話號碼',
    };
  }

  const fullNumber = `${codeDigits}${localNumber}`;
  const trimmedMsg = (message || '').trim();
  const url = trimmedMsg
    ? `https://wa.me/${fullNumber}?text=${encodeURIComponent(trimmedMsg)}`
    : `https://wa.me/${fullNumber}`;

  return {
    valid: true,
    fullNumber,
    localNumber,
    url,
  };
}
