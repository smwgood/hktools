import { buildResultShareText } from './share';

export type MensMode = 'daily' | 'football' | 'basketball';
export type DailyCategory = 'tops' | 'pants' | 'shirt' | 'shoes';
export type LengthUnit = 'cm' | 'in';
export type JerseyVersion = 'fan' | 'player';
export type FitPref = 'regular' | 'loose';

export const CM_PER_INCH = 2.54;
export const ALPHA_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'] as const;
export type AlphaSize = (typeof ALPHA_SIZES)[number];

export interface TopSizeRow {
  alpha: AlphaSize;
  hk: string;
  usUk: number;
  eu: number;
  jp: string;
  kr: number;
  chestMinCm: number;
  chestMaxCm: number;
}

export interface PantsSizeRow {
  alpha: AlphaSize;
  usUkInch: number;
  eu: number;
  waistMinCm: number;
  waistMaxCm: number;
}

export interface ShirtSizeRow {
  alpha: AlphaSize;
  usUkInch: number;
  euCm: number;
  jp: string;
  kr: number;
  collarMinCm: number;
  collarMaxCm: number;
}

export interface ShoeSizeRow {
  footCm: number;
  uk: number;
  us: number;
  eu: string;
  jpCm: number;
  krMm: number;
}

/**
 * Verified men's sizing reference tables.
 * Sources (audited 2026-12):
 * - Clothing sizes: https://en.wikipedia.org/wiki/Clothing_sizes
 * - Shoe size (ISO/TS 19407 / Mondopoint): https://en.wikipedia.org/wiki/Shoe_size
 * Note: Regional sizes vary across brands and cuts; always confirm with the seller's chart.
 */
export const TOPS_TABLE: readonly TopSizeRow[] = [
  { alpha: 'XS', hk: 'XS(34)', usUk: 34, eu: 44, jp: 'S', kr: 90, chestMinCm: 84, chestMaxCm: 89 },
  { alpha: 'S', hk: 'S(36)', usUk: 36, eu: 46, jp: 'M', kr: 95, chestMinCm: 90, chestMaxCm: 95 },
  { alpha: 'M', hk: 'M(38)', usUk: 38, eu: 48, jp: 'L', kr: 100, chestMinCm: 96, chestMaxCm: 101 },
  { alpha: 'L', hk: 'L(40)', usUk: 40, eu: 50, jp: 'XL', kr: 105, chestMinCm: 102, chestMaxCm: 107 },
  { alpha: 'XL', hk: 'XL(42)', usUk: 42, eu: 52, jp: 'XXL', kr: 110, chestMinCm: 108, chestMaxCm: 113 },
  { alpha: 'XXL', hk: 'XXL(44)', usUk: 44, eu: 54, jp: '3XL', kr: 115, chestMinCm: 114, chestMaxCm: 120 },
] as const;

export const PANTS_TABLE: readonly PantsSizeRow[] = [
  { alpha: 'XS', usUkInch: 28, eu: 44, waistMinCm: 70, waistMaxCm: 74 },
  { alpha: 'S', usUkInch: 30, eu: 46, waistMinCm: 75, waistMaxCm: 79 },
  { alpha: 'M', usUkInch: 32, eu: 48, waistMinCm: 80, waistMaxCm: 84 },
  { alpha: 'L', usUkInch: 34, eu: 50, waistMinCm: 85, waistMaxCm: 89 },
  { alpha: 'XL', usUkInch: 36, eu: 52, waistMinCm: 90, waistMaxCm: 95 },
  { alpha: 'XXL', usUkInch: 38, eu: 54, waistMinCm: 96, waistMaxCm: 101 },
] as const;

export const SHIRT_TABLE: readonly ShirtSizeRow[] = [
  { alpha: 'XS', usUkInch: 14.5, euCm: 37, jp: '37(S)', kr: 90, collarMinCm: 36.0, collarMaxCm: 37.4 },
  { alpha: 'S', usUkInch: 15, euCm: 38, jp: '38(M)', kr: 95, collarMinCm: 37.5, collarMaxCm: 38.4 },
  { alpha: 'M', usUkInch: 15.5, euCm: 39, jp: '39(M–L)', kr: 100, collarMinCm: 38.5, collarMaxCm: 39.9 },
  { alpha: 'L', usUkInch: 16, euCm: 41, jp: '41(L)', kr: 105, collarMinCm: 40.0, collarMaxCm: 41.4 },
  { alpha: 'XL', usUkInch: 16.5, euCm: 42, jp: '42(XL)', kr: 110, collarMinCm: 41.5, collarMaxCm: 42.4 },
  { alpha: 'XXL', usUkInch: 17, euCm: 43, jp: '43(XXL)', kr: 115, collarMinCm: 42.5, collarMaxCm: 44.0 },
] as const;

