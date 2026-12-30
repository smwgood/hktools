import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  calcRoomSplit,
  calcMultiRoomSplit,
  calcNightsFromDates,
  buildCalcStepsContent,
  buildRoomSplitSummary,
  buildPersonWhatsAppMessage,
  formatUkDate,
} from './calc-room-split';

describe('calcRoomSplit', () => {
  it('有人只住部分晚數及不同權重時按比例公平分攤', () => {
    const res = calcRoomSplit(3000, [
      { id: '1', name: '阿明', nights: 3, weight: 1 },
      { id: '2', name: '阿強', nights: 2, weight: 1 },
      { id: '3', name: '小童', nights: 2, weight: 0.5 },
    ]);
    expect(res.valid).toBe(true);
    expect(res.totalUnits).toBe(6);
    expect(res.shares.map((s) => s.shareAmount)).toEqual([1500, 1000, 500]);
    expect(res.sumCheck).toBe(3000);
  });

  it('總權重為0或0/負數總額防除零', () => {
    const zeroWeight = calcRoomSplit(2000, [
      { id: '1', name: 'A', nights: 0, weight: 1 },
      { id: '2', name: 'B', nights: 2, weight: 0 },
    ]);
    expect(zeroWeight.valid).toBe(false);
    expect(zeroWeight.sumCheck).toBe(0);

    const negTotal = calcRoomSplit(-500, [{ id: '1', name: 'A', nights: 2, weight: 1 }]);
    expect(negTotal.valid).toBe(false);
  });

  it('墊付淨額與最少轉帳清單計算準確', () => {
    const res = calcRoomSplit(3000, [
      { id: '1', name: '阿明', nights: 1, weight: 1, paidAmount: 3000 },
      { id: '2', name: '阿強', nights: 1, weight: 1, paidAmount: 0 },
      { id: '3', name: '阿華', nights: 1, weight: 1, paidAmount: 0 },
    ]);
    expect(res.shares.map((s) => s.netAmount)).toEqual([2000, -1000, -1000]);
    expect(res.transfers).toHaveLength(2);
    expect(res.transfers[0]).toMatchObject({ fromName: '阿強', toName: '阿明', amount: 1000 });
    expect(res.transfers[1]).toMatchObject({ fromName: '阿華', toName: '阿明', amount: 1000 });
  });

  it('進位至$1預設:差額由墊付最多人吸收且總核對相等', () => {
    const res = calcRoomSplit(
      1000,
      [
        { id: '1', name: '阿明', nights: 1, weight: 1, paidAmount: 1000 },
        { id: '2', name: '阿強', nights: 1, weight: 1, paidAmount: 0 },
        { id: '3', name: '阿華', nights: 1, weight: 1, paidAmount: 0 },
      ],
      { roundingMode: 'round1' },
    );
    // exact: 333.34, 333.33, 333.33 -> non-absorbers ceil to 334, 334 -> absorber gets 332
    expect(res.roundingAbsorberName).toBe('阿明');
    expect(res.shares[1].shareAmount).toBe(334);
    expect(res.shares[2].shareAmount).toBe(334);
    expect(res.shares[0].shareAmount).toBe(332);
    expect(res.sumCheck).toBe(1000);
    expect(res.exactSumCheck).toBe(1000);
    expect(res.roundingDiff).toBeGreaterThan(0);
  });

  it('多房分攤+共用早餐稅費按金(獨立)+加床固定費', () => {
    const res = calcMultiRoomSplit({
      rooms: [
        { id: 'r1', name: '海景大床房', totalAmount: 2000, nights: 2 },
        { id: 'r2', name: '雙床房', totalAmount: 1600, nights: 2 },
      ],
      members: [
        { id: 'm1', name: '阿明', nights: 2, weight: 1, roomId: 'r1', paidAmount: 4200 },
        { id: 'm2', name: '阿珍', nights: 2, weight: 1, roomId: 'r1' },
        { id: 'm3', name: '阿強', nights: 2, weight: 1, roomId: 'r2' },
        { id: 'm4', name: '阿華', nights: 2, weight: 1, roomId: 'r2', extraBedFee: 200 },
      ],
      extras: { breakfast: 400, taxes: 0, deposit: 1000 },
      roundingMode: 'exact',
    });
    expect(res.valid).toBe(true);
    expect(res.roomOnlyTotal).toBe(3600);
    expect(res.extraBedTotal).toBe(200);
    expect(res.sharedBreakfastTotal).toBe(400);
    expect(res.depositTotal).toBe(1000);
    // Grand total excludes deposit: 3600 + 200 + 400 = 4200
    expect(res.totalAmount).toBe(4200);
    expect(res.sumCheck).toBe(4200);
    // m1=1000+100=1100, m2=1100, m3=800+100=900, m4=800+200+100=1100
    expect(res.shares.map((s) => s.shareAmount)).toEqual([1100, 1100, 900, 1100]);
  });

  it('外幣換算(用戶自填匯率與信用卡手續費)', () => {
    const res = calcRoomSplit(
      20000,
      [
        { id: '1', name: '阿明', nights: 2, weight: 1, paidAmount: 20000 },
        { id: '2', name: '阿強', nights: 2, weight: 1 },
      ],
      {
        roundingMode: 'exact',
        fx: { enabled: true, currencyCode: 'JPY', fxRate: 0.052, cardFeePercent: 2 },
      },
    );
    expect(res.fxEnabled).toBe(true);
    expect(res.currencyCode).toBe('JPY');
    // 10000 JPY * 0.052 * 1.02 = 530.40 HKD
    expect(res.shares[1].hkdShareAmount).toBe(530.4);
    expect(res.transfers[0].hkdAmount).toBe(530.4);
  });

  it('產生WhatsApp明細文字及收款資料絕對唔入公開分享摘要', () => {
    const res = calcRoomSplit(
      1000,
      [
        { id: '1', name: '阿明', nights: 1, weight: 1, paidAmount: 1000 },
        { id: '2', name: '阿強', nights: 1, weight: 1 },
      ],
      { roundingMode: 'exact' },
    );
    const publicSummary = buildRoomSplitSummary(res);
    expect(publicSummary).toContain('夾酒店房錢明細');
    expect(publicSummary).toContain('阿明');
    expect(publicSummary).toContain('$500.00');
    expect(publicSummary).not.toContain('FPS');
    expect(publicSummary).not.toContain('PayMe');
    expect(publicSummary).not.toContain('91234567');

    // Per-person WA message includes payee info ONLY for local manual copy
    const msg = buildPersonWhatsAppMessage(
      res.shares[1],
      res,
      {
        payeeName: '阿明',
        fpsInfo: '91234567',
        paymeInfo: 'payme.hsbc/demo',
        hotelName: '東京酒店',
        checkIn: '2026-12-27',
        checkOut: '2026-12-29',
      },
      res.transfers,
    );
    expect(msg).toContain('東京酒店');
    expect(msg).toContain('27/12/2026至29/12/2026');
    expect(msg).toContain('FPS：91234567');
    expect(msg).toContain('PayMe：payme.hsbc/demo');
  });

  it('英式日期與入住退房晚數自動計算', () => {
    expect(formatUkDate('2026-12-27')).toBe('27/12/2026');
    expect(calcNightsFromDates('2026-12-27', '2026-12-30')).toBe(3);
    expect(calcNightsFromDates('2026-12-30', '2026-12-27')).toBe(0);
  });

  it('多房逐房分攤等式成立(唔用單房全團公式套多房)', () => {
    const res = calcMultiRoomSplit({
      rooms: [
        { id: 'r1', name: '海景大床房', totalAmount: 2000, nights: 2 },
        { id: 'r2', name: '雙床房', totalAmount: 1600, nights: 2 },
      ],
      members: [
        { id: 'm1', name: '成員A', nights: 3, weight: 1, roomId: 'r1', paidAmount: 3000 },
        { id: 'm2', name: '成員B', nights: 2, weight: 1, roomId: 'r1' },
        { id: 'm3', name: '小童/加床', nights: 2, weight: 0.5, roomId: 'r2' },
      ],
      roundingMode: 'exact',
    });
    expect(res.roomBreakdowns).toHaveLength(2);
    expect(res.roomBreakdowns[0].subtotalCheck).toBe(2000);
    expect(res.roomBreakdowns[1].subtotalCheck).toBe(1600);
    const steps = buildCalcStepsContent(res);
    expect(steps.math).toContain('【海景大床房】房費=2000，該房總人晚=3×1+2×1=5');
    expect(steps.math).toContain('【雙床房】房費=1600，該房總人晚=2×0.5=1');
    expect(steps.math).toContain('小計核對：1200+800=2000');
    expect(steps.math).toContain('最少筆數證明：');
    expect(steps.math).toContain('核對：Σ精確應付=1200+800+1600=3600');
    // 成員A晚數(3)同海景大床房(2)唔一致必須警告
    expect(res.nightMismatchWarnings.length).toBe(1);
    expect(res.nightMismatchWarnings[0]).toContain('成員A');
    expect(res.nightMismatchWarnings[0]).toContain('海景大床房');
  });

  it('墊付不足尚欠提示與墊付多過提示', () => {
    const under = calcRoomSplit(
      3600,
      [
        { id: '1', name: '阿明', nights: 2, weight: 1, paidAmount: 3000 },
        { id: '2', name: '阿強', nights: 2, weight: 1, paidAmount: 0 },
      ],
      { roundingMode: 'exact' },
    );
    expect(under.paidStatus).toBe('underpaid');
    expect(under.paidDiff).toBe(-600);
    expect(buildRoomSplitSummary(under)).toContain('尚欠幫手畀住先$600.00');
    expect(buildPersonWhatsAppMessage(under.shares[1], under, {}, under.transfers)).toContain('尚欠幫手畀住先$600.00');

    const over = calcRoomSplit(
      2000,
      [
        { id: '1', name: '阿明', nights: 2, weight: 1, paidAmount: 2500 },
        { id: '2', name: '阿強', nights: 2, weight: 1, paidAmount: 0 },
      ],
      { roundingMode: 'exact' },
    );
    expect(over.paidStatus).toBe('overpaid');
    expect(over.paidDiff).toBe(500);
    expect(buildRoomSplitSummary(over)).toContain('多過總額$500.00');
    expect(buildPersonWhatsAppMessage(over.shares[1], over, {}, over.transfers)).toContain('多過總額$500.00');
  });

  it('room-split-calc頁面檢查:私隱提示與互連連結', () => {
    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/room-split-calc.astro'), 'utf8');
    expect(page).toContain('未連稅？先計實付總額');
    expect(page).toContain('/tools/hotel-cost-calc/');
    expect(page).toContain("relatedToolIds={['hotel-cost-calc', 'trip-budget', 'split-bill', 'world-clock']}");
    // 私隱句統一放頁底(ToolLayout自動輸出一次)，唔再喺頁面重複
    expect(page).not.toContain('唔會放入分享連結');
    expect(page).not.toContain('傳送去GA4');
  });
});
