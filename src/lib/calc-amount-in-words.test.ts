import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  convertAmountToWords,
  computeBatchList,
  buildSingleShareText,
  buildBatchCopyText,
  buildBatchShareText,
  AMOUNT_IN_WORDS_SHARE_URL,
  AMOUNT_CURRENCIES,
} from './calc-amount-in-words';

describe('calcAmountInWords v2', () => {
  it('handles 0 accurately', () => {
    const res = convertAmountToWords('0', 'HKD');
    expect(res.status).toBe('ok');
    expect(res.displayNumeric).toBe('HK$0.00');
    expect(res.zhWords).toBe('港幣零元正');
    expect(res.enWords).toBe('Hong Kong Dollars Zero Only');
  });

  it('handles 10.05 accurately', () => {
    const res = convertAmountToWords('10.05', 'HKD');
    expect(res.status).toBe('ok');
    expect(res.displayNumeric).toBe('HK$10.05');
    expect(res.zhWords).toBe('港幣壹拾元零伍分');
    expect(res.enWords).toBe('Hong Kong Dollars Ten and Cents Five Only');
  });

  it('handles 10010 accurately', () => {
    const res = convertAmountToWords('10010', 'HKD');
    expect(res.status).toBe('ok');
    expect(res.displayNumeric).toBe('HK$10,010.00');
    expect(res.zhWords).toBe('港幣壹萬零壹拾元正');
    expect(res.enWords).toBe('Hong Kong Dollars Ten Thousand Ten Only');
  });

  it('handles 123456789.12 accurately', () => {
    const res = convertAmountToWords('123456789.12', 'HKD');
    expect(res.status).toBe('ok');
    expect(res.displayNumeric).toBe('HK$123,456,789.12');
    expect(res.zhWords).toBe('港幣壹億貳仟參佰肆拾伍萬陸仟柒佰捌拾玖元壹角貳分');
    expect(res.enWords).toBe(
      'Hong Kong Dollars One Hundred Twenty-three Million Four Hundred Fifty-six Thousand Seven Hundred Eighty-nine and Cents Twelve Only'
    );
  });

  it('handles pasted commas and adds 正 for integers', () => {
    const res = convertAmountToWords('1,000,000', 'HKD');
    expect(res.status).toBe('ok');
    expect(res.displayNumeric).toBe('HK$1,000,000.00');
    expect(res.zhWords).toBe('港幣壹佰萬元正');
    expect(res.enWords).toContain('Only');

    // 1 decimal place pads trailing zero
    const half = convertAmountToWords('1234.5', 'HKD');
    expect(half.displayNumeric).toBe('HK$1,234.50');
  });

  it('handles HKD formal document HK$ exception and multi-currency units', () => {
    expect(convertAmountToWords('1234.56', 'HKD').displayNumeric).toBe('HK$1,234.56');
    expect(convertAmountToWords('1234.56', 'USD').displayNumeric).toBe('US$1,234.56');

    const cny = convertAmountToWords('1234.56', 'CNY');
    expect(cny.zhWords).toBe('人民幣壹仟貳佰參拾肆元伍角陸分');
    expect(AMOUNT_CURRENCIES.some((c) => c.label.includes('內地'))).toBe(false);

    const jpy = convertAmountToWords('50000', 'JPY');
    expect(jpy.displayNumeric).toBe('¥50,000');
    expect(jpy.zhWords).toBe('日圓伍萬圓正');
    expect(jpy.enWords).toBe('Japanese Yen Fifty Thousand Only');

    const gbp = convertAmountToWords('12.34', 'GBP');
    expect(gbp.displayNumeric).toBe('£12.34');
    expect(gbp.zhWords).toBe('英鎊壹拾貳鎊參拾肆便士');
    expect(gbp.enWords).toBe('British Pounds Twelve and Pence Thirty-four Only');
  });

  it('rejects empty, negative, non-numeric, and over-limit inputs cleanly', () => {
    expect(convertAmountToWords('', 'HKD').status).toBe('empty');
    expect(convertAmountToWords('   ', 'HKD').status).toBe('empty');
    expect(convertAmountToWords('-50', 'HKD').status).toBe('error');
    expect(convertAmountToWords('abc', 'HKD').status).toBe('error');

    const huge = convertAmountToWords('1000000000000', 'HKD');
    expect(huge.status).toBe('error');
    expect(huge.error).toBeDefined();
    expect(String(huge.error)).not.toContain('undefined');
    expect(String(huge.error)).not.toContain('NaN');
  });

  it('warns explicitly when rounding excess decimals (e.g. 1.999 HKD or 100.5 JPY)', () => {
    const hkdRound = convertAmountToWords('1.999', 'HKD');
    expect(hkdRound.status).toBe('ok');
    expect(hkdRound.wasRounded).toBe(true);
    expect(hkdRound.roundingWarning).toContain('四捨五入');
    expect(hkdRound.zhWords).toBe('港幣貳元正');

    const jpyRound = convertAmountToWords('100.5', 'JPY');
    expect(jpyRound.status).toBe('ok');
    expect(jpyRound.wasRounded).toBe(true);
    expect(jpyRound.zhWords).toBe('日圓壹佰零壹圓正');
  });

  it('computes batch list independently and builds clean copy text and share text with totals in Chinese/English', () => {
    const batch = computeBatchList(
      [
        { id: '1', memo: '租金', amount: '15000' },
        { id: '2', memo: '管理費', amount: '1200' },
        { id: '3', memo: '水電', amount: '860' },
      ],
      'HKD'
    );
    expect(batch.validCount).toBe(3);
    expect(batch.invalidRowNumbers).toEqual([]);
    expect(batch.totalDisplayNumeric).toBe('HK$17,060.00');
    expect(batch.totalZhWords).toBe('港幣壹萬柒仟零陸拾元正');
    expect(batch.totalEnWords).toBe('Hong Kong Dollars Seventeen Thousand Sixty Only');

    const copyText = buildBatchCopyText(batch);
    expect(copyText).toContain('租金 HK$15,000.00');
    expect(copyText).toContain('港幣壹萬伍仟元正');
    expect(copyText).toContain('管理費 HK$1,200.00');
    expect(copyText).toContain('水電 HK$860.00');
    expect(copyText).toContain('支票總額(共3筆)：HK$17,060.00');
    expect(copyText).toContain('總額中文：港幣壹萬柒仟零陸拾元正');
    expect(copyText).toContain('總額英文：Hong Kong Dollars Seventeen Thousand Sixty Only');
    expect(copyText).not.toContain('呢批');
    expect(copyText).not.toContain('utm_source=share');

    const shareText = buildBatchShareText(batch);
    expect(shareText).toContain(copyText);
    expect(shareText).toContain(AMOUNT_IN_WORDS_SHARE_URL);

    // Invalid row disables share text and records row number
    const badBatch = computeBatchList(
      [
        { id: '1', memo: '租金', amount: '15000' },
        { id: '2', memo: '壞數', amount: '-50' },
      ],
      'HKD'
    );
    expect(badBatch.invalidRowNumbers).toEqual([2]);
    expect(buildBatchShareText(badBatch)).toBe('');
  });

  it('builds exact single share text format with UTM link', () => {
    const res = convertAmountToWords('1234.56', 'HKD');
    const share = buildSingleShareText(res);
    expect(share).toBe(
      [
        'HK$1,234.56',
        '港幣壹仟貳佰參拾肆元伍角陸分',
        'Hong Kong Dollars One Thousand Two Hundred Thirty-four and Cents Fifty-six Only',
        `中英文金額大寫｜852Kit：${AMOUNT_IN_WORDS_SHARE_URL}`,
      ].join('\n')
    );
    expect(buildSingleShareText(convertAmountToWords('', 'HKD'))).toBe('');
  });

  it('follows site-wide single-column order (mode → result → currency+input), shows Chinese/English simultaneously, and drops 呢批', () => {
    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/amount-in-words.astro'), 'utf8');
    expect(page.indexOf('id="modeSingleBtn"')).toBeLessThan(page.indexOf('id="awSinglePanel"'));
    expect(page.indexOf('id="awSinglePanel"')).toBeLessThan(page.indexOf('awCurRow'));
    expect(page.indexOf('id="awBatchPanel"')).toBeLessThan(page.indexOf('awCurRow'));
    expect(page.indexOf('awCurRow')).toBeLessThan(page.indexOf('id="awInput"'));
    expect(page.indexOf('awCurRow')).toBeLessThan(page.indexOf('id="awBatchInputs"'));
    expect(page).not.toContain('1060px');
    expect(page).not.toContain('呢批');
    expect(page).not.toContain("createElement('details')");
    expect(page).toContain('shareSingleBtn');
    expect(page).toContain('shareBatchBtn');
  });

  it('configures 301 redirect from /tools/text-helper/ to /tools/amount-in-words/', () => {
    const redirects = readFileSync(resolve(process.cwd(), 'public/_redirects'), 'utf8');
    expect(redirects).toContain('/tools/text-helper /tools/amount-in-words/ 301');
    expect(redirects).toContain('/tools/text-helper/ /tools/amount-in-words/ 301');

    const legacyPage = readFileSync(resolve(process.cwd(), 'src/pages/tools/text-helper.astro'), 'utf8');
    expect(legacyPage).toContain('/tools/amount-in-words/');
  });
});
