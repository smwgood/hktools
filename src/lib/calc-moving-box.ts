export type ClutterLevel = 'low' | 'mid' | 'high';

export interface MovingBoxInput {
  areaSqft: number; // 單位實用面積(平方呎)
  rooms: number; // 房間數(0代表開放式)
  people?: number; // 居住人數(預設2)
  bigItems: number; // 大件傢俬/電器件數
  clutter?: ClutterLevel; // 雜物量：少/中/多
  needStorage: boolean; // 是否需要暫存/租迷你倉
}

export interface MovingBoxResult {
  valid: boolean;
  totalBoxes: number;
  lowBoxes: number; // -20%
  highBoxes: number; // +20%
  largeBoxes: number;
  mediumBoxes: number;
  smallBoxes: number;
  tapeRolls: number;
  clutterMult: number;
  storageScore: number;
  suggestedStorageLabel: string;
}

export interface UnitPreset {
  id: string;
  label: string;
  areaSqft: number;
  rooms: number;
  people: number;
  bigItems: number;
}

export interface BoxSizeRow {
  size: string;
  dimsCm: string;
  liters: string;
  bestFor: string;
  maxKg: string;
}

export const UNIT_PRESETS: UnitPreset[] = [
  { id: 'studio', label: '劏房/開放式(約180呎)', areaSqft: 180, rooms: 0, people: 1, bigItems: 2 },
  { id: 'prh', label: '公屋1-2人(約240呎)', areaSqft: 240, rooms: 1, people: 2, bigItems: 3 },
  { id: '1br', label: '私樓1房(約340呎)', areaSqft: 340, rooms: 1, people: 2, bigItems: 4 },
  { id: '2br', label: '私樓2房(約460呎)', areaSqft: 460, rooms: 2, people: 3, bigItems: 6 },
];

export const CLUTTER_META: Record<ClutterLevel, { label: string; mult: number; desc: string }> = {
  low: { label: '少', mult: 0.8, desc: '極簡生活，衣物書本及擺設唔多' },
  mid: { label: '中', mult: 1.0, desc: '一般家庭日常用品、衫褲及廚具' },
  high: { label: '多', mult: 1.3, desc: '書本、收藏品、鞋履或玩具較多' },
};

export const BOX_SIZE_TABLE: BoxSizeRow[] = [
  {
    size: '大箱',
    dimsCm: '60×40×40cm',
    liters: '約96L',
    bestFor: '被鋪、枕頭、輕身衣物、公仔',
    maxKg: '約15kg',
  },
  {
    size: '中箱',
    dimsCm: '45×35×35cm',
    liters: '約55L',
    bestFor: '一般雜物、廚具、日常用品、玩具',
    maxKg: '約18kg',
  },
  {
    size: '細箱',
    dimsCm: '35×25×25cm',
    liters: '約22L',
    bestFor: '書本、碗碟、罐頭乾糧、重物',
    maxKg: '約12–15kg',
  },
];

export function pickStorageSize(totalBoxes: number, bigItems: number): string {
  const score = totalBoxes + bigItems * 3;
  if (score <= 22) return '細倉(約20平方呎或以下)';
  if (score <= 34) return '約20平方呎倉型';
  if (score <= 46) return '約25平方呎倉型';
  if (score <= 60) return '約30平方呎倉型';
  return '30平方呎以上(建議分倉或實地報價)';
}

export function calcMovingBoxes(input: MovingBoxInput): MovingBoxResult {
  const area = Number.isFinite(input.areaSqft) && input.areaSqft > 0 ? input.areaSqft : 0;
  const rooms = Number.isFinite(input.rooms) && input.rooms > 0 ? Math.floor(input.rooms) : 0;
  const people = Number.isFinite(input.people) && (input.people ?? 0) > 0 ? Math.floor(Number(input.people)) : 0;
  const bigItems = Number.isFinite(input.bigItems) && input.bigItems > 0 ? Math.floor(input.bigItems) : 0;
  const clutter: ClutterLevel = input.clutter && input.clutter in CLUTTER_META ? input.clutter : 'mid';
  const clutterMult = CLUTTER_META[clutter].mult;

  if (area === 0 && rooms === 0 && bigItems === 0) {
    return {
      valid: false,
      totalBoxes: 0,
      lowBoxes: 0,
      highBoxes: 0,
      largeBoxes: 0,
      mediumBoxes: 0,
      smallBoxes: 0,
      tapeRolls: 0,
      clutterMult,
      storageScore: 0,
      suggestedStorageLabel: '—',
    };
  }

  // 公開經驗係數：面積÷35 + 房數×4 + 人數×2，再乘雜物量倍率
  const baseBoxes = (Math.ceil(area / 35) + rooms * 4 + people * 2) * clutterMult;
  const totalBoxes = Math.max(6, Math.round(baseBoxes));

  // 大/中/細箱比例：40% / 30% / 30%（確保中箱唔多過大箱）
  const smallBoxes = Math.max(2, Math.round(totalBoxes * 0.3));
  const mediumBoxes = Math.max(1, Math.round(totalBoxes * 0.3));
  const largeBoxes = Math.max(mediumBoxes, totalBoxes - smallBoxes - mediumBoxes);

  const actualTotal = largeBoxes + mediumBoxes + smallBoxes;
  const lowBoxes = Math.max(4, Math.floor(actualTotal * 0.8));
  const highBoxes = Math.ceil(actualTotal * 1.2);
  const tapeRolls = Math.max(2, Math.ceil(actualTotal / 8));
  const storageScore = actualTotal + bigItems * 3;

  return {
    valid: true,
    totalBoxes: actualTotal,
    lowBoxes,
    highBoxes,
    largeBoxes,
    mediumBoxes,
    smallBoxes,
    tapeRolls,
    clutterMult,
    storageScore,
    suggestedStorageLabel: input.needStorage
      ? pickStorageSize(actualTotal, bigItems)
      : '暫無需要(只估算搬屋紙箱)',
  };
}

export interface MovingQuoteParams {
  fromArea: string;
  toArea: string;
  floorLift: string;
  parkingDist: string;
  disassemble: boolean;
  disposal: boolean;
  packingIns: boolean;
  res: MovingBoxResult;
  bigItems: number;
}

export function buildMovingQuoteText(p: MovingQuoteParams): string {
  const fromTxt = p.fromArea.trim() || '(請填舊址地區)';
  const toTxt = p.toArea.trim() || '(請填新址地區)';
  const floorTxt = p.floorLift.trim() || '(請填樓層/有無𨋢)';
  const parkTxt = p.parkingDist.trim() || '(請填停車距離)';
  const extras: string[] = [];
  if (p.disassemble) extras.push('需大型傢俬拆裝');
  if (p.disposal) extras.push('需棄置傢俬');
  if (p.packingIns) extras.push('需查詢包裝/保險');

  return [
    '【搬屋查詢摘要】',
    `舊址地區：${fromTxt}`,
    `新址地區：${toTxt}`,
    `樓層/𨋢：${floorTxt}`,
    `停車距離：${parkTxt}`,
    `預計紙箱：約${p.res.totalBoxes}個(範圍${p.res.lowBoxes}–${p.res.highBoxes}個｜大${p.res.largeBoxes}/中${p.res.mediumBoxes}/細${p.res.smallBoxes})`,
    `大型傢俬/電器：約${p.bigItems}件`,
    `其他需求：${extras.length > 0 ? extras.join('、') : '無特別要求'}`,
    '煩請報價並確認有無樓梯費、附加費及可安排日期，唔該！',
  ].join('\n');
}