export const SHOES_TABLE: readonly ShoeSizeRow[] = [
  { footCm: 24.5, uk: 6, us: 6.5, eu: '39', jpCm: 24.5, krMm: 245 },
  { footCm: 25.0, uk: 6.5, us: 7, eu: '40', jpCm: 25.0, krMm: 250 },
  { footCm: 25.5, uk: 7, us: 7.5, eu: '41', jpCm: 25.5, krMm: 255 },
  { footCm: 26.0, uk: 7.5, us: 8, eu: '42', jpCm: 26.0, krMm: 260 },
  { footCm: 26.5, uk: 8, us: 8.5, eu: '42.5', jpCm: 26.5, krMm: 265 },
  { footCm: 27.0, uk: 8.5, us: 9.5, eu: '43', jpCm: 27.0, krMm: 270 },
  { footCm: 27.5, uk: 9.5, us: 10, eu: '44', jpCm: 27.5, krMm: 275 },
  { footCm: 28.0, uk: 10, us: 10.5, eu: '45', jpCm: 28.0, krMm: 280 },
  { footCm: 28.5, uk: 10.5, us: 11, eu: '46', jpCm: 28.5, krMm: 285 },
  { footCm: 29.0, uk: 11.5, us: 12, eu: '47', jpCm: 29.0, krMm: 290 },
  { footCm: 30.0, uk: 12, us: 13, eu: '48', jpCm: 30.0, krMm: 300 },
] as const;

export function toCm(val: number, unit: LengthUnit): number {
  return unit === 'in' ? val * CM_PER_INCH : val;
}

export function stepAlpha(size: AlphaSize, delta: number): AlphaSize {
  const idx = ALPHA_SIZES.indexOf(size);
  const next = Math.min(Math.max(idx + delta, 0), ALPHA_SIZES.length - 1);
  return ALPHA_SIZES[next];
}

export interface MensLookupResult {
  valid: boolean;
  error?: string;
  mode: MensMode;
  heroLabel: string;
  heroValue: string;
  subText: string;
  advice: string;
  metrics: { label: string; value: string }[];
  copyLines: string[];
}

function invalid(mode: MensMode, heroLabel: string, error: string): MensLookupResult {
  return {
    valid: false,
    error,
    mode,
    heroLabel,
    heroValue: '—',
    subText: '修正輸入後即時顯示建議尺碼',
    advice: '',
    metrics: [],
    copyLines: [],
  };
}

export function lookupDailyTops(chestInput: number, unit: LengthUnit): MensLookupResult {
  const cm = toCm(chestInput, unit);
  if (!Number.isFinite(cm) || cm <= 0) return invalid('daily', '建議男裝上身', '請輸入大於0嘅胸圍數字');
  if (cm < 80 || cm > 125) {
    return invalid('daily', '建議男裝上身', '胸圍超出常見範圍(80–125cm / 31.5–49吋)');
  }

  let match = TOPS_TABLE.find((r) => cm >= r.chestMinCm && cm <= r.chestMaxCm);
  let between = false;
  if (!match) {
    // Between ranges or slight edge -> pick nearest larger
    match = TOPS_TABLE.find((r) => cm < r.chestMinCm) ?? TOPS_TABLE[TOPS_TABLE.length - 1];
    between = true;
  }

  const advice = between
    ? `胸圍約${Math.round(cm)}cm介乎兩個碼邊緣，如鍾意寬鬆建議揀大一碼。`
    : `對應常見胸圍範圍 ${match.chestMinCm}–${match.chestMaxCm}cm`;

  return {
    valid: true,
    mode: 'daily',
    heroLabel: '建議男裝上身',
    heroValue: `國際 ${match.alpha}`,
    subText: `香港${match.hk} · 胸圍約${Math.round(cm)}cm`,
    advice,
    metrics: [
      { label: '英國/美國(UK/US)', value: String(match.usUk) },
      { label: '歐洲(EU)', value: String(match.eu) },
      { label: '日本(JP)', value: match.jp },
      { label: '韓國(KR)', value: String(match.kr) },
    ],
    copyLines: [
      '【男裝日常上身換算】',
      `胸圍：約${Math.round(cm)}cm`,
      `建議：香港${match.hk} / 國際${match.alpha}`,
      `UK/US ${match.usUk} · EU ${match.eu} · JP ${match.jp} · KR ${match.kr}`,
    ],
  };
}

