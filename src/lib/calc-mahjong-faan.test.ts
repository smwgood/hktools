import { describe, expect, it } from 'vitest';
import { calcMahjongFaan } from './calc-mahjong-faan';

describe('calcMahjongFaan', () => {
  it('預設開頁(未剔牌型、自摸)：自動加自摸 1 番，半辣每份 $4，三家各畀共收 $12', () => {
    const res = calcMahjongFaan({
      selectedIds: [],
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: 'half',
      customBase3: 16,
      capFaan: 10,
      winMode: 'zimo',
    });
    expect(res.valid).toBe(true);
    expect(res.rawFaan).toBe(1);
    expect(res.effectiveFaan).toBe(1);
    expect(res.perShare).toBe(4);
    expect(res.winnerTotal).toBe(12);
    expect(res.keyLine).toBe('1番，半辣3番$16，自摸三家各一份：每份$4，共收$12');
    expect(res.keyLine).not.toMatch(/\([^)]*\(/);
    expect(res.copyText).not.toMatch(/\([^)]*\(/);
    expect(res.shareText).not.toMatch(/\([^)]*\(/);
    expect(res.plain).toContain('自動決定');
  });

  it('雞糊自摸維持 0 番：半辣每份 $2，三家共收 $6', () => {
    const res = calcMahjongFaan({
      selectedIds: ['chicken'],
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: 'half',
      customBase3: 16,
      capFaan: 10,
      winMode: 'zimo',
    });
    expect(res.valid).toBe(true);
    expect(res.rawFaan).toBe(0);
    expect(res.effectiveFaan).toBe(0);
    expect(res.perShare).toBe(2);
    expect(res.winnerTotal).toBe(6);
    expect(res.plain).toContain('雞糊唔另加自摸番');
  });

  it('混一色(3) + 門清(1) + 自摸(自動1) = 5 番；半辣每份 $64，自摸三家共 $192', () => {
    const res = calcMahjongFaan({
      selectedIds: ['mixedflush', 'menqing'],
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: 'half',
      customBase3: 16,
      capFaan: 10,
      winMode: 'zimo',
    });
    expect(res.valid).toBe(true);
    expect(res.rawFaan).toBe(5);
    expect(res.effectiveFaan).toBe(5);
    expect(res.perShare).toBe(64);
    expect(res.winnerTotal).toBe(192);
    expect(res.math).toContain('1+3+1=5番');
  });

  it('清一色(7) + 自摸(自動1) = 8 番，半辣每份 $512', () => {
    const res = calcMahjongFaan({
      selectedIds: ['pureflush'],
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: 'half',
      customBase3: 16,
      capFaan: 10,
      winMode: 'zimo',
    });
    expect(res.valid).toBe(true);
    expect(res.effectiveFaan).toBe(8);
    expect(res.perShare).toBe(512);
    expect(res.winnerTotal).toBe(1536);
  });

  it('清一色(7 番) 出沖半銃一辣(3 番 $32)：唔加自摸番，每份 $512，共收 $2,048', () => {
    const res = calcMahjongFaan({
      selectedIds: ['pureflush'],
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: 'full',
      customBase3: 32,
      capFaan: 10,
      winMode: 'discard-half',
    });
    expect(res.valid).toBe(true);
    expect(res.effectiveFaan).toBe(7);
    expect(res.perShare).toBe(512);
    expect(res.winnerTotal).toBe(2048);
  });

  it('十三么例牌唔疊加其他番亦唔另加自摸番，預設 10 番封頂', () => {
    const capped = calcMahjongFaan({
      selectedIds: ['thirteenorphans', 'menqing'],
      fanziCount: 2,
      flowerCount: 1,
      stakeMode: 'half',
      customBase3: 16,
      capFaan: 10,
      winMode: 'zimo',
    });
    expect(capped.valid).toBe(true);
    expect(capped.isLimitHand).toBe(true);
    expect(capped.rawFaan).toBe(13);
    expect(capped.effectiveFaan).toBe(10);
    expect(capped.isCapped).toBe(true);
    expect(capped.warnings.some((w) => w.includes('唔再疊加'))).toBe(true);
    expect(capped.perShare).toBe(2048);

    // 封頂設為 0 代表唔封頂 -> 13 番
    const uncapped = calcMahjongFaan({
      selectedIds: ['thirteenorphans'],
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: 'half',
      customBase3: 16,
      capFaan: 0,
      winMode: 'zimo',
    });
    expect(uncapped.effectiveFaan).toBe(13);
    expect(uncapped.isCapped).toBe(false);
    expect(uncapped.perShare).toBe(16384);
  });

  it('出沖全銃：唔加自摸番，出沖者包 3 份，其餘 2 家 $0', () => {
    const res = calcMahjongFaan({
      selectedIds: ['mixedflush'],
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: 'half',
      customBase3: 16,
      capFaan: 10,
      winMode: 'discard-full',
    });
    expect(res.effectiveFaan).toBe(3);
    expect(res.perShare).toBe(16);
    expect(res.payouts[0].amount).toBe(48);
    expect(res.payouts[1].amount).toBe(0);
    expect(res.winnerTotal).toBe(48);
  });

  it('自訂 3 番金額與不合邏輯衝突提示', () => {
    const res = calcMahjongFaan({
      selectedIds: ['chicken', 'pureflush', 'mixedflush', 'noflower'],
      fanziCount: 0,
      flowerCount: 1,
      stakeMode: 'custom',
      customBase3: 20,
      capFaan: 10,
      winMode: 'discard-half',
    });
    expect(res.valid).toBe(true);
    expect(res.warnings.some((w) => w.includes('雞糊'))).toBe(true);
    expect(res.warnings.some((w) => w.includes('無花'))).toBe(true);
    expect(res.warnings.some((w) => w.includes('清一色'))).toBe(true);
  });

  it('無效底注或負數封頂會返回錯誤', () => {
    expect(
      calcMahjongFaan({
        selectedIds: [],
        fanziCount: 0,
        flowerCount: 0,
        stakeMode: 'custom',
        customBase3: 0,
        capFaan: 10,
        winMode: 'zimo',
      }).valid
    ).toBe(false);
    expect(
      calcMahjongFaan({
        selectedIds: [],
        fanziCount: 0,
        flowerCount: 0,
        stakeMode: 'half',
        customBase3: 16,
        capFaan: -1,
        winMode: 'zimo',
      }).valid
    ).toBe(false);
  });
});
