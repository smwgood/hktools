export interface WheelPreset {
  id: 'food' | 'takeout' | 'dishes' | 'raffle' | 'custom';
  label: string;
  title: string;
  isRaffle: boolean;
  exampleHint?: string;
  items: string[];
}

export const WHEEL_PRESETS: WheelPreset[] = [
  {
    id: 'food',
    label: '今日食咩好？',
    title: '今日食咩好？',
    isRaffle: false,
    items: [
      '茶餐廳',
      '兩餸飯',
      '米線',
      '壽司',
      '漢堡',
      '薄餅',
      '韓國菜',
      '泰國菜',
      '打邊爐',
      '自己煮',
    ],
  },
  {
    id: 'takeout',
    label: '邊個去買外賣？',
    title: '邊個去買外賣？',
    isRaffle: false,
    exampleHint: '以下係示例人名，請改成你嘅名單。',
    items: ['阿朗', '阿欣', '阿傑', '阿詩'],
  },
  {
    id: 'dishes',
    label: '邊個洗碗？',
    title: '邊個洗碗？',
    isRaffle: false,
    exampleHint: '以下係示例人名，請改成你嘅名單。',
    items: ['家明', '美玲', '志偉', '嘉怡'],
  },
  {
    id: 'raffle',
    label: '抽獎名單',
    title: '抽獎結果',
    isRaffle: true,
    exampleHint: '貼上參加者名單，每行一位；可寫「名稱*3」增加權重。',
    items: [],
  },
  {
    id: 'custom',
    label: '自訂',
    title: '轉盤決定',
    isRaffle: false,
    items: [],
  },
];

export interface WheelEntry {
  id: string;
  name: string;
  weight: number;
  rawLine: string;
  lineNumber: number;
}

export interface WheelParseError {
  lineNumber: number;
  rawLine: string;
  message: string;
}

export interface WheelParseResult {
  entries: WheelEntry[];
  errors: WheelParseError[];
  totalWeight: number;
  canSpin: boolean;
}

export const MAX_ENTRIES = 100;
export const MAX_NAME_LENGTH = 40;
export const MAX_WEIGHT = 100;

export function parseWheelInput(rawText: string): WheelParseResult {
  const lines = rawText.replace(/\r\n?/g, '\n').split('\n');
  const entries: WheelEntry[] = [];
  const errors: WheelParseError[] = [];

  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1;
    const trimmed = lines[i].trim();
    if (!trimmed) continue;

    let name = trimmed;
    let weight = 1;

    const starIdx = trimmed.lastIndexOf('*');
    if (starIdx !== -1) {
      const namePart = trimmed.slice(0, starIdx).trim();
      const weightPart = trimmed.slice(starIdx + 1).trim();

      if (!namePart) {
        errors.push({ lineNumber, rawLine: trimmed, message: `第${lineNumber}行：缺少選項名稱` });
        continue;
      }
      if (!/^\d+$/.test(weightPart)) {
        errors.push({
          lineNumber,
          rawLine: trimmed,
          message: `第${lineNumber}行：權重只接受1至100嘅整數`,
        });
        continue;
      }
      const parsedW = Number(weightPart);
      if (!Number.isInteger(parsedW) || parsedW < 1 || parsedW > MAX_WEIGHT) {
        errors.push({
          lineNumber,
          rawLine: trimmed,
          message: `第${lineNumber}行：權重必須介乎1至100`,
        });
        continue;
      }
      name = namePart;
      weight = parsedW;
    }

    const nameLen = Array.from(name).length;
    if (nameLen > MAX_NAME_LENGTH) {
      errors.push({
        lineNumber,
        rawLine: trimmed,
        message: `第${lineNumber}行：名稱超過${MAX_NAME_LENGTH}個字`,
      });
      continue;
    }

    if (entries.length >= MAX_ENTRIES) {
      errors.push({
        lineNumber,
        rawLine: trimmed,
        message: `第${lineNumber}行：最多支援${MAX_ENTRIES}個選項`,
      });
      continue;
    }

    entries.push({
      id: `e-${lineNumber}-${entries.length}`,
      name,
      weight,
      rawLine: trimmed,
      lineNumber,
    });
  }

  const totalWeight = entries.reduce((sum, e) => sum + e.weight, 0);
  const canSpin = errors.length === 0 && entries.length >= 2;
  return { entries, errors, totalWeight, canSpin };
}

export interface WheelProbabilityRow {
  entry: WheelEntry;
  percent: number; // 1 decimal place, sums to 100.0
  percentLabel: string;
}

export function calcProbabilities(entries: WheelEntry[]): WheelProbabilityRow[] {
  const totalWeight = entries.reduce((sum, e) => sum + e.weight, 0);
  if (totalWeight <= 0 || entries.length === 0) return [];

  // Largest-remainder rounding in tenths of a percent (sum = 1000 => 100.0%)
  const exactTenths = entries.map((e, idx) => {
    const raw = (e.weight / totalWeight) * 1000;
    const floor = Math.floor(raw);
    return { idx, floor, rem: raw - floor };
  });
  let sumFloor = exactTenths.reduce((s, x) => s + x.floor, 0);
  const leftover = 1000 - sumFloor;
  const sortedByRem = [...exactTenths].sort((a, b) => b.rem - a.rem || a.idx - b.idx);
  const tenths = exactTenths.map((x) => x.floor);
  for (let i = 0; i < leftover; i++) {
    tenths[sortedByRem[i % sortedByRem.length].idx] += 1;
  }

  return entries.map((entry, idx) => {
    const percent = tenths[idx] / 10;
    return {
      entry,
      percent,
      percentLabel: `${percent.toFixed(1)}%`,
    };
  });
}

