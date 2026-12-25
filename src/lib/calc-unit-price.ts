import { formatHkdAmount, formatHkdCents } from './currency';
import { buildResultShareText } from './share';

export type UnitType =
  | 'g'
  | 'kg'
  | 'ml'
  | 'L'
  | 'pcs'
  | 'pack'
  | 'roll'
  | 'bottle'
  | 'can'
  | 'sheet'
  | 'catty'
  | 'tael'
  | 'lb'
  | 'oz';

export type UnitGroup =
  | 'weight'
  | 'volume'
  | 'pcs'
  | 'pack'
  | 'roll'
  | 'bottle'
  | 'can'
  | 'sheet';

export type PromoType =
  | 'regular'
  | 'buy1get1'
  | 'buy2get1'
  | 'secondHalf'
  | 'multiBuy'
  | 'customTotal';

export interface ProductInput {
  id?: string;
  name?: string;
  price: number; // 單件售價(港元) / multiBuy總價 / customTotal實付總價
  quantity: number; // 單件容量/重量/數量 / customTotal總量
  unit: UnitType;
  promo: PromoType;
  packMultiplier?: number; // 包裝乘數(例如6×330ml)，預設1
  multiCount?: number; // multiBuy: 要買X件(正整數)
  usablePercent?: number; // 預計用得晒幾多%(預設100)
  servings?: number; // 每次用量/可用次數(可選)
}

export interface ProductValidationErrors {
  price?: string;
  quantity?: string;
  multiCount?: string;
  packMultiplier?: string;
  usablePercent?: string;
  servings?: string;
}

export interface ProductEvaluation {
  id: string;
  label: string; // 名稱(如未填則用A/B/C)
  valid: boolean;
  errors: ProductValidationErrors;
  group: UnitGroup;
  unit: UnitType;
  promo: PromoType;
  packCount: number; // 優惠組合總件數(例如買二送一=3件，multiBuy=X件)
  packMultiplier: number; // 每件包裝內含數(預設1)
  totalCostCents: number; // 優惠組合實付總價(毫子/仙)
  totalCost: number;
  baseQuantity: number; // 換算後拎走總量(g/ml/件/包/卷/樽/罐/張)
  unitPrice: number; // 每100g/100ml/1單位 價格(港元，未計浪費)
  unitPriceCentsRaw: number; // 未四捨五入嘅精確仙率(每100g/100ml/1單位)
  effectiveUnitPrice: number; // 計入實際用量%後嘅單位價
  effectiveUnitPriceCentsRaw: number; // 未四捨五入嘅精確有效仙率
  usablePercent: number;
  unitLabel: string; // '/ 100g' | '/ 100ml' | '/ 件' ...
  baseUnitShort: string; // '100g' | '100ml' | '件' ...
  qtyUnitShort: string; // 'g' | 'ml' | '件' ...
  servings?: number;
  costPerServing?: number;
  rawInput: ProductInput;
}

export type CompareStatus =
  | 'a-cheaper'
  | 'b-cheaper'
  | 'tie'
  | 'near-tie'
  | 'incompatible'
  | 'incomplete';

export interface DiffDisplay {
  kind: 'exact' | 'scaled' | 'tie' | 'near-tie';
  percent: number; // 四捨五入至小數點後1位
  diffAmount: number; // 差額(港元)
  diffUnitLabel: string; // 例: '100ml' | '1L' | '10件'
  summary: string; // 例: '每100ml平$0.2' 或 '近乎同價'
}

export interface RankedProductItem {
  rank: number;
  evaluation: ProductEvaluation;
  isCheapest: boolean;
  isTiedWithBest: boolean;
  vsBestDiff?: DiffDisplay; // 與最平款比較(最平款本身為undefined)
}

export interface MultiCompareResult {
  items: ProductEvaluation[];
  validItems: ProductEvaluation[];
  ranked: RankedProductItem[];
  status: 'ok' | 'tie' | 'near-tie' | 'incompatible' | 'incomplete';
  headline: string;
  subline: string;
  cheapestId: string | null;
  bestVsSecond?: DiffDisplay;
  hasRollWarning: boolean;
  hasUsableWasteAdjustment: boolean;
  wasteWarning?: string;
}

export interface UnitPriceComparison {
  productA: ProductEvaluation;
  productB: ProductEvaluation;
  status: CompareStatus;
  cheaperPercent: number;
  diffPerUnit: number;
  diffDisplay?: DiffDisplay;
}

