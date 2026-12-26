import { describe, it, expect } from 'vitest';
import { splitTitleNoOrphan } from './title-wrap';
import { TOOLS } from '../data/tools';

describe('splitTitleNoOrphan', () => {
  it('keeps 份量 together on hotpot-planner without changing text', () => {
    const res = splitTitleNoOrphan('打邊爐/BBQ燒烤/燒味斬料份量');
    expect(res.head).toBe('打邊爐/BBQ燒烤/燒味斬料');
    expect(res.tail).toBe('份量');
    expect(res.head + res.tail).toBe('打邊爐/BBQ燒烤/燒味斬料份量');
  });

  it('keeps trailing compound nouns together on other long tools', () => {
    const cases: Array<[string, string]> = [
      ['傢俬入唔入到𨋢？梳化雪櫃尺寸檢查', '尺寸檢查'],
      ['唔知點開口？婉拒/追數/催稿訊息範本', '訊息範本'],
      ['航空公司行李尺寸/重量檢查器', '檢查器'],
      ['搬屋紙箱數與迷你倉呎吋估算機', '估算機'],
      ['酒店住宿連稅與服務費計數機', '計數機'],
      ['油漆/牆紙/地磚用量計數機', '計數機'],
      ['家電耗電/抄錶用量計數機', '計數機'],
      ['集運/寄件體積重計數機', '計數機'],
      ['多重折扣與滿額減價計數機', '計數機'],
      ['多人夾酒店房錢計數機', '計數機'],
      ['港式斤兩/磅安士換算機', '換算機'],
      ['英呎吋分數與公分換算機', '換算機'],
      ['多地時差與約時間對照表', '對照表'],
      ['打波場租與波錢分帳機', '分帳機'],
      ['家電保養週期提醒清單', '提醒清單'],
      ['茶餐廳落單紙生成器', '生成器'],
      ['跑步配速與完賽時間換算', '換算'],
      ['電子木魚/自訂計次器', '計次器'],
    ];

    for (const [title, expectedTail] of cases) {
      const res = splitTitleNoOrphan(title);
      expect(res.tail, title).toBe(expectedTail);
      expect(res.head + res.tail, title).toBe(title);
    }
  });

  it('preserves every tool title character-for-character after splitting', () => {
    for (const tool of TOOLS) {
      const res = splitTitleNoOrphan(tool.title);
      expect(res.head + res.tail).toBe(tool.title);
    }
  });
});
