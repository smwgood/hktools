import { buildShareUrl } from './share';

export type ParkingBillingUnit = 15 | 30 | 60;

export type ParkingRateMode = 'hourly' | 'perUnit';

export interface ParkingInput {
  startTime: string; // HH:MM
  endTime: string; // HH:MM (current time or planned exit)
  hourlyRate: number;
  billingUnit: ParkingBillingUnit;
  rateMode?: ParkingRateMode;
  freeMinutes: number;
  dailyCap?: number;
  nightCap?: number;
  nightStart?: string; // HH:MM
  nightEnd?: string; // HH:MM
}

export interface ParkingResult {
  elapsedMinutes: number;
  inFreePeriod: boolean;
  billableUnits: number;
  unitRate: number;
  rawFee: number;
  finalFee: number;
  cappedBy: 'none' | 'daily' | 'night';
  nextJumpTime: string;
  leaveBeforeText: string;
  crossMidnight: boolean;
}

export function parseTimeToMinutes(hhmm: string): number | null {
  const m = String(hhmm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (!Number.isInteger(h) || !Number.isInteger(min) || h < 0 || h > 23 || min < 0 || min > 59) {
    return null;
  }
  return h * 60 + min;
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const mod = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(mod / 60);
  const m = mod % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatDurationHK(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}分鐘`;
  if (m === 0) return `${h}小時`;
  return `${h}小時${m}分鐘`;
}

export function fmtParkingHKD(amount: number): string {
  const r = Math.round(amount * 100) / 100;
  return Number.isInteger(r) ? `$${r.toLocaleString('en-HK')}` : `$${r.toFixed(2)}`;
}

function isMinuteInWindow(minuteOfDay: number, startMin: number, endMin: number): boolean {
  const m = ((minuteOfDay % 1440) + 1440) % 1440;
  if (startMin === endMin) return false;
  if (startMin < endMin) return m >= startMin && m < endMin;
  return m >= startMin || m < endMin; // Crosses midnight
}

export function calcParkingCost(input: ParkingInput): ParkingResult | null {
  const startMin = parseTimeToMinutes(input.startTime);
  const rawEndMin = parseTimeToMinutes(input.endTime);
  if (startMin === null || rawEndMin === null) return null;

  if (!Number.isFinite(input.hourlyRate) || input.hourlyRate < 0) return null;
  if (!Number.isFinite(input.freeMinutes) || input.freeMinutes < 0) return null;
  if (input.billingUnit !== 15 && input.billingUnit !== 30 && input.billingUnit !== 60) return null;

  const dailyCap = input.dailyCap && Number.isFinite(input.dailyCap) && input.dailyCap > 0 ? input.dailyCap : 0;
  const nightCap = input.nightCap && Number.isFinite(input.nightCap) && input.nightCap > 0 ? input.nightCap : 0;

  const crossMidnight = rawEndMin < startMin;
  const endMin = crossMidnight ? rawEndMin + 1440 : rawEndMin;
  const elapsedMinutes = endMin - startMin;

  const isPerUnit = input.rateMode === 'perUnit';
  const unitRate = isPerUnit ? input.hourlyRate : input.hourlyRate * (input.billingUnit / 60);

  if (input.freeMinutes > 0 && elapsedMinutes <= input.freeMinutes) {
    const freeDeadline = formatMinutesToHHMM(startMin + input.freeMinutes);
    return {
      elapsedMinutes,
      inFreePeriod: true,
      billableUnits: 0,
      unitRate,
      rawFee: 0,
      finalFee: 0,
      cappedBy: 'none',
      nextJumpTime: freeDeadline,
      leaveBeforeText: `${freeDeadline}前離開免費($0)`,
      crossMidnight,
    };
  }

  const billableUnits = elapsedMinutes === 0 ? 0 : Math.ceil(elapsedMinutes / input.billingUnit);
  const rawFee = billableUnits * unitRate;
  let finalFee = rawFee;
  let cappedBy: 'none' | 'daily' | 'night' = 'none';

  // Apply night cap if enabled and parking overlaps night window
  if (nightCap > 0 && input.nightStart && input.nightEnd) {
    const ns = parseTimeToMinutes(input.nightStart);
    const ne = parseTimeToMinutes(input.nightEnd);
    if (ns !== null && ne !== null && elapsedMinutes > 0) {
      let nightMins = 0;
      for (let t = startMin; t < endMin; t++) {
        if (isMinuteInWindow(t, ns, ne)) nightMins++;
      }
      if (nightMins > 0) {
        const dayMins = elapsedMinutes - nightMins;
        const nightUnits = Math.ceil(nightMins / input.billingUnit);
        const dayUnits = dayMins > 0 ? Math.ceil(dayMins / input.billingUnit) : 0;
        const nightFee = Math.min(nightUnits * unitRate, nightCap);
        const combinedFee = dayUnits * unitRate + nightFee;
        if (combinedFee < finalFee) {
          finalFee = combinedFee;
          cappedBy = 'night';
        }
      }
    }
  }

  // Apply daily cap if enabled
  if (dailyCap > 0 && finalFee > dailyCap) {
    finalFee = dailyCap;
    cappedBy = 'daily';
  }

  const nextJumpMin = startMin + Math.max(1, billableUnits) * input.billingUnit;
  const nextJumpTime = formatMinutesToHHMM(nextJumpMin);
  const leaveBeforeText =
    cappedBy !== 'none'
      ? `已達${cappedBy === 'daily' ? '每日' : '夜泊'}封頂，暫唔再加錢`
      : `${nextJumpTime}前走唔加錢`;

  return {
    elapsedMinutes,
    inFreePeriod: false,
    billableUnits,
    unitRate,
    rawFee,
    finalFee,
    cappedBy,
    nextJumpTime,
    leaveBeforeText,
    crossMidnight,
  };
}

export function buildParkingPlainSteps(input: ParkingInput, res: ParkingResult): string {
  const unitLabel =
    input.billingUnit === 15
      ? '咪錶每15分鐘'
      : input.billingUnit === 30
        ? '每30分鐘'
        : '每1小時';
  const isPerUnit = input.rateMode === 'perUnit';
  if (res.inFreePeriod) {
    return [
      `由${input.startTime}泊到${input.endTime}，合共泊咗${formatDurationHK(res.elapsedMinutes)}。`,
      `因為仲喺${input.freeMinutes}分鐘免費期入面，所以目前應付$0；${res.nextJumpTime}前離開唔會收費。`,
    ].join('\n\n');
  }
  const lines = [
    `由${input.startTime}泊到${input.endTime}${res.crossMidnight ? '(跨午夜)' : ''}，合共泊咗${formatDurationHK(res.elapsedMinutes)}。`,
    `按${unitLabel}一個單位計算，不足一單位當一單位，所以計${res.billableUnits}個單位。`,
    isPerUnit
      ? `每段${input.billingUnit}分鐘收${fmtParkingHKD(res.unitRate)}(例子價錢，實際以錶面顯示為準)，${res.billableUnits}段原價${fmtParkingHKD(res.rawFee)}。`
      : `每個單位收${fmtParkingHKD(res.unitRate)}，${res.billableUnits}個單位原價${fmtParkingHKD(res.rawFee)}。`,
  ];
  if (res.cappedBy === 'daily') {
    lines.push(`已套用每日封頂${fmtParkingHKD(input.dailyCap ?? 0)}，最後應付${fmtParkingHKD(res.finalFee)}。`);
  } else if (res.cappedBy === 'night') {
    lines.push(`已套用夜泊封頂${fmtParkingHKD(input.nightCap ?? 0)}，最後應付${fmtParkingHKD(res.finalFee)}。`);
  } else {
    lines.push(`所以而家應付${fmtParkingHKD(res.finalFee)}；${res.nextJumpTime}前離開唔會跳下一個單位。`);
  }
  return lines.join('\n\n');
}

export function buildParkingMathSteps(input: ParkingInput, res: ParkingResult): string {
  const isPerUnit = input.rateMode === 'perUnit';
  const lines = [
    '已知條件：',
    `• 開始時間：${input.startTime}`,
    `• 計算時間：${input.endTime}${res.crossMidnight ? '(跨午夜+24小時)' : ''}`,
    isPerUnit
      ? `• 每段${input.billingUnit}分鐘收費：${fmtParkingHKD(input.hourlyRate)}(實際以錶面顯示為準)`
      : `• 每小時收費：${fmtParkingHKD(input.hourlyRate)}`,
    `• 收費單位：${input.billingUnit === 15 ? '咪錶每15分鐘' : `${input.billingUnit}分鐘`}`,
    `• 免費分鐘：${input.freeMinutes}分鐘`,
  ];
  if (input.dailyCap && input.dailyCap > 0) lines.push(`• 每日封頂：${fmtParkingHKD(input.dailyCap)}`);
  if (input.nightCap && input.nightCap > 0) {
    lines.push(`• 夜泊封頂：${fmtParkingHKD(input.nightCap)}(${input.nightStart ?? '23:00'}至${input.nightEnd ?? '07:00'})`);
  }

  lines.push('');
  lines.push('公式：');
  lines.push('• 已泊分鐘=計算時間−開始時間(跨午夜加1,440分鐘)');
  lines.push('• 計費單位=向上進位(已泊分鐘÷收費單位分鐘)');
  lines.push(
    isPerUnit
      ? '• 應付金額=計費單位×每段收費(有封頂則取較細值)'
      : '• 應付金額=計費單位×每單位收費(有封頂則取較細值)'
  );

  lines.push('');
  lines.push('代入與運算：');
  lines.push(`• 已泊時間=${res.elapsedMinutes}分鐘(${formatDurationHK(res.elapsedMinutes)})`);
  if (res.inFreePeriod) {
    lines.push(`• ${res.elapsedMinutes}≤${input.freeMinutes}分鐘免費期，應付=$0`);
  } else {
    lines.push(`• 計費單位=向上進位(${res.elapsedMinutes}÷${input.billingUnit})=${res.billableUnits}個單位`);
    lines.push(
      isPerUnit
        ? `• 每段收費=${fmtParkingHKD(res.unitRate)}`
        : `• 每單位收費=${fmtParkingHKD(input.hourlyRate)}×(${input.billingUnit}÷60)=${fmtParkingHKD(res.unitRate)}`
    );
    lines.push(`• 封頂前金額=${res.billableUnits}×${fmtParkingHKD(res.unitRate)}=${fmtParkingHKD(res.rawFee)}`);
    if (res.cappedBy !== 'none') {
      lines.push(`• 套用${res.cappedBy === 'daily' ? '每日' : '夜泊'}封頂後=${fmtParkingHKD(res.finalFee)}`);
    }
  }

  lines.push('');
  lines.push('結果：');
  lines.push(`應付${fmtParkingHKD(res.finalFee)}；${res.leaveBeforeText}。`);
  return lines.join('\n');
}

export function buildParkingShareText(input: ParkingInput, res: ParkingResult): string {
  const url = buildShareUrl('/tools/parking-cost/', 'parking-cost');
  return [
    '泊車幾錢？幾點夠鐘？',
    `已泊：${formatDurationHK(res.elapsedMinutes)}`,
    `應付：${fmtParkingHKD(res.finalFee)}`,
    res.leaveBeforeText,
    url,
  ].join('\n');
}