export const BASIC_UNITS: UnitType[] = [
  'g',
  'kg',
  'ml',
  'L',
  'pcs',
  'pack',
  'roll',
  'bottle',
  'can',
  'sheet',
];

export const ADVANCED_UNITS: UnitType[] = ['catty', 'tael', 'lb', 'oz'];

export const UNIT_LABELS: Record<UnitType, string> = {
  g: '克(g)',
  kg: '公斤(kg)',
  ml: '毫升(ml)',
  L: '公升(L)',
  pcs: '件',
  pack: '包',
  roll: '卷',
  bottle: '樽',
  can: '罐',
  sheet: '張',
  catty: '司馬斤',
  tael: '司馬兩',
  lb: '磅(lb)',
  oz: '安士(oz)',
};

export const PROMO_LABELS: Record<PromoType, string> = {
  regular: '正價',
  buy1get1: '買一送一',
  buy2get1: '買二送一',
  secondHalf: '第二件半價',
  multiBuy: '多件價(X件共$Y)',
  customTotal: '自訂實付($Y/總量Z)',
};

const CATTY_TO_G = 604.78982;

export function getUnitGroup(unit: UnitType): UnitGroup {
  if (unit === 'g' || unit === 'kg' || unit === 'catty' || unit === 'tael' || unit === 'lb' || unit === 'oz') {
    return 'weight';
  }
  if (unit === 'ml' || unit === 'L') return 'volume';
  return unit;
}

export function getGroupLabel(group: UnitGroup): string {
  switch (group) {
    case 'weight':
      return '重量';
    case 'volume':
      return '容量';
    case 'pcs':
      return '件數';
    case 'pack':
      return '包數';
    case 'roll':
      return '卷數';
    case 'bottle':
      return '樽數';
    case 'can':
      return '罐數';
    case 'sheet':
      return '張數';
  }
}

export function getQtyUnitShort(group: UnitGroup): string {
  switch (group) {
    case 'weight':
      return 'g';
    case 'volume':
      return 'ml';
    case 'pcs':
      return '件';
    case 'pack':
      return '包';
    case 'roll':
      return '卷';
    case 'bottle':
      return '樽';
    case 'can':
      return '罐';
    case 'sheet':
      return '張';
  }
}

function getBaseLabel(group: UnitGroup): string {
  if (group === 'weight') return '100g';
  if (group === 'volume') return '100ml';
  return getQtyUnitShort(group);
}

function getScaledLabel(group: UnitGroup): string {
  if (group === 'weight') return '1kg';
  if (group === 'volume') return '1L';
  return `10${getQtyUnitShort(group)}`;
}

function toBaseFactor(unit: UnitType): number {
  switch (unit) {
    case 'kg':
    case 'L':
      return 1000;
    case 'catty':
      return CATTY_TO_G;
    case 'tael':
      return CATTY_TO_G / 16;
    case 'lb':
      return 453.59237;
    case 'oz':
      return 28.349523125;
    default:
      return 1;
  }
}

function getPromoMultiplier(promo: PromoType): { payCount: number; getCount: number } {
  switch (promo) {
    case 'buy2get1':
      return { payCount: 2, getCount: 3 };
    case 'secondHalf':
      return { payCount: 1.5, getCount: 2 };
    case 'buy1get1':
      return { payCount: 1, getCount: 2 };
    case 'regular':
    default:
      return { payCount: 1, getCount: 1 };
  }
}

export function formatQtyNumber(val: number): string {
  if (!Number.isFinite(val)) return '0';
  if (Math.abs(val - Math.round(val)) < 1e-6) {
    return Math.round(val).toLocaleString('en-HK');
  }
  const rounded = Math.round(val * 100) / 100;
  return rounded.toLocaleString('en-HK', { maximumFractionDigits: 2 });
}

