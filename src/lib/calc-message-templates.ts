import {
  SCENARIOS,
  TEMPLATE_BANK,
  TONES,
  type ScenarioId,
  type ScenarioMeta,
  type TemplateContext,
  type TemplateTone,
} from '../data/message-templates';

export interface GeneratorInput {
  scenarioId: ScenarioId;
  recipient: string;
  item: string;
  amountRaw: string;
  deadline: string;
  reason: string;
  sender: string;
}

export interface AmountValidation {
  valid: boolean;
  formatted: string;
  errorMessage?: string;
}

export function getScenarioMeta(id: ScenarioId): ScenarioMeta {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
}

export function formatAndValidateAmount(raw: string): AmountValidation {
  const cleaned = raw.trim().replace(/,/g, '').replace(/^HK\$?\s*/i, '');
  if (!cleaned) {
    return { valid: true, formatted: '' };
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num)) {
    return { valid: false, formatted: '', errorMessage: '請輸入有效金額數字(不可包含文字)。' };
  }
  if (num <= 0) {
    return { valid: false, formatted: '', errorMessage: '金額必須大於0。' };
  }
  const isInt = Math.abs(num - Math.round(num)) < 1e-9;
  const formattedNum = isInt
    ? Math.round(num).toLocaleString('en-HK')
    : num.toLocaleString('en-HK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return { valid: true, formatted: `HK$${formattedNum}` };
}

function cleanField(val: string): string {
  return val.replace(/\s+/g, ' ').trim();
}

function cleanPunctuationAndSpaces(text: string): string {
  return text
    .split('\n')
    .map((line) => line.replace(/[ \t]{2,}/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/，，+/g, '，')
    .replace(/。。+/g, '。')
    .replace(/，。/g, '。')
    .replace(/。，/g, '。')
    .replace(/、。/g, '。')
    .trim();
}

export interface GeneratedCardResult {
  tone: TemplateTone;
  toneLabel: string;
  toneDesc: string;
  toneHint?: string;
  variantIndex: 0 | 1;
  text: string;
}

export function createInitialVariants(): Record<TemplateTone, 0 | 1> {
  return { polite: 0, firm: 0, final: 0 };
}

export function generateMessage(
  input: GeneratorInput,
  tone: TemplateTone,
  variantIndex: 0 | 1 = 0
): { text: string; amountValidation: AmountValidation } {
  const meta = getScenarioMeta(input.scenarioId);
  const amountValidation = meta.showAmount
    ? formatAndValidateAmount(input.amountRaw)
    : { valid: true, formatted: '' };

  const ctx: TemplateContext = {
    recipient: cleanField(input.recipient),
    item: cleanField(input.item),
    amountFormatted: amountValidation.valid ? amountValidation.formatted : '',
    deadline: cleanField(input.deadline),
    reason: meta.showReason ? cleanField(input.reason) : '',
    sender: cleanField(input.sender),
  };

  const fn = TEMPLATE_BANK[meta.id][tone][variantIndex];
  const text = cleanPunctuationAndSpaces(fn(ctx));
  return { text, amountValidation };
}

export function generateAllTones(
  input: GeneratorInput,
  variantIndices: Record<TemplateTone, 0 | 1> = createInitialVariants()
): { cards: GeneratedCardResult[]; amountValidation: AmountValidation } {
  const meta = getScenarioMeta(input.scenarioId);
  const amountValidation = meta.showAmount
    ? formatAndValidateAmount(input.amountRaw)
    : { valid: true, formatted: '' };

  const cards = TONES.map((t) => {
    const idx = variantIndices[t.id] ?? 0;
    const { text } = generateMessage(input, t.id, idx);
    return {
      tone: t.id,
      toneLabel: t.label,
      toneDesc: t.desc,
      toneHint: t.hint,
      variantIndex: idx,
      text,
    };
  });

  return { cards, amountValidation };
}

export function toggleVariantIndex(current: 0 | 1): 0 | 1 {
  return current === 0 ? 1 : 0;
}

export function buildCopyText(cardText: string): string {
  return cardText;
}

export function switchScenarioState(
  prev: GeneratorInput,
  nextScenarioId: ScenarioId
): GeneratorInput {
  return {
    scenarioId: nextScenarioId,
    recipient: prev.recipient,
    sender: prev.sender,
    item: '',
    amountRaw: '',
    deadline: '',
    reason: '',
  };
}
