export type VehicleType = 'private-car' | 'motorcycle' | 'taxi' | 'commercial';
export type DayType = 'weekday' | 'holiday'; // weekday = 星期一至六非公眾假期；holiday = 星期日及公眾假期
export type TollPeriod = 'off-peak' | 'transition' | 'peak' | 'normal' | 'flat';

export interface TunnelTollEntry {
  id: 'whc' | 'cht' | 'ehc';
  name: string;
  toll: number;
  period: TollPeriod;
  periodLabel: string;
}

export interface TunnelComparisonResult {
  valid: boolean;
  timeText: string;
  tunnels: TunnelTollEntry[];
  cheapestToll: number;
  maxDiff: number;
  diffWhcVsCht: number; // 西隧 - 紅隧
  diffWhcVsEhc: number; // 西隧 - 東隧
  diffChtVsEhc: number; // 紅隧 - 東隧
  routeExtraCost: number;
}

const PERIOD_LABELS: Record<TollPeriod, string> = {
  'off-peak': '非繁忙',
  transition: '過渡',
  peak: '繁忙',
  normal: '一般',
  flat: '全日劃一',
};

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function parseTimeToMinutes(timeStr: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec((timeStr || '').trim());
  if (!m) return null;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

function calcPrivateCarTunnel(
  tunnelId: 'whc' | 'cht' | 'ehc',
  minutes: number,
  dayType: DayType
): { toll: number; period: TollPeriod } {
  const isWhc = tunnelId === 'whc';
  const peakToll = isWhc ? 60 : 40;

  if (dayType === 'holiday') {
    if (minutes < 10 * 60 + 11) {
      return { toll: 20, period: 'off-peak' };
    }
    if (minutes < 10 * 60 + 15) {
      const steps = Math.floor((minutes - (10 * 60 + 11)) / 2) + 1;
      const toll = Math.min(25, 20 + steps * 2);
      return { toll, period: toll >= 25 ? 'normal' : 'transition' };
    }
    if (minutes < 19 * 60 + 15) {
      return { toll: 25, period: 'normal' };
    }
    if (minutes < 19 * 60 + 19) {
      const steps = Math.floor((minutes - (19 * 60 + 15)) / 2) + 1;
      const toll = Math.max(20, 25 - steps * 2);
      return { toll, period: toll <= 20 ? 'off-peak' : 'transition' };
    }
    return { toll: 20, period: 'off-peak' };
  }

  // 星期一至六（非公眾假期）
  if (minutes < 7 * 60 + 30) {
    return { toll: 20, period: 'off-peak' };
  }
  if (minutes < 8 * 60 + 8) {
    const steps = Math.floor((minutes - (7 * 60 + 30)) / 2) + 1;
    const toll = Math.min(peakToll, 20 + steps * 2);
    return { toll, period: toll >= peakToll ? 'peak' : 'transition' };
  }
  if (minutes < 10 * 60 + 15) {
    return { toll: peakToll, period: 'peak' };
  }
  if (minutes < 10 * 60 + 43) {
    const steps = Math.floor((minutes - (10 * 60 + 15)) / 2) + 1;
    const toll = Math.max(30, peakToll - steps * 2);
    return { toll, period: toll <= 30 ? 'normal' : 'transition' };
  }
  if (minutes < 16 * 60 + 30) {
    return { toll: 30, period: 'normal' };
  }
  if (minutes < 16 * 60 + 58) {
    const steps = Math.floor((minutes - (16 * 60 + 30)) / 2) + 1;
    const toll = Math.min(peakToll, 30 + steps * 2);
    return { toll, period: toll >= peakToll ? 'peak' : 'transition' };
  }
  if (minutes < 19 * 60) {
    return { toll: peakToll, period: 'peak' };
  }
  if (minutes < 19 * 60 + 38) {
    const steps = Math.floor((minutes - 19 * 60) / 2) + 1;
    const toll = Math.max(20, peakToll - steps * 2);
    return { toll, period: toll <= 20 ? 'off-peak' : 'transition' };
  }
  return { toll: 20, period: 'off-peak' };
}

export function calcTunnelTolls(
  vehicle: VehicleType,
  dayType: DayType,
  timeStr: string,
  extraKm = 0,
  costPerKm = 0
): TunnelComparisonResult {
  const minutes = parseTimeToMinutes(timeStr);
  if (minutes === null) {
    return {
      valid: false,
      timeText: timeStr,
      tunnels: [],
      cheapestToll: 0,
      maxDiff: 0,
      diffWhcVsCht: 0,
      diffWhcVsEhc: 0,
      diffChtVsEhc: 0,
      routeExtraCost: 0,
    };
  }

  const defs: { id: 'whc' | 'cht' | 'ehc'; name: string }[] = [
    { id: 'whc', name: '西隧' },
    { id: 'cht', name: '紅隧' },
    { id: 'ehc', name: '東隧' },
  ];

  const tunnels: TunnelTollEntry[] = defs.map((def) => {
    if (vehicle === 'taxi') {
      return { ...def, toll: 25, period: 'flat', periodLabel: PERIOD_LABELS.flat };
    }
    if (vehicle === 'commercial') {
      return { ...def, toll: 50, period: 'flat', periodLabel: PERIOD_LABELS.flat };
    }

    const base = calcPrivateCarTunnel(def.id, minutes, dayType);
    const toll = vehicle === 'motorcycle' ? round1(base.toll * 0.4) : base.toll;
    return {
      ...def,
      toll,
      period: base.period,
      periodLabel: PERIOD_LABELS[base.period],
    };
  });

  const whc = tunnels[0].toll;
  const cht = tunnels[1].toll;
  const ehc = tunnels[2].toll;
  const cheapestToll = Math.min(whc, cht, ehc);
  const maxToll = Math.max(whc, cht, ehc);

  const safeKm = Number.isFinite(extraKm) && extraKm > 0 ? extraKm : 0;
  const safeCostPerKm = Number.isFinite(costPerKm) && costPerKm > 0 ? costPerKm : 0;
  const routeExtraCost = round1(safeKm * safeCostPerKm);

  return {
    valid: true,
    timeText: timeStr,
    tunnels,
    cheapestToll,
    maxDiff: round1(maxToll - cheapestToll),
    diffWhcVsCht: round1(whc - cht),
    diffWhcVsEhc: round1(whc - ehc),
    diffChtVsEhc: round1(cht - ehc),
    routeExtraCost,
  };
}