export function evaluateProduct(input: ProductInput): ProductEvaluation {
  const id = input.id ?? 'item';
  const trimmedName = (input.name ?? '').trim();
  const label = trimmedName || id.toUpperCase();
  const group = getUnitGroup(input.unit);
  const baseUnitShort = getBaseLabel(group);
  const qtyUnitShort = getQtyUnitShort(group);
  const unitLabel = `/ ${baseUnitShort}`;

  const errors: ProductValidationErrors = {};
  const rawPrice = Number.isFinite(input.price) ? input.price : NaN;
  const rawQty = Number.isFinite(input.quantity) ? input.quantity : NaN;
  const rawPackMult =
    input.packMultiplier === undefined ? 1 : Number.isFinite(input.packMultiplier) ? input.packMultiplier : NaN;
  const rawUsable =
    input.usablePercent === undefined ? 100 : Number.isFinite(input.usablePercent) ? input.usablePercent : NaN;
  const rawServings =
    input.servings === undefined || input.servings === 0 ? undefined : Number.isFinite(input.servings) ? input.servings : NaN;

  if (!Number.isFinite(rawPrice) || rawPrice <= 0) {
    errors.price = '售價要大過$0';
  }

  if (!Number.isFinite(rawQty) || rawQty <= 0) {
    errors.quantity = '數量要大過0';
  }

  let effectiveMultiCount = 1;
  if (input.promo === 'multiBuy') {
    const mc = input.multiCount;
    if (mc === undefined || !Number.isFinite(mc) || mc <= 0 || !Number.isInteger(mc)) {
      errors.multiCount = '件數要係正整數';
    } else {
      effectiveMultiCount = mc;
    }
  }

  if (input.promo !== 'customTotal') {
    if (!Number.isFinite(rawPackMult) || rawPackMult <= 0) {
      errors.packMultiplier = '包裝數量要大過0';
    }
  }

  if (!Number.isFinite(rawUsable) || rawUsable <= 0 || rawUsable > 100) {
    errors.usablePercent = '可用比例要喺1%至100%之間';
  }

  if (rawServings !== undefined && (!Number.isFinite(rawServings) || rawServings <= 0)) {
    errors.servings = '可用次數要大過0';
  }

  const hasErrors = Object.keys(errors).length > 0;
  if (hasErrors) {
    return {
      id,
      label,
      valid: false,
      errors,
      group,
      unit: input.unit,
      promo: input.promo,
      packCount: 0,
      packMultiplier: Number.isFinite(rawPackMult) && rawPackMult > 0 ? rawPackMult : 1,
      totalCostCents: 0,
      totalCost: 0,
      baseQuantity: 0,
      unitPrice: 0,
      unitPriceCentsRaw: 0,
      effectiveUnitPrice: 0,
      effectiveUnitPriceCentsRaw: 0,
      usablePercent: Number.isFinite(rawUsable) && rawUsable > 0 && rawUsable <= 100 ? rawUsable : 100,
      unitLabel,
      baseUnitShort,
      qtyUnitShort,
      rawInput: input,
    };
  }

  const priceCents = Math.round(rawPrice * 100);
  let totalCostCents = 0;
  let packCount = 1;
  let baseQuantity = 0;
  const factor = toBaseFactor(input.unit);

  if (input.promo === 'multiBuy') {
    totalCostCents = priceCents;
    packCount = effectiveMultiCount;
    baseQuantity = rawQty * rawPackMult * factor * effectiveMultiCount;
  } else if (input.promo === 'customTotal') {
    totalCostCents = priceCents;
    packCount = 1;
    baseQuantity = rawQty * factor;
  } else {
    const { payCount, getCount } = getPromoMultiplier(input.promo);
    totalCostCents = Math.round(priceCents * payCount);
    packCount = getCount;
    baseQuantity = rawQty * rawPackMult * factor * getCount;
  }

  const divisor = group === 'weight' || group === 'volume' ? baseQuantity / 100 : baseQuantity;
  const unitPriceCentsRaw = divisor > 0 ? totalCostCents / divisor : 0;
  const unitPrice = Math.round(unitPriceCentsRaw) / 100;

  const usableRatio = rawUsable / 100;
  const effectiveUnitPriceCentsRaw = divisor > 0 ? unitPriceCentsRaw / usableRatio : 0;
  const effectiveUnitPrice = Math.round(effectiveUnitPriceCentsRaw) / 100;

  const result: ProductEvaluation = {
    id,
    label,
    valid: true,
    errors,
    group,
    unit: input.unit,
    promo: input.promo,
    packCount,
    packMultiplier: input.promo === 'customTotal' ? 1 : rawPackMult,
    totalCostCents,
    totalCost: totalCostCents / 100,
    baseQuantity,
    unitPrice,
    unitPriceCentsRaw,
    effectiveUnitPrice,
    effectiveUnitPriceCentsRaw,
    usablePercent: rawUsable,
    unitLabel,
    baseUnitShort,
    qtyUnitShort,
    rawInput: input,
  };

  if (rawServings !== undefined && rawServings > 0) {
    result.servings = rawServings;
    result.costPerServing = Math.round(totalCostCents / rawServings) / 100;
  }

  return result;
}

