import { describe, expect, it } from 'vitest';
import { SCENARIOS, TEMPLATE_BANK, TONES } from '../data/message-templates';
import {
  buildCopyText,
  createInitialVariants,
  formatAndValidateAmount,
  generateAllTones,
  generateMessage,
  switchScenarioState,
  toggleVariantIndex,
} from './calc-message-templates';

const HARDCODED_DEADLINES = [
  '今日結束前',
  '今日內',
  '呢兩日內',
  '今明兩日',
  '兩個工作天內',
  '聽日',
  '月底前',
  '下班前',
];

const BANNED_PHRASES = [
  '之前已經提過',
  '之前已經講得好清楚',
  '此前已提醒',
  '已多次跟進',
  '如仍未收到款項，我會再跟進處理',
  '自動暫緩',
  '唔該你配合',
  '務必',
  '希望你快啲諗到其他辦法解決',
  '費事大家搞到連朋友都冇得做',
  '本人',
  '閣下',
  '敬請',
  '後果自負',
  '我方',
  '貴司',
  '貴租客',
  '我這邊',
  '未能',
  '無法',
  '無償',
  '抽空協助',
  '正式委託',
  '本期',
  '該筆',
  '至今仍未',
  '仍未繳清',
  '清楚交代',
  '所需文件',
  '交回畀我',
  '同其他人核數',
  '尾數',
  '告你',
  '報警',
  '親愛的用戶',
  '希望這封訊息能找到你',
];

describe('message-template-generator editorial & functional tests', () => {
  it('1. 全部54條範本：空與滿輸入均無斜線、無獨立「你好。」行、無寫死期限、無公文腔', () => {
    expect(SCENARIOS.length).toBe(9);
    expect(TONES.length).toBe(3);

    let count = 0;
    for (const s of SCENARIOS) {
      for (const t of TONES) {
        for (const v of [0, 1] as const) {
          count++;
          const empty = generateMessage(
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
          ).text;

          expect(empty.length).toBeGreaterThan(15);
          expect(empty).not.toMatch(/\/|／/);
          expect(empty).not.toMatch(/^你好。\n/);
          expect(empty).not.toMatch(/\{|\}|XXX|，，|。。|，。|。，|  /);
          for (const d of HARDCODED_DEADLINES) {
            expect(empty, `${s.id}/${t.id}/${v} contains ${d}`).not.toContain(d);
          }
          for (const b of BANNED_PHRASES) {
            expect(empty, `${s.id}/${t.id}/${v} contains ${b}`).not.toContain(b);
          }

          const filled = generateMessage(
            {
              scenarioId: s.id,
              recipient: '阿明',
              item: '設計初稿',
              amountRaw: '1280',
              deadline: '今個星期五',
              reason: '嗰晚有事',
              sender: '阿強',
            },
            t.id,
            v
          ).text;
          expect(filled).not.toMatch(/\/|／/);
          expect(filled).not.toMatch(/\{|\}|XXX|，，|。。|，。|。，|  /);
          expect(filled).not.toContain('你好。\n');
        }
      }
    }
    expect(count).toBe(54);
  });

  it('2. 催客人確認空輸入：無「稿件/報價」「今日結束前」「我這邊」及重複「確認」', () => {
    const { cards } = generateAllTones({
      scenarioId: 'nudge-client',
      recipient: '',
      item: '',
      amountRaw: '',
      deadline: '',
      reason: '',
      sender: '',
    });
    for (const c of cards) {
      expect(c.text).not.toContain('稿件/報價');
      expect(c.text).not.toContain('今日結束前');
      expect(c.text).not.toContain('我這邊');
      expect((c.text.match(/確認/g) ?? []).length).toBeLessThanOrEqual(1);
    }
  });

  it('3. 朋友AA空輸入：無預設「食飯」、無「呢兩日內」「尾數」、無重複「盡快」，最多1個講法提PayMe/FPS', () => {
    let payMethodCount = 0;
    for (const t of TONES) {
      for (const v of [0, 1] as const) {
        const text = generateMessage(
          {
            scenarioId: 'chase-aa',
            recipient: '',
            item: '',
            amountRaw: '',
            deadline: '',
            reason: '',
            sender: '',
          },
          t.id,
          v
        ).text;
        expect(text).not.toContain('食飯');
        expect(text).not.toContain('呢兩日內');
        expect(text).not.toContain('尾數');
        expect((text.match(/盡快/g) ?? []).length).toBeLessThanOrEqual(1);
        if (/PayMe|FPS|Alipay|轉數快/i.test(text)) payMethodCount++;
      }
    }
    expect(payMethodCount).toBe(1);
  });

  it('4. 填入阿明/上星期六打邊爐/1280/今個星期五/阿強 → 正確顯示HK$1,280與期限', () => {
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
    for (const c of cards) {
      expect(c.text).toContain('阿明');
      expect(c.text).toContain('上星期六打邊爐');
      expect(c.text).toContain('HK$1,280');
      expect(c.text).toContain('今個星期五');
      expect(c.text).toContain('阿強');
    }
  });

  it('5. 金額格式驗證：1280→HK$1,280；0/負數/文字有提示且不輸出錯誤金額', () => {
    expect(formatAndValidateAmount('1280')).toEqual({ valid: true, formatted: 'HK$1,280' });
    expect(formatAndValidateAmount('0').valid).toBe(false);
    expect(formatAndValidateAmount('-10').valid).toBe(false);
    expect(formatAndValidateAmount('abc').valid).toBe(false);
    expect(formatAndValidateAmount('').valid).toBe(true);

    const { text } = generateMessage(
      {
        scenarioId: 'chase-aa',
        recipient: '阿明',
        item: '打邊爐',
        amountRaw: '-10',
        deadline: '',
        reason: '',
        sender: '',
      },
      'polite',
      0
    );
    expect(text).not.toContain('-10');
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

  it('7. 安全：稱呼輸入script標籤原樣作為純文字輸出(頁面用textContent不執行)', () => {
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

  it('8. 換個講法：切換情景後重設為講法1，按一次即切換至講法2', () => {
    const variants = createInitialVariants();
    variants.firm = toggleVariantIndex(variants.firm);
    expect(variants.firm).toBe(1);

    const reset = createInitialVariants();
    const nextState = switchScenarioState(
      {
        scenarioId: 'chase-aa',
        recipient: '阿明',
        item: '打邊爐',
        amountRaw: '1280',
        deadline: '星期五',
        reason: '',
        sender: '阿強',
      },
      'nudge-client'
    );
    expect(nextState.recipient).toBe('阿明');
    expect(nextState.sender).toBe('阿強');
    expect(nextState.item).toBe('');
    expect(nextState.amountRaw).toBe('');

    const firstRender = generateAllTones(nextState, reset).cards;
    expect(firstRender.every((c) => c.variantIndex === 0)).toBe(true);

    reset.polite = toggleVariantIndex(reset.polite);
    const secondRender = generateAllTones(nextState, reset).cards;
    expect(secondRender[0].variantIndex).toBe(1);
    expect(secondRender[0].text).not.toBe(firstRender[0].text);
  });

  it('9. 兩個講法內容均唔同', () => {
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
        expect(TEMPLATE_BANK[s.id][t.id].length).toBe(2);
        const v0 = generateMessage(input, t.id, 0).text;
        const v1 = generateMessage(input, t.id, 1).text;
        expect(v0).not.toBe(v1);
      }
    }
  });
});
