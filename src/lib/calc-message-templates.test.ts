import { describe, expect, it } from 'vitest';
import { SCENARIOS, TEMPLATE_BANK, TONES } from '../data/message-templates';
import {
  buildCopyText,
  formatAndValidateAmount,
  generateAllTones,
  generateMessage,
  switchScenarioState,
  toggleVariantIndex,
} from './calc-message-templates';

describe('message-template-generator acceptance tests', () => {
  it('1. 範本數量：9情景×3語氣×2講法=54條完整無缺漏', () => {
    expect(SCENARIOS.length).toBe(9);
    expect(TONES.length).toBe(3);
    let total = 0;
    for (const s of SCENARIOS) {
      for (const t of TONES) {
        const variants = TEMPLATE_BANK[s.id][t.id];
        expect(variants.length).toBe(2);
        expect(typeof variants[0]).toBe('function');
        expect(typeof variants[1]).toBe('function');
        total += variants.length;
      }
    }
    expect(total).toBe(54);
  });

  it('2. 空輸入：9個情景完全唔填欄位均生成完整訊息，無{}、XXX、雙重標點殘留', () => {
    for (const s of SCENARIOS) {
      for (const t of TONES) {
        for (const v of [0, 1] as const) {
          const { text } = generateMessage(
            {
              scenarioId: s.id,
              recipient: '',
              item: '',
              amountRaw: '',
              deadline: '',
              reason: '',
              sender: '',
            },
            t.id,
            v
          );
          expect(text.length).toBeGreaterThan(15);
          expect(text).not.toMatch(/\{|\}|XXX|，，|。。|，。|。，|  /);
          expect(text).not.toContain('親愛的用戶');
          expect(text).not.toContain('希望這封訊息能找到你');
          expect(text).not.toContain('告你');
          expect(text).not.toContain('報警');
        }
      }
    }
  });

  it('3. 填齊輸入：朋友AA情景三個版本正確帶入稱呼、事項、HK$1,280同期限', () => {
    const { cards, amountValidation } = generateAllTones({
      scenarioId: 'chase-aa',
      recipient: '阿明',
      item: '上星期六打邊爐',
      amountRaw: '1280',
      deadline: '今個星期五',
      reason: '',
      sender: '阿強',
    });
    expect(amountValidation.valid).toBe(true);
    for (const card of cards) {
      expect(card.text).toContain('阿明');
      expect(card.text).toContain('上星期六打邊爐');
      expect(card.text).toContain('HK$1,280');
      expect(card.text).toContain('今個星期五');
      expect(card.text).toContain('阿強');
    }
  });

  it('4. 金額格式：1280→HK$1,280；0、負數、文字輸入均有提示', () => {
    expect(formatAndValidateAmount('1280')).toEqual({ valid: true, formatted: 'HK$1,280' });
    expect(formatAndValidateAmount('1280.5')).toEqual({ valid: true, formatted: 'HK$1,280.50' });
    expect(formatAndValidateAmount('0').valid).toBe(false);
    expect(formatAndValidateAmount('-100').valid).toBe(false);
    expect(formatAndValidateAmount('abc').valid).toBe(false);
    expect(formatAndValidateAmount('').valid).toBe(true);
  });

  it('5. 換個講法：每個情景每種語氣兩個版本內容確實唔同', () => {
    expect(toggleVariantIndex(0)).toBe(1);
    expect(toggleVariantIndex(1)).toBe(0);
    for (const s of SCENARIOS) {
      for (const t of TONES) {
        const input = {
          scenarioId: s.id,
          recipient: '陳小姐',
          item: '測試項目',
          amountRaw: '500',
          deadline: '星期五',
          reason: '另有安排',
          sender: '林先生',
        };
        const v0 = generateMessage(input, t.id, 0).text;
        const v1 = generateMessage(input, t.id, 1).text;
        expect(v0).not.toBe(v1);
      }
    }
  });

  it('6. 複製一致：copy輸出與卡面顯示完全一致', () => {
    const { text } = generateMessage(
      {
        scenarioId: 'chase-invoice',
        recipient: '李小姐',
        item: 'Invoice #1234',
        amountRaw: '3500',
        deadline: '12月31日',
        reason: '',
        sender: '陳大文',
      },
      'firm',
      0
    );
    expect(buildCopyText(text)).toBe(text);
  });

  it('7. 安全：稱呼輸入script標籤原樣作為純文字輸出(頁面使用textContent不執行)', () => {
    const payload = '<script>alert(1)</script>';
    const { text } = generateMessage(
      {
        scenarioId: 'decline-gathering',
        recipient: payload,
        item: '',
        amountRaw: '',
        deadline: '',
        reason: '',
        sender: '',
      },
      'polite',
      0
    );
    expect(text).toContain(payload);
  });

  it('8. 切換情景：保留稱呼同署名，清空事項/金額/期限/理由', () => {
    const next = switchScenarioState(
      {
        scenarioId: 'chase-aa',
        recipient: '阿明',
        item: '打邊爐',
        amountRaw: '1280',
        deadline: '星期五',
        reason: '無',
        sender: '阿強',
      },
      'decline-money'
    );
    expect(next).toEqual({
      scenarioId: 'decline-money',
      recipient: '阿明',
      sender: '阿強',
      item: '',
      amountRaw: '',
      deadline: '',
      reason: '',
    });
  });
});