export function lookupDailyPants(waistInput: number, unit: LengthUnit): MensLookupResult {
  const cm = toCm(waistInput, unit);
  if (!Number.isFinite(cm) || cm <= 0) return invalid('daily', '建議男裝褲碼', '請輸入大於0嘅腰圍數字');
  if (cm < 66 || cm > 106) {
    return invalid('daily', '建議男裝褲碼', '腰圍超出常見範圍(66–106cm / 26–42吋)');
  }

  let match = PANTS_TABLE.find((r) => cm >= r.waistMinCm && cm <= r.waistMaxCm);
  let between = false;
  if (!match) {
    match = PANTS_TABLE.find((r) => cm < r.waistMinCm) ?? PANTS_TABLE[PANTS_TABLE.length - 1];
    between = true;
  }

  const advice = between
    ? `腰圍約${Math.round(cm)}cm介乎兩個碼邊緣，建議按版型同褲頭鬆緊揀。`
    : `對應常見腰圍範圍 ${match.waistMinCm}–${match.waistMaxCm}cm`;

  return {
    valid: true,
    mode: 'daily',
    heroLabel: '建議男裝褲碼',
    heroValue: `W${match.usUkInch} (${match.alpha})`,
    subText: `歐洲EU ${match.eu} · 腰圍約${Math.round(cm)}cm`,
    advice,
    metrics: [
      { label: '英/美腰圍(吋)', value: String(match.usUkInch) },
      { label: '歐洲(EU)', value: String(match.eu) },
      { label: '常見碼', value: match.alpha },
      { label: '腰圍範圍', value: `${match.waistMinCm}–${match.waistMaxCm}cm` },
    ],
    copyLines: [
      '【男裝褲碼換算】',
      `腰圍：約${Math.round(cm)}cm`,
      `建議：W${match.usUkInch}(${match.alpha}) / EU ${match.eu}`,
    ],
  };
}

export function lookupDailyShirt(collarInput: number, unit: LengthUnit): MensLookupResult {
  const cm = toCm(collarInput, unit);
  if (!Number.isFinite(cm) || cm <= 0) return invalid('daily', '建議恤衫領圍', '請輸入大於0嘅領圍數字');
  if (cm < 34 || cm > 46) {
    return invalid('daily', '建議恤衫領圍', '領圍超出常見範圍(34–46cm / 13.5–18吋)');
  }

  let match = SHIRT_TABLE.find((r) => cm >= r.collarMinCm && cm <= r.collarMaxCm);
  let between = false;
  if (!match) {
    match = SHIRT_TABLE.find((r) => cm < r.collarMinCm) ?? SHIRT_TABLE[SHIRT_TABLE.length - 1];
    between = true;
  }

  const advice = between
    ? `領圍約${Math.round(cm * 10) / 10}cm介乎兩個碼之間，扣領鈕建議預留1隻手指位。`
    : `對應常見領圍 ${match.collarMinCm}–${match.collarMaxCm}cm`;

  return {
    valid: true,
    mode: 'daily',
    heroLabel: '建議恤衫領圍',
    heroValue: `EU ${match.euCm} / ${match.usUkInch}"`,
    subText: `常見碼 ${match.alpha} · 日本${match.jp}`,
    advice,
    metrics: [
      { label: '英國/美國(吋)', value: `${match.usUkInch}"` },
      { label: '歐洲(cm)', value: String(match.euCm) },
      { label: '日本(JP)', value: match.jp },
      { label: '韓國(KR)', value: String(match.kr) },
    ],
    copyLines: [
      '【男裝恤衫領圍換算】',
      `領圍：約${Math.round(cm * 10) / 10}cm`,
      `建議：US/UK ${match.usUkInch}" / EU ${match.euCm} / ${match.alpha}`,
      `日本 ${match.jp} · 韓國 ${match.kr}`,
    ],
  };
}

