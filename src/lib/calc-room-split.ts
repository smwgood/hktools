export interface RoomMember {
  id: string;
  name: string;
  nights: number; // 入住晚數
  weight: number; // 房型/床位權重(預設1，加床/小童可設0.5)
}

export interface RoomMemberShare {
  id: string;
  name: string;
  nights: number;
  weight: number;
  units: number; // nights * weight
  shareAmount: number;
}

export interface RoomSplitResult {
  valid: boolean;
  totalAmount: number;
  totalUnits: number;
  shares: RoomMemberShare[];
  sumCheck: number;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function calcRoomSplit(totalAmount: number, members: RoomMember[]): RoomSplitResult {
  const safeTotal = nonNeg(totalAmount);
  const totalCents = Math.round(safeTotal * 100);

  const normalized = (members || []).map((m) => {
    const nights = nonNeg(m.nights);
    const weight = nonNeg(m.weight);
    return {
      ...m,
      nights,
      weight,
      units: nights * weight,
    };
  });

  const totalUnits = normalized.reduce((sum, m) => sum + m.units, 0);

  if (totalCents <= 0 || totalUnits <= 0 || normalized.length === 0) {
    return {
      valid: false,
      totalAmount: round2(safeTotal),
      totalUnits: 0,
      shares: normalized.map((m) => ({
        id: m.id,
        name: m.name,
        nights: m.nights,
        weight: m.weight,
        units: round2(m.units),
        shareAmount: 0,
      })),
      sumCheck: 0,
    };
  }

  // 以毫子分配並確保總和精確等於totalCents
  const rawCents = normalized.map((m) => Math.floor((totalCents * m.units) / totalUnits));
  let remainder = totalCents - rawCents.reduce((a, b) => a + b, 0);
  for (let i = 0; i < rawCents.length && remainder > 0; i++) {
    if (normalized[i].units > 0) {
      rawCents[i] += 1;
      remainder -= 1;
    }
  }

  const shares: RoomMemberShare[] = normalized.map((m, idx) => ({
    id: m.id,
    name: m.name,
    nights: m.nights,
    weight: m.weight,
    units: round2(m.units),
    shareAmount: round2(rawCents[idx] / 100),
  }));

  const sumCheck = round2(rawCents.reduce((a, b) => a + b, 0) / 100);

  return {
    valid: true,
    totalAmount: round2(totalCents / 100),
    totalUnits: round2(totalUnits),
    shares,
    sumCheck,
  };
}

export function buildRoomSplitSummary(res: RoomSplitResult): string {
  const lines = [`【夾酒店房錢明細(總額$${res.totalAmount.toLocaleString('en-HK')})】`];
  res.shares.forEach((s) => {
    lines.push(
      `•${s.name}(${s.nights}晚x權重${s.weight}):$${s.shareAmount.toLocaleString('en-HK', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`
    );
  });
  return lines.join('\n');
}
