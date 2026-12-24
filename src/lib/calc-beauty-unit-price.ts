export interface BeautyOption {
  id: string;
  name: string;
  volumePerUnit: number; // 單件容量(ml/g)
  count: number; // 件數
  price: number; // 標價(原幣)
  discountPercent: number; // 折扣%(例如10代表減10%/9折)
  fxRate: number; // 匯率(預設1.0)
}

export interface BeautyOptionEvaluated extends BeautyOption {
  valid: boolean;
  totalVolume: number;
  finalPriceHkd: number;
  pricePerMl: number; // 每ml/每g實付價
  diffPercentFromBest: number; // 比最抵選項貴幾多%
  isBest: boolean;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function compareBeautyOptions(options: BeautyOption[]): BeautyOptionEvaluated[] {
  const evaluated: BeautyOptionEvaluated[] = (options || []).map((opt) => {
    const vol = nonNeg(opt.volumePerUnit);
    const cnt = nonNeg(opt.count);
    const price = nonNeg(opt.price);
    const disc = Math.min(100, nonNeg(opt.discountPercent));
    const fx = Number.isFinite(opt.fxRate) && opt.fxRate > 0 ? opt.fxRate : 1;

    const totalVolume = vol * cnt;
    const finalPriceHkd = price * (1 - disc / 100) * fx;
    const valid = totalVolume > 0 && finalPriceHkd > 0;
    const pricePerMl = valid ? finalPriceHkd / totalVolume : 0;

    return {
      ...opt,
      valid,
      totalVolume: round2(totalVolume),
      finalPriceHkd: round2(finalPriceHkd),
      pricePerMl,
      diffPercentFromBest: 0,
      isBest: false,
    };
  });

  const validOnly = evaluated.filter((x) => x.valid).sort((a, b) => a.pricePerMl - b.pricePerMl);
  const invalidOnly = evaluated.filter((x) => !x.valid);

  if (validOnly.length > 0) {
    const bestRate = validOnly[0].pricePerMl;
    validOnly.forEach((item, idx) => {
      item.isBest = idx === 0 || Math.abs(item.pricePerMl - bestRate) < 1e-6;
      item.diffPercentFromBest =
        bestRate > 0 ? Math.round(((item.pricePerMl - bestRate) / bestRate) * 1000) / 10 : 0;
      item.pricePerMl = round2(item.pricePerMl);
    });
  }

  return [...validOnly, ...invalidOnly];
}
