const DIGITS = ['零', '壹', '貳', '參', '肆', '伍', '陸', '柒', '捌', '玖'];
const UNITS = ['', '拾', '佰', '仟'];
const SECTIONS = ['', '萬', '億', '兆'];

function convertSection(num: number): string {
  let result = '';
  let zeroPending = false;
  let pos = 0;

  while (num > 0) {
    const d = num % 10;
    if (d === 0) {
      if (result.length > 0) zeroPending = true;
    } else {
      if (zeroPending) {
        result = '零' + result;
        zeroPending = false;
      }
      result = DIGITS[d] + UNITS[pos] + result;
    }
    num = Math.floor(num / 10);
    pos++;
  }
  return result;
}

/**
 * 阿拉伯數字轉繁體中文大寫金額（港幣）
 * 以整數毫子（cents）運算，徹底避開 JS 浮點數誤差
 */
export function numberToTraditionalChineseMoney(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) {
    return '請輸入有效正數金額';
  }

  const totalCents = Math.round(amount * 100);
  if (totalCents === 0) {
    return '港幣零元整';
  }

  let intPart = Math.floor(totalCents / 100);
  const cents = totalCents % 100;
  const jiao = Math.floor(cents / 10);
  const fen = cents % 10;

  let intStr = '';
  if (intPart === 0) {
    intStr = '零';
  } else {
    let sectionIdx = 0;
    let needZeroBetween = false;
    while (intPart > 0) {
      const section = intPart % 10000;
      if (section === 0) {
        if (intStr.length > 0) needZeroBetween = true;
      } else {
        let secText = convertSection(section) + SECTIONS[sectionIdx];
        if (needZeroBetween) {
          secText += '零';
          needZeroBetween = false;
        }
        intStr = secText + intStr;
        if (section < 1000 && intPart >= 10000) {
          needZeroBetween = true;
        }
      }
      intPart = Math.floor(intPart / 10000);
      sectionIdx++;
    }
  }

  let decStr = '';
  if (jiao === 0 && fen === 0) {
    decStr = '整';
  } else if (jiao > 0 && fen === 0) {
    decStr = `${DIGITS[jiao]}角整`;
  } else if (jiao === 0 && fen > 0) {
    decStr = `零${DIGITS[fen]}分`;
  } else {
    decStr = `${DIGITS[jiao]}角${DIGITS[fen]}分`;
  }

  return `港幣${intStr}元${decStr}`;
}

export interface TextStats {
  totalChars: number;
  noSpaceChars: number;
  chineseChars: number;
  englishLetters: number;
  englishWords: number;
  lines: number;
}

export function getTextStats(text: string): TextStats {
  const safe = text || '';
  const totalChars = Array.from(safe).length;
  const noSpaceChars = Array.from(safe.replace(/\s/g, '')).length;
  const chineseMatches = safe.match(/[\u4E00-\u9FFF\u3400-\u4DBF]/g);
  const letterMatches = safe.match(/[A-Za-z]/g);
  const wordMatches = safe.match(/[A-Za-z]+(?:['-][A-Za-z]+)*/g);
  const lines = safe.length === 0 ? 0 : safe.split(/\r?\n/).length;

  return {
    totalChars,
    noSpaceChars,
    chineseChars: chineseMatches ? chineseMatches.length : 0,
    englishLetters: letterMatches ? letterMatches.length : 0,
    englishWords: wordMatches ? wordMatches.length : 0,
    lines,
  };
}
