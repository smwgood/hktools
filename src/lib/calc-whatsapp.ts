export const MAX_MESSAGE_LENGTH = 1000;

export interface CountryCodeMeta {
  code: string;
  label: string;
  name: string;
  placeholder: string;
  hint: string;
  stripTrunkZero: boolean;
  rejectLeadingZero?: boolean;
  minLen: number;
  maxLen: number;
}

export const COUNTRY_CODES: readonly CountryCodeMeta[] = [
  {
    code: '852',
    label: '香港(+852)',
    name: '香港',
    placeholder: '例如：9123 4567 或 +852 9123-4567',
    hint: '8位數字，唔使加0；支援貼上+852完整號碼',
    stripTrunkZero: false,
    rejectLeadingZero: true,
    minLen: 8,
    maxLen: 8,
  },
  {
    code: '853',
    label: '澳門(+853)',
    name: '澳門',
    placeholder: '例如：6612 3456',
    hint: '8位數字，唔使加0',
    stripTrunkZero: false,
    rejectLeadingZero: true,
    minLen: 8,
    maxLen: 8,
  },
  {
    code: '886',
    label: '台灣(+886)',
    name: '台灣',
    placeholder: '例如：0912 345 678',
    hint: '9至10位數字，開頭0會自動刪走',
    stripTrunkZero: true,
    minLen: 8,
    maxLen: 10,
  },
  {
    code: '86',
    label: '中國(+86)',
    name: '中國',
    placeholder: '例如：138 0013 8000',
    hint: '11位手機號碼，支援貼上+86完整號碼',
    stripTrunkZero: false,
    minLen: 7,
    maxLen: 12,
  },
  {
    code: '81',
    label: '日本(+81)',
    name: '日本',
    placeholder: '例如：090 1234 5678',
    hint: '9至11位數字，開頭0會自動刪走',
    stripTrunkZero: true,
    minLen: 9,
    maxLen: 11,
  },
  {
    code: '44',
    label: '英國(+44)',
    name: '英國',
    placeholder: '例如：07700 900123',
    hint: '9至11位數字，開頭0會自動刪走',
    stripTrunkZero: true,
    minLen: 9,
    maxLen: 11,
  },
  {
    code: '65',
    label: '新加坡(+65)',
    name: '新加坡',
    placeholder: '例如：9123 4567',
    hint: '8位數字，唔使加0',
    stripTrunkZero: false,
    rejectLeadingZero: true,
    minLen: 8,
    maxLen: 8,
  },
  {
    code: '61',
    label: '澳洲(+61)',
    name: '澳洲',
    placeholder: '例如：0412 345 678',
    hint: '8至10位數字，開頭0會自動刪走',
    stripTrunkZero: true,
    minLen: 8,
    maxLen: 10,
  },
  {
    code: '1',
    label: '美國/加拿大(+1)',
    name: '美國/加拿大',
    placeholder: '例如：212 555 0198',
    hint: '10位數字，唔使加0',
    stripTrunkZero: false,
    rejectLeadingZero: true,
    minLen: 10,
    maxLen: 10,
  },
];

const SORTED_CODES_DESC = [...COUNTRY_CODES].sort((a, b) => b.code.length - a.code.length);

export function getCountryMeta(code: string): CountryCodeMeta {
  return COUNTRY_CODES.find((c) => c.code === code) ?? COUNTRY_CODES[0];
}

export interface DetectedIntlResult {
  detected: boolean;
  unsupported?: boolean;
  countryCode?: string;
  localDigits?: string;
}

