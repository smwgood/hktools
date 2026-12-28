/**
 * 「細單位傢俬擺位圖」純前端計算與碰撞/擺放檢查邏輯
 * 所有尺寸以厘米(cm)整數計算，唔上傳任何資料
 */
import { buildResultShareText } from './share';

export interface RoomPreset {
  id: string;
  label: string;
  widthCm: number;
  lengthCm: number;
  note: string;
}

export interface FurniturePreset {
  id: string;
  label: string;
  wCm: number;
  hCm: number;
  color: string;
}

export interface PlacedItem {
  uid: string;
  name: string;
  wCm: number;
  hCm: number;
  xCm: number;
  yCm: number;
  color: string;
}

export interface LayoutCheckResult {
  validRoom: boolean;
  areaSqft: number;
  coveragePct: number;
  overlappingPairs: Array<[string, string]>;
  outOfBoundsNames: string[];
  tooBigNames: string[];
  fitStatus: 'ok' | 'warn' | 'error';
  headline: string;
  subline: string;
  warnings: string[];
  shareText: string;
}

export const ROOM_PRESETS: readonly RoomPreset[] = [
  { id: 'prh-bed', label: '公屋細房', widthCm: 240, lengthCm: 270, note: '約70平方呎，參考尺寸請自行度尺' },
  { id: 'hos-bed', label: '居屋睡房', widthCm: 270, lengthCm: 300, note: '約87平方呎，參考尺寸請自行度尺' },
  { id: 'priv-bed', label: '私樓細房', widthCm: 210, lengthCm: 240, note: '約54平方呎，參考尺寸請自行度尺' },
  { id: 'studio-liv', label: '開放式廳', widthCm: 320, lengthCm: 420, note: '約145平方呎，參考尺寸請自行度尺' },
];

export const FURNITURE_PRESETS: readonly FurniturePreset[] = [
  { id: 'bed-single', label: '單人床', wCm: 90, hCm: 190, color: '#38bdf8' },
  { id: 'bed-double', label: '雙人床', wCm: 137, hCm: 190, color: '#0ea5e9' },
  { id: 'sofa-2', label: '梳化', wCm: 150, hCm: 85, color: '#fb923c' },
  { id: 'desk', label: '書枱', wCm: 100, hCm: 60, color: '#a78bfa' },
  { id: 'wardrobe', label: '衣櫃', wCm: 120, hCm: 60, color: '#34d399' },
  { id: 'coffee-table', label: '茶几', wCm: 90, hCm: 50, color: '#facc15' },
];

export function cmToSqft(widthCm: number, lengthCm: number): number {
  if (!Number.isFinite(widthCm) || !Number.isFinite(lengthCm) || widthCm <= 0 || lengthCm <= 0) return 0;
  const sqm = (widthCm / 100) * (lengthCm / 100);
  return Math.round(sqm * 10.7639104);
}

export function rectsOverlap(a: PlacedItem, b: PlacedItem): boolean {
  return (
    a.xCm < b.xCm + b.wCm &&
    a.xCm + a.wCm > b.xCm &&
    a.yCm < b.yCm + b.hCm &&
    a.yCm + a.hCm > b.yCm
  );
}

export function findEmptySpot(
  roomW: number,
  roomH: number,
  wCm: number,
  hCm: number,
  existing: PlacedItem[]
): { xCm: number; yCm: number } {
  const maxX = roomW - wCm;
  const maxY = roomH - hCm;
  if (maxX < 0 || maxY < 0) return { xCm: 0, yCm: 0 };
  const step = 10;
  for (let y = 0; y <= maxY; y += step) {
    for (let x = 0; x <= maxX; x += step) {
      const candidate: PlacedItem = { uid: '_cand', name: '', wCm, hCm, xCm: x, yCm: y, color: '' };
      if (!existing.some((it) => rectsOverlap(candidate, it))) {
        return { xCm: x, yCm: y };
      }
    }
  }
  return { xCm: 0, yCm: 0 };
}

export function clampItemsToRoom(items: PlacedItem[], roomW: number, roomH: number): PlacedItem[] {
  return items.map((it) => {
    if (it.wCm > roomW || it.hCm > roomH) return it;
    return {
      ...it,
      xCm: Math.min(Math.max(0, it.xCm), Math.max(0, roomW - it.wCm)),
      yCm: Math.min(Math.max(0, it.yCm), Math.max(0, roomH - it.hCm)),
    };
  });
}

