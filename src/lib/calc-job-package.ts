/**
 * 轉工人工package比較計算核心(稅前估算，唔計稅同MPF，只供數字參考)
 * 嚴格跟公式：保證年薪、預期年薪、全年返工日、WFH只減交通同車費、飯鐘獨立顯示、試用期第一年、打和月薪方程。
 */
import { formatHkdAmount } from './currency';
import { buildToolShareText } from './share';

export interface JobInput {
  name: string;
  monthlySalary: number;
  guaranteedMonths: number;
  nonGuaranteedBonusMonths: number;
  bonusRealizationPct: number; // 0..100
  monthlyAllowance: number;
  workDaysPerWeek: number;
  dailyHours: number;
  lunchMins: number;
  commuteMins: number;
  annualLeaveDays: number;
  wfhDaysPerWeek: number;
  // Advanced (default 0)
  dailyFare: number;
  monthlyOtherWorkCost: number;
  annualOtherBenefit: number;
  otherPaidLeaveDays: number;
  probationMonths: number;
  probationMonthlySalary: number;
}

export interface JobComputed {
  name: string;
  annualWorkDays: number;
  annualOfficeDays: number;
  annualFare: number;
  annualWorkHours: number;
  annualCommuteHours: number;
  annualLunchHours: number;
  totalTimeHours: number;
  guaranteedAnnual: number;
  nonGuaranteedBonusAmount: number;
  expectedAnnual: number;
  hourlyWorkOnly: number;
  hourlyWithCommute: number;
  hasProbation: boolean;
  firstYearGuaranteed: number;
  firstYearExpected: number;
  probationDiff: number;
  salaryCoeff: number;
  fixedNet: number;
}

export interface JobCompareResult {
  valid: boolean;
  error?: string;
  a?: JobComputed;
  b?: JobComputed;
  expectedDiff?: number; // B - A
  timeDiff?: number; // B - A (hours)
  extraHourlyValue?: number | null; // |expectedDiff| / |timeDiff| when trade-off
  conclusion?: string;
  breakevenSalaryB?: number | null;
  breakevenRequiredExpectedB?: number | null;
  keyLine: string;
  plain: string;
  math: string;
  copyText: string;
  shareToolText: string;
}

export const DEMO_JOB_A: JobInput = {
  name: 'A公司',
  monthlySalary: 30000,
  guaranteedMonths: 13,
  nonGuaranteedBonusMonths: 0,
  bonusRealizationPct: 0,
  monthlyAllowance: 0,
  workDaysPerWeek: 5,
  dailyHours: 8,
  lunchMins: 60,
  commuteMins: 60,
  annualLeaveDays: 14,
  wfhDaysPerWeek: 0,
  dailyFare: 0,
  monthlyOtherWorkCost: 0,
  annualOtherBenefit: 0,
  otherPaidLeaveDays: 0,
  probationMonths: 0,
  probationMonthlySalary: 0,
};

export const DEMO_JOB_B: JobInput = {
  name: 'B公司',
  monthlySalary: 33000,
  guaranteedMonths: 12,
  nonGuaranteedBonusMonths: 1,
  bonusRealizationPct: 50,
  monthlyAllowance: 0,
  workDaysPerWeek: 5.5,
  dailyHours: 8.5,
  lunchMins: 60,
  commuteMins: 90,
  annualLeaveDays: 10,
  wfhDaysPerWeek: 0,
  dailyFare: 0,
  monthlyOtherWorkCost: 0,
  annualOtherBenefit: 0,
  otherPaidLeaveDays: 0,
  probationMonths: 0,
  probationMonthlySalary: 0,
};

export function fmtMoneyInt(n: number): string {
  if (!Number.isFinite(n)) return '$0';
  return formatHkdAmount(Math.round(n));
}