export function detectInternationalNumber(raw: string): DetectedIntlResult {
  const trimmed = (raw || '').trim();
  if (!trimmed) return { detected: false };

  let afterPrefix: string | null = null;
  if (trimmed.startsWith('+')) {
    afterPrefix = trimmed.slice(1).replace(/\D/g, '');
  } else if (/^00\d/.test(trimmed.replace(/[\s\-()]/g, ''))) {
    afterPrefix = trimmed.replace(/\D/g, '').slice(2);
  }

  if (afterPrefix === null) return { detected: false };
  if (!afterPrefix) return { detected: false };

  for (const meta of SORTED_CODES_DESC) {
    if (afterPrefix.startsWith(meta.code)) {
      return {
        detected: true,
        countryCode: meta.code,
        localDigits: afterPrefix.slice(meta.code.length),
      };
    }
  }

  return {
    detected: true,
    unsupported: true,
  };
}

export function cleanPhoneDigits(raw: string, countryCode: string): string {
  const meta = getCountryMeta((countryCode || '852').replace(/\D/g, '') || '852');
  let digits = (raw || '').replace(/\D/g, '');

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith(meta.code) && digits.length > meta.minLen) {
    digits = digits.slice(meta.code.length);
  }
  if (meta.stripTrunkZero && digits.startsWith('0') && digits.length > 1) {
    digits = digits.slice(1);
  }

  return digits;
}

export interface WhatsAppLinkResult {
  valid: boolean;
  countryCode: string;
  detectedCountryCode?: string;
  fullNumber: string;
  localNumber: string;
  url: string;
  error?: string;
  canStripLeadingZero?: boolean;
  landlineNotice?: string;
  truncatedChars: number;
  messageLength: number;
  usedMessage: string;
}