/**
 * 統一計算兩個有效貨品嘅差額與百分比，避免出現「抵0.1%」同時「平$0」嘅矛盾。
 */
export function buildDiffDisplay(
  cheaperRateCents: number,
  pricierRateCents: number,
  group: UnitGroup
): DiffDisplay {
  const rawDiffCents = pricierRateCents - cheaperRateCents;

  if (Math.abs(rawDiffCents) < 1e-6) {
    return {
      kind: 'tie',
      percent: 0,
      diffAmount: 0,
      diffUnitLabel: getBaseLabel(group),
      summary: '同價',
    };
  }

  const pct = Math.round((rawDiffCents / pricierRateCents) * 1000) / 10;
  const roundedBaseCents = Math.round(rawDiffCents);

  if (roundedBaseCents >= 1) {
    const amt = roundedBaseCents / 100;
    const baseLabel = getBaseLabel(group);
    return {
      kind: 'exact',
      percent: pct,
      diffAmount: amt,
      diffUnitLabel: baseLabel,
      summary: `每${baseLabel}平${formatHkdCents(roundedBaseCents)}`,
    };
  }

  // 差距少於$0.01，嘗試放大10倍(每1kg/每1L/每10件)睇差額
  const scaledCents = Math.round(rawDiffCents * 10);
  if (scaledCents >= 1 && pct > 0) {
    const amt = scaledCents / 100;
    const scaledLabel = getScaledLabel(group);
    return {
      kind: 'scaled',
      percent: pct,
      diffAmount: amt,
      diffUnitLabel: scaledLabel,
      summary: `每${scaledLabel}平${formatHkdCents(scaledCents)}`,
    };
  }

  return {
    kind: 'near-tie',
    percent: 0,
    diffAmount: 0,
    diffUnitLabel: getBaseLabel(group),
    summary: '近乎同價',
  };
}

