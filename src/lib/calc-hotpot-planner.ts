import { buildResultShareText } from './share';

export type PartyMode = 'hotpot' | 'bbq' | 'siu-mei';
export type AppetiteLevel = 'light' | 'normal' | 'hearty';

export const G_PER_CATTY = 604.78982;

export const APPETITE_FACTORS: Record<AppetiteLevel, number> = {
  light: 0.8,
  normal: 1.0,
  hearty: 1.25,
};

export const APPETITE_LABELS: Record<AppetiteLevel, string> = {
  light: '細食',
  normal: '正常',
  hearty: '大食',
};

export const MODE_LABELS: Record<PartyMode, string> = {
  hotpot: '打邊爐',
  bbq: 'BBQ 燒烤',
  'siu-mei': '燒味斬料',
};

export interface PartyFoodItem {
  id: string;
  label: string;
  group: 'meat' | 'sides' | 'veg' | 'staple' | 'drink' | 'tip';
  amountText: string;
  packHint?: string;
  grams?: number;
  halfCatty?: number;
  note?: string;
  isPremium?: boolean;
}

export interface PartyPlannerInput {
  mode: PartyMode;
  adults: number;
  children: number;
  childWeight: number; // 小童比重，預設 0.6
  hours: number; // 進階可調，預設 2.5
  appetite?: AppetiteLevel; // 細食/正常/大食，預設 normal
  vegetarians?: number; // 素食人數，預設 0
  noBeef?: number; // 唔食牛人數，預設 0
  includeGoose?: boolean; // 燒味斬料可選燒鵝(貴價)
  baseMeatPerPersonG?: number; // 進階自訂每人基準肉量(g)
}

export interface PartyPlannerResult {
  effectivePeople: number;
  meatG: number;
  meatCatty: number;
  ballsAndSidesG: number;
  vegAndMushroomsG: number;
  noodlesOrBreadQty: number;
  drinksMl: number;
  drinksCans330: number;
}

