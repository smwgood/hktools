export interface MovingBoxInput {
  areaSqft: number; // 單位面積（平方呎）
  rooms: number; // 房間數（可選填，0 代表開放式）
  bigItems: number; // 大件傢俬／電器件數
  needStorage: boolean; // 是否需要暫存／租迷你倉
}

export interface MovingBoxResult {
  valid: boolean;
  totalBoxes: number;
  largeBoxes: number;
  mediumBoxes: number;
  smallBoxes: number;
  tapeRolls: number;
  suggestedStorageLabel: string;
}

export function pickStorageSize(totalBoxes: number, bigItems: number): string {
  // 粗略體積估算：每箱 + 大件傢俬對迷你倉實用呎數
  const score = totalBoxes + bigItems * 3;
  if (score <= 15) return '約 8 – 12 平方呎（超細／細倉）';
  if (score <= 26) return '約 12 – 18 平方呎（細倉）';
  if (score <= 40) return '約 18 – 28 平方呎（中倉）';
  if (score <= 58) return '約 28 – 40 平方呎（大倉）';
  return '約 40 平方呎以上（建議分倉或實地報價）';
}

export function calcMovingBoxes(input: MovingBoxInput): MovingBoxResult {
  const area = Number.isFinite(input.areaSqft) && input.areaSqft > 0 ? input.areaSqft : 0;
  const rooms = Number.isFinite(input.rooms) && input.rooms > 0 ? Math.floor(input.rooms) : 0;
  const bigItems = Number.isFinite(input.bigItems) && input.bigItems > 0 ? Math.floor(input.bigItems) : 0;

  if (area === 0 && rooms === 0 && bigItems === 0) {
    return {
      valid: false,
      totalBoxes: 0,
      largeBoxes: 0,
      mediumBoxes: 0,
      smallBoxes: 0,
      tapeRolls: 0,
      suggestedStorageLabel: '—',
    };
  }

  // 經驗估算：每 35–40 平方呎約 1 箱，加每間房額外 4 箱
  const baseBoxes = Math.ceil(area / 35) + rooms * 4;
  const totalBoxes = Math.max(6, baseBoxes);

  // 常見大／中／細箱比例：約 25% / 45% / 30%
  const largeBoxes = Math.max(1, Math.round(totalBoxes * 0.25));
  const smallBoxes = Math.max(2, Math.round(totalBoxes * 0.3));
  const mediumBoxes = Math.max(1, totalBoxes - largeBoxes - smallBoxes);

  const actualTotal = largeBoxes + mediumBoxes + smallBoxes;
  const tapeRolls = Math.max(2, Math.ceil(actualTotal / 8));

  return {
    valid: true,
    totalBoxes: actualTotal,
    largeBoxes,
    mediumBoxes,
    smallBoxes,
    tapeRolls,
    suggestedStorageLabel: input.needStorage
      ? pickStorageSize(actualTotal, bigItems)
      : '暫無需要（只估算搬屋紙箱）',
  };
}
