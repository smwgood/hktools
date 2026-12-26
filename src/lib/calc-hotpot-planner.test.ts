import { describe, it, expect } from 'vitest';
import {
  calcPartyFoodPlan,
  calcHotpotPlan,
  buildPartyCopyText,
  buildPartyShareText,
  roundUpHalfCatty,
} from './calc-hotpot-planner';

describe('calcPartyFoodPlan v2', () => {
  it('0 人時標記 invalid 並清空份量', () => {
    const res = calcPartyFoodPlan({
      mode: 'hotpot',
      adults: 0,
      children: 0,
      childWeight: 0.6,
      hours: 2.5,
    });
    expect(res.valid).toBe(false);
    expect(res.effectivePeople).toBe(0);
    expect(buildPartyCopyText(res)).toBe('');
    expect(buildPartyShareText(res)).toBe('');
  });

  it('食量三檔(細食/正常/大食)按比例遞增', () => {
    const light = calcPartyFoodPlan({ mode: 'hotpot', adults: 4, children: 0, childWeight: 0.6, hours: 2.5, appetite: 'light' });
    const normal = calcPartyFoodPlan({ mode: 'hotpot', adults: 4, children: 0, childWeight: 0.6, hours: 2.5, appetite: 'normal' });
    const hearty = calcPartyFoodPlan({ mode: 'hotpot', adults: 4, children: 0, childWeight: 0.6, hours: 2.5, appetite: 'hearty' });
    expect(light.totalMeatG).toBeLessThan(normal.totalMeatG);
    expect(normal.totalMeatG).toBeLessThan(hearty.totalMeatG);
  });

  it('打邊爐：唔食牛人數轉配豬雞海鮮；素食人數轉配蔬菜菇類豆腐', () => {
    const allNormal = calcPartyFoodPlan({ mode: 'hotpot', adults: 4, children: 0, childWeight: 0.6, hours: 2.5 });
    const noBeefAll = calcPartyFoodPlan({ mode: 'hotpot', adults: 4, children: 0, childWeight: 0.6, hours: 2.5, noBeef: 4 });
    expect(noBeefAll.items.find((i) => i.id === 'beef')).toBeUndefined();
    const normalPork = allNormal.items.find((i) => i.id === 'pork')?.grams ?? 0;
    const noBeefPork = noBeefAll.items.find((i) => i.id === 'pork')?.grams ?? 0;
    expect(noBeefPork).toBeGreaterThan(normalPork);

    const allVeg = calcPartyFoodPlan({ mode: 'hotpot', adults: 4, children: 0, childWeight: 0.6, hours: 2.5, vegetarians: 4 });
    expect(allVeg.totalMeatG).toBe(0);
    const normalVeg = allNormal.items.find((i) => i.id === 'veg')?.grams ?? 0;
    const vegOnlyVeg = allVeg.items.find((i) => i.id === 'veg')?.grams ?? 0;
    expect(vegOnlyVeg).toBeGreaterThan(normalVeg);
  });

  it('BBQ 模式拆明細並包含炭及蜜糖醬料提示與330ml飲品', () => {
    const bbq = calcPartyFoodPlan({ mode: 'bbq', adults: 4, children: 2, childWeight: 0.5, hours: 2.5 });
    expect(bbq.valid).toBe(true);
    expect(bbq.items.some((i) => i.id === 'beef')).toBe(true);
    expect(bbq.items.some((i) => i.id === 'skewers')).toBe(true);
    expect(bbq.items.some((i) => i.id === 'bread')).toBe(true);
    expect(bbq.tips.join(' ')).toContain('炭');
    expect(bbq.items.find((i) => i.id === 'drinks')?.amountText).toContain('330ml');
  });

  it('燒味斬料：半斤進位、熟重標明及可選燒鵝(貴價)', () => {
    expect(roundUpHalfCatty(100)).toBe(0.5);
    expect(roundUpHalfCatty(305)).toBe(1);
    expect(roundUpHalfCatty(610)).toBe(1.5);

    const base = calcPartyFoodPlan({ mode: 'siu-mei', adults: 4, children: 0, childWeight: 0.6, hours: 2.5 });
    expect(base.items.some((i) => i.id === 'goose')).toBe(false);
    expect(base.items.some((i) => i.id === 'rice')).toBe(true);
    expect(base.tips.join(' ')).toContain('熟重');
    for (const item of base.items.filter((i) => i.halfCatty !== undefined)) {
      expect((item.halfCatty! * 2) % 1).toBe(0);
    }

    const withGoose = calcPartyFoodPlan({ mode: 'siu-mei', adults: 4, children: 0, childWeight: 0.6, hours: 2.5, includeGoose: true });
    expect(withGoose.items.some((i) => i.id === 'goose' && i.isPremium)).toBe(true);
  });

  it('複製清單乾淨無連結；分享文字含UTM連結且唔包人數參數於URL', () => {
    const plan = calcPartyFoodPlan({ mode: 'hotpot', adults: 4, children: 2, childWeight: 0.6, hours: 2.5 });
    const copy = buildPartyCopyText(plan);
    expect(copy).toContain('打邊爐份量清單');
    expect(copy).not.toContain('http');
    expect(copy).not.toContain('utm_source=share');

    const share = buildPartyShareText(plan);
    expect(share).toContain('打邊爐/BBQ燒烤/燒味斬料份量');
    expect(share).toContain('https://www.852kit.com/tools/hotpot-planner/?utm_source=share&utm_medium=referral&utm_campaign=hotpot-planner');
    expect(share).not.toContain('adults=');
  });

  it('向後相容舊 helper calcHotpotPlan', () => {
    const res = calcHotpotPlan({ mode: 'hotpot', adults: 4, children: 2, childWeight: 0.5, hours: 2 });
    expect(res.effectivePeople).toBe(5);
    expect(res.meatG).toBeGreaterThan(0);
  });
});
