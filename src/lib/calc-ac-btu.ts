/**
 * 冷氣機匹數與 BTU/h 估算邏輯（純前端經驗公式約數，非官方或工程認證標準）
 * 1 kW ≈ 3,412.14 BTU/h
 */
import { buildResultShareText } from './share';

export type AreaInputUnit = 'sqft' | 'sqm';
export type CeilingHeight = 'standard' | 'high' | 'extra-high';
export type RoomType = 'bedroom' | 'living' | 'open-kitchen' | 'study';
export type ShadeLevel = 'open' | 'normal' | 'shaded';
export type ApplianceHeat = 'none' | 'medium' | 'high';

export interface AcBtuInput {
  area: number; // 房間實用面積
  areaUnit: AreaInputUnit; // 'sqft' | 'sqm'
  ceiling: CeilingHeight; // 樓底高度
  westFacing: boolean; // 是否西斜/太陽直曬
  topFloor: boolean; // 是否頂樓/天台對落
  people: number; // 常住人數
  roomType?: RoomType;
  largeWindow?: boolean; // 大窗/落地玻璃
  shade?: ShadeLevel; // 進階：遮擋情況
  applianceHeat?: ApplianceHeat; // 進階：電器熱源
}

export interface HpTierRow {
  hpLabel: string;
  minBtu: number;
  maxBtu: number;
  kwRange: string;
}

export const BTU_PER_KW = 3412.14;

export const HP_TIER_TABLE: HpTierRow[] = [
  { hpLabel: '3/4 匹', minBtu: 0, maxBtu: 7500, kwRange: '≤2.2 kW' },
  { hpLabel: '1 匹', minBtu: 7501, maxBtu: 9500, kwRange: '約2.2–2.8 kW' },
  { hpLabel: '1.5 匹', minBtu: 9501, maxBtu: 13000, kwRange: '約2.8–3.8 kW' },
  { hpLabel: '2 匹', minBtu: 13001, maxBtu: 19000, kwRange: '約3.8–5.6 kW' },
  { hpLabel: '2.5 匹', minBtu: 19001, maxBtu: 24500, kwRange: '約5.6–7.2 kW' },
  { hpLabel: '3 匹', minBtu: 24501, maxBtu: 30000, kwRange: '約7.2–8.8 kW' },
];

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  bedroom: '睡房',
  living: '客飯廳',
  'open-kitchen': '開放式廚房',
  study: '書房',
};

export const ROOM_TYPE_MULT: Record<RoomType, number> = {
  bedroom: 1.0,
  living: 1.08,
  'open-kitchen': 1.18,
  study: 1.02,
};

export const CEILING_LABELS: Record<CeilingHeight, string> = {
  standard: '標準(9呎或以下)',
  high: '偏高(9–11呎)',
  'extra-high': '特高(11呎以上)',
};

export const CEILING_MULTIPLIER: Record<CeilingHeight, number> = {
  standard: 1.0,
  high: 1.12,
  'extra-high': 1.25,
};

export const SHADE_ADJ: Record<ShadeLevel, number> = {
  open: 0.05,
  normal: 0,
  shaded: -0.05,
};

export const APPLIANCE_EXTRA_BTU: Record<ApplianceHeat, number> = {
  none: 0,
  medium: 400,
  high: 1200,
};

export const SQFT_PER_SQM = 10.7639104;
export const FT_PER_M = Math.sqrt(SQFT_PER_SQM);
export const BASE_BTU_PER_SQFT = 75;

export interface AcBtuResult {
  valid: boolean;
  error?: string;
  areaSqft: number;
  baseBtu: number;
  kwRef: number;
  recommendedBtu: number;
  minBtu: number;
  maxBtu: number;
  suggestedHpLabel: string;
  isOver3Hp: boolean;
  nearThresholdNote: string;
  keyLine: string;
  plain: string;
  math: string;
  copyText: string;
  shareText: string;
}

function formatAcMult(n: number): string {
  return String(Number(n.toFixed(4)));
}

const SLUG = 'ac-btu';
const TOOL_TITLE = '冷氣機匹數估算';

export function convertAreaSqftAndSqm(val: number, from: AreaInputUnit, to: AreaInputUnit): number {
  if (!Number.isFinite(val) || from === to) return val;
  return from === 'sqft' ? val / SQFT_PER_SQM : val * SQFT_PER_SQM;
}

export function convertLengthFtAndM(val: number, from: AreaInputUnit, to: AreaInputUnit): number {
  if (!Number.isFinite(val) || from === to) return val;
  return from === 'sqft' ? val / FT_PER_M : val * FT_PER_M;
}

export function pickSuggestedHp(btu: number): string {
  if (!Number.isFinite(btu) || btu <= 0) return '—';
  for (const tier of HP_TIER_TABLE) {
    if (btu <= tier.maxBtu) return tier.hpLabel;
  }
  return '建議分區或多部機(>3匹)';
}

