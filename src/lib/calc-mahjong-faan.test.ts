import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  FULL_SPICY_POINTS,
  HALF_SPICY_POINTS,
  buildReferenceTable,
  calcMahjongFaan,
  formatMahjongMoney,
  formatMahjongSpokenMoney,
  getMnemonic,
} from './calc-mahjong-faan';

describe('calcMahjongFaan (香港主流枱面預設、對照表、術語與衝突)', () => {
  it('鎖死基本點表(0至13番)', () => {
    expect([...HALF_SPICY_POINTS]).toEqual([1, 2, 4, 8, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384]);
    expect([...FULL_SPICY_POINTS]).toEqual([1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192]);
  });

  it('鎖死三張對照表(二五雞/五一/一二蚊 半辣上 3/8/10番)與自摸比例', () => {
    const t25 = buildReferenceTable('25c', 'half-spicy', 0.25, 10);
    expect([t25[3].fullDiscard, t25[8].fullDiscard, t25[10].fullDiscard]).toEqual([8, 64, 128]);

    const t50 = buildReferenceTable('50c', 'half-spicy', 0.5, 10);
    expect([t50[3].fullDiscard, t50[8].fullDiscard, t50[10].fullDiscard]).toEqual([16, 128, 256]);

    const t100 = buildReferenceTable('100c', 'half-spicy', 1, 10);
    expect([t100[3].fullDiscard, t100[8].fullDiscard, t100[10].fullDiscard]).toEqual([32, 256, 512]);

    for (const table of [t25, t50, t100]) {
      for (const row of table) {
        expect(row.zimoEach).toBeCloseTo(row.fullDiscard / 2, 5);
        expect(row.zimoTotal).toBeCloseTo(row.fullDiscard * 1.5, 5);
      }
    }
  });

  it('口訣跟底注切換，辣辣上與自訂隱藏', () => {
    expect(getMnemonic('25c', 'half-spicy')).toBe('3番8蚊、8番64、10番128');
    expect(getMnemonic('50c', 'half-spicy')).toBe('3番16、8番128、10番256');
    expect(getMnemonic('100c', 'half-spicy')).toBe('3番32、8番256、10番512');
    expect(getMnemonic('100c', 'full-spicy')).toBeNull();
    expect(getMnemonic('custom', 'half-spicy')).toBeNull();
  });

  it('口語毫/仙格式：無$0.25/$0.5/$1.5', () => {
    expect(formatMahjongSpokenMoney(0.25)).toBe('2毫半');
    expect(formatMahjongSpokenMoney(0.5)).toBe('5毫');
    expect(formatMahjongSpokenMoney(1.5)).toBe('一蚊五毫');
    expect(formatMahjongMoney(4)).toBe('$4');
    expect(formatMahjongMoney(1024)).toBe('$1,024');
  });

  it('預設示範：一二蚊半辣上混一色3番全銃，出銃$32共收$32', () => {
    const res = calcMahjongFaan({
      selectedIds: ['mixedflush'],
      fanziCount: 0,
      flowerCount: 0,
      stakeMode: '100c',
      scaleMode: 'half-spicy',
      customChicken: 1,
      capFaan: 10,
      winMode: 'discard-full',
    });
    expect(res.effectiveFaan).toBe(3);
    expect(res.payouts[0].amount).toBe(32);
    expect(res.winnerTotal).toBe(32);
    expect(res.keyLine).toBe('3番，一二蚊半辣上，全銃(出銃全畀)，出銃嗰家畀$32，食糊者共收$32');
  });

  it('花么九4番五一半辣上全銃出銃$32；花么九加混一色阻擋衝突', () => {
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
    expect(ok.hasBlockingConflict).toBe(false);
    expect(ok.effectiveFaan).toBe(4);
    expect(ok.payouts[0].amount).toBe(32);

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
    expect(conflict.hasBlockingConflict).toBe(true);
    expect(conflict.warnings.some((w) => w.includes('花么九') && w.includes('混一色'))).toBe(true);
  });

  it('用戶可見文案無「門清」「清么九」「食出銃」', () => {
    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/mahjong-faan.astro'), 'utf8');
    const calc = readFileSync(resolve(process.cwd(), 'src/lib/calc-mahjong-faan.ts'), 'utf8');
    const meta = readFileSync(resolve(process.cwd(), 'src/lib/calc-steps-meta.ts'), 'utf8');
    for (const bad of ['門清', '清么九', '食出銃']) {
      expect(page).not.toContain(bad);
      expect(calc).not.toContain(bad);
    }
    const mjMeta = (meta.match(/'mahjong-faan':\s*\{[\s\S]*?\},/) || [''])[0];
    for (const bad of ['門清', '清么九', '食出銃']) {
      expect(mjMeta).not.toContain(bad);
    }
  });
});
