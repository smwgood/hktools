import { describe, it, expect } from 'vitest';
import { findClosestShoeSize } from './calc-shoe-size';

describe('calcShoeSize', () => {
  it('男女裝相同 CM 尺碼對照 US/EU 有合理差異', () => {
    const men25 = findClosestShoeSize('men', 'cm', 25);
    const women25 = findClosestShoeSize('women', 'cm', 25);

    expect(men25).not.toBeNull();
    expect(women25).not.toBeNull();
    expect(men25!.us).toBe(7);
    expect(women25!.us).toBe(8);
    expect(men25!.eu).toBe(40);
    expect(women25!.eu).toBe(39);
  });

  it('支援用 EU / US / UK 搵返對應 CM', () => {
    const menEu42 = findClosestShoeSize('men', 'eu', 42);
    expect(menEu42!.cm).toBe(26.5);
    expect(menEu42!.us).toBe(8.5);
  });

  it('超出範圍或無效輸入回傳 null', () => {
    expect(findClosestShoeSize('men', 'cm', 10)).toBeNull();
    expect(findClosestShoeSize('women', 'eu', 60)).toBeNull();
    expect(findClosestShoeSize('men', 'us', 0)).toBeNull();
    expect(findClosestShoeSize('men', 'cm', Number.NaN)).toBeNull();
  });
});