export function buildWhatsAppLink(
  rawPhone: string,
  countryCode = '852',
  message = ''
): WhatsAppLinkResult {
  const rawTrimmed = (rawPhone || '').trim();
  const rawMsg = message || '';
  const messageLength = rawMsg.length;
  const truncatedChars = messageLength > MAX_MESSAGE_LENGTH ? messageLength - MAX_MESSAGE_LENGTH : 0;
  const usedMessage = truncatedChars > 0 ? rawMsg.slice(0, MAX_MESSAGE_LENGTH) : rawMsg;

  let activeCode = (countryCode || '852').replace(/\D/g, '') || '852';
  let detectedCountryCode: string | undefined;

  if (!rawTrimmed) {
    return {
      valid: false,
      countryCode: activeCode,
      fullNumber: '',
      localNumber: '',
      url: '',
      error: '請輸入電話號碼',
      truncatedChars,
      messageLength,
      usedMessage,
    };
  }

  const intl = detectInternationalNumber(rawTrimmed);
  let digits = '';

  if (intl.detected) {
    if (intl.unsupported) {
      return {
        valid: false,
        countryCode: activeCode,
        fullNumber: '',
        localNumber: '',
        url: '',
        error: '暫時唔支援呢個國家碼，請改用支援地區或檢查號碼',
        truncatedChars,
        messageLength,
        usedMessage,
      };
    }
    activeCode = intl.countryCode!;
    detectedCountryCode = activeCode;
    digits = intl.localDigits ?? '';
  } else {
    digits = rawTrimmed.replace(/\D/g, '');
  }

  const meta = getCountryMeta(activeCode);

  // Check duplicate country code (e.g. +852 852 91234567 or 85285291234567)
  if (digits.startsWith(meta.code) && digits.length >= meta.code.length + meta.minLen) {
    return {
      valid: false,
      countryCode: activeCode,
      detectedCountryCode,
      fullNumber: '',
      localNumber: digits,
      url: '',
      error: `偵測到重複區號(+${meta.code})，請刪走多餘前綴`,
      truncatedChars,
      messageLength,
      usedMessage,
    };
  }

  // Strip a single non-intl leading country code when pasted without '+'
  if (!intl.detected && digits.startsWith(meta.code) && digits.length > meta.maxLen) {
    const stripped = digits.slice(meta.code.length);
    if (stripped.startsWith(meta.code) && stripped.length >= meta.minLen) {
      return {
        valid: false,
        countryCode: activeCode,
        fullNumber: '',
        localNumber: digits,
        url: '',
        error: `偵測到重複區號(+${meta.code})，請刪走多餘前綴`,
        truncatedChars,
        messageLength,
        usedMessage,
      };
    }
    digits = stripped;
  }

  if (!digits) {
    return {
      valid: false,
      countryCode: activeCode,
      detectedCountryCode,
      fullNumber: '',
      localNumber: '',
      url: '',
      error: '請輸入電話號碼',
      truncatedChars,
      messageLength,
      usedMessage,
    };
  }

  // Handle leading zero per country rules
  if (digits.startsWith('0')) {
    if (meta.stripTrunkZero) {
      digits = digits.slice(1);
      if (digits.startsWith('0')) {
        return {
          valid: false,
          countryCode: activeCode,
          detectedCountryCode,
          fullNumber: '',
          localNumber: digits,
          url: '',
          error: `${meta.name}號碼開頭有多餘0，請檢查後再試`,
          truncatedChars,
          messageLength,
          usedMessage,
        };
      }
    } else if (meta.rejectLeadingZero) {
      return {
        valid: false,
        countryCode: activeCode,
        detectedCountryCode,
        fullNumber: '',
        localNumber: digits,
        url: '',
        error: `${meta.name}號碼唔使加開頭0，請確認後刪走0`,
        canStripLeadingZero: true,
        truncatedChars,
        messageLength,
        usedMessage,
      };
    }
  }

  // Length validation
  if (meta.minLen === meta.maxLen && digits.length !== meta.minLen) {
    return {
      valid: false,
      countryCode: activeCode,
      detectedCountryCode,
      fullNumber: '',
      localNumber: digits,
      url: '',
      error: `${meta.name}電話號碼應為${meta.minLen}位數字`,
      truncatedChars,
      messageLength,
      usedMessage,
    };
  }

  if (digits.length < meta.minLen || digits.length > meta.maxLen) {
    return {
      valid: false,
      countryCode: activeCode,
      detectedCountryCode,
      fullNumber: '',
      localNumber: digits,
      url: '',
      error: `${meta.name}電話號碼應為${meta.minLen}至${meta.maxLen}位數字`,
      truncatedChars,
      messageLength,
      usedMessage,
    };
  }

  const fullNumber = `${activeCode}${digits}`;
  const trimmedMsg = usedMessage.trim();
  const url = trimmedMsg
    ? `https://wa.me/${fullNumber}?text=${encodeURIComponent(trimmedMsg)}`
    : `https://wa.me/${fullNumber}`;

  const landlineNotice =
    activeCode === '852' && (digits.startsWith('2') || digits.startsWith('3'))
      ? '固網電話未必已登記WhatsApp，請先確認。'
      : undefined;

  return {
    valid: true,
    countryCode: activeCode,
    detectedCountryCode,
    fullNumber,
    localNumber: digits,
    url,
    landlineNotice,
    truncatedChars,
    messageLength,
    usedMessage,
  };
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildHtmlButtonCode(url: string, label = 'WhatsApp聯絡'): string {
  const safeUrl = escapeHtml(url);
  const safeLabel = escapeHtml(label.trim() || 'WhatsApp聯絡');
  return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${safeLabel}</a>`;
}

export interface StructuredTemplateFields {
  product?: string;
  orderNo?: string;
  date?: string;
  address?: string;
  quote?: string;
}

export function buildStructuredTemplateMessage(fields: StructuredTemplateFields): string {
  const parts: string[] = ['你好，想跟進以下資料：'];
  const product = (fields.product ?? '').trim();
  const orderNo = (fields.orderNo ?? '').trim();
  const date = (fields.date ?? '').trim();
  const address = (fields.address ?? '').trim();
  const quote = (fields.quote ?? '').trim();

  if (product) parts.push(`產品：${product}`);
  if (orderNo) parts.push(`訂單編號：${orderNo}`);
  if (date) parts.push(`日期：${date}`);
  if (address) parts.push(`地址：${address}`);
  if (quote) parts.push(`報價：${quote}`);

  if (parts.length === 1) {
    return '你好，想問一問詳情。';
  }
  return parts.join('\n');
}