function getNearThresholdNote(btu: number, isWestOrTop: boolean, isBedroom: boolean): string {
  for (let i = 0; i < HP_TIER_TABLE.length; i++) {
    const tier = HP_TIER_TABLE[i];
    const nextTier = HP_TIER_TABLE[i + 1];
    // Within 7% below cap OR up to 7% above cap
    const nearBelow = btu <= tier.maxBtu && btu >= tier.maxBtu * 0.93;
    const nearAbove = btu > tier.maxBtu && btu <= tier.maxBtu * 1.07 && Boolean(nextTier);
    if (nearBelow || nearAbove) {
      const pair = nextTier ? `${tier.hpLabel}定${nextTier.hpLabel}` : `${tier.hpLabel}定分拆多部`;
      if (isWestOrTop) {
        return `接近門檻(${pair})：因有西斜/頂樓熱負荷，一般偏向揀大一級較穩陣。`;
      }
      if (isBedroom) {
        return `接近門檻(${pair})：睡房夜間開機時間長，變頻機一般唔建議過大，以免頻繁低負荷啟停。`;
      }
      return `接近門檻(${pair})：如預算鬆動或常多人停留，可比較大一級變頻機型。`;
    }
  }
  return '';
}

export function calcAcBtu(input: AcBtuInput): AcBtuResult {
  const fail = (msg: string): AcBtuResult => ({
    valid: false,
    error: msg,
    areaSqft: 0,
    baseBtu: 0,
    kwRef: 0,
    recommendedBtu: 0,
    minBtu: 0,
    maxBtu: 0,
    suggestedHpLabel: '—',
    isOver3Hp: false,
    nearThresholdNote: '',
    keyLine: '—',
    plain: '—',
    math: '—',
    copyText: '',
    shareText: '',
  });

  const rawArea = Number.isFinite(input.area) ? input.area : NaN;
  if (!Number.isFinite(rawArea) || rawArea <= 0) {
    return fail('請輸入大於0嘅房間實用面積');
  }

  if (!Number.isFinite(input.people) || !Number.isInteger(input.people) || input.people <= 0) {
    return fail('常住人數必須係大於0嘅整數');
  }

  const roomType: RoomType = input.roomType ?? 'bedroom';
  const largeWindow = Boolean(input.largeWindow);
  const shade: ShadeLevel = input.shade ?? 'normal';
  const applianceHeat: ApplianceHeat = input.applianceHeat ?? 'none';

  const areaSqft = input.areaUnit === 'sqm' ? rawArea * SQFT_PER_SQM : rawArea;
  const roundedSqft = Math.round(areaSqft * 10) / 10;
  const baseBtu = Math.round(areaSqft * BASE_BTU_PER_SQFT);

  const ceilingMult = CEILING_MULTIPLIER[input.ceiling] ?? 1.0;
  const roomMult = ROOM_TYPE_MULT[roomType] ?? 1.0;

  let addPct = 0;
  const pctNotes: string[] = [];
  if (input.westFacing) {
    addPct += 0.15;
    pctNotes.push('西斜+15%');
  }
  if (input.topFloor) {
    addPct += 0.15;
    pctNotes.push('頂樓+15%');
  }
  if (largeWindow) {
    addPct += 0.1;
    pctNotes.push('大窗/落地玻璃+10%');
  }
  const shadeAdj = SHADE_ADJ[shade] ?? 0;
  if (shadeAdj !== 0) {
    addPct += shadeAdj;
    pctNotes.push(shadeAdj > 0 ? '開揚+5%' : '遮擋-5%');
  }

  const totalMult = ceilingMult * roomMult + addPct;
  const totalMultStr = formatAcMult(totalMult);
  const peopleExtraBtu = Math.max(0, input.people - 2) * 600;
  const applianceExtraBtu = APPLIANCE_EXTRA_BTU[applianceHeat] ?? 0;

  const recommendedBtu = Math.round((baseBtu * totalMult + peopleExtraBtu + applianceExtraBtu) / 100) * 100;
  const minBtu = Math.round((recommendedBtu * 0.92) / 100) * 100;
  const maxBtu = Math.round((recommendedBtu * 1.1) / 100) * 100;
  const kwRef = Math.round((recommendedBtu / BTU_PER_KW) * 10) / 10;

  const suggestedHpLabel = pickSuggestedHp(recommendedBtu);
  const isOver3Hp = recommendedBtu > 30000;
  const nearThresholdNote = isOver3Hp
    ? '總負荷超過3匹(30,000 BTU/h)，大單位唔建議一部硬食，建議按區域分拆兩部或多部機。'
    : getNearThresholdNote(recommendedBtu, input.westFacing || input.topFloor, roomType === 'bedroom');

  const keyLine = `參考值約${recommendedBtu.toLocaleString('en-HK')} BTU/h(約${kwRef} kW)→${suggestedHpLabel}。`;

  const stepLines = [
    `1. 基準冷負荷：實用面積 ${roundedSqft} 平方呎 × ${BASE_BTU_PER_SQFT} BTU/h = ${baseBtu.toLocaleString('en-HK')} BTU/h。`,
    `2. 房間類型(${ROOM_TYPE_LABELS[roomType]} ${roomMult}倍) × 樓底(${CEILING_LABELS[input.ceiling]} ${ceilingMult}倍)${pctNotes.length ? `，再加減：${pctNotes.join('、')}` : ''} → 合計係數 ${totalMultStr} 倍。`,
    `3. 額外熱源：常住人數 ${input.people} 人${peopleExtraBtu > 0 ? `(超過2人加 ${peopleExtraBtu.toLocaleString('en-HK')} BTU/h)` : '(2人或以下唔加)'}${applianceExtraBtu > 0 ? `；電器熱源加 ${applianceExtraBtu.toLocaleString('en-HK')} BTU/h` : ''}。`,
    `4. 合計參考值：約 ${recommendedBtu.toLocaleString('en-HK')} BTU/h(範圍 ${minBtu.toLocaleString('en-HK')}–${maxBtu.toLocaleString('en-HK')} BTU/h，約 ${kwRef} kW)，對應匹數：${suggestedHpLabel}。`,
  ];
  if (nearThresholdNote) stepLines.push(`5. 提醒：${nearThresholdNote}`);

  const plain = stepLines.join('\n');

  const rawTotalBtu = baseBtu * totalMult + peopleExtraBtu + applianceExtraBtu;
  const math =
    `已知條件：實用面積=${roundedSqft}平方呎、基準=75 BTU/h/平方呎、房間倍率=${roomMult}(${ROOM_TYPE_LABELS[roomType]})、樓底倍率=${ceilingMult}(${CEILING_LABELS[input.ceiling]})${pctNotes.length ? `、環境係數=${pctNotes.join('/')}` : '、環境係數=0%'}、人數=${input.people}人、電器熱源=${applianceExtraBtu} BTU/h\n` +
    `公式：基準BTU/h=實用面積×75；合計係數=樓底倍率×房間倍率+環境係數加減；參考值=四捨五入至百位(基準×合計係數+人數附加+電器熱源)\n` +
    `代入運算：基準=${roundedSqft}×75=${baseBtu} BTU/h；合計係數=${ceilingMult}×${roomMult}${addPct >= 0 ? `+${formatAcMult(addPct)}` : formatAcMult(addPct)}=${totalMultStr}倍\n` +
    `小計：${baseBtu}×${totalMultStr}+${peopleExtraBtu}+${applianceExtraBtu}≈${Math.round(rawTotalBtu)} BTU/h→四捨五入至百位=${recommendedBtu.toLocaleString('en-HK')} BTU/h\n` +
    `範圍：${recommendedBtu.toLocaleString('en-HK')}×0.92≈${minBtu.toLocaleString('en-HK')}至${recommendedBtu.toLocaleString('en-HK')}×1.10≈${maxBtu.toLocaleString('en-HK')} BTU/h(約${kwRef} kW)\n` +
    `結果：${suggestedHpLabel}(${recommendedBtu.toLocaleString('en-HK')} BTU/h)`;

  const copyText =
    `【${TOOL_TITLE}】\n` +
    `實用面積：${roundedSqft} 平方呎｜${ROOM_TYPE_LABELS[roomType]}｜常住人數：${input.people}人\n` +
    `建議匹數：${suggestedHpLabel}\n` +
    `參考值：${recommendedBtu.toLocaleString('en-HK')} BTU/h(約${kwRef} kW)\n` +
    `估算範圍：${minBtu.toLocaleString('en-HK')}–${maxBtu.toLocaleString('en-HK')} BTU/h`;

  const shareText = buildResultShareText({
    title: TOOL_TITLE,
    resultText: `實用面積${roundedSqft}平方呎(${ROOM_TYPE_LABELS[roomType]})｜建議${suggestedHpLabel}｜約${recommendedBtu.toLocaleString('en-HK')} BTU/h`,
    slug: SLUG,
    url: `/tools/${SLUG}/`,
  });

  return {
    valid: true,
    areaSqft: roundedSqft,
    baseBtu,
    kwRef,
    recommendedBtu,
    minBtu,
    maxBtu,
    suggestedHpLabel,
    isOver3Hp,
    nearThresholdNote,
    keyLine,
    plain,
    math,
    copyText,
    shareText,
  };
}
