/**
 * 「演唱會入場清單同座位點揀」純前端資料與計算邏輯
 * 涵蓋香港常見場館類型(紅館、亞博、啟德、九展類型、麥花臣)，唔寫死票價、場館規則或港鐵班次
 * 所有場地資料同視野評價均為一般經驗參考，實際以主辦單位同場館最新公布為準
 */
import { buildResultShareText } from './share';

export type VenueId = 'hk-coliseum' | 'asiaworld' | 'kai-tak' | 'kitec' | 'macpherson';
export type SeatZoneId = 'standing-front' | 'standing-back' | 'seated-low' | 'seated-mid' | 'seated-high';

export interface VenueMeta {
  id: VenueId;
  shortLabel: string;
  name: string;
  venueType: string;
  exitTip: string;
  luggageTip: string;
  supperTip: string;
}

export interface SeatZoneMeta {
  id: SeatZoneId;
  label: string;
  isStanding: boolean;
  distanceLabel: string;
  sightlineSummary: string;
  blockRisk: string;
  gearTip: string;
}

export interface ChecklistItem {
  id: string;
  group: 'entry' | 'support' | 'luggage';
  label: string;
  note?: string;
}

export const VENUES: readonly VenueMeta[] = [
  {
    id: 'hk-coliseum',
    shortLabel: '紅館',
    name: '紅磡體育館(紅館)',
    venueType: '室內四面/三面台',
    exitTip: '散場人潮多經行人天橋往紅磡站方向分流；如趕尾班車，建議預早留意站內實施人潮管制，實際班次請自行查核。',
    luggageTip: '場內唔設大型行李位，如有大件行李建議預先確認附近車站或酒店寄存安排。',
    supperTip: '散場後紅磡/黃埔一帶仍有食肆選擇，但繁忙時段可能需要等位。',
  },
  {
    id: 'asiaworld',
    shortLabel: '亞博',
    name: '亞洲國際博覽館(亞博)',
    venueType: '大型平面展館/多企位',
    exitTip: '亞博位於機場島，散場集中機場快綫同巴士線；尾班車/尾班巴士請按當晚官方公布自填提醒。',
    luggageTip: '亞博通常設有付費寄存安排，但收費同尺寸限制以主辦單位同場館當日公布為準。',
    supperTip: '場館周邊宵夜選擇較少，建議散場後返市區(如青衣/東涌/尖沙咀)再食。',
  },
  {
    id: 'kai-tak',
    shortLabel: '啟德',
    name: '啟德體育園類型場館',
    venueType: '大型體育場/體藝館',
    exitTip: '大型演出散場人潮極多，會按指示分流至鄰近港鐵站及特別巴士線；請預留額外步行同排隊時間。',
    luggageTip: '大型場館多對袋尺寸同禁止攜帶物品較嚴格，出發前務必核對主辦單位公告同寄存服務。',
    supperTip: '場館周邊商場食肆或已關門，建議事先揀好沿線市區(如土瓜灣/旺角/九龍城)宵夜備案。',
  },
  {
    id: 'kitec',
    shortLabel: '九展',
    name: '九展類型中小型展貿館',
    venueType: '中小型展貿/室內企坐館',
    exitTip: '一般需步行或乘接駁/巴士往鄰近港鐵站，散場時段較易擠塞，請預留候車時間。',
    luggageTip: '如帶大背囊或行李喼，建議提早確認場地有否臨時寄存櫃位或改用車站寄存。',
    supperTip: '九龍灣/觀塘一帶晚間食肆選擇分布較散，建議先記低散場後想食嘅路線。',
  },
  {
    id: 'macpherson',
    shortLabel: '麥花臣',
    name: '麥花臣場館',
    venueType: '近距離室內音樂場館',
    exitTip: '鄰近旺角站，散場後人流會快啲疏散到旺角主幹道；遇雨或大場次記得約定明顯集合點。',
    luggageTip: '場內空間較細，唔適合帶大型行李入場，建議先寄存在旺角區儲物櫃或酒店。',
    supperTip: '旺角周邊宵夜選擇極多，散場後步行可達，但熱門小店可能需排隊。',
  },
];