export function rotateItem(item: PlacedItem, roomW: number, roomH: number): PlacedItem {
  const nextW = item.hCm;
  const nextH = item.wCm;
  const maxX = Math.max(0, roomW - nextW);
  const maxY = Math.max(0, roomH - nextH);
  return {
    ...item,
    wCm: nextW,
    hCm: nextH,
    xCm: Math.min(Math.max(0, item.xCm), maxX),
    yCm: Math.min(Math.max(0, item.yCm), maxY),
  };
}

export function evaluateLayout(
  roomW: number,
  roomH: number,
  items: PlacedItem[]
): LayoutCheckResult {
  if (!Number.isFinite(roomW) || !Number.isFinite(roomH) || roomW < 50 || roomH < 50) {
    return {
      validRoom: false,
      areaSqft: 0,
      coveragePct: 0,
      overlappingPairs: [],
      outOfBoundsNames: [],
      tooBigNames: [],
      fitStatus: 'error',
      headline: '請輸入有效房間長闊',
      subline: '長同闊最少50cm',
      warnings: ['長同闊必須大於或等於50cm。'],
      shareText: '',
    };
  }

  const areaSqft = cmToSqft(roomW, roomH);
  const roomArea = roomW * roomH;
  const itemsArea = items.reduce((sum, it) => sum + Math.max(0, it.wCm) * Math.max(0, it.hCm), 0);
  const coveragePct = roomArea > 0 ? Math.round((itemsArea / roomArea) * 100) : 0;

  const tooBigNames: string[] = [];
  const outOfBoundsNames: string[] = [];
  const overlappingPairs: Array<[string, string]> = [];

  for (const it of items) {
    if (it.wCm > roomW || it.hCm > roomH) {
      tooBigNames.push(it.name);
    } else if (it.xCm < 0 || it.yCm < 0 || it.xCm + it.wCm > roomW || it.yCm + it.hCm > roomH) {
      outOfBoundsNames.push(it.name);
    }
  }

  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (rectsOverlap(items[i], items[j])) {
        overlappingPairs.push([items[i].name, items[j].name]);
      }
    }
  }

  const warnings: string[] = [];
  if (tooBigNames.length > 0) {
    warnings.push(`擺唔落：${tooBigNames.join('、')}尺寸大過間房(試吓旋轉或改細尺寸)。`);
  }
  if (outOfBoundsNames.length > 0) {
    warnings.push(`超出邊界：${outOfBoundsNames.join('、')}有部分突咗出房外。`);
  }
  if (overlappingPairs.length > 0) {
    warnings.push(`重疊警告：${overlappingPairs.map(([a, b]) => `${a}同${b}`).join('、')}撞咗位。`);
  }
  if (coveragePct >= 65) {
    warnings.push(`傢俬佔地約${coveragePct}%，空間較逼，留意走廊通道最好預留最少60cm。`);
  }

  let fitStatus: 'ok' | 'warn' | 'error' = 'ok';
  let headline = items.length === 0 ? '未放傢俬' : '擺得落';
  if (tooBigNames.length > 0 || outOfBoundsNames.length > 0 || overlappingPairs.length > 0) {
    fitStatus = 'error';
    headline = tooBigNames.length > 0 ? '擺唔落' : overlappingPairs.length > 0 ? '有傢俬撞位' : '超出房間邊界';
  } else if (coveragePct >= 65) {
    fitStatus = 'warn';
    headline = '擺得落(偏逼)';
  }

  const subline = `房間${roomW}×${roomH}cm(約${areaSqft}平方呎)｜已放${items.length}件｜佔地約${coveragePct}%`;
  const shareText = buildResultShareText({
    icon: '📐',
    title: '細單位傢俬擺位圖',
    resultText: `${roomW}×${roomH}cm(約${areaSqft}平方呎)：${headline}，已放${items.length}件(佔地約${coveragePct}%)。\n通道建議最少留60cm，買大件傢俬前記得用「傢俬入𨋢」檢查。`,
    slug: 'furniture-layout',
    url: '/tools/furniture-layout/',
  });

  return {
    validRoom: true,
    areaSqft,
    coveragePct,
    overlappingPairs,
    outOfBoundsNames,
    tooBigNames,
    fitStatus,
    headline,
    subline,
    warnings,
    shareText,
  };
}
