export interface MaintenanceItem {
  id: string;
  name: string;
  lastDoneDate: string; // YYYY-MM-DD
  cycleDays: number; // 保養週期日數
}

export interface MaintenanceStatus {
  valid: boolean;
  nextDueDate: string; // YYYY-MM-DD
  daysRemaining: number; // 正數：仲有幾多日；0：今日到期；負數：已逾期幾多日
  statusLabel: string;
  isOverdue: boolean;
  isDueSoon: boolean; // 7 日內到期
}

export const DEFAULT_MAINTENANCE_ITEMS: Omit<MaintenanceItem, 'lastDoneDate'>[] = [
  { id: 'ac-filter', name: '清洗冷氣機隔塵網', cycleDays: 30 },
  { id: 'water-filter', name: '更換濾水器濾芯', cycleDays: 180 },
  { id: 'range-hood', name: '清洗抽油煙機油網', cycleDays: 60 },
  { id: 'dehumidifier', name: '清潔抽濕機濾網', cycleDays: 30 },
];

function parseIsoUtc(dateStr: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  return dt;
}

function toIsoUtc(dt: Date): string {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayIsoLocal(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calcMaintenanceStatus(
  item: MaintenanceItem,
  todayIso: string
): MaintenanceStatus {
  const lastDt = parseIsoUtc(item.lastDoneDate);
  const todayDt = parseIsoUtc(todayIso);
  const cycle = Number.isFinite(item.cycleDays) && item.cycleDays > 0 ? Math.floor(item.cycleDays) : 0;

  if (!lastDt || !todayDt || cycle === 0) {
    return {
      valid: false,
      nextDueDate: '',
      daysRemaining: 0,
      statusLabel: '請填妥日期及週期',
      isOverdue: false,
      isDueSoon: false,
    };
  }

  const dueDt = new Date(lastDt.getTime());
  dueDt.setUTCDate(dueDt.getUTCDate() + cycle);
  const nextDueDate = toIsoUtc(dueDt);

  const daysRemaining = Math.round((dueDt.getTime() - todayDt.getTime()) / 86400000);
  const isOverdue = daysRemaining < 0;
  const isDueSoon = daysRemaining >= 0 && daysRemaining <= 7;

  let statusLabel = '';
  if (isOverdue) {
    statusLabel = `已逾期 ${Math.abs(daysRemaining)} 日`;
  } else if (daysRemaining === 0) {
    statusLabel = '今日到期';
  } else {
    statusLabel = `仲有 ${daysRemaining} 日`;
  }

  return {
    valid: true,
    nextDueDate,
    daysRemaining,
    statusLabel,
    isOverdue,
    isDueSoon,
  };
}