export const SEAT_ZONES: readonly SeatZoneMeta[] = [
  {
    id: 'standing-front',
    label: '企位(前區)',
    isStanding: true,
    distanceLabel: '近距離(氣氛最強)',
    sightlineSummary: '肉眼睇得清台上表情同走位，沉浸感高。',
    blockRisk: '中至高(較易被前排高個子或手機/燈牌遮擋)',
    gearTip: '着輕便穩陣鞋、少帶雜物、準備充足水份(依主辦單位准入規定)。',
  },
  {
    id: 'standing-back',
    label: '企位(後區)',
    isStanding: true,
    distanceLabel: '中距離(較鬆動)',
    sightlineSummary: '視角開闊少啲逼，同時睇到全場燈海。',
    blockRisk: '中(平坦地面如無升台，或需側身搵空位)',
    gearTip: '企久會攰，着吸震鞋；想睇清表情可備輕便細望遠鏡。',
  },
  {
    id: 'seated-low',
    label: '坐位(下層/近台)',
    isStanding: false,
    distanceLabel: '近至中距離(最均衡)',
    sightlineSummary: '有高低級差，睇台風同全場燈光都好清晰，全程唔使企。',
    blockRisk: '低(留意舞台兩側柱位或欄杆可能略遮角度)',
    gearTip: '舒適度高，可帶薄外套防場內冷氣偏凍。',
  },
  {
    id: 'seated-mid',
    label: '坐位(中層)',
    isStanding: false,
    distanceLabel: '中距離(睇全景)',
    sightlineSummary: '睇齊成個舞台設計、投影同燈海效果，性價比一般較平均。',
    blockRisk: '低(少被前排遮擋，但要留意大熒幕角度)',
    gearTip: '建議帶軽便望遠鏡睇清歌手表情同服裝細節。'.replace('軽', '輕'),
  },
  {
    id: 'seated-high',
    label: '坐位(山頂/高層)',
    isStanding: false,
    distanceLabel: '遠距離(高空全景)',
    sightlineSummary: '主要靠大熒幕同全場氣氛，睇到成個場館最壯觀全景。',
    blockRisk: '低至中(部分場館頂層坡度陡或欄杆入鏡)',
    gearTip: '強烈建議帶望遠鏡同薄外套；畏高人士行樓梯要小心。',
  },
];

export const DEFAULT_CHECKLIST: readonly ChecklistItem[] = [
  { id: 'ticket', group: 'entry', label: '門票/電子飛二維碼(已截圖備份)', note: '防止入場時網絡擠塞載入唔到' },
  { id: 'id-card', group: 'entry', label: '身份證明文件', note: '如實名制入場或換領福利時備查' },
  { id: 'octopus', group: 'entry', label: '八達通/電子支付同少量現金', note: '方便搭車同現場買周邊/飲品' },
  { id: 'powerbank', group: 'entry', label: '外置充電器同充電線', note: '影相錄影同散場睇地圖好易冇電' },
  { id: 'lightstick', group: 'support', label: '應援燈牌/手燈(同後備電池)', note: '尺寸同電池限制以主辦單位公布為準' },
  { id: 'shoes', group: 'support', label: '輕便好行鞋(尤其企位)', note: '排隊入場同企足全場唔易腳痛' },
  { id: 'jacket', group: 'support', label: '薄外套/雨具', note: '室內冷氣或散場戶外等車備用' },
  { id: 'binoculars', group: 'support', label: '輕便望遠鏡(可選)', note: '坐中層或山頂區特別有用' },
  { id: 'luggage-plan', group: 'luggage', label: '寄存行李安排(大件袋/行李喼)', note: '出發前查清場地准入袋尺寸及寄存位置' },
  { id: 'meetpoint', group: 'luggage', label: '散場集合點同尾班車時間確認', note: '手機訊號塞車時有個明確約定位置' },
  { id: 'supper-plan', group: 'luggage', label: '散場宵夜備案(區內/沿線)', note: '避免散場先臨急搵食撲空' },
];

export interface ConcertSummary {
  venue: VenueMeta;
  zone: SeatZoneMeta;
  heroTitle: string;
  heroSub: string;
  shareText: string;
}

export function getVenue(id: VenueId): VenueMeta {
  return VENUES.find((v) => v.id === id) ?? VENUES[0];
}

export function getSeatZone(id: SeatZoneId): SeatZoneMeta {
  return SEAT_ZONES.find((z) => z.id === id) ?? SEAT_ZONES[2];
}

export function buildConcertSummary(
  venueId: VenueId,
  zoneId: SeatZoneId,
  checkedCount: number,
  totalCount: number
): ConcertSummary {
  const venue = getVenue(venueId);
  const zone = getSeatZone(zoneId);
  const heroTitle = `${venue.shortLabel}・${zone.label}`;
  const heroSub = `${zone.distanceLabel}｜清單已剔 ${checkedCount}/${totalCount} 項`;
  const shareText = buildResultShareText({
    icon: '🎤',
    title: '演唱會入場清單同座位點揀',
    resultText: `${venue.name}｜${zone.label}(${zone.distanceLabel})\n遮擋風險：${zone.blockRisk}\n裝備提醒：${zone.gearTip}\n(資料只供參考，以主辦單位最新公布為準)`,
    slug: 'concert-checklist',
    url: '/tools/concert-checklist/',
  });

  return { venue, zone, heroTitle, heroSub, shareText };
}

export function formatLastTrainNote(timeStr: string): string {
  const clean = timeStr.trim();
  if (!clean) return '未填尾班車時間。請按當晚港鐵/巴士官方公布自行輸入作提醒。';
  if (!/^\d{2}:\d{2}$/.test(clean)) return '請輸入有效時間(例如 23:45)。';
  return `你已記錄尾班車時間：${clean}。建議最少提前20–30分鐘由場館起行避開人潮管制(僅供自我提醒，非官方班次)。`;
}
