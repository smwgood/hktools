import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { clampStepperValue, isAtStepperBound } from './stepper';

describe('shared stepper helper', () => {
  it('increments and decrements within bounds and never goes below min or above max', () => {
    expect(clampStepperValue('4', 1, 0, 20, 1)).toBe(5);
    expect(clampStepperValue('4', -1, 0, 20, 1)).toBe(3);
    expect(clampStepperValue('0', -1, 0, 20, 1)).toBe(0);
    expect(clampStepperValue('20', 1, 0, 20, 1)).toBe(20);
    expect(clampStepperValue('1', -1, 1, 30, 1)).toBe(1);
  });

  it('recovers safely from empty or invalid keyboard input', () => {
    expect(clampStepperValue('', 1, 1, 20, 1)).toBe(2);
    expect(clampStepperValue('', -1, 0, 20, 1)).toBe(0);
    expect(clampStepperValue('abc', 1, 2, 10, 1)).toBe(3);
  });

  it('detects min/max disabled state accurately', () => {
    expect(isAtStepperBound('0', 0, 'min')).toBe(true);
    expect(isAtStepperBound('1', 0, 'min')).toBe(false);
    expect(isAtStepperBound('20', 20, 'max')).toBe(true);
    expect(isAtStepperBound('19', 20, 'max')).toBe(false);
    expect(isAtStepperBound('', 0, 'min')).toBe(false);
  });

  it('shared stepper script & CSS live in ToolLayout.astro and qualifying inputs use data-stepper', () => {
    const layout = readFileSync(resolve(process.cwd(), 'src/layouts/ToolLayout.astro'), 'utf8');
    expect(layout).toContain('data-stepper');
    expect(layout).toContain('kit-stepper');
    expect(layout).toContain('kit-stepper-btn');

    const fb = readFileSync(resolve(process.cwd(), 'src/pages/tools/festival-banquet.astro'), 'utf8');
    expect(fb).toContain('id="fbAdults" data-stepper="1"');
    expect(fb).toContain('id="fbTables" data-stepper="1"');

    const hp = readFileSync(resolve(process.cwd(), 'src/pages/tools/hotpot-planner.astro'), 'utf8');
    expect(hp).toContain('id="ppAdults" data-stepper="1"');

    const sb = readFileSync(resolve(process.cwd(), 'src/pages/tools/split-bill.astro'), 'utf8');
    expect(sb).toContain('id="eqPeople" data-stepper="1"');

    // Precision decimal & tiny grid cells must NOT have data-stepper
    const flc = readFileSync(resolve(process.cwd(), 'src/pages/tools/furniture-lift-check.astro'), 'utf8');
    expect(flc).not.toContain('data-stepper');

    const dg = readFileSync(resolve(process.cwd(), 'src/pages/tools/shoot-the-dragon-gate.astro'), 'utf8');
    expect(dg).not.toContain('data-stepper');
  });
});