export function fmtNum(n: number, maxDec = 1): string {
  if (!Number.isFinite(n)) return '0';
  const rounded = Math.round(n * Math.pow(10, maxDec)) / Math.pow(10, maxDec);
  return rounded.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDec,
  });
}

function validateJob(job: JobInput, label: string): string | null {
  if (!Number.isFinite(job.monthlySalary) || job.monthlySalary <= 0) {
    return `${label}月薪必須大過0`;
  }
  if (!Number.isFinite(job.guaranteedMonths) || job.guaranteedMonths <= 0) {
    return `${label}保證出糧月數必須大過0`;
  }
  if (!Number.isFinite(job.nonGuaranteedBonusMonths) || job.nonGuaranteedBonusMonths < 0) {
    return `${label}非保證花紅月數唔可以係負數`;
  }
  if (!Number.isFinite(job.bonusRealizationPct) || job.bonusRealizationPct < 0 || job.bonusRealizationPct > 100) {
    return `${label}預計攞到成數必須喺0至100之間`;
  }
  if (!Number.isFinite(job.monthlyAllowance) || job.monthlyAllowance < 0) {
    return `${label}每月固定津貼唔可以係負數`;
  }
  if (!Number.isFinite(job.workDaysPerWeek) || job.workDaysPerWeek <= 0 || job.workDaysPerWeek > 7) {
    return `${label}每週返工日數必須大過0(最多7日)`;
  }
  if (!Number.isFinite(job.wfhDaysPerWeek) || job.wfhDaysPerWeek < 0) {
    return `${label}每週WFH日數唔可以係負數`;
  }
  if (job.wfhDaysPerWeek > job.workDaysPerWeek) {
    return `${label}每週WFH日數唔可以大過每週返工日數`;
  }
  if (!Number.isFinite(job.dailyHours) || job.dailyHours <= 0) {
    return `${label}每日工時必須大過0`;
  }
  if (!Number.isFinite(job.lunchMins) || job.lunchMins < 0) {
    return `${label}飯鐘分鐘唔可以係負數`;
  }
  if (!Number.isFinite(job.commuteMins) || job.commuteMins < 0) {
    return `${label}來回交通分鐘唔可以係負數`;
  }
  if (!Number.isFinite(job.annualLeaveDays) || job.annualLeaveDays < 0) {
    return `${label}年假日數唔可以係負數`;
  }
  if (!Number.isFinite(job.otherPaidLeaveDays) || job.otherPaidLeaveDays < 0) {
    return `${label}其他有薪假日數唔可以係負數`;
  }
  if (job.workDaysPerWeek * 52 - job.annualLeaveDays - job.otherPaidLeaveDays <= 0) {
    return `${label}年假加其他有薪假令全年返工日細過或等於0，請檢查輸入`;
  }
  if (!Number.isFinite(job.dailyFare) || job.dailyFare < 0) {
    return `${label}每日來回車費唔可以係負數`;
  }
  if (!Number.isFinite(job.monthlyOtherWorkCost) || job.monthlyOtherWorkCost < 0) {
    return `${label}每月其他返工開支唔可以係負數`;
  }
  if (!Number.isFinite(job.annualOtherBenefit) || job.annualOtherBenefit < 0) {
    return `${label}全年其他福利金額唔可以係負數`;
  }
  if (!Number.isFinite(job.probationMonths) || job.probationMonths < 0 || job.probationMonths > 12) {
    return `${label}試用期月數必須喺0至12之間`;
  }
  if (!Number.isFinite(job.probationMonthlySalary) || job.probationMonthlySalary < 0) {
    return `${label}試用期月薪唔可以係負數`;
  }
  return null;
}

