import { describe, it, expect } from 'vitest';
import { calcHotpotPlan, buildPartyListText } from './calc-hotpot-planner';

describe('calcHotpotPlanner', () => {
  it('0 人時所有份量為 0', () => {
    const res = calcHotpotPlan({
      mode: 'hotpot',
      adults: 0,
      children: 0,
      childWeight: 0.6,
      hours: 2.5,
    });
    expect(res.effectivePeople).toBe(0);
    expect(res.meatG).toBe(0);
    expect(res.drinksCans330).toBe(0);
  });

  it('成人加小童按權重計算份量（BBQ 肉類多於打邊爐）', () => {
    const hotpot = calcHotpotPlan({
      mode: 'hotpot',
      adults: 4,
      children: 2,
      childWeight: 0.5,
      hours: 2,
    });
    expect(hotpot.effectivePeople).toBe(5);
    expect(hotpot.meatG).toBeGreaterThan(0);

    const bbq = calcHotpotPlan({
      mode: 'bbq',
      adults: 4,
      children: 2,
      childWeight: 0.5,
      hours: 2,
    });
    expect(bbq.meatG).toBeGreaterThan(hotpot.meatG);
    expect(bbq.drinksMl).toBeGreaterThan(hotpot.drinksMl);
  });

  it('極短或極長時間會安全夾喺合理範圍', () => {
    const shortRes = calcHotpotPlan({
      mode: 'hotpot',
      adults: 4,
      children: 0,
      childWeight: 0.6,
      hours: 0.1,
    });
    const longRes = calcHotpotPlan({
      mode: 'hotpot',
      adults: 4,
      children: 0,
      childWeight: 0.6,
      hours: 24,
    });
    expect(longRes.meatG).toBeGreaterThan(shortRes.meatG);
    expect(Number.isFinite(longRes.meatG)).toBe(true);
  });

  it('產生可複製採購清單文字', () => {
    const input = { mode: 'hotpot' as const, adults: 4, children: 0, childWeight: 0.6, hours: 2.5 };
    const res = calcHotpotPlan(input);
    const text = buildPartyListText(input, res);
    expect(text).toContain('打邊爐採購清單');
    expect(text).toContain('司馬斤');
  });
});