export function lookupDailyShoes(footCm: number): MensLookupResult {
  if (!Number.isFinite(footCm) || footCm <= 0) {
    return invalid('daily', '建議男裝鞋碼', '請輸入大於0嘅腳長(cm)');
  }
  if (footCm < 23.5 || footCm > 31.0) {
    return invalid('daily', '建議男裝鞋碼', '腳長超出常見男裝範圍(23.5–31.0cm)');
  }

  let match = SHOES_TABLE[0];
  let bestDiff = Math.abs(footCm - match.footCm);
  for (const row of SHOES_TABLE) {
    const diff = Math.abs(footCm - row.footCm);
    if (diff < bestDiff) {
      bestDiff = diff;
      match = row;
    }
  }

  const isBetween = bestDiff >= 0.2;
  const advice = isBetween
    ? `腳長${footCm}cm介乎兩碼之間，如腳偏闊或著厚襪建議揀大半號(以鞋楦為準)。`
    : `按腳長約${match.footCm}cm基準對照`;

  return {
    valid: true,
    mode: 'daily',
    heroLabel: '建議男裝鞋碼',
    heroValue: `EU ${match.eu} / US ${match.us}`,
    subText: `腳長基準 ${footCm}cm · UK ${match.uk}`,
    advice,
    metrics: [
      { label: 'UK', value: String(match.uk) },
      { label: 'US(男裝)', value: String(match.us) },
      { label: 'EU', value: match.eu },
      { label: 'JP / KR', value: `${match.jpCm}cm / ${match.krMm}mm` },
    ],
    copyLines: [
      '【男裝鞋碼換算】',
      `腳長：${footCm}cm`,
      `UK ${match.uk} · US ${match.us} · EU ${match.eu} · JP ${match.jpCm}cm · KR ${match.krMm}mm`,
    ],
  };
}

export function lookupFootballJersey(opts: {
  chestCm?: number;
  knownIntl?: AlphaSize;
  version: JerseyVersion;
}): MensLookupResult {
  let base: TopSizeRow | undefined;

  if (opts.knownIntl) {
    base = TOPS_TABLE.find((r) => r.alpha === opts.knownIntl);
  } else if (opts.chestCm !== undefined) {
    if (!Number.isFinite(opts.chestCm) || opts.chestCm <= 0) {
      return invalid('football', '足球波衫建議', '請輸入大於0嘅胸圍(cm)');
    }
    if (opts.chestCm < 80 || opts.chestCm > 125) {
      return invalid('football', '足球波衫建議', '胸圍超出常見範圍(80–125cm)');
    }
    base = TOPS_TABLE.find((r) => opts.chestCm! >= r.chestMinCm && opts.chestCm! <= r.chestMaxCm)
      ?? TOPS_TABLE.find((r) => opts.chestCm! < r.chestMinCm)
      ?? TOPS_TABLE[TOPS_TABLE.length - 1];
  }

  if (!base) {
    return invalid('football', '足球波衫建議', '請輸入胸圍或選擇國際碼');
  }

  // Player version (落場版) is slim-fit -> recommend +1 size
  const intlSize: AlphaSize = opts.version === 'player' ? stepAlpha(base.alpha, 1) : base.alpha;
  // Asian size (亞洲碼) usually runs 1–2 sizes smaller -> recommend +1 to +2
  const asiaLow = stepAlpha(intlSize, 1);
  const asiaHigh = stepAlpha(intlSize, 2);
  const asiaText = asiaLow === asiaHigh ? asiaLow : `${asiaLow}–${asiaHigh}`;
  const versionLabel = opts.version === 'player' ? '落場版(修身)' : '球迷版(常規)';

  return {
    valid: true,
    mode: 'football',
    heroLabel: `足球波衫 · ${versionLabel}`,
    heroValue: `國際 ${intlSize}`,
    subText: `亞洲碼建議：${asiaText} · 對應胸圍約${base.chestMinCm}–${base.chestMaxCm}cm`,
    advice:
      opts.version === 'player'
        ? '落場版剪裁修身貼身，一般建議比球迷版大一碼；亞洲碼通常再細1–2個碼，購買前請核對店舖尺碼表。'
        : '球迷版屬常規寬鬆剪裁。亞洲碼通常比國際碼細1–2個碼，各品牌有差異，以店舖尺碼表為準。',
    metrics: [
      { label: '國際碼建議', value: intlSize },
      { label: '亞洲碼建議', value: asiaText },
      { label: '對應胸圍', value: `${base.chestMinCm}–${base.chestMaxCm}cm` },
      { label: '版本剪裁', value: opts.version === 'player' ? '落場版(建議+1)' : '球迷版' },
    ],
    copyLines: [
      `【足球波衫尺碼建議(${versionLabel})】`,
      `國際碼建議：${intlSize}`,
      `亞洲碼參考：${asiaText}(通常比國際碼細1–2個碼)`,
      `胸圍參考：${base.chestMinCm}–${base.chestMaxCm}cm`,
    ],
  };
}