export function compareProducts(inputs: ProductInput[]): MultiCompareResult {
  const items = inputs.map((inp, idx) =>
    evaluateProduct({
      ...inp,
      id: inp.id ?? String.fromCharCode(65 + idx),
    })
  );

  const validItems = items.filter((item) => item.valid);
  const hasRollWarning = items.some((item) => item.unit === 'roll');
  const hasUsableWasteAdjustment = validItems.some((item) => item.usablePercent < 100);

  if (validItems.length !== items.length || validItems.length < 2) {
    const invalidLabels = items.filter((i) => !i.valid).map((i) => i.label);
    return {
      items,
      validItems,
      ranked: [],
      status: 'incomplete',
      headline: invalidLabels.length > 0 ? `請修正${invalidLabels.join('、')}嘅輸入` : '請填妥資料',
      subline: '有效輸入齊全後先可以比較',
      cheapestId: null,
      hasRollWarning,
      hasUsableWasteAdjustment,
    };
  }

  const firstGroup = validItems[0].group;
  const allSameGroup = validItems.every((i) => i.group === firstGroup);
  if (!allSameGroup) {
    const groupNames = Array.from(new Set(validItems.map((i) => getGroupLabel(i.group))));
    return {
      items,
      validItems,
      ranked: [],
      status: 'incompatible',
      headline: '單位唔同類',
      subline: `無法直接比較${groupNames.join('同')}，請轉做同類單位`,
      cheapestId: null,
      hasRollWarning,
      hasUsableWasteAdjustment,
    };
  }

  // 用有效單位價(已計入實際用量%)排序
  const sorted = [...validItems].sort(
    (a, b) => a.effectiveUnitPriceCentsRaw - b.effectiveUnitPriceCentsRaw
  );
  const best = sorted[0];

  const ranked: RankedProductItem[] = [];
  let currentRank = 1;
  for (let i = 0; i < sorted.length; i++) {
    const item = sorted[i];
    if (i > 0) {
      const prev = sorted[i - 1];
      if (Math.abs(item.effectiveUnitPriceCentsRaw - prev.effectiveUnitPriceCentsRaw) >= 1e-6) {
        currentRank = i + 1;
      }
    }

    const isTiedWithBest =
      Math.abs(item.effectiveUnitPriceCentsRaw - best.effectiveUnitPriceCentsRaw) < 1e-6;
    const vsBestDiff =
      i === 0
        ? undefined
        : buildDiffDisplay(
            best.effectiveUnitPriceCentsRaw,
            item.effectiveUnitPriceCentsRaw,
            firstGroup
          );

    ranked.push({
      rank: currentRank,
      evaluation: item,
      isCheapest: i === 0 || isTiedWithBest,
      isTiedWithBest,
      vsBestDiff,
    });
  }

  // 檢查是否因為「用唔晒%」令原本較平嘅貨品反變貴
  let wasteWarning: string | undefined;
  if (hasUsableWasteAdjustment) {
    const rawSorted = [...validItems].sort((a, b) => a.unitPriceCentsRaw - b.unitPriceCentsRaw);
    const rawBest = rawSorted[0];
    if (rawBest.id !== best.id && rawBest.usablePercent < 100) {
      wasteWarning = `${rawBest.label}因只用得晒${rawBest.usablePercent}%而變貴，實際${best.label}更抵`;
    } else if (best.usablePercent < 100) {
      wasteWarning = `已按${best.label}實際可用${best.usablePercent}%計算`;
    } else {
      const wasted = validItems.filter((i) => i.usablePercent < 100).map((i) => `${i.label}(${i.usablePercent}%)`);
      wasteWarning = `已計入實際用量：${wasted.join('、')}`;
    }
  }

  const allTied = ranked.every((r) => r.isTiedWithBest);
  if (allTied) {
    const countWord = validItems.length === 2 ? '兩款同價' : '三款同價';
    return {
      items,
      validItems,
      ranked,
      status: 'tie',
      headline: countWord,
      subline: '折算單價一樣抵',
      cheapestId: null,
      hasRollWarning,
      hasUsableWasteAdjustment,
      wasteWarning,
    };
  }

  const second = ranked[1];
  const bestVsSecond = second.vsBestDiff;

  if (validItems.length === 2) {
    if (bestVsSecond?.kind === 'near-tie') {
      return {
        items,
        validItems,
        ranked,
        status: 'near-tie',
        headline: '近乎同價',
        subline: `兩款單價相差極微，揀方便嘅就得`,
        cheapestId: best.id,
        bestVsSecond,
        hasRollWarning,
        hasUsableWasteAdjustment,
        wasteWarning,
      };
    }

    const subText =
      bestVsSecond && bestVsSecond.kind !== 'tie'
        ? bestVsSecond.summary
        : '折算單價更抵';

    return {
      items,
      validItems,
      ranked,
      status: 'ok',
      headline:
        bestVsSecond && bestVsSecond.percent > 0
          ? `${best.label}比${second.evaluation.label}平${bestVsSecond.percent}%`
          : `${best.label}較平`,
      subline: subText,
      cheapestId: best.id,
      bestVsSecond,
      hasRollWarning,
      hasUsableWasteAdjustment,
      wasteWarning,
    };
  }

  // 三款排名模式
  const tiedTop = ranked.filter((r) => r.isTiedWithBest);
  const rankSummary = ranked
    .map((r) => `${r.rank}.${r.evaluation.label}${r.isTiedWithBest && tiedTop.length === 1 ? '最平' : ''}`)
    .join('、');

  let subline = rankSummary;
  if (tiedTop.length > 1) {
    subline = `${tiedTop.map((t) => t.evaluation.label).join('及')}並列最平`;
  } else if (bestVsSecond && bestVsSecond.kind === 'near-tie') {
    subline = `${best.label}同${second.evaluation.label}近乎同價`;
  } else if (bestVsSecond && bestVsSecond.percent > 0) {
    subline = `比${second.evaluation.label}平${bestVsSecond.percent}%・${bestVsSecond.summary}`;
  }

  return {
    items,
    validItems,
    ranked,
    status: bestVsSecond?.kind === 'near-tie' ? 'near-tie' : 'ok',
    headline: tiedTop.length > 1 ? `${tiedTop.map((t) => t.evaluation.label).join('、')}並列最平` : `${best.label}最平`,
    subline,
    cheapestId: tiedTop.length === 1 ? best.id : null,
    bestVsSecond,
    hasRollWarning,
    hasUsableWasteAdjustment,
    wasteWarning,
  };
}

