export type PassCurrency = 'jpy' | 'hkd';

export interface FareItem {
  id: string;
  label: string;
  fareYen: number; // 每程單買車資(JPY)
}

export interface JpPassCalcInput {
  passPrice: number; // Pass售價
  passCurrency: PassCurrency; // 'jpy' | 'hkd'
  jpyToHkdRate: number; // 每1日圓兌幾多港元(例:0.052)
  fares: FareItem[];
}

export interface JpPassCalcResult {
  valid: boolean;
  totalSingleYen: number;
  totalSingleHkd: number;
  passCostYen: number;
  passCostHkd: number;
  diffYen: number; // 單買 - Pass(正數代表Pass抵啲)
  diffHkd: number;
  isWorthIt: boolean;
  shortfallYen: number; // 未回本時仲差幾多円
}

export const DEFAULT_PASS_FARES: FareItem[] = [
  { id: '1', label: '機場往返市區(N’EX/Haruka)', fareYen: 6000 },
  { id: '2', label: '市區來回景點(Day 1)', fareYen: 1200 },
  { id: '3', label: '近郊來回(Day 2)', fareYen: 4200 },
];

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function calcJpPass(input: JpPassCalcInput): JpPassCalcResult {
  const passPrice = nonNeg(input.passPrice);
  const rate = nonNeg(input.jpyToHkdRate);

  if (passPrice <= 0 || rate <= 0) {
    return {
      valid: false,
      totalSingleYen: 0,
      totalSingleHkd: 0,
      passCostYen: 0,
      passCostHkd: 0,
      diffYen: 0,
      diffHkd: 0,
      isWorthIt: false,
      shortfallYen: 0,
    };
  }

  const totalSingleYen = Math.round(
    (input.fares || []).reduce((sum, f) => sum + nonNeg(f.fareYen), 0)
  );
  const passCostYen =
    input.passCurrency === 'jpy' ? Math.round(passPrice) : Math.round(passPrice / rate);

  const passCostHkd =
    input.passCurrency === 'hkd' ? round2(passPrice) : round2(passCostYen * rate);
  const totalSingleHkd = round2(totalSingleYen * rate);

  const diffYen = totalSingleYen - passCostYen;
  const diffHkd = round2(totalSingleHkd - passCostHkd);
  const isWorthIt = diffYen >= 0;

  return {
    valid: true,
    totalSingleYen,
    totalSingleHkd,
    passCostYen,
    passCostHkd,
    diffYen,
    diffHkd,
    isWorthIt,
    shortfallYen: isWorthIt ? 0 : Math.abs(diffYen),
  };
}
