import { describe, it, expect } from 'vitest';
import {
  buildSingleOrder,
  buildGroupOrderText,
  buildOrderShareText,
  escapeHtml,
} from './calc-cct-order';

describe('calcCctOrder', () => {
  it('1. 凍檸檬茶＋少甜＋走冰 →「凍檸茶 少甜 走冰」', () => {
    const res = buildSingleOrder({
      drinkId: 'lemon-tea',
      temp: 'iced',
      sweetMilk: 'less-sweet',
      ice: 'no-ice',
    });
    expect(res.shorthand).toBe('凍檸茶 少甜 走冰');
    expect(res.spoken).toBe('唔該，一杯凍檸檬茶，少甜，走冰。');
    expect(res.showIce).toBe(true);
    expect(res.explanations.some((e) => e.includes('少甜'))).toBe(true);
    expect(res.explanations.some((e) => e.includes('走冰'))).toBe(true);
  });

  it('2. 熱咖啡＋飛沙走奶 →「熱啡 飛沙走奶」', () => {
    const res = buildSingleOrder({
      drinkId: 'coffee',
      temp: 'hot',
      sweetMilk: 'fei-sa-zau-nai',
      ice: 'no-ice',
    });
    expect(res.shorthand).toBe('熱啡 飛沙走奶');
    expect(res.showIce).toBe(false);
    expect(res.ice).toBe('normal');
    expect(res.explanations.some((e) => e.includes('唔加糖、唔加奶'))).toBe(true);
  });

  it('3. 茶走解釋清楚用煉奶代替淡奶同糖', () => {
    const res = buildSingleOrder({
      drinkId: 'cha-zau',
      temp: 'hot',
      sweetMilk: 'less-sweet',
      ice: 'normal',
    });
    expect(res.sweetMilk).toBe('normal');
    expect(res.explanations.some((e) => e.includes('煉奶代替淡奶同糖'))).toBe(true);
  });

  it('4. 鹹檸七唔會出現熱飲怪組合；熱飲自動隱藏冰量', () => {
    const s7 = buildSingleOrder({
      drinkId: 'salted-lemon-7',
      temp: 'hot',
      sweetMilk: 'normal',
      ice: 'less-ice',
    });
    expect(s7.temp).toBe('iced');
    expect(s7.shorthand).toBe('鹹檸七 少冰');

    const extraIce = buildSingleOrder({
      drinkId: 'lemon-tea',
      temp: 'iced',
      sweetMilk: 'less-sweet',
      ice: 'extra-ice',
    });
    expect(extraIce.shorthand).toBe('凍檸茶 少甜 多冰');
    expect(extraIce.explanations.some((e) => e.includes('多冰'))).toBe(true);

    const hotTea = buildSingleOrder({
      drinkId: 'milk-tea',
      temp: 'hot',
      sweetMilk: 'normal',
      ice: 'no-ice',
    });
    expect(hotTea.showIce).toBe(false);
    expect(hotTea.shorthand).toBe('熱奶茶');
  });

  it('5. 食物要求過濾唔合理組合；多人落單清單正確輸出', () => {
    const order = buildSingleOrder(
      { drinkId: 'lemon-tea', temp: 'iced', sweetMilk: 'less-sweet', ice: 'no-ice' },
      { foodId: 'pineapple-bun', mods: ['noodle-firm', 'no-scallion'] }
    );
    expect(order.foodShorthand).toBe('菠蘿油');

    const listText = buildGroupOrderText([
      {
        id: 'g1',
        guestName: '阿明',
        drink: { drinkId: 'lemon-tea', temp: 'iced', sweetMilk: 'less-sweet', ice: 'no-ice' },
        food: { foodId: 'satay-beef-noodle', mods: ['noodle-firm', 'no-scallion'] },
        note: '少辣',
      },
      {
        id: 'g2',
        guestName: '小美',
        drink: { drinkId: 'cha-zau', temp: 'hot', sweetMilk: 'normal', ice: 'normal' },
      },
    ]);
    expect(listText).toContain('1. 阿明：凍檸茶 少甜 走冰 / 沙牛麵 麵爽 走青(少辣)');
    expect(listText).toContain('2. 小美：熱茶走');
  });

  it('6. 自訂備註 escape；分享文字不含自訂備註且 UTM URL 乾淨', () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'
    );

    const share = buildOrderShareText({
      drinkId: 'lemon-tea',
      temp: 'iced',
      sweetMilk: 'less-sweet',
      ice: 'no-ice',
    });
    expect(share).toContain(
      'https://www.852kit.com/tools/cha-chaan-teng-order/?utm_source=share&utm_medium=referral&utm_campaign=cha-chaan-teng-order'
    );
    const urlMatch = share.match(/https:\/\/\S+/);
    expect(urlMatch).toBeTruthy();
    expect(new URL(urlMatch![0]).search).toBe(
      '?utm_source=share&utm_medium=referral&utm_campaign=cha-chaan-teng-order'
    );
  });
});