export interface WheelSlice {
  index: number;
  entry: WheelEntry;
  startDeg: number;
  endDeg: number;
  spanDeg: number;
  midDeg: number;
}

export function buildSlices(entries: WheelEntry[]): WheelSlice[] {
  const totalWeight = entries.reduce((sum, e) => sum + e.weight, 0);
  if (totalWeight <= 0 || entries.length === 0) return [];

  const slices: WheelSlice[] = [];
  let cursor = 0;
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const spanDeg = i === entries.length - 1 ? 360 - cursor : (entry.weight / totalWeight) * 360;
    const startDeg = cursor;
    const endDeg = i === entries.length - 1 ? 360 : cursor + spanDeg;
    slices.push({
      index: i,
      entry,
      startDeg,
      endDeg,
      spanDeg,
      midDeg: startDeg + spanDeg / 2,
    });
    cursor = endDeg;
  }
  return slices;
}

export function cryptoRandomFloat(): number {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] / 4294967296; // [0, 1)
}

export function pickWeightedIndex(
  entries: WheelEntry[],
  randFloat01: number = cryptoRandomFloat()
): number {
  const totalWeight = entries.reduce((sum, e) => sum + e.weight, 0);
  if (entries.length === 0 || totalWeight <= 0) return -1;

  const clamped = Math.min(Math.max(randFloat01, 0), 0.999999999999);
  const target = clamped * totalWeight;
  let cumulative = 0;
  for (let i = 0; i < entries.length; i++) {
    cumulative += entries[i].weight;
    if (target < cumulative) return i;
  }
  return entries.length - 1;
}

export function calcTargetRotation(
  currentDeg: number,
  slice: WheelSlice,
  innerOffset01 = 0.5,
  extraTurns = 6
): number {
  const safeOffset = Math.min(Math.max(innerOffset01, 0.2), 0.8);
  const targetAngleOnWheel = slice.startDeg + slice.spanDeg * safeOffset;
  const desiredMod = (360 - (targetAngleOnWheel % 360) + 360) % 360;
  const currentMod = ((currentDeg % 360) + 360) % 360;
  const delta = (desiredMod - currentMod + 360) % 360;
  return currentDeg + extraTurns * 360 + delta;
}

export function getSliceAtRotation(slices: WheelSlice[], rotationDeg: number): WheelSlice | null {
  if (slices.length === 0) return null;
  const angleAtTopPointer = ((360 - (rotationDeg % 360)) % 360 + 360) % 360;
  for (const s of slices) {
    if (angleAtTopPointer >= s.startDeg && angleAtTopPointer < s.endDeg) {
      return s;
    }
  }
  return slices[slices.length - 1];
}

export function formatEntryLine(entry: WheelEntry): string {
  return entry.weight > 1 ? `${entry.name}*${entry.weight}` : entry.name;
}

export function removeEntryAt(entries: WheelEntry[], index: number): string {
  const next = entries.filter((_, i) => i !== index);
  return next.map(formatEntryLine).join('\n');
}

export function shuffleLines(rawText: string, randFn: () => number = cryptoRandomFloat): string {
  const lines = rawText
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  for (let i = lines.length - 1; i > 0; i--) {
    const j = Math.floor(randFn() * (i + 1));
    [lines[i], lines[j]] = [lines[j], lines[i]];
  }
  return lines.join('\n');
}

export function shouldSwitchPreset(
  isDirty: boolean,
  confirmFn: () => boolean
): boolean {
  if (!isDirty) return true;
  return confirmFn();
}

export function buildWheelShareText(
  presetTitle: string,
  winnerName: string,
  drawNumber: number,
  isRaffle: boolean
): string {
  if (isRaffle) {
    return `852Kit 抽獎結果：第${drawNumber}次抽中${winnerName}`;
  }
  return `${presetTitle}轉盤結果：${winnerName}`;
}

export function resolvePresetOnManualListEdit(
  currentPresetId: WheelPreset['id'],
  currentTitle: string,
  defaultPresetTitle: string,
  titleManuallyEdited: boolean
): { nextPresetId: WheelPreset['id']; nextTitle: string; switchedToCustom: boolean } {
  if (currentPresetId === 'custom' || currentPresetId === 'raffle') {
    return { nextPresetId: currentPresetId, nextTitle: currentTitle, switchedToCustom: false };
  }
  if (titleManuallyEdited && currentTitle.trim() !== '' && currentTitle.trim() !== defaultPresetTitle) {
    return { nextPresetId: 'custom', nextTitle: currentTitle, switchedToCustom: true };
  }
  return { nextPresetId: 'custom', nextTitle: '自訂名單', switchedToCustom: true };
}