export function lookupBasketballJersey(opts: {
  chestCm?: number;
  knownIntl?: AlphaSize;
  version: JerseyVersion;
  fit: FitPref;
  heightCm?: number | null;
}): MensLookupResult {
  let base: TopSizeRow | undefined;

  if (opts.knownIntl) {
    base = TOPS_TABLE.find((r) => r.alpha === opts.knownIntl);
  } else if (opts.chestCm !== undefined) {
    if (!Number.isFinite(opts.chestCm) || opts.chestCm <= 0) {
      return invalid('basketball', '籃球波衫建議', '請輸入大於0嘅胸圍(cm)');
    }
    if (opts.chestCm < 80 || opts.chestCm > 125) {
      return invalid('basketball', '籃球波衫建議', '胸圍超出常見範圍(80–125cm)');
    }
    base = TOPS_TABLE.find((r) => opts.chestCm! >= r.chestMinCm && opts.chestCm! <= r.chestMaxCm)
      ?? TOPS_TABLE.find((r) => opts.chestCm! < r.chestMinCm)
      ?? TOPS_TABLE[TOPS_TABLE.length - 1];
  }

  if (!base) {
    return invalid('basketball', '籃球波衫建議', '請輸入胸圍或選擇尺碼');
  }

  let delta = 0;
  if (opts.version === 'player') delta += 1;
  if (opts.fit === 'loose') delta += 1;
  const intlSize = stepAlpha(base.alpha, delta);
  const asiaHint = stepAlpha(intlSize, 1);

  let lengthNote = '籃球波衫本身偏長偏寬，實際衫長視乎身高。';
  if (opts.heightCm !== null && opts.heightCm !== undefined && Number.isFinite(opts.heightCm)) {
    if (opts.heightCm > 0 && opts.heightCm < 168) {
      lengthNote = `身高${opts.heightCm}cm著常規籃球波衫可能偏長(蓋過臀部)，可考慮細半號至一號或內搭T恤。`;
    } else if (opts.heightCm >= 168 && opts.heightCm <= 182) {
      lengthNote = `身高${opts.heightCm}cm屬常見適中衫長範圍。`;
    } else if (opts.heightCm > 182) {
      lengthNote = `身高${opts.heightCm}cm較高，留意胸圍啱身同時衫長夠唔夠。`;
    }
  }

  const versionLabel = opts.version === 'player' ? '球員版(較修身)' : '球迷版(偏寬長)';
  const fitLabel = opts.fit === 'loose' ? '寬鬆著法' : '合身著法';

  return {
    valid: true,
    mode: 'basketball',
    heroLabel: `籃球波衫 · ${versionLabel}`,
    heroValue: `國際 ${intlSize}`,
    subText: `${fitLabel} · 亞洲碼提示：${asiaHint}或以上`,
    advice: `${lengthNote} 球員版較修身，各品牌剪裁有差異，以店舖尺碼表為準。`,
    metrics: [
      { label: '國際碼建議', value: intlSize },
      { label: '亞洲碼參考', value: asiaHint },
      { label: '版本 / 偏好', value: `${opts.version === 'player' ? '球員版' : '球迷版'} / ${opts.fit === 'loose' ? '寬鬆' : '合身'}` },
      { label: '胸圍參考', value: `${base.chestMinCm}–${base.chestMaxCm}cm` },
    ],
    copyLines: [
      `【籃球波衫尺碼建議(${versionLabel}·${fitLabel})】`,
      `國際碼建議：${intlSize}`,
      `亞洲碼參考：${asiaHint}`,
      `提示：${lengthNote}`,
    ],
  };
}

export function buildMensCopyText(res: MensLookupResult): string {
  if (!res.valid) return '';
  return [
    ...res.copyLines,
    '註：各品牌剪裁有差異，以購買店舖尺碼表為準',
  ].join('\n');
}

export function buildMensShareText(res: MensLookupResult): string {
  const copy = buildMensCopyText(res);
  if (!copy) return '';
  return buildResultShareText({
    icon: '👕',
    title: '男裝尺碼換算',
    resultText: copy,
    cta: '你都對照吓男裝同波衫尺碼：',
    slug: 'mens-size',
    url: '/tools/mens-size/',
  });
}
