import { describe, expect, it } from 'vitest';
import { createBubbleSheet, popBubbleAt } from './calc-bubble-wrap';

describe('calc-bubble-wrap', () => {
  it('initializes sheet safely with default/invalid size', () => {
    const def = createBubbleSheet();
    expect(def.total).toBe(30);
    expect(def.poppedCount).toBe(0);
    expect(def.allPopped).toBe(false);
    expect(createBubbleSheet(0).total).toBe(30);
  });

  it('pops bubbles once and detects completion', () => {
    let s = createBubbleSheet(2);
    const first = popBubbleAt(s, 0);
    expect(first.changed).toBe(true);
    expect(first.next.poppedCount).toBe(1);
    expect(first.next.allPopped).toBe(false);

    const repeat = popBubbleAt(first.next, 0);
    expect(repeat.changed).toBe(false);
    expect(repeat.next.poppedCount).toBe(1);

    const second = popBubbleAt(repeat.next, 1);
    expect(second.changed).toBe(true);
    expect(second.next.allPopped).toBe(true);
  });
});