function computeOneJob(job: JobInput): JobComputed {
  const annualWorkDays = job.workDaysPerWeek * 52 - job.annualLeaveDays - job.otherPaidLeaveDays;
  const annualOfficeDays = annualWorkDays * (job.workDaysPerWeek - job.wfhDaysPerWeek) / job.workDaysPerWeek;
  const annualFare = job.dailyFare * annualOfficeDays;
  const annualWorkHours = annualWorkDays * job.dailyHours;
  const annualCommuteHours = annualOfficeDays * job.commuteMins / 60;
  const annualLunchHours = annualWorkDays * job.lunchMins / 60;
  const totalTimeHours = annualWorkHours + annualCommuteHours;

  const fixedNet = job.monthlyAllowance * 12 + job.annualOtherBenefit - annualFare - job.monthlyOtherWorkCost * 12;
  const guaranteedAnnual = job.monthlySalary * job.guaranteedMonths + fixedNet;
  const realizationRate = job.bonusRealizationPct / 100;
  const nonGuaranteedBonusAmount = job.monthlySalary * job.nonGuaranteedBonusMonths * realizationRate;
  const expectedAnnual = guaranteedAnnual + nonGuaranteedBonusAmount;

  const hourlyWorkOnly = expectedAnnual / annualWorkHours;
  const hourlyWithCommute = expectedAnnual / totalTimeHours;

  const hasProbation = job.probationMonths > 0;
  const probationDiff = hasProbation ? (job.monthlySalary - job.probationMonthlySalary) * job.probationMonths : 0;
  const firstYearGuaranteed = guaranteedAnnual - probationDiff;
  const firstYearExpected = expectedAnnual - probationDiff;

  const salaryCoeff = job.guaranteedMonths + job.nonGuaranteedBonusMonths * realizationRate;

  return {
    name: job.name,
    annualWorkDays,
    annualOfficeDays,
    annualFare,
    annualWorkHours,
    annualCommuteHours,
    annualLunchHours,
    totalTimeHours,
    guaranteedAnnual,
    nonGuaranteedBonusAmount,
    expectedAnnual,
    hourlyWorkOnly,
    hourlyWithCommute,
    hasProbation,
    firstYearGuaranteed,
    firstYearExpected,
    probationDiff,
    salaryCoeff,
    fixedNet,
  };
}

function buildOneJobMathBlock(job: JobInput, c: JobComputed): string {
  const lines: string[] = [];
  lines.push(`【${c.name}】`);
  lines.push(`  • 全年返工日=${fmtNum(job.workDaysPerWeek)}×52−${fmtNum(job.annualLeaveDays)}−${fmtNum(job.otherPaidLeaveDays)}=${fmtNum(c.annualWorkDays)}日`);
  lines.push(`  • 全年到公司日=${fmtNum(c.annualWorkDays)}×(${fmtNum(job.workDaysPerWeek)}−${fmtNum(job.wfhDaysPerWeek)})÷${fmtNum(job.workDaysPerWeek)}=${fmtNum(c.annualOfficeDays)}日`);
  lines.push(`  • 全年車費=${fmtMoneyInt(job.dailyFare)}×${fmtNum(c.annualOfficeDays)}=${fmtMoneyInt(c.annualFare)}`);
  lines.push(`  • 固定淨額=${fmtMoneyInt(job.monthlyAllowance)}×12+${fmtMoneyInt(job.annualOtherBenefit)}−${fmtMoneyInt(c.annualFare)}−${fmtMoneyInt(job.monthlyOtherWorkCost)}×12=${fmtMoneyInt(c.fixedNet)}`);
  lines.push(`  • 保證年薪=${fmtMoneyInt(job.monthlySalary)}×${fmtNum(job.guaranteedMonths, 2)}+${fmtMoneyInt(c.fixedNet)}=${fmtMoneyInt(c.guaranteedAnnual)}`);
  lines.push(`  • 非保證花紅預期=${fmtMoneyInt(job.monthlySalary)}×${fmtNum(job.nonGuaranteedBonusMonths, 2)}×${fmtNum(job.bonusRealizationPct, 0)}÷100=${fmtMoneyInt(c.nonGuaranteedBonusAmount)}`);
  lines.push(`  • 預期年薪=${fmtMoneyInt(c.guaranteedAnnual)}+${fmtMoneyInt(c.nonGuaranteedBonusAmount)}=${fmtMoneyInt(c.expectedAnnual)}`);
  if (c.hasProbation) {
    lines.push(`  • 第一年預期年薪=${fmtMoneyInt(c.expectedAnnual)}−(${fmtMoneyInt(job.monthlySalary)}−${fmtMoneyInt(job.probationMonthlySalary)})×${fmtNum(job.probationMonths, 1)}=${fmtMoneyInt(c.firstYearExpected)}`);
  }
  lines.push(`  • 全年工時=${fmtNum(c.annualWorkDays)}×${fmtNum(job.dailyHours)}=${fmtNum(c.annualWorkHours)}小時`);
  lines.push(`  • 全年交通時間=${fmtNum(c.annualOfficeDays)}×${fmtNum(job.commuteMins)}÷60=${fmtNum(c.annualCommuteHours)}小時`);
  lines.push(`  • 全年飯鐘時間=${fmtNum(c.annualWorkDays)}×${fmtNum(job.lunchMins)}÷60=${fmtNum(c.annualLunchHours)}小時(獨立顯示，唔計入工時)`);
  lines.push(`  • 每工時收入=${fmtMoneyInt(c.expectedAnnual)}÷${fmtNum(c.annualWorkHours)}=${fmtMoneyInt(c.hourlyWorkOnly)}/小時`);
  lines.push(`  • 連交通每小時收入=${fmtMoneyInt(c.expectedAnnual)}÷(${fmtNum(c.annualWorkHours)}+${fmtNum(c.annualCommuteHours)})=${fmtMoneyInt(c.hourlyWithCommute)}/小時`);
  return lines.join('\n');
}

