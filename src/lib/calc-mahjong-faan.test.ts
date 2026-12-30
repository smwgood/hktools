import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  FULL_SPICY_POINTS,
  HALF_SPICY_POINTS,
  calcMahjongFaan,
  formatMahjongMoney,
} from './calc-mahjong-faan';

describe('calcMahjongFaan (香港枱面底注與半辣上/辣辣上)', () => {
  it('鎖死基本點表(0至13番)', () => {
    expect([...HALF_SPICY_POINTS]).toEqual([1, 2, 4, 8, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384]);
    expect([...FULL_SPICY_POINTS]).toEqual([1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192]);
  });

  it('金額格式：整數唔顯示小數位、有毫顯示到毫、有仙顯示到仙', () => {
    expect(formatMahjongMoney(4)).toBe('$4');
    expect(formatMahjongMoney(1024)).toBe('$1,024');
    expect(formatMahjongMoney(0.5)).toBe('$0.5');
    expect(formatMahjongMoney(1.5)).toBe('$1.5');
    expect(formatMahjongMoney(0.25)).toBe('$0.25');
  });

  it('二五雞半辣上3番自摸：每家$4，共收$12', () => {
    const res = calcMahjongFaan({
      selectedIds: ['menqing', 'noflower'], // 1+1 + auto zimo 1 = 3番
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: '25c',
      scaleMode: 'half-spicy',
      customChicken: 0.25,
      capFaan: 10,
      winMode: 'zimo',
    });
    expect(res.valid).toBe(true);
    expect(res.effectiveFaan).toBe(3);
    expect(res.basePoints).toBe(8);
    expect(res.perShare).toBe(2);
    expect(res.payouts[0].amount).toBe(4);
    expect(res.winnerTotal).toBe(12);
    expect(res.keyLine).toBe('3番，二五雞半辣上，自摸每家畀$4，食糊者共收$12');
    expect(res.copyText).not.toContain('一辣');
    expect(res.copyText).not.toContain('半辣3番$16');
  });

  it('二五雞半辣上3番全銃(出銃全畀)/半銃(出銃雙倍)', () => {
    const full = calcMahjongFaan({
      selectedIds: ['mixedflush'],
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: '25c',
      scaleMode: 'half-spicy',
      customChicken: 0.25,
      capFaan: 10,
      winMode: 'discard-full',
    });
    expect(full.effectiveFaan).toBe(3);
    expect(full.perShare).toBe(2);
    expect(full.payouts[0].amount).toBe(8);
    expect(full.payouts[1].amount).toBe(0);
    expect(full.winnerTotal).toBe(8);

    const half = calcMahjongFaan({
      selectedIds: ['mixedflush'],
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: '25c',
      scaleMode: 'half-spicy',
      customChicken: 0.25,
      capFaan: 10,
      winMode: 'discard-half',
    });
    expect(half.payouts[0].amount).toBe(4);
    expect(half.payouts[1].amount).toBe(2);
    expect(half.winnerTotal).toBe(8);
  });

  it('二五雞半辣上/辣辣上5番自摸', () => {
    const half = calcMahjongFaan({
      selectedIds: ['mixedflush', 'menqing'], // 3+1 + zimo 1 = 5番
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: '25c',
      scaleMode: 'half-spicy',
      customChicken: 0.25,
      capFaan: 10,
      winMode: 'zimo',
    });
    expect(half.effectiveFaan).toBe(5);
    expect(half.perShare).toBe(6);
    expect(half.payouts[0].amount).toBe(12);
    expect(half.winnerTotal).toBe(36);

    const full = calcMahjongFaan({
      selectedIds: ['mixedflush', 'menqing'],
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: '25c',
      scaleMode: 'full-spicy',
      customChicken: 0.25,
      capFaan: 10,
      winMode: 'zimo',
    });
    expect(full.effectiveFaan).toBe(5);
    expect(full.perShare).toBe(8);
    expect(full.payouts[0].amount).toBe(16);
    expect(full.winnerTotal).toBe(48);
  });

  it('五一半辣上8番一份$32；一二蚊半辣上10番一份$128；一二蚊辣辣上10番封頂10一份$1024', () => {
    const r8 = calcMahjongFaan({
      selectedIds: ['pureflush'], // 7 + zimo 1 = 8番
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: '50c',
      scaleMode: 'half-spicy',
      customChicken: 0.5,
      capFaan: 10,
      winMode: 'zimo',
    });
    expect(r8.effectiveFaan).toBe(8);
    expect(r8.perShare).toBe(32);

    const r10Half = calcMahjongFaan({
      selectedIds: ['allhonors'], // 10番
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: '100c',
      scaleMode: 'half-spicy',
      customChicken: 1,
      capFaan: 10,
      winMode: 'discard-half',
    });
    expect(r10Half.effectiveFaan).toBe(10);
    expect(r10Half.perShare).toBe(128);

    const r10Full = calcMahjongFaan({
      selectedIds: ['thirteenorphans'], // 13番 capped at 10
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: '100c',
      scaleMode: 'full-spicy',
      customChicken: 1,
      capFaan: 10,
      winMode: 'zimo',
    });
    expect(r10Full.isCapped).toBe(true);
    expect(r10Full.effectiveFaan).toBe(10);
    expect(r10Full.perShare).toBe(1024);
  });

  it('雞糊0番二五雞自摸：每家$0.5，共收$1.5', () => {
    const res = calcMahjongFaan({
      selectedIds: ['chicken'],
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: '25c',
      scaleMode: 'half-spicy',
      customChicken: 0.25,
      capFaan: 10,
      winMode: 'zimo',
    });
    expect(res.effectiveFaan).toBe(0);
    expect(res.basePoints).toBe(1);
    expect(res.perShare).toBe(0.25);
    expect(res.payouts[0].amount).toBe(0.5);
    expect(res.winnerTotal).toBe(1.5);
    expect(res.keyLine).toBe('0番，二五雞半辣上，自摸每家畀$0.5，食糊者共收$1.5');
  });

  it('花么九4番五一半辣上全銃出銃$32；花么九加混一色衝突提示', () => {
    const ok = calcMahjongFaan({
      selectedIds: ['mixedterminals'],
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: '50c',
      scaleMode: 'half-spicy',
      customChicken: 0.5,
      capFaan: 10,
      winMode: 'discard-full',
    });
    expect(ok.valid).toBe(true);
    expect(ok.hasConflict).toBe(false);
    expect(ok.effectiveFaan).toBe(4);
    expect(ok.basePoints).toBe(16);
    expect(ok.perShare).toBe(8);
    expect(ok.payouts[0].amount).toBe(32);
    expect(ok.winnerTotal).toBe(32);

    const conflict = calcMahjongFaan({
      selectedIds: ['mixedterminals', 'mixedflush'],
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: '50c',
      scaleMode: 'half-spicy',
      customChicken: 0.5,
      capFaan: 10,
      winMode: 'discard-full',
    });
    expect(conflict.hasConflict).toBe(true);
    expect(conflict.warnings.some((w) => w.includes('花么九') && w.includes('混一色'))).toBe(true);
  });

  it('用戶可見文案無「門清」「清么九」「食出銃」(keywords除外)', () => {
    const ts = readFileSync(resolve(process.cwd(), 'src/lib/calc-mahjong-faan.ts'), 'utf8');
    const astro = readFileSync(resolve(process.cwd(), 'src/pages/tools/mahjong-faan.astro'), 'utf8');
    const meta = readFileSync(resolve(process.cwd(), 'src/lib/calc-steps-meta.ts'), 'utf8');
    const mfMeta = (meta.match(/'mahjong-faan':\s*\{[\s\S]*?\},/) || [''])[0];
    for (const bad of ['門清', '清么九', '食出銃']) {
      expect(ts, `calc-mahjong-faan.ts contains ${bad}`).not.toContain(bad);
      expect(astro, `mahjong-faan.astro contains ${bad}`).not.toContain(bad);
      expect(mfMeta, `calc-steps-meta.ts mahjong-faan contains ${bad}`).not.toContain(bad);
    }
  });

  it('無效自訂雞糊底注或負數封頂返回錯誤', () => {
    expect(
      calcMahjongFaan({
        selectedIds: [],
        fanziCount: 0,
        flowerCount: 0,
        stakeMode: 'custom',
        scaleMode: 'half-spicy',
        customChicken: 0,
        capFaan: 10,
        winMode: 'zimo',
      }).valid
    ).toBe(false);
    expect(
      calcMahjongFaan({
        selectedIds: [],
        fanziCount: 0,
        flowerCount: 0,
        stakeMode: '25c',
        scaleMode: 'half-spicy',
        customChicken: 0.25,
        capFaan: -1,
        winMode: 'zimo',
      }).valid
    ).toBe(false);
  });
});
