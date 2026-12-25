export interface BubbleState {
  popped: boolean[];
  poppedCount: number;
  total: number;
  allPopped: boolean;
}

export function createBubbleSheet(total = 30): BubbleState {
  const safeTotal = Number.isFinite(total) && total > 0 ? Math.min(120, Math.round(total)) : 30;
  return {
    popped: Array.from({ length: safeTotal }, () => false),
    poppedCount: 0,
    total: safeTotal,
    allPopped: false,
  };
}

export function popBubbleAt(state: BubbleState, index: number): {
  next: BubbleState;
  changed: boolean;
} {
  if (index < 0 || index >= state.total || state.popped[index]) {
    return { next: state, changed: false };
  }
  const popped = state.popped.slice();
  popped[index] = true;
  const poppedCount = state.poppedCount + 1;
  return {
    next: {
      popped,
      poppedCount,
      total: state.total,
      allPopped: poppedCount >= state.total,
    },
    changed: true,
  };
}
