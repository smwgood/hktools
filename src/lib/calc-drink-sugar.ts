export interface DrinkPreset {
  id: string;
  label: string;
  volumeMl: number;
  sugarPer100Ml: number;
  caffeinePer100Ml: number;
}

export const DRINK_PRESETS: DrinkPreset[] = [
  { id: 'cola', label: '可樂(330ml罐)', volumeMl: 330, sugarPer100Ml: 10.6, caffeinePer100Ml: 10 },
  { id: 'milk-tea', label: '珍珠奶茶(500ml)', volumeMl: 500, sugarPer100Ml: 10, caffeinePer100Ml: 18 },
  { id: 'lemon-tea', label: '凍檸茶(350ml)', volumeMl: 350, sugarPer100Ml: 12.8, caffeinePer100Ml: 15 },
  { id: 'americano', label: '美式咖啡(350ml)', volumeMl: 350, sugarPer100Ml: 0, caffeinePer100Ml: 45 },
  { id: 'green-tea', label: '樽裝綠茶(500ml)', volumeMl: 500, sugarPer100Ml: 5.5, caffeinePer100Ml: 12 },
];

export interface DrinkSugarInput {
  volumeMl: number;
  sugarPer100Ml: number; // g / 100ml
  caffeinePer100Ml: number; // mg / 100ml
}

export interface DrinkSugarResult {
  valid: boolean;
  totalSugarG: number;
  sugarCubes: number; // 每粒方糖以4g計
  totalCaffeineMg: number;
}

const GRAMS_PER_CUBE = 4;

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function calcDrinkSugar(input: DrinkSugarInput): DrinkSugarResult {
  const vol = nonNeg(input.volumeMl);
  const sugar = nonNeg(input.sugarPer100Ml);
  const caffeine = nonNeg(input.caffeinePer100Ml);

  if (vol <= 0) {
    return {
      valid: false,
      totalSugarG: 0,
      sugarCubes: 0,
      totalCaffeineMg: 0,
    };
  }

  const totalSugarG = (vol * sugar) / 100;
  const sugarCubes = totalSugarG / GRAMS_PER_CUBE;
  const totalCaffeineMg = (vol * caffeine) / 100;

  return {
    valid: true,
    totalSugarG: round1(totalSugarG),
    sugarCubes: round1(sugarCubes),
    totalCaffeineMg: Math.round(totalCaffeineMg),
  };
}
