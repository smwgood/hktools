export interface RelaxHubCard {
  id: 'breathing-guide' | 'bubble-wrap' | 'tap-counter';
  moodLabel: string;
  toolName: string;
  desc: string;
  url: string;
  icon: string;
}

export const RELAX_HUB_URL = '/tools/tau-ha-la/';

export const RELAX_HUB_CARDS: RelaxHubCard[] = [
  {
    id: 'breathing-guide',
    moodLabel: '想慢落嚟',
    toolName: '呼吸引導圓圈',
    desc: '包括4-7-8、方塊呼吸及吸4呼6，預設靜音，跟住圓圈慢慢呼吸。',
    url: '/tools/breathing-guide/',
    icon: '🫧',
  },
  {
    id: 'bubble-wrap',
    moodLabel: '想撳啲嘢',
    toolName: '撳泡泡紙',
    desc: '30個易撳泡泡，撳完可以重新開始，預設靜音、無閃爍。',
    url: '/tools/bubble-wrap/',
    icon: '🔘',
  },
  {
    id: 'tap-counter',
    moodLabel: '想敲吓/忍住唔鬧人',
    toolName: '電子木魚/自訂計次器',
    desc: '可以自訂標題同用港式預設，計數只存喺你瀏覽器。',
    url: '/tools/tap-counter/',
    icon: '🪵',
  },
];

export function pickRandomRelaxUrl(randFloat01?: number): string {
  let r = randFloat01;
  if (r === undefined) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    r = arr[0] / 4294967296;
  }
  const safe = Math.min(Math.max(Number.isFinite(r) ? r : 0, 0), 0.999999999);
  const idx = Math.floor(safe * RELAX_HUB_CARDS.length);
  return RELAX_HUB_CARDS[idx].url;
}
