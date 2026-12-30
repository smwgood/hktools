import { describe, expect, it } from 'vitest';
import { compareJobPackages, DEMO_JOB_A, DEMO_JOB_B } from './calc-job-package';

describe('compareJobPackages', () => {
  it('示範A/B數字精準一致：B預期多$22,500，多用546小時，平均每小時約$41', () => {
    const res = compareJobPackages(DEMO_JOB_A, DEMO_JOB_B);
    expect(res.valid).toBe(true);
    expect(res.a?.guaranteedAnnual).toBe(390000);
    expect(res.a?.expectedAnnual).toBe(390000);
    expect(res.a?.annualWorkDays).toBe(246);
    expect(res.a?.annualWorkHours).toBe(1968);
    expect(res.a?.annualCommuteHours).toBe(246);

    expect(res.b?.guaranteedAnnual).toBe(396000);
    expect(res.b?.expectedAnnual).toBe(412500);
    expect(res.b?.annualWorkDays).toBe(276);
    expect(res.b?.annualWorkHours).toBe(2346);
    expect(res.b?.annualCommuteHours).toBe(414);

    expect(res.expectedDiff).toBe(22500);
    expect(res.timeDiff).toBe(546);
    expect(Math.round(res.extraHourlyValue ?? 0)).toBe(41);
    expect(res.conclusion).toBe('B公司全年預期多$22,500，但多用546小時，多出時間平均每小時換到$41。');
  });

  it('WFH只減交通時間同車費，唔減工時', () => {
    const base = compareJobPackages(DEMO_JOB_A, { ...DEMO_JOB_A, name: 'B公司', dailyFare: 50, wfhDaysPerWeek: 0 });
    const wfh = compareJobPackages(DEMO_JOB_A, { ...DEMO_JOB_A, name: 'B公司', dailyFare: 50, wfhDaysPerWeek: 2 });
    expect(wfh.b?.annualWorkHours).toBe(base.b?.annualWorkHours);
    expect(wfh.b?.annualOfficeDays).toBeCloseTo(246 * 3 / 5, 5);
    expect(wfh.b?.annualCommuteHours).toBeCloseTo(246 * 3 / 5, 5);
    expect(wfh.b?.annualFare).toBeCloseTo(50 * 246 * 3 / 5, 5);
    expect((wfh.b?.guaranteedAnnual ?? 0) > (base.b?.guaranteedAnnual ?? 0)).toBe(true);
  });

  it('試用期第一年預期年薪同過試用後分開計', () => {
    const res = compareJobPackages(DEMO_JOB_A, {
      ...DEMO_JOB_B,
      probationMonths: 3,
      probationMonthlySalary: 30000,
    });
    expect(res.b?.hasProbation).toBe(true);
    // 412500 - (33000 - 30000) * 3 = 403500
    expect(res.b?.firstYearExpected).toBe(403500);
    expect(res.b?.firstYearGuaranteed).toBe(387000);
    expect(res.b?.expectedAnnual).toBe(412500);
  });

  it('打和月薪方程驗證：代入打和月薪後B連交通每小時收入等於A', () => {
    const res = compareJobPackages(DEMO_JOB_A, DEMO_JOB_B);
    const be = res.breakevenSalaryB ?? 0;
    expect(be).toBeGreaterThan(38800);
    expect(be).toBeLessThan(39000);
    const verify = compareJobPackages(DEMO_JOB_A, { ...DEMO_JOB_B, monthlySalary: be });
    expect(verify.b?.hourlyWithCommute).toBeCloseTo(verify.a?.hourlyWithCommute ?? 0, 2);
  });

  it('錢多時間少直接講兩樣都贏；錢少時間多講兩樣都輸', () => {
    const winBoth = compareJobPackages(DEMO_JOB_A, {
      ...DEMO_JOB_A,
      name: 'B公司',
      monthlySalary: 35000,
      commuteMins: 20,
    });
    expect(winBoth.conclusion).toContain('兩樣都贏');

    const loseBoth = compareJobPackages(DEMO_JOB_A, {
      ...DEMO_JOB_A,
      name: 'B公司',
      monthlySalary: 28000,
      commuteMins: 120,
    });
    expect(loseBoth.conclusion).toContain('兩樣都輸');
  });

  it('A月薪0只出一句錯誤；A、B月薪同時0出兩句唔同錯誤各一次', () => {
    const onlyA = compareJobPackages({ ...DEMO_JOB_A, monthlySalary: 0 }, DEMO_JOB_B);
    expect(onlyA.valid).toBe(false);
    expect(onlyA.errors).toEqual(['A公司月薪必須大過0']);
    expect(onlyA.error).toBe('A公司月薪必須大過0');

    const both = compareJobPackages(
      { ...DEMO_JOB_A, monthlySalary: 0 },
      { ...DEMO_JOB_B, monthlySalary: 0 }
    );
    expect(both.valid).toBe(false);
    expect(both.errors).toEqual(['A公司月薪必須大過0', 'B公司月薪必須大過0']);
  });

  it('錯誤輸入返回valid=false且無NaN或Infinity', () => {
    expect(compareJobPackages({ ...DEMO_JOB_A, monthlySalary: 0 }, DEMO_JOB_B).valid).toBe(false);
    expect(compareJobPackages({ ...DEMO_JOB_A, guaranteedMonths: 0 }, DEMO_JOB_B).valid).toBe(false);
    expect(compareJobPackages({ ...DEMO_JOB_A, wfhDaysPerWeek: 6 }, DEMO_JOB_B).valid).toBe(false);
    expect(compareJobPackages({ ...DEMO_JOB_A, bonusRealizationPct: 120 }, DEMO_JOB_B).valid).toBe(false);
    expect(compareJobPackages({ ...DEMO_JOB_A, annualLeaveDays: 300 }, DEMO_JOB_B).valid).toBe(false);
    expect(compareJobPackages({ ...DEMO_JOB_A, dailyFare: -10 }, DEMO_JOB_B).valid).toBe(false);
  });

  it('分享工具文字絕對唔包任何人工數字', () => {
    const res = compareJobPackages(DEMO_JOB_A, DEMO_JOB_B);
    expect(res.shareToolText).not.toContain('30000');
    expect(res.shareToolText).not.toContain('30,000');
    expect(res.shareToolText).not.toContain('33000');
    expect(res.shareToolText).not.toContain('33,000');
    expect(res.shareToolText).not.toContain('390,000');
    expect(res.shareToolText).not.toContain('412,500');
    expect(res.shareToolText).toContain('/tools/job-package-compare/');
  });
});
