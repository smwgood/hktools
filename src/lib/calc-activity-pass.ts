export interface ActivityTicket {
  id: string;
  name: string;
  price: number;
}

export interface ActivityPassInput {
  passPrice: number;
  tickets: ActivityTicket[];
}

export interface ActivityPassResult {
  valid: boolean;
  singleTotal: number;
  passPrice: number;
  diff: number; // 單買總額 - 套票價(正數代表套票較平)
  savePercent: number;
  isPassCheaper: boolean;
}

export const DEFAULT_ACTIVITY_TICKETS: ActivityTicket[] = [
  { id: '1', name: '觀景台門票', price: 180 },
  { id: '2', name: '主題美術館', price: 140 },
  { id: '3', name: '觀光船/纜車', price: 160 },
];

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function calcActivityPass(input: ActivityPassInput): ActivityPassResult {
  const passPrice = nonNeg(input.passPrice);
  const singleCents = (input.tickets || []).reduce(
    (sum, t) => sum + Math.round(nonNeg(t.price) * 100),
    0
  );
  const passCents = Math.round(passPrice * 100);

  if (passCents <= 0) {
    return {
      valid: false,
      singleTotal: round2(singleCents / 100),
      passPrice: 0,
      diff: 0,
      savePercent: 0,
      isPassCheaper: false,
    };
  }

  const diffCents = singleCents - passCents;
  const savePercent =
    singleCents > 0 ? Math.round((diffCents / singleCents) * 1000) / 10 : 0;

  return {
    valid: true,
    singleTotal: round2(singleCents / 100),
    passPrice: round2(passCents / 100),
    diff: round2(diffCents / 100),
    savePercent,
    isPassCheaper: diffCents >= 0,
  };
}
