export type ShoeGender = 'men' | 'women';
export type ShoeScale = 'cm' | 'us' | 'uk' | 'eu';

export interface ShoeSizeRow {
  cm: number;
  us: number;
  uk: number;
  eu: number;
}

export const MEN_SHOE_SIZES: ShoeSizeRow[] = [
  { cm: 24.0, us: 6, uk: 5.5, eu: 38.5 },
  { cm: 24.5, us: 6.5, uk: 6, eu: 39 },
  { cm: 25.0, us: 7, uk: 6, eu: 40 },
  { cm: 25.5, us: 7.5, uk: 6.5, eu: 40.5 },
  { cm: 26.0, us: 8, uk: 7, eu: 41 },
  { cm: 26.5, us: 8.5, uk: 7.5, eu: 42 },
  { cm: 27.0, us: 9, uk: 8, eu: 42.5 },
  { cm: 27.5, us: 9.5, uk: 8.5, eu: 43 },
  { cm: 28.0, us: 10, uk: 9, eu: 44 },
  { cm: 28.5, us: 10.5, uk: 9.5, eu: 44.5 },
  { cm: 29.0, us: 11, uk: 10, eu: 45 },
  { cm: 29.5, us: 11.5, uk: 10.5, eu: 45.5 },
  { cm: 30.0, us: 12, uk: 11, eu: 46 },
];

export const WOMEN_SHOE_SIZES: ShoeSizeRow[] = [
  { cm: 22.0, us: 5, uk: 2.5, eu: 35.5 },
  { cm: 22.5, us: 5.5, uk: 3, eu: 36 },
  { cm: 23.0, us: 6, uk: 3.5, eu: 36.5 },
  { cm: 23.5, us: 6.5, uk: 4, eu: 37.5 },
  { cm: 24.0, us: 7, uk: 4.5, eu: 38 },
  { cm: 24.5, us: 7.5, uk: 5, eu: 38.5 },
  { cm: 25.0, us: 8, uk: 5.5, eu: 39 },
  { cm: 25.5, us: 8.5, uk: 6, eu: 40 },
  { cm: 26.0, us: 9, uk: 6.5, eu: 40.5 },
  { cm: 26.5, us: 9.5, uk: 7, eu: 41 },
  { cm: 27.0, us: 10, uk: 7.5, eu: 42 },
];

export function getShoeTable(gender: ShoeGender): ShoeSizeRow[] {
  return gender === 'women' ? WOMEN_SHOE_SIZES : MEN_SHOE_SIZES;
}

/**
 * 喺對照表中搵最接近輸入值嘅尺碼（超出常見範圍會回傳 null 提示用戶）
 */
export function findClosestShoeSize(
  gender: ShoeGender,
  scale: ShoeScale,
  value: number
): ShoeSizeRow | null {
  if (!Number.isFinite(value) || value <= 0) return null;
  const table = getShoeTable(gender);
  const values = table.map((r) => r[scale]);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);

  if (value < minVal - 1 || value > maxVal + 1) {
    return null;
  }

  let closest = table[0];
  let bestDiff = Math.abs(table[0][scale] - value);
  for (const row of table) {
    const diff = Math.abs(row[scale] - value);
    if (diff < bestDiff) {
      bestDiff = diff;
      closest = row;
    }
  }
  return closest;
}
