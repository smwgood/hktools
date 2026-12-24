export type PartyMode = 'hotpot' | 'bbq';

export interface PartyPlannerInput {
  mode: PartyMode;
  adults: number;
  children: number;
  childWeight: number; // 小童份量權重（例如 0.6）
  hours: number; // 用餐時長（小時）
}

export interface PartyPlannerResult {
  effectivePeople: number;
  meatG: number;
  meatCatty: number; // 司馬斤（604.78982 g）
  ballsAndSidesG: number;
  vegAndMushroomsG: number;
  noodlesOrBreadQty: number; // 烏冬/即食麵/方包份數
  drinksMl: number;
  drinksCans330: number;
}

const G_PER_CATTY = 604.78982;

function roundUpTo10(v: number): number {
  return Math.ceil(v / 10) * 10;
}

export function calcHotpotPlan(input: PartyPlannerInput): PartyPlannerResult {
  const adults = Number.isFinite(input.adults) && input.adults > 0 ? Math.floor(input.adults) : 0;
  const children = Number.isFinite(input.children) && input.children > 0 ? Math.floor(input.children) : 0;
  const childWeight =
    Number.isFinite(input.childWeight) && input.childWeight >= 0
      ? Math.min(1.5, input.childWeight)
      : 0.6;
  const effectivePeople = Math.round((adults + children * childWeight) * 10) / 10;

  if (effectivePeople <= 0) {
    return {
      effectivePeople: 0,
      meatG: 0,
      meatCatty: 0,
      ballsAndSidesG: 0,
      vegAndMushroomsG: 0,
      noodlesOrBreadQty: 0,
      drinksMl: 0,
      drinksCans330: 0,
    };
  }

  // 用餐時長合理化至 0.5 - 12 小時，基準為 2.5 小時
  const rawHours = Number.isFinite(input.hours) && input.hours > 0 ? input.hours : 2.5;
  const hours = Math.min(12, Math.max(0.5, rawHours));
  const timeFactor = Math.min(1.6, Math.max(0.7, 0.8 + (hours - 2) * 0.15));

  const perPersonMeat = input.mode === 'bbq' ? 320 : 250;
  const perPersonSides = input.mode === 'bbq' ? 180 : 200;
  const perPersonVeg = input.mode === 'bbq' ? 120 : 180;
  const perPersonDrinksMl = input.mode === 'bbq' ? 850 : 650;

  const meatG = roundUpTo10(effectivePeople * perPersonMeat * timeFactor);
  const meatCatty = Math.round((meatG / G_PER_CATTY) * 100) / 100;
  const ballsAndSidesG = roundUpTo10(effectivePeople * perPersonSides * timeFactor);
  const vegAndMushroomsG = roundUpTo10(effectivePeople * perPersonVeg * timeFactor);
  const noodlesOrBreadQty = Math.ceil(effectivePeople * (input.mode === 'bbq' ? 1.5 : 0.75));
  const drinksMl = Math.ceil((effectivePeople * perPersonDrinksMl * timeFactor) / 100) * 100;
  const drinksCans330 = Math.ceil(drinksMl / 330);

  return {
    effectivePeople,
    meatG,
    meatCatty,
    ballsAndSidesG,
    vegAndMushroomsG,
    noodlesOrBreadQty,
    drinksMl,
    drinksCans330,
  };
}

export function buildPartyListText(
  input: PartyPlannerInput,
  res: PartyPlannerResult
): string {
  const modeLabel = input.mode === 'bbq' ? 'BBQ 燒烤' : '打邊爐';
  const stapleLabel = input.mode === 'bbq' ? '方包／法包片數（參考）' : '烏冬／即食麵份數';
  return [
    `【${modeLabel}採購清單】`,
    `人數：成人 ${input.adults} 位、小童 ${input.children} 位（折合 ${res.effectivePeople} 人份）`,
    `預計時長：${input.hours} 小時`,
    `• 肉類：約 ${res.meatG} g（約 ${res.meatCatty} 司馬斤）`,
    `• 丸類／配料：約 ${res.ballsAndSidesG} g`,
    `• 蔬菜／菇類：約 ${res.vegAndMushroomsG} g`,
    `• ${stapleLabel}：約 ${res.noodlesOrBreadQty} 份`,
    `• 飲品：約 ${(res.drinksMl / 1000).toFixed(1)} L（約 ${res.drinksCans330} 罐 330ml）`,
  ].join('\n');
}