/**
 * 保留舊版兩款比較介面，方便相容既有測試與呼叫端。
 */
export function compareUnitPrices(a: ProductInput, b: ProductInput): UnitPriceComparison {
  const res = compareProducts([
    { ...a, id: a.id ?? 'A' },
    { ...b, id: b.id ?? 'B' },
  ]);
  const productA = res.items[0];
  const productB = res.items[1];

  if (res.status === 'incomplete') {
    return { productA, productB, status: 'incomplete', cheaperPercent: 0, diffPerUnit: 0 };
  }
  if (res.status === 'incompatible') {
    return { productA, productB, status: 'incompatible', cheaperPercent: 0, diffPerUnit: 0 };
  }
  if (res.status === 'tie') {
    return {
      productA,
      productB,
      status: 'tie',
      cheaperPercent: 0,
      diffPerUnit: 0,
      diffDisplay: res.bestVsSecond,
    };
  }
  if (res.status === 'near-tie') {
    return {
      productA,
      productB,
      status: 'near-tie',
      cheaperPercent: 0,
      diffPerUnit: 0,
      diffDisplay: res.bestVsSecond,
    };
  }

  const isACheaper = res.cheapestId === productA.id;
  const pct = res.bestVsSecond?.percent ?? 0;
  const diff = res.bestVsSecond?.kind === 'exact' ? res.bestVsSecond.diffAmount : 0;

  return {
    productA,
    productB,
    status: isACheaper ? 'a-cheaper' : 'b-cheaper',
    cheaperPercent: pct,
    diffPerUnit: diff,
    diffDisplay: res.bestVsSecond,
  };
}

export function formatProductPromoSummary(ev: ProductEvaluation): string {
  const inp = ev.rawInput;
  switch (inp.promo) {
    case 'multiBuy':
      return `${ev.packCount}件共${formatHkdCents(ev.totalCostCents)}`;
    case 'customTotal':
      return `自訂實付${formatHkdCents(ev.totalCostCents)}`;
    case 'buy1get1':
      return '買一送一';
    case 'buy2get1':
      return '買二送一';
    case 'secondHalf':
      return '第二件半價';
    case 'regular':
    default:
      return '正價';
  }
}

export function buildUnitPriceCopyText(res: MultiCompareResult): string {
  if (res.status === 'incomplete' || res.status === 'incompatible') return '';

  const lines: string[] = ['超市單位格價結果'];
  const list = res.ranked.length > 0 ? res.ranked.map((r) => r.evaluation) : res.validItems;

  list.forEach((ev, idx) => {
    const rankPrefix = res.ranked.length >= 3 ? `${res.ranked[idx].rank}. ` : '';
    const promoText = formatProductPromoSummary(ev);
    const totalQty = `${formatQtyNumber(ev.baseQuantity)}${ev.qtyUnitShort}`;
    const totalCost = formatHkdCents(ev.totalCostCents);
    const unitPriceText = `${formatHkdAmount(ev.unitPrice)} ${ev.unitLabel}`;
    const wasteText =
      ev.usablePercent < 100
        ? `(可用${ev.usablePercent}%→有效${formatHkdAmount(ev.effectiveUnitPrice)} ${ev.unitLabel})`
        : '';
    const servingText =
      ev.costPerServing !== undefined && ev.servings !== undefined
        ? `｜每份${formatHkdAmount(ev.costPerServing)}`
        : '';
    lines.push(
      `${rankPrefix}${ev.label}：實付${totalCost}/拎走${totalQty}(${promoText})｜${unitPriceText}${wasteText}${servingText}`
    );
  });

  lines.push(`結論：${res.headline}${res.subline && res.subline !== res.headline ? `(${res.subline})` : ''}`);
  if (res.wasteWarning) {
    lines.push(res.wasteWarning);
  }
  return lines.join('\n');
}

export function buildUnitPriceShareText(res: MultiCompareResult): string {
  const cleanText = buildUnitPriceCopyText(res);
  if (!cleanText) return '';
  return buildResultShareText({
    icon: '🏷️',
    title: '超市格價',
    resultText: cleanText.replace(/^超市單位格價結果\n/, ''),
    cta: '你買嘢都可以即刻格價：',
    slug: 'unit-price',
    url: '/tools/unit-price/',
  });
}