export function compareJobPackages(inputA: JobInput, inputB: JobInput): JobCompareResult {
  const errA = validateJob(inputA, inputA.name || 'A公司');
  if (errA) {
    return {
      valid: false,
      error: errA,
      keyLine: '—',
      plain: '—',
      math: '—',
      copyText: '',
      shareToolText: buildToolShareText({ id: 'job-package-compare', title: '轉工人工package比較', shortDesc: '月薪高咗未必著數，連花紅工時交通一齊計', url: '/tools/job-package-compare/' }),
    };
  }
  const errB = validateJob(inputB, inputB.name || 'B公司');
  if (errB) {
    return {
      valid: false,
      error: errB,
      keyLine: '—',
      plain: '—',
      math: '—',
      copyText: '',
      shareToolText: buildToolShareText({ id: 'job-package-compare', title: '轉工人工package比較', shortDesc: '月薪高咗未必著數，連花紅工時交通一齊計', url: '/tools/job-package-compare/' }),
    };
  }

  const a = computeOneJob(inputA);
  const b = computeOneJob(inputB);
  const expectedDiff = b.expectedAnnual - a.expectedAnnual;
  const timeDiff = b.totalTimeHours - a.totalTimeHours;

  let conclusion = '';
  let extraHourlyValue: number | null = null;
  const absMoney = fmtMoneyInt(Math.abs(expectedDiff));
  const absTime = fmtNum(Math.abs(timeDiff));

  if (expectedDiff === 0 && timeDiff === 0) {
    conclusion = '兩份工預期年薪同全年工時加交通時間完全相同。';
  } else if (expectedDiff > 0 && timeDiff < 0) {
    conclusion = `${b.name}兩樣都贏：全年預期多${absMoney}，同時少用${absTime}小時。`;
  } else if (expectedDiff < 0 && timeDiff > 0) {
    conclusion = `${b.name}兩樣都輸：全年預期少${absMoney}，同時多用${absTime}小時。`;
  } else if (expectedDiff > 0 && timeDiff === 0) {
    conclusion = `${b.name}時間相同，但全年預期多${absMoney}。`;
  } else if (expectedDiff < 0 && timeDiff === 0) {
    conclusion = `${b.name}時間相同，但全年預期少${absMoney}。`;
  } else if (expectedDiff > 0 && timeDiff > 0) {
    extraHourlyValue = expectedDiff / timeDiff;
    conclusion = `${b.name}全年預期多${absMoney}，但多用${absTime}小時，多出時間平均每小時換到${fmtMoneyInt(extraHourlyValue)}。`;
  } else if (expectedDiff < 0 && timeDiff < 0) {
    extraHourlyValue = Math.abs(expectedDiff) / Math.abs(timeDiff);
    conclusion = `${b.name}全年預期少${absMoney}，但慳返${absTime}小時，平均每慳1小時少賺${fmtMoneyInt(extraHourlyValue)}。`;
  } else if (expectedDiff === 0 && timeDiff > 0) {
    conclusion = `${b.name}預期年薪相同，但多用${absTime}小時。`;
  } else {
    conclusion = `${b.name}預期年薪相同，但少用${absTime}小時。`;
  }

  let breakevenRequiredExpectedB: number | null = null;
  let breakevenSalaryB: number | null = null;
  if (b.salaryCoeff > 0 && Number.isFinite(a.hourlyWithCommute)) {
    breakevenRequiredExpectedB = a.hourlyWithCommute * b.totalTimeHours;
    const rawBe = (breakevenRequiredExpectedB - b.fixedNet) / b.salaryCoeff;
    if (Number.isFinite(rawBe) && rawBe > 0) {
      breakevenSalaryB = rawBe;
    }
  }

  const keyLine = conclusion;

  const plainLines = [
    `結論：${conclusion}`,
    `保證年薪同非保證花紅分開計：${a.name}保證${fmtMoneyInt(a.guaranteedAnnual)}、預期${fmtMoneyInt(a.expectedAnnual)}；${b.name}保證${fmtMoneyInt(b.guaranteedAnnual)}、預期${fmtMoneyInt(b.expectedAnnual)}。`,
    `年假人工已包喺年薪入面，所以只扣全年返工日數，唔會另外折現加多次。`,
    `WFH只減來回交通時間同車費，唔減工時；飯鐘時間獨立顯示，唔會溝入工時。`,
    ...(breakevenSalaryB !== null
      ? [`${b.name}月薪要有${fmtMoneyInt(breakevenSalaryB)}，先同${a.name}連交通每小時收入${fmtMoneyInt(a.hourlyWithCommute)}打和。`]
      : []),
    `以上均為稅前數字比較，唔計稅同MPF，亦唔構成稅務或轉工建議。`,
  ];

  const beMathBlock =
    breakevenSalaryB !== null && breakevenRequiredExpectedB !== null
      ? [
          `4. ${b.name}打和月薪方程(對齊${a.name}連交通每小時收入)：`,
          `  • 所需預期年薪=${fmtMoneyInt(a.hourlyWithCommute)}×${fmtNum(b.totalTimeHours)}=${fmtMoneyInt(breakevenRequiredExpectedB)}`,
          `  • 月薪係數=${fmtNum(inputB.guaranteedMonths, 2)}+${fmtNum(inputB.nonGuaranteedBonusMonths, 2)}×${fmtNum(inputB.bonusRealizationPct, 0)}÷100=${fmtNum(b.salaryCoeff, 2)}`,
          `  • 固定淨額=${fmtMoneyInt(b.fixedNet)}`,
          `  • 打和月薪=(${fmtMoneyInt(breakevenRequiredExpectedB)}−${fmtMoneyInt(b.fixedNet)})÷${fmtNum(b.salaryCoeff, 2)}=${fmtMoneyInt(breakevenSalaryB)}`,
        ].join('\n')
      : `4. ${b.name}打和月薪：係數不足或無法計算，不顯示。`;

  const math = [
    `已知條件：稅前比較(唔計稅同MPF)、年假唔重複折現、WFH只減交通同車費、飯鐘獨立顯示`,
    ``,
    `公式：`,
    `  • 保證年薪=月薪×保證月數+津貼×12+全年福利−全年車費−其他開支×12`,
    `  • 預期年薪=保證年薪+月薪×非保證花紅月數×預計成數`,
    `  • 全年返工日=每週返工日數×52−年假−其他有薪假`,
    `  • 全年到公司日=全年返工日×(每週返工日數−每週WFH日數)÷每週返工日數`,
    `  • 每工時收入=預期年薪÷全年工時；連交通每小時收入=預期年薪÷(全年工時+全年交通時間)`,
    ``,
    `1. ${buildOneJobMathBlock(inputA, a)}`,
    ``,
    `2. ${buildOneJobMathBlock(inputB, b)}`,
    ``,
    `3. 兩份工差額比較(B−A)：`,
    `  • 預期年薪差=${fmtMoneyInt(b.expectedAnnual)}−${fmtMoneyInt(a.expectedAnnual)}=${expectedDiff >= 0 ? '+' : '−'}${absMoney}`,
    `  • 總時間差=${fmtNum(b.totalTimeHours)}−${fmtNum(a.totalTimeHours)}=${timeDiff >= 0 ? '+' : '−'}${absTime}小時`,
    ...(extraHourlyValue !== null
      ? [`  • 平均每小時價值=${absMoney}÷${absTime}=${fmtMoneyInt(extraHourlyValue)}/小時`]
      : []),
    ``,
    beMathBlock,
    ``,
    `核對：保證年薪≤預期年薪，且非保證花紅獨立列示。`,
    ``,
    `結果：${conclusion}`,
  ].join('\n');

  const copyLines = [
    `【轉工人工package比較】(稅前參考，唔計稅同MPF)`,
    `結論：${conclusion}`,
    `${a.name}：保證${fmtMoneyInt(a.guaranteedAnnual)}｜預期${fmtMoneyInt(a.expectedAnnual)}${a.hasProbation ? `｜第一年預期${fmtMoneyInt(a.firstYearExpected)}` : ''}｜返工${fmtNum(a.annualWorkDays)}日｜工時${fmtNum(a.annualWorkHours)}小時｜交通${fmtNum(a.annualCommuteHours)}小時｜每工時${fmtMoneyInt(a.hourlyWorkOnly)}｜連交通${fmtMoneyInt(a.hourlyWithCommute)}`,
    `${b.name}：保證${fmtMoneyInt(b.guaranteedAnnual)}｜預期${fmtMoneyInt(b.expectedAnnual)}${b.hasProbation ? `｜第一年預期${fmtMoneyInt(b.firstYearExpected)}` : ''}｜返工${fmtNum(b.annualWorkDays)}日｜工時${fmtNum(b.annualWorkHours)}小時｜交通${fmtNum(b.annualCommuteHours)}小時｜每工時${fmtMoneyInt(b.hourlyWorkOnly)}｜連交通${fmtMoneyInt(b.hourlyWithCommute)}`,
    ...(breakevenSalaryB !== null ? [`${b.name}打和月薪：${fmtMoneyInt(breakevenSalaryB)}`] : []),
    `以上數字僅供比較參考，唔構成轉工或稅務建議。`,
  ];

  return {
    valid: true,
    a,
    b,
    expectedDiff,
    timeDiff,
    extraHourlyValue,
    conclusion,
    breakevenSalaryB,
    breakevenRequiredExpectedB,
    keyLine,
    plain: plainLines.join('\n'),
    math,
    copyText: copyLines.join('\n'),
    shareToolText: buildToolShareText({ id: 'job-package-compare', title: '轉工人工package比較', shortDesc: '月薪高咗未必著數，連花紅工時交通一齊計', url: '/tools/job-package-compare/' }),
  };
}