export interface PartyFoodPlanV2 {
  valid: boolean;
  mode: PartyMode;
  adults: number;
  children: number;
  totalHeadcount: number;
  effectivePeople: number;
  vegHeadcount: number;
  noBeefHeadcount: number;
  appetite: AppetiteLevel;
  hours: number;
  items: PartyFoodItem[];
  summaryHeadline: string;
  summarySub: string;
  tips: string[];
  totalMeatG: number;
  totalMeatCatty: number;
  drinksCans330: number;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function roundUpTo10(v: number): number {
  if (!Number.isFinite(v) || v <= 0) return 0;
  return Math.ceil(v / 10) * 10;
}

export function roundUpHalfCatty(grams: number): number {
  if (!Number.isFinite(grams) || grams <= 0) return 0;
  return Math.ceil((grams / G_PER_CATTY) * 2) / 2;
}

export function formatCatty(catty: number): string {
  return Number.isInteger(catty) ? `${catty}斤` : `${catty.toFixed(1)}斤`;
}

export function calcPartyFoodPlan(input: PartyPlannerInput): PartyFoodPlanV2 {
  const adults = Number.isFinite(input.adults) && input.adults > 0 ? Math.floor(input.adults) : 0;
  const children = Number.isFinite(input.children) && input.children > 0 ? Math.floor(input.children) : 0;
  const totalHeadcount = adults + children;
  const childWeight =
    Number.isFinite(input.childWeight) && input.childWeight >= 0
      ? Math.min(1.5, input.childWeight)
      : 0.6;
  const effectivePeople = round1(adults + children * childWeight);
  const appetite: AppetiteLevel = input.appetite ?? 'normal';
  const appetiteFactor = APPETITE_FACTORS[appetite] ?? 1.0;

  const rawHours = Number.isFinite(input.hours) && input.hours > 0 ? input.hours : 2.5;
  const hours = Math.min(12, Math.max(0.5, rawHours));
  // Mild duration adjustment (secondary to appetite tier)
  const timeFactor = Math.min(1.4, Math.max(0.85, 1 + (hours - 2.5) * 0.06));

  if (totalHeadcount === 0 || effectivePeople <= 0) {
    return {
      valid: false,
      mode: input.mode,
      adults: 0,
      children: 0,
      totalHeadcount: 0,
      effectivePeople: 0,
      vegHeadcount: 0,
      noBeefHeadcount: 0,
      appetite,
      hours,
      items: [],
      summaryHeadline: '請先輸入人數',
      summarySub: '成人或小童至少1位先可以計算份量',
      tips: [],
      totalMeatG: 0,
      totalMeatCatty: 0,
      drinksCans330: 0,
    };
  }

  const vegHeadcount = Math.min(
    totalHeadcount,
    Number.isFinite(input.vegetarians) && input.vegetarians! > 0 ? Math.floor(input.vegetarians!) : 0
  );
  const nonVegHeadcount = totalHeadcount - vegHeadcount;
  const noBeefHeadcount = Math.min(
    nonVegHeadcount,
    Number.isFinite(input.noBeef) && input.noBeef! > 0 ? Math.floor(input.noBeef!) : 0
  );

  // Proportional effective servings for dietary allocation
  const avgWeightPerPerson = effectivePeople / totalHeadcount;
  const vegEffective = vegHeadcount * avgWeightPerPerson;
  const nonVegEffective = Math.max(0, effectivePeople - vegEffective);
  const beefEffective = Math.max(0, (nonVegHeadcount - noBeefHeadcount) * avgWeightPerPerson);
  const noBeefShareRatio = nonVegEffective > 0 ? 1 - beefEffective / nonVegEffective : 0;

  const scale = appetiteFactor * timeFactor;
  const items: PartyFoodItem[] = [];
  const tips: string[] = [];

  let totalMeatG = 0;
  let totalMeatCatty = 0;
  let drinksCans330 = 0;

  if (input.mode === 'hotpot') {
    const baseMeat =
      Number.isFinite(input.baseMeatPerPersonG) && input.baseMeatPerPersonG! > 0
        ? input.baseMeatPerPersonG!
        : 240;
    const rawMeatTotal = nonVegEffective * baseMeat * scale;

    // Default split: Beef 35%, Pork 25%, Chicken 15%, Seafood 25%
    const movedBeef = rawMeatTotal * 0.35 * noBeefShareRatio;
    const beefG = roundUpTo10(rawMeatTotal * 0.35 * (1 - noBeefShareRatio));
    const porkG = roundUpTo10(rawMeatTotal * 0.25 + movedBeef / 3);
    const chickenG = roundUpTo10(rawMeatTotal * 0.15 + movedBeef / 3);
    const seafoodG = roundUpTo10(rawMeatTotal * 0.25 + movedBeef / 3);
    totalMeatG = beefG + porkG + chickenG + seafoodG;
    totalMeatCatty = Math.round((totalMeatG / G_PER_CATTY) * 100) / 100;

    if (beefG > 0) {
      items.push({
        id: 'beef',
        label: '牛肉(肥牛/牛展片)',
        group: 'meat',
        grams: beefG,
        amountText: `約 ${beefG}g`,
        packHint: `約 ${Math.ceil(beefG / 200)} 盒(每盒約200g，只供參考)`,
      });
    }
    if (porkG > 0) {
      items.push({
        id: 'pork',
        label: '豬肉片',
        group: 'meat',
        grams: porkG,
        amountText: `約 ${porkG}g`,
        packHint: `約 ${Math.ceil(porkG / 200)} 盒(每盒約200g，只供參考)`,
      });
    }
    if (chickenG > 0) {
      items.push({
        id: 'chicken',
        label: '雞肉/雞件',
        group: 'meat',
        grams: chickenG,
        amountText: `約 ${chickenG}g`,
        packHint: `約 ${Math.ceil(chickenG / 250)} 盒(每盒約250g，只供參考)`,
      });
    }
    if (seafoodG > 0) {
      items.push({
        id: 'seafood',
        label: '海鮮(蝦/魚片/墨魚等)',
        group: 'meat',
        grams: seafoodG,
        amountText: `約 ${seafoodG}g`,
        packHint: `約 ${Math.ceil(seafoodG / 250)} 份(每份約250g，只供參考)`,
      });
    }

    const ballsG = roundUpTo10(nonVegEffective * 180 * scale);
    if (ballsG > 0) {
      items.push({
        id: 'balls',
        label: '丸類/配料',
        group: 'sides',
        grams: ballsG,
        amountText: `約 ${ballsG}g`,
        packHint: `約 ${Math.ceil(ballsG / 250)} 包(每包約250g，只供參考)`,
      });
    }

    const vegG = roundUpTo10((effectivePeople * 200 + vegEffective * 260) * scale);
    items.push({
      id: 'veg',
      label: vegHeadcount > 0 ? '蔬菜/菇類/豆腐(已含素食替代)' : '蔬菜/菇類/豆腐',
      group: 'veg',
      grams: vegG,
      amountText: `約 ${vegG}g`,
      packHint: `約 ${Math.ceil(vegG / 300)} 包(每包約300g，只供參考)`,
    });

    const noodles = Math.ceil(effectivePeople * 0.75 * appetiteFactor);
    items.push({
      id: 'noodles',
      label: '烏冬/即食麵',
      group: 'staple',
      amountText: `約 ${noodles} 份`,
    });

    const soupPacks = Math.max(1, Math.ceil(effectivePeople / 3.5));
    items.push({
      id: 'soup',
      label: '湯底',
      group: 'tip',
      amountText: `約 ${soupPacks} 包`,
      note: '建議按口味預備清湯/麻辣/番茄等',
    });

    const drinksMl = Math.ceil((effectivePeople * 650 * scale) / 100) * 100;
    drinksCans330 = Math.ceil(drinksMl / 330);
    items.push({
      id: 'drinks',
      label: '飲品',
      group: 'drink',
      amountText: `約 ${(drinksMl / 1000).toFixed(1)}L(約 ${drinksCans330} 罐 330ml)`,
    });

    tips.push('醬料提示：豉油、蒜蓉、蔥花、沙茶醬或辣椒油(按個人喜好預備)。');
    if (noBeefHeadcount > 0) {
      tips.push(`已將${noBeefHeadcount}位唔食牛嘅肉量平均轉配至豬肉、雞肉及海鮮。`);
    }
    if (vegHeadcount > 0) {
      tips.push(`已將${vegHeadcount}位素食人數嘅肉量轉配至蔬菜、菇類及豆腐。`);
    }

    return {
      valid: true,
      mode: 'hotpot',
      adults,
      children,
      totalHeadcount,
      effectivePeople,
      vegHeadcount,
      noBeefHeadcount,
      appetite,
      hours,
      items,
      summaryHeadline: totalMeatG > 0 ? `肉類海鮮 ${totalMeatG}g` : `素食為主 ${vegG}g`,
      summarySub:
        totalMeatG > 0
          ? `折合 ${effectivePeople} 人份 · 約 ${totalMeatCatty} 斤 · ${drinksCans330} 罐飲品(330ml)`
          : `折合 ${effectivePeople} 人份 · 全素食採購 · ${drinksCans330} 罐飲品(330ml)`,
      tips,
      totalMeatG,
      totalMeatCatty,
      drinksCans330,
    };
  }

  if (input.mode === 'bbq') {
    const baseMeat =
      Number.isFinite(input.baseMeatPerPersonG) && input.baseMeatPerPersonG! > 0
        ? input.baseMeatPerPersonG!
        : 300;
    const rawMeatTotal = nonVegEffective * baseMeat * scale;

    // Default split: Beef 25%, Pork 35%, Chicken 25%, Seafood 15%
    const movedBeef = rawMeatTotal * 0.25 * noBeefShareRatio;
    const beefG = roundUpTo10(rawMeatTotal * 0.25 * (1 - noBeefShareRatio));
    const porkG = roundUpTo10(rawMeatTotal * 0.35 + movedBeef / 3);
    const chickenG = roundUpTo10(rawMeatTotal * 0.25 + movedBeef / 3);
    const seafoodG = roundUpTo10(rawMeatTotal * 0.15 + movedBeef / 3);
    totalMeatG = beefG + porkG + chickenG + seafoodG;
    totalMeatCatty = Math.round((totalMeatG / G_PER_CATTY) * 100) / 100;

    if (beefG > 0) {
      items.push({
        id: 'beef',
        label: '牛肉/牛扒',
        group: 'meat',
        grams: beefG,
        amountText: `約 ${beefG}g`,
        packHint: `約 ${Math.ceil(beefG / 250)} 盒(每盒約250g，只供參考)`,
      });
    }
    if (porkG > 0) {
      items.push({
        id: 'pork',
        label: '豬扒/豬頸肉',
        group: 'meat',
        grams: porkG,
        amountText: `約 ${porkG}g`,
        packHint: `約 ${Math.ceil(porkG / 250)} 盒(每盒約250g，只供參考)`,
      });
    }
    if (chickenG > 0) {
      items.push({
        id: 'chicken',
        label: '雞翼/雞扒',
        group: 'meat',
        grams: chickenG,
        amountText: `約 ${chickenG}g`,
        packHint: `約 ${Math.ceil(chickenG / 250)} 盒(每盒約250g，只供參考)`,
      });
    }
    if (seafoodG > 0) {
      items.push({
        id: 'seafood',
        label: '海鮮(蝦/魷魚等)',
        group: 'meat',
        grams: seafoodG,
        amountText: `約 ${seafoodG}g`,
        packHint: `約 ${Math.ceil(seafoodG / 250)} 份(每份約250g，只供參考)`,
      });
    }

    const skewersG = roundUpTo10(nonVegEffective * 180 * scale);
    if (skewersG > 0) {
      items.push({
        id: 'skewers',
        label: '串燒/丸腸',
        group: 'sides',
        grams: skewersG,
        amountText: `約 ${skewersG}g`,
        packHint: `約 ${Math.ceil(skewersG / 250)} 包(每包約250g，只供參考)`,
      });
    }

    const vegG = roundUpTo10((effectivePeople * 140 + vegEffective * 280) * scale);
    items.push({
      id: 'veg',
      label: vegHeadcount > 0 ? '蔬菜/粟米/菇類/豆腐(已含素食替代)' : '蔬菜/粟米/菇類',
      group: 'veg',
      grams: vegG,
      amountText: `約 ${vegG}g`,
      packHint: `約 ${Math.ceil(vegG / 250)} 包(每包約250g，只供參考)`,
    });

    const bread = Math.ceil(effectivePeople * 1.5 * appetiteFactor);
    items.push({
      id: 'bread',
      label: '麵包/主食',
      group: 'staple',
      amountText: `約 ${bread} 片/份`,
    });

    const drinksMl = Math.ceil((effectivePeople * 850 * scale) / 100) * 100;
    drinksCans330 = Math.ceil(drinksMl / 330);
    items.push({
      id: 'drinks',
      label: '飲品',
      group: 'drink',
      amountText: `約 ${(drinksMl / 1000).toFixed(1)}L(約 ${drinksCans330} 罐 330ml)`,
    });

    const charcoalKg = Math.max(2, Math.ceil(effectivePeople * 0.5));
    tips.push(`炭及蜜糖醬料提示：建議預備約 ${charcoalKg}kg 炭、蜜糖、油、掃、燒烤叉及錫紙。`);
    if (noBeefHeadcount > 0) {
      tips.push(`已將${noBeefHeadcount}位唔食牛嘅肉量平均轉配至豬肉、雞肉及海鮮。`);
    }
    if (vegHeadcount > 0) {
      tips.push(`已將${vegHeadcount}位素食人數嘅肉量轉配至蔬菜、粟米、菇類及豆腐。`);
    }

    return {
      valid: true,
      mode: 'bbq',
      adults,
      children,
      totalHeadcount,
      effectivePeople,
      vegHeadcount,
      noBeefHeadcount,
      appetite,
      hours,
      items,
      summaryHeadline: totalMeatG > 0 ? `BBQ肉類海鮮 ${totalMeatG}g` : `素食為主 ${vegG}g`,
      summarySub:
        totalMeatG > 0
          ? `折合 ${effectivePeople} 人份 · 約 ${totalMeatCatty} 斤 · ${drinksCans330} 罐飲品(330ml)`
          : `折合 ${effectivePeople} 人份 · 全素食採購 · ${drinksCans330} 罐飲品(330ml)`,
      tips,
      totalMeatG,
      totalMeatCatty,
      drinksCans330,
    };
  }

  // ── 燒味斬料 (熟重，半斤進位) ──
  const baseCookedMeat =
    Number.isFinite(input.baseMeatPerPersonG) && input.baseMeatPerPersonG! > 0
      ? input.baseMeatPerPersonG!
      : 220;
  const rawCookedTotal = nonVegEffective * baseCookedMeat * appetiteFactor;
  const includeGoose = Boolean(input.includeGoose);

  const weights: Array<{ id: string; label: string; ratio: number; isPremium?: boolean }> = includeGoose
    ? [
        { id: 'char-siu', label: '叉燒(熟重)', ratio: 0.35 },
        { id: 'siu-yuk', label: '燒肉(熟重)', ratio: 0.25 },
        { id: 'chicken', label: '油雞/切雞(熟重)', ratio: 0.2 },
        { id: 'goose', label: '燒鵝(熟重・貴價)', ratio: 0.2, isPremium: true },
      ]
    : [
        { id: 'char-siu', label: '叉燒(熟重)', ratio: 0.45 },
        { id: 'siu-yuk', label: '燒肉(熟重)', ratio: 0.3 },
        { id: 'chicken', label: '油雞/切雞(熟重)', ratio: 0.25 },
      ];

  let sumHalfCatty = 0;
  let sumGrams = 0;
  if (nonVegEffective > 0) {
    for (const w of weights) {
      const estG = rawCookedTotal * w.ratio;
      const halfCatty = roundUpHalfCatty(estG);
      const exactG = Math.round(halfCatty * G_PER_CATTY);
      sumHalfCatty += halfCatty;
      sumGrams += exactG;
      items.push({
        id: w.id,
        label: w.label,
        group: 'meat',
        grams: exactG,
        halfCatty,
        amountText: `${formatCatty(halfCatty)}(約 ${exactG}g)`,
        isPremium: w.isPremium,
      });
    }
  }
  totalMeatG = sumGrams;
  totalMeatCatty = sumHalfCatty;

  if (vegHeadcount > 0) {
    const vegG = roundUpTo10(vegEffective * 300 * appetiteFactor);
    items.push({
      id: 'veg-alt',
      label: '素菜/豆腐配餐(素食者另計)',
      group: 'veg',
      grams: vegG,
      amountText: `約 ${vegG}g`,
    });
  }

  const riceBoxes = Math.ceil(effectivePeople);
  items.push({
    id: 'rice',
    label: '白飯',
    group: 'staple',
    amountText: `約 ${riceBoxes} 盒`,
  });

  const soupHint = Math.max(1, Math.ceil(totalHeadcount / 4));
  items.push({
    id: 'soup-tip',
    label: '例湯(提示)',
    group: 'tip',
    amountText: `建議約 ${soupHint} 碗/份`,
    note: '按人數同店舖供應調整',
  });

  tips.push('燒味斬料係「熟重」，一般比生肉輕約25–30%，已按香港法定1斤=604.79克以「半斤進位」估算。');
  if (includeGoose) {
    tips.push('燒鵝屬貴價選擇，如想控制預算可改返叉燒/燒肉/油雞組合。');
  }

  return {
    valid: true,
    mode: 'siu-mei',
    adults,
    children,
    totalHeadcount,
    effectivePeople,
    vegHeadcount,
    noBeefHeadcount,
    appetite,
    hours,
    items,
    summaryHeadline: totalMeatCatty > 0 ? `合共約 ${formatCatty(totalMeatCatty)}` : '素食配餐為主',
    summarySub:
      totalMeatCatty > 0
        ? `熟重約 ${totalMeatG}g · 折合 ${effectivePeople} 人份 · 白飯約 ${riceBoxes} 盒`
        : `折合 ${effectivePeople} 人份 · 白飯約 ${riceBoxes} 盒`,
    tips,
    totalMeatG,
    totalMeatCatty,
    drinksCans330: 0,
  };
}

/** Backwards-compatible wrapper for older callers/tests */
export function calcHotpotPlan(input: PartyPlannerInput): PartyPlannerResult {
  const plan = calcPartyFoodPlan(input);
  const sidesG = plan.items.find((i) => i.group === 'sides')?.grams ?? 0;
  const vegG = plan.items.find((i) => i.group === 'veg')?.grams ?? 0;
  const staple = plan.items.find((i) => i.group === 'staple')?.amountText ?? '0';
  const stapleMatch = /\d+/.exec(staple);
  const drinksMl = plan.drinksCans330 * 330;
  return {
    effectivePeople: plan.effectivePeople,
    meatG: plan.totalMeatG,
    meatCatty: plan.totalMeatCatty,
    ballsAndSidesG: sidesG,
    vegAndMushroomsG: vegG,
    noodlesOrBreadQty: stapleMatch ? Number(stapleMatch[0]) : 0,
    drinksMl,
    drinksCans330: plan.drinksCans330,
  };
}

export function buildPartyCopyText(plan: PartyFoodPlanV2): string {
  if (!plan.valid) return '';
  const modeLabel = MODE_LABELS[plan.mode];
  const lines: string[] = [
    `【${modeLabel}份量清單】`,
    `人數：成人${plan.adults}位、小童${plan.children}位(折合${plan.effectivePeople}人份·${APPETITE_LABELS[plan.appetite]})`,
  ];
  if (plan.vegHeadcount > 0) lines.push(`素食：${plan.vegHeadcount}位`);
  if (plan.noBeefHeadcount > 0 && plan.mode !== 'siu-mei') lines.push(`唔食牛：${plan.noBeefHeadcount}位`);
  for (const item of plan.items) {
    const pack = item.packHint ? ` / ${item.packHint}` : '';
    lines.push(`• ${item.label}：${item.amountText}${pack}`);
  }
  for (const t of plan.tips) {
    lines.push(`※ ${t}`);
  }
  return lines.join('\n');
}

export function buildPartyShareText(plan: PartyFoodPlanV2): string {
  if (!plan.valid) return '';
  const body = buildPartyCopyText(plan);
  return buildResultShareText({
    icon: plan.mode === 'bbq' ? '🔥' : plan.mode === 'siu-mei' ? '🍖' : '🍲',
    title: '打邊爐/BBQ燒烤/燒味斬料份量',
    resultText: body,
    cta: '一齊計份量：',
    slug: 'hotpot-planner',
    url: '/tools/hotpot-planner/',
  });
}

export function buildPartyListText(input: PartyPlannerInput, _res: PartyPlannerResult): string {
  return buildPartyCopyText(calcPartyFoodPlan(input));
}
