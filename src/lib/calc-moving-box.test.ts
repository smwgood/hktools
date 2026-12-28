import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  BOX_SIZE_TABLE,
  UNIT_PRESETS,
  buildMovingQuoteText,
  calcMovingBoxes,
  pickStorageSize,
} from './calc-moving-box';

describe('calcMovingBoxes', () => {
  it('細單位預設與大單位梯級估算合理並附±20%範圍', () => {
    const studioPreset = UNIT_PRESETS.find((u) => u.id === 'studio')!;
    const small = calcMovingBoxes({
      areaSqft: studioPreset.areaSqft,
      rooms: studioPreset.rooms,
      people: studioPreset.people,
      bigItems: studioPreset.bigItems,
      clutter: 'mid',
      needStorage: true,
    });
    const large = calcMovingBoxes({
      areaSqft: 900,
      rooms: 3,
      people: 4,
      bigItems: 10,
      clutter: 'high',
      needStorage: true,
    });

    expect(small.valid).toBe(true);
    expect(large.valid).toBe(true);
    expect(large.totalBoxes).toBeGreaterThan(small.totalBoxes);
    expect(small.largeBoxes + small.mediumBoxes + small.smallBoxes).toBe(small.totalBoxes);
    expect(small.mediumBoxes).toBeLessThanOrEqual(small.largeBoxes);
    expect(large.mediumBoxes).toBeLessThanOrEqual(large.largeBoxes);
    expect(small.lowBoxes).toBeLessThan(small.totalBoxes);
    expect(small.highBoxes).toBeGreaterThan(small.totalBoxes);
    expect(large.suggestedStorageLabel).toContain('30平方呎以上');
  });

  it('尺寸表與倉型對照(20/25/30平方呎)齊全', () => {
    expect(BOX_SIZE_TABLE.map((r) => r.size)).toEqual(['大箱', '中箱', '細箱']);
    expect(pickStorageSize(18, 2)).toContain('20平方呎');
    expect(pickStorageSize(28, 4)).toContain('25平方呎');
    expect(pickStorageSize(36, 6)).toContain('30平方呎');
  });

  it('WhatsApp搬屋查詢摘要內容齊全且不預設假地址', () => {
    const res = calcMovingBoxes({ areaSqft: 460, rooms: 2, people: 3, bigItems: 6, needStorage: true });
    const text = buildMovingQuoteText({
      fromArea: '',
      toArea: '將軍澳',
      floorLift: '3樓無𨋢',
      parkingDist: '',
      disassemble: true,
      disposal: false,
      packingIns: true,
      res,
      bigItems: 6,
    });
    expect(text).toContain('請填舊址地區');
    expect(text).toContain('將軍澳');
    expect(text).toContain('3樓無𨋢');
    expect(text).toContain('需大型傢俬拆裝');
    expect(text).toContain('需查詢包裝/保險');
    expect(text).toContain(`${res.lowBoxes}–${res.highBoxes}個`);
  });

  it('0 或負數防錯及唔需要迷你倉提示', () => {
    const empty = calcMovingBoxes({ areaSqft: 0, rooms: -1, bigItems: 0, needStorage: false });
    expect(empty.valid).toBe(false);
    expect(empty.totalBoxes).toBe(0);

    const noStorage = calcMovingBoxes({ areaSqft: 400, rooms: 2, bigItems: 4, needStorage: false });
    expect(noStorage.suggestedStorageLabel).toContain('暫無需要');

    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/moving-box-calc.astro'), 'utf8');
    expect(page).toContain('furniture-lift-check');
    expect(page).toContain('area-converter');
    expect(page).toContain('paint-tile');
    expect(page).toContain('volumetric-weight');
    expect(page).toContain('紅白藍袋');
  });
});
