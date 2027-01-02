import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  FLOWER_MEANING_TABLE,
  FLOWER_OCCASIONS,
  ROSE_COUNT_TABLE,
  buildFloristOrderMessage,
  buildFlowerShareText,
  formatCardWithNames,
} from './calc-flower-gift-guide';
import { TOOLS, getPublishedTools, SIGNATURE_TOOL_IDS } from '../data/tools';
import { getTagPages } from './taxonomy';

describe('flower-gift-guide data, privacy & unlisted rules', () => {
  it('contains all 10 occasions with suitable flowers, avoid list, and 3 card/phrase lines', () => {
    expect(FLOWER_OCCASIONS.length).toBe(10);
    const labels = FLOWER_OCCASIONS.map((o) => o.label);
    expect(labels).toEqual([
      '生日',
      '紀念日',
      '求婚',
      '母親節',
      '探病',
      '開張',
      '喪禮',
      '拜山掃墓',
      '畢業',
      '道歉',
    ]);
    for (const occ of FLOWER_OCCASIONS) {
      expect(occ.suitable.length).toBeGreaterThan(0);
      expect(occ.avoid.length).toBeGreaterThan(0);
      expect(occ.countHint.length).toBeGreaterThan(0);
      expect(occ.cards.length).toBe(3);
    }
    const grave = FLOWER_OCCASIONS.find((o) => o.id === 'grave-sweeping')!;
    expect(grave.checklist).toEqual(['鮮花', '香燭', '冥鏹', '金銀衣紙', '祭品', '水果', '飲品', '濕紙巾', '垃圾袋']);
  });

  it('rose count table contains exact 9 traditional meanings and flower meaning table contains 12 entries', () => {
    expect(ROSE_COUNT_TABLE.length).toBe(9);
    expect(ROSE_COUNT_TABLE.map((r) => r.count)).toEqual([1, 3, 6, 9, 11, 19, 33, 99, 999]);
    expect(FLOWER_MEANING_TABLE.length).toBe(12);
    expect(FLOWER_MEANING_TABLE.map((r) => r.flower)).toEqual([
      '紅玫瑰',
      '粉紅玫瑰',
      '白玫瑰',
      '黃玫瑰',
      '百合',
      '康乃馨',
      '向日葵',
      '鬱金香',
      '繡球花',
      '滿天星',
      '蘭花',
      '菊花',
    ]);
  });

  it('order message has zero consecutive periods across all 10 occasions and 3 cards each', () => {
    for (const occ of FLOWER_OCCASIONS) {
      for (const card of occ.cards) {
        const msg = buildFloristOrderMessage(occ, { cardText: card.text });
        expect(msg, `${occ.id}/${card.label} contains 。。`).not.toContain('。。');
        expect(msg, `${occ.id}/${card.label} contains CJK half-width colon`).not.toMatch(/[\u4e00-\u9fff]:/);
      }
    }
  });

  it('order message follows exact template and formats optional fields safely', () => {
    const bday = FLOWER_OCCASIONS[0];
    const emptyMsg = buildFloristOrderMessage(bday);
    expect(emptyMsg).toContain('你好，我想訂一束花。場合：生日。花款：向日葵。');
    expect(emptyMsg).toContain('送花日期地點：待定。');
    expect(emptyMsg).toContain('唔該報價同確認送貨時間。');
    expect(emptyMsg).not.toMatch(/[\u4e00-\u9fff]:/);

    const cardWithNames = formatCardWithNames(bday.cards[0].text, '陳小姐', '阿明');
    expect(cardWithNames).toContain('陳小姐：');
    expect(cardWithNames).toContain('— 阿明');
  });

  it('share text includes occasion and suggestions ONLY — never order message, recipient, sender, address, phone, or budget', () => {
    const occ = FLOWER_OCCASIONS[1];
    const share = buildFlowerShareText(occ);
    expect(share).toContain('紀念日');
    expect(share).toContain(occ.suitable);
    expect(share).toContain(occ.avoid);
    expect(share).toContain('utm_source=share');
    expect(share).not.toContain('你好，我想訂一束花');
    expect(share).not.toContain('卡片寫');
    expect(share).not.toMatch(/陳小姐|阿明|91234567|\$500|銅鑼灣/);
  });

  it('tool page contains no florist links, affiliate links, or hardcoded flower prices', () => {
    const page = readFileSync(resolve(process.cwd(), 'src/pages/tools/flower-gift-guide.astro'), 'utf8');
    expect(page).not.toMatch(/https?:\/\/(?!www\.852kit\.com)/i);
    expect(page).not.toMatch(/aid=150974|sponsored|klook/i);
  });

  it('is published and appears in published lists and tag pages', () => {
    const tool = TOOLS.find((t) => t.id === 'flower-gift-guide');
    expect(tool).toBeTruthy();
    expect(tool!.visibility).toBe('published');
    expect(tool!.toolKind).toBe('communication');
    expect(tool!.foldKind).toBe('how');
    expect(getPublishedTools().some((t) => t.id === 'flower-gift-guide')).toBe(true);
    expect(SIGNATURE_TOOL_IDS).not.toContain('flower-gift-guide');
    expect(getTagPages().some((t) => t.label === '送花')).toBe(true);
    expect(getTagPages().some((t) => t.label === '花語')).toBe(true);
  });
});
