import { describe, expect, it } from 'vitest';
import { calcDataSize } from './calc-data-size';

describe('calcDataSize', () => {
  it('guards 0 and negative values and zero speed', () => {
    expect(calcDataSize(-1, 'GB', 1024, 100).valid).toBe(false);
    const zeroVal = calcDataSize(0, 'GB', 1000, 100);
    expect(zeroVal.valid).toBe(true);
    expect(zeroVal.bytes).toBe(0);
    expect(zeroVal.transferSeconds).toBe(0);

    const zeroSpeed = calcDataSize(1, 'GB', 1000, 0);
    expect(zeroSpeed.transferSeconds).toBeNull();
  });

  it('converts accurately in binary (1024) and decimal (1000) bases', () => {
    const bin = calcDataSize(1, 'GB', 1024, 100);
    expect(bin.converted.MB).toBe(1024);
    expect(bin.converted.KB).toBe(1048576);

    const dec = calcDataSize(1, 'GB', 1000, 100);
    expect(dec.converted.MB).toBe(1000);
    expect(dec.converted.KB).toBe(1000000);
    // 1 GB = 1e9 bytes = 8e9 bits; at 100 Mbps = 80 seconds
    expect(dec.transferSeconds).toBeCloseTo(80, 5);
  });
});
