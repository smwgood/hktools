import { describe, it, expect } from 'vitest';
import {
  calcCourtSplit,
  calcProratedCourtSplit,
  buildCourtSplitSummary,
  buildProratedCourtSummary,
  buildCourtShareText,
} from './calc-court-split';

describe('calcCourtSplit (equal mode)', () => {
  it('正常計算場租+波錢+雜費，整數唔顯示.00', () => {
    const res = calcCourtSplit({
      courtFee: 236,
      ballFee: 140,
      extraFee: 24,
      players: 8,
      rounding: 'ceil-1',
    });

    expect(res.valid).toBe(true);
    expect(res.total).toBe(400);
    expect(res.perPlayer).toBe(50);
    expect(res.diff).toBe(0);
    expect(res.diffNote).toBe('剛好平分，無尾數差額');
  });

  it('不進位(精確至仙)差額為-$0.02時唔會誤寫剛好平分', () => {
    const res = calcCourtSplit({
      courtFee: 100,
      ballFee: 0,
      extraFee: 0,
      players: 3,
      rounding: 'none',
    });

    expect(res.valid).toBe(true);
    expect(res.perPlayerCents).toBe(3333);
    expect(res.collectedTotalCents).toBe(9999);
    expect(res.diffCents).toBe(-1);
    expect(res.diffNote).not.toContain('剛好平分');
    expect(res.diffNote).toContain('少收');
    const summary = buildCourtSplitSummary(res);
    expect(summary).toContain('$33.33');
    expect(summary).not.toContain('剛好平分');
  });

  it('支援進位至$0.1、$1及$5', () => {
    const ceil01 = calcCourtSplit({
      courtFee: 100,
      ballFee: 0,
      extraFee: 0,
      players: 3,
      rounding: 'ceil-0.1',
    });
    expect(ceil01.perPlayerCents).toBe(3340);
    expect(ceil01.diffCents).toBe(20);

    const ceil1 = calcCourtSplit({
      courtFee: 118,
      ballFee: 90,
      extraFee: 0,
      players: 6,
      rounding: 'ceil-1',
    });
    expect(ceil1.total).toBe(208);
    expect(ceil1.perPlayer).toBe(35);
    expect(ceil1.diff).toBe(2);
    expect(ceil1.diffNote).toContain('多收');

    const ceil5 = calcCourtSplit({
      courtFee: 236,
      ballFee: 80,
      extraFee: 0,
      players: 6,
      rounding: 'ceil-5',
    });
    expect(ceil5.perPlayer).toBe(55);
    expect(ceil5.collectedTotal).toBe(330);
    expect(ceil5.diff).toBe(14);
  });

  it('人數0、6.5、負數或金額負數/空白一律報錯，唔會靜默改數', () => {
    expect(calcCourtSplit({ courtFee: 200, ballFee: 0, extraFee: 0, players: 0, rounding: 'ceil-1' }).valid).toBe(false);
    expect(calcCourtSplit({ courtFee: 200, ballFee: 0, extraFee: 0, players: 6.5, rounding: 'ceil-1' }).valid).toBe(false);
    expect(calcCourtSplit({ courtFee: -100, ballFee: 0, extraFee: 0, players: 4, rounding: 'ceil-1' }).valid).toBe(false);
    expect(calcCourtSplit({ courtFee: Number.NaN, ballFee: 0, extraFee: 0, players: 4, rounding: 'ceil-1' }).valid).toBe(false);
  });
});

describe('calcProratedCourtSplit (late/early mode)', () => {
  it('遲到早走按時數比例分攤，總和等於總開支+差額', () => {
    const res = calcProratedCourtSplit({
      courtFee: 300,
      ballFee: 0,
      extraFee: 0,
      totalHours: 2,
      players: [
        { name: '阿明', hours: 2 },
        { name: '阿強', hours: 1 },
      ],
      rounding: 'ceil-1',
    });

    expect(res.valid).toBe(true);
    expect(res.players[0].amount).toBe(200);
    expect(res.players[1].amount).toBe(100);
    expect(res.collectedTotalCents).toBe(res.totalCents + res.diffCents);
    expect(res.diffCents).toBe(0);
  });

  it('全員時數相同時結果等於均分', () => {
    const eq = calcCourtSplit({ courtFee: 236, ballFee: 100, extraFee: 0, players: 4, rounding: 'ceil-1' });
    const pro = calcProratedCourtSplit({
      courtFee: 236,
      ballFee: 100,
      extraFee: 0,
      totalHours: 2,
      players: [
        { hours: 2 },
        { hours: 2 },
        { hours: 2 },
        { hours: 2 },
      ],
      rounding: 'ceil-1',
    });

    expect(pro.valid).toBe(true);
    expect(pro.players.every((p) => p.amountCents === eq.perPlayerCents)).toBe(true);
    expect(pro.diffCents).toBe(eq.diffCents);
  });

  it('參與時數大過總時數或負數會報錯', () => {
    const over = calcProratedCourtSplit({
      courtFee: 200,
      ballFee: 0,
      extraFee: 0,
      totalHours: 2,
      players: [{ name: 'A', hours: 2.5 }],
      rounding: 'ceil-1',
    });
    expect(over.valid).toBe(false);
    expect(over.error).toContain('總時數');

    const neg = calcProratedCourtSplit({
      courtFee: 200,
      ballFee: 0,
      extraFee: 0,
      totalHours: 2,
      players: [{ name: 'A', hours: -1 }],
      rounding: 'ceil-1',
    });
    expect(neg.valid).toBe(false);
  });
});

describe('copy & share text format', () => {
  it('複製文字乾淨無網址且列齊場租/波錢/總開支；分享文字只包含一次UTM連結', () => {
    const res = calcCourtSplit({ courtFee: 236, ballFee: 100, extraFee: 24, players: 6, rounding: 'ceil-1' });
    const copy = buildCourtSplitSummary(res);
    expect(copy).toContain('場租：$236');
    expect(copy).toContain('波錢：$100');
    expect(copy).toContain('雜費：$24');
    expect(copy).toContain('總開支：$360');
    expect(copy).toContain('每人夾：$60');
    expect(copy).not.toContain('852kit.com');
    expect(copy).not.toContain('http');

    const share = buildCourtShareText(copy);
    expect(share).toContain('https://www.852kit.com/tools/court-split/?utm_source=share&utm_medium=referral&utm_campaign=court-split');
    expect(share.match(/852kit\.com/g)?.length).toBe(1);

    const pro = calcProratedCourtSplit({
      courtFee: 200,
      ballFee: 100,
      extraFee: 0,
      totalHours: 2,
      players: [{ name: '阿明', hours: 2 }, { name: '阿晴', hours: 1 }],
      rounding: 'ceil-1',
    });
    const proText = buildProratedCourtSummary(pro);
    expect(proText).toContain('阿明(2小時)：$200');
    expect(proText).toContain('阿晴(1小時)：$100');
    expect(proText).not.toContain('http');
  });

  it('無效結果時複製與分享文字均為空字串', () => {
    const bad = calcCourtSplit({ courtFee: 200, ballFee: 0, extraFee: 0, players: 0, rounding: 'ceil-1' });
    expect(buildCourtSplitSummary(bad)).toBe('');
    expect(buildCourtShareText('')).toBe('');
  });
});
