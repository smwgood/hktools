export type BreathingModeId = '4-7-8' | 'box' | '4-6';

export interface BreathingPhase {
  key: 'inhale' | 'hold' | 'exhale' | 'hold-out';
  label: string;
  seconds: number;
  targetScale: number;
}

export interface BreathingMode {
  id: BreathingModeId;
  label: string;
  shortDesc: string;
  phases: BreathingPhase[];
}

export const BREATHING_MODES: BreathingMode[] = [
  {
    id: '4-7-8',
    label: '4-7-8呼吸',
    shortDesc: '吸氣4秒、停頓7秒、呼氣8秒',
    phases: [
      { key: 'inhale', label: '吸氣', seconds: 4, targetScale: 1.32 },
      { key: 'hold', label: '停頓', seconds: 7, targetScale: 1.32 },
      { key: 'exhale', label: '呼氣', seconds: 8, targetScale: 0.78 },
    ],
  },
  {
    id: 'box',
    label: '方塊呼吸(Box Breathing)',
    shortDesc: '吸氣4秒、停頓4秒、呼氣4秒、停頓4秒',
    phases: [
      { key: 'inhale', label: '吸氣', seconds: 4, targetScale: 1.32 },
      { key: 'hold', label: '停頓', seconds: 4, targetScale: 1.32 },
      { key: 'exhale', label: '呼氣', seconds: 4, targetScale: 0.78 },
      { key: 'hold-out', label: '停頓', seconds: 4, targetScale: 0.78 },
    ],
  },
  {
    id: '4-6',
    label: '吸4呼6',
    shortDesc: '吸氣4秒、呼氣6秒',
    phases: [
      { key: 'inhale', label: '吸氣', seconds: 4, targetScale: 1.32 },
      { key: 'exhale', label: '呼氣', seconds: 6, targetScale: 0.78 },
    ],
  },
];

export function getBreathingMode(id: string): BreathingMode {
  return BREATHING_MODES.find((m) => m.id === id) ?? BREATHING_MODES[0];
}

export function getCycleSeconds(mode: BreathingMode): number {
  return mode.phases.reduce((sum, p) => sum + p.seconds, 0);
}

export function getPhaseAtSecond(mode: BreathingMode, elapsedSeconds: number): {
  phase: BreathingPhase;
  phaseIndex: number;
  remainingInPhase: number;
  cycleCount: number;
} {
  const cycleSec = getCycleSeconds(mode);
  const safeElapsed = Number.isFinite(elapsedSeconds) && elapsedSeconds >= 0 ? Math.floor(elapsedSeconds) : 0;
  const cycleCount = Math.floor(safeElapsed / cycleSec) + 1;
  let offset = safeElapsed % cycleSec;

  for (let i = 0; i < mode.phases.length; i++) {
    const phase = mode.phases[i];
    if (offset < phase.seconds) {
      return {
        phase,
        phaseIndex: i,
        remainingInPhase: phase.seconds - offset,
        cycleCount,
      };
    }
    offset -= phase.seconds;
  }

  return {
    phase: mode.phases[0],
    phaseIndex: 0,
    remainingInPhase: mode.phases[0].seconds,
    cycleCount,
  };
}
