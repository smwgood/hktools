export type TemplateCategory = 'decline' | 'chase' | 'nudge';
export type TemplateTone = 'polite' | 'firm' | 'final';

export type ScenarioId =
  | 'decline-gathering'
  | 'decline-money'
  | 'decline-free-work'
  | 'chase-aa'
  | 'chase-invoice'
  | 'chase-rent'
  | 'nudge-colleague'
  | 'nudge-client'
  | 'nudge-vendor';

export interface TemplateContext {
  recipient: string;
  item: string;
  amountFormatted: string;
  deadline: string;
  reason: string;
  sender: string;
}

export interface ToneMeta {
  id: TemplateTone;
  label: string;
  desc: string;
}

export interface ScenarioMeta {
  id: ScenarioId;
  category: TemplateCategory;
  label: string;
  style: 'spoken' | 'written';
  showAmount: boolean;
  showReason: boolean;
  itemPlaceholder: string;
  deadlinePlaceholder: string;
  reasonPlaceholder?: string;
}

export const CATEGORY_LABELS: Record<TemplateCategory, string> = {
  decline: '婉拒',
  chase: '追數',
  nudge: '催稿',
};

export const TONES: ToneMeta[] = [
  { id: 'polite', label: '客氣版', desc: '留有餘地，適合第一次開口' },
  { id: 'firm', label: '堅定版', desc: '講明要求同期限，唔含糊' },
  { id: 'final', label: '最後通牒版', desc: '講明最後期限同下一步跟進' },
];

export const SCENARIOS: ScenarioMeta[] = [
  {
    id: 'decline-gathering',
    category: 'decline',
    label: '婉拒聚會/飯局',
    style: 'spoken',
    showAmount: false,
    showReason: true,
    itemPlaceholder: '例：今個星期五晚飯局',
    deadlinePlaceholder: '例：今個星期五',
    reasonPlaceholder: '例：嗰晚要陪屋企人食飯',
  },
  {
    id: 'decline-money',
    category: 'decline',
    label: '婉拒借錢',
    style: 'spoken',
    showAmount: false,
    showReason: true,
    itemPlaceholder: '例：週轉資金',
    deadlinePlaceholder: '例：今個星期',
    reasonPlaceholder: '例：自己最近開支都好緊',
  },
  {
    id: 'decline-free-work',
    category: 'decline',
    label: '婉拒免費幫忙',
    style: 'written',
    showAmount: false,
    showReason: true,
    itemPlaceholder: '例：設計海報/剪片/寫文',
    deadlinePlaceholder: '例：下星期',
    reasonPlaceholder: '例：近期手頭工作排得較滿',
  },
  {
    id: 'chase-aa',
    category: 'chase',
    label: '朋友AA未找數',
    style: 'spoken',
    showAmount: true,
    showReason: false,
    itemPlaceholder: '例：上星期六打邊爐',
    deadlinePlaceholder: '例：今個星期五',
  },
  {
    id: 'chase-invoice',
    category: 'chase',
    label: '發票逾期未付',
    style: 'written',
    showAmount: true,
    showReason: false,
    itemPlaceholder: '例：Invoice #1234',
    deadlinePlaceholder: '例：12月31日',
  },
  {
    id: 'chase-rent',
    category: 'chase',
    label: '租客遲交租',
    style: 'written',
    showAmount: true,
    showReason: false,
    itemPlaceholder: '例：今個月租金',
    deadlinePlaceholder: '例：今個星期五',
  },
  {
    id: 'nudge-colleague',
    category: 'nudge',
    label: '催同事交文件/資料',
    style: 'written',
    showAmount: false,
    showReason: false,
    itemPlaceholder: '例：季度報表資料',
    deadlinePlaceholder: '例：星期三下午3點前',
  },
  {
    id: 'nudge-client',
    category: 'nudge',
    label: '催客人確認稿件/報價',
    style: 'written',
    showAmount: false,
    showReason: false,
    itemPlaceholder: '例：設計初稿/報價單',
    deadlinePlaceholder: '例：今個星期五前',
  },
  {
    id: 'nudge-vendor',
    category: 'nudge',
    label: '催供應商交貨/進度',
    style: 'written',
    showAmount: false,
    showReason: false,
    itemPlaceholder: '例：訂貨批次#A12',
    deadlinePlaceholder: '例：今個星期內',
  },
];

type VariantFn = (c: TemplateContext) => string;

const openSpoken = (r: string) => (r ? `${r}，` : '');
const openWritten = (r: string) => (r ? `${r}，你好。\n` : '你好。\n');
const signOff = (s: string) => (s ? `\n${s}` : '');
const has = (v: string) => v.length > 0;

export const TEMPLATE_BANK: Record<ScenarioId, Record<TemplateTone, [VariantFn, VariantFn]>> = {
  // 1. 婉拒聚會/飯局 (廣東話口語)
  'decline-gathering': {
    polite: [
      (c) =>
        `${openSpoken(c.recipient)}多謝你約我${has(c.item) ? `去${c.item}` : ''}。${has(c.reason) ? `不過我${c.reason}，` : '不過我'}今次真係唔太方便，唔好意思呀。下次夾到時間再約過。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}唔好意思呀，${has(c.item) ? c.item : '今次聚會'}我未必趕得切出席。${has(c.reason) ? `因為${c.reason}，` : ''}今次你哋玩開心啲先，遲啲我再請你食飯補數。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openSpoken(c.recipient)}${has(c.item) ? c.item : '呢次飯局'}我唔會出席啦。${has(c.reason) ? `因為${c.reason}，` : ''}費事臨急甩底影響你哋訂位，今次唔使預我。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}同你講聲先，${has(c.item) ? c.item : '今次聚會'}我決定唔去喇。${has(c.reason) ? `主要是${c.reason}，` : ''}你哋照原定人數安排就得，唔使等我。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openSpoken(c.recipient)}我之前已經講過，${has(c.item) ? c.item : '呢次聚會'}我確實唔方便出席。${has(c.reason) ? `情況都係${c.reason}，` : ''}麻煩幫我喺名單除名，${has(c.deadline) ? `${c.deadline}之前` : ''}唔好再預我位啦，多謝配合。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}為免大家再反覆確認，我好明確講多次，${has(c.item) ? c.item : '今次活動'}我唔會參加。${has(c.reason) ? `原因係${c.reason}。` : ''}請直接剔走我個名，唔使再留位畀我喇。${signOff(c.sender)}`,
    ],
  },

  // 2. 婉拒借錢 (廣東話口語)
  'decline-money': {
    polite: [
      (c) =>
        `${openSpoken(c.recipient)}明白你最近可能真係幾吃力，${has(c.item) ? `關於${c.item}呢件事` : '但講到借錢'}，我真係幫唔到你手，唔好意思呀。${has(c.reason) ? `因為${c.reason}，` : '我自己啲錢都要留返日常開支，'}希望你快啲諗到其他辦法解決。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}唔好意思呀，我一向好少同朋友有金錢來往，${has(c.reason) ? `加上${c.reason}，` : ''}所以${has(c.item) ? c.item : '呢筆錢'}真係借唔到畀你。你試下問下屋企人或者搵正規機構幫手會穩陣啲。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openSpoken(c.recipient)}直接同你講啦，${has(c.item) ? c.item : '借錢呢件事'}我幫唔到你。${has(c.reason) ? `因為${c.reason}，` : ''}我嘅原則係唔會私下借錢畀朋友，希望你體諒，唔好再為呢件事問我啦。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}多謝你坦白開口，但我決定唔會借${has(c.item) ? c.item : '呢筆款項'}。${has(c.reason) ? `我${c.reason}，` : '我有自己嘅財務安排，'}呢次真係冇辦法配合，請你另行籌措。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openSpoken(c.recipient)}我之前已經講得好清楚，我唔會借錢，亦唔會改變呢個決定。${has(c.reason) ? `加上${c.reason}，` : ''}麻煩${has(c.deadline) ? `喺${c.deadline}之後` : ''}唔好再就${has(c.item) ? c.item : '借錢呢件事'}聯絡我，費事大家搞到連朋友都冇得做。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}呢句我講最後一次：我無辦法提供任何借款，亦唔會考慮做擔保。${has(c.item) ? `有關${c.item}，請你自行搵其他途徑解決，` : ''}之後如果繼續追問，我未必會再逐一覆你。${signOff(c.sender)}`,
    ],
  },

  // 3. 婉拒免費幫忙 (港式書面語)
  'decline-free-work': {
    polite: [
      (c) =>
        `${openWritten(c.recipient)}多謝你諗起我，${has(c.item) ? `有關${c.item}` : '不過你提到嘅項目'}，${has(c.reason) ? `由於${c.reason}，` : '由於我近期時間較緊，'}暫時無法免費抽空協助。如果你有預算考慮正式報價，或者需要我介紹其他合適人選，隨時話我知。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}唔好意思，${has(c.item) ? `${c.item}` : '今次嘅免費協助請求'}我暫時接唔到。${has(c.reason) ? `主要原因係${c.reason}，` : '目前需要優先處理已排期嘅收費工作，'}如日後項目有正式預算安排，可以再傾合作細節。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openWritten(c.recipient)}感謝邀請，但${has(c.item) ? c.item : '是次項目'}屬於我嘅專業工作範圍，我無法提供無償服務。${has(c.reason) ? `另外${c.reason}。` : ''}如確認需要我跟進，我可以按標準收費提供報價；否則請另覓人選。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}直接回覆你，我唔接受${has(c.item) ? `${c.item}嘅` : ''}免費合作安排。${has(c.reason) ? `而且${c.reason}，` : ''}所有相關工作均需按時數或項目報價收費，如有預算歡迎再聯絡我確定細節。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openWritten(c.recipient)}就${has(c.item) ? c.item : '先前提到嘅免費幫忙'}再作最後確認，我方不會承接任何無償製作或顧問工作。${has(c.deadline) ? `如你於${c.deadline}前` : '如你'}仍希望由我負責，請先確認付費報價及付款安排；否則此項目我會視為結束，不再跟進。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}為免浪費雙方時間，我正式說明${has(c.item) ? c.item : '相關工作'}必須收費處理，我無法再繼續免費提供意見或修改。${has(c.deadline) ? `請於${c.deadline}前確認是否轉為正式委聘，` : ''}逾時我會直接關閉是次查詢，不會再預留檔期。${signOff(c.sender)}`,
    ],
  },

  // 4. 朋友AA未找數 (廣東話口語)
  'chase-aa': {
    polite: [
      (c) =>
        `${openSpoken(c.recipient)}唔知你係咪太忙唔記得咗，${has(c.item) ? `${c.item}嗰條數` : '上次夾錢條數'}${has(c.amountFormatted) ? `係${c.amountFormatted}` : ''}。${has(c.deadline) ? `得閒的話${c.deadline}或之前` : '得閒嘅時候'}過返數畀我就得，PayMe或FPS都OK，唔該晒。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}提你一聲呀，${has(c.item) ? c.item : '上次食飯AA'}我計返你嗰份係${has(c.amountFormatted) ? c.amountFormatted : '先前講嗰個數'}。${has(c.deadline) ? `方便的話${c.deadline}前` : '你睇下幾時方便'}轉返畀我啦，轉完話我知聲就得。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openSpoken(c.recipient)}麻煩盡快找返${has(c.item) ? `${c.item}嘅` : '上次夾錢'}尾數${has(c.amountFormatted) ? `${c.amountFormatted}` : ''}。${has(c.deadline) ? `請喺${c.deadline}前` : '請盡快'}用FPS或PayMe過數畀我，我自己都要同其他人核數，唔該你配合。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}${has(c.item) ? `${c.item}條數` : '上次AA條數'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}我仲未收到，${has(c.deadline) ? `麻煩你最遲${c.deadline}` : '麻煩今日或呢兩日'}轉返畀我。過咗數截圖通知我一聲，方便對帳。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openSpoken(c.recipient)}我之前已經提過${has(c.item) ? `${c.item}條數` : '呢條數'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}，到而家仍然未收到。麻煩你最後${has(c.deadline) ? `喺${c.deadline}前` : '呢兩日內'}完成轉帳並通知我；如仍未收到款項，我會再跟進處理。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}再最後確認一次，${has(c.item) ? c.item : '上次夾錢'}欠款${has(c.amountFormatted) ? `為${c.amountFormatted}` : '尚未收到'}。${has(c.deadline) ? `請務必於${c.deadline}前` : '請盡快'}過數清楚，如逾期仍未收到款項，我會再作跟進處理，亦唔會再幫你墊支任何費用。${signOff(c.sender)}`,
    ],
  },

  // 5. 客人/公司發票逾期未付 (港式書面語)
  'chase-invoice': {
    polite: [
      (c) =>
        `${openWritten(c.recipient)}想禮貌地跟進${has(c.item) ? c.item : '早前發出之發票'}${has(c.amountFormatted) ? `(金額：${c.amountFormatted})` : ''}嘅付款進度。${has(c.deadline) ? `如安排上方便，請於${c.deadline}前協助處理，` : '麻煩協助確認預期付款日期，'}如已安排過數，請忽略此訊息並通知我們對帳，謝謝。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}翻查帳目時留意到${has(c.item) ? c.item : '相關款項'}${has(c.amountFormatted) ? `${c.amountFormatted}` : ''}暫時仍未入帳。${has(c.deadline) ? `麻煩核實並於${c.deadline}前` : '煩請向貴司會計部核實並回覆'}安排找數；若已轉帳，煩請傳送入數紙以便更新紀錄。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openWritten(c.recipient)}${has(c.item) ? c.item : '貴司欠款發票'}${has(c.amountFormatted) ? `(應付${c.amountFormatted})` : ''}已過原定付款期，目前尚未收到款項。${has(c.deadline) ? `請於${c.deadline}前` : '請盡快'}完成轉帳並回傳入數證明，以便我們完成核數及維持後續服務安排。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}我們仍未收到${has(c.item) ? c.item : '逾期發票'}嘅尾數${has(c.amountFormatted) ? `${c.amountFormatted}` : ''}。請貴司優先處理是項付款，並於${has(c.deadline) ? `${c.deadline}前` : '兩個工作天內'}提供入數紀錄，避免影響項目交接進度。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openWritten(c.recipient)}這是就${has(c.item) ? c.item : '逾期發票'}${has(c.amountFormatted) ? `(金額：${c.amountFormatted})` : ''}的最後提醒。我們至今仍未收到相關款項，請務必於${has(c.deadline) ? `${c.deadline}前` : '指定期限內'}清繳並回傳付款證明。如仍未收到款項，我們會暫停相關後續跟進，並再作進一步處理。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}雖然先前已多次跟進，${has(c.item) ? c.item : '有關款項'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}仍未入帳。${has(c.deadline) ? `請於${c.deadline}結束前` : '請立即'}安排結清尾數。如屆時仍未收到款項，我方將暫停提供新服務，並就欠款事宜再跟進處理。${signOff(c.sender)}`,
    ],
  },

  // 6. 租客遲交租 (港式書面語)
  'chase-rent': {
    polite: [
      (c) =>
        `${openWritten(c.recipient)}提提你，${has(c.item) ? c.item : '今個月租金'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}暫時仍未見到入帳，可能你忙得濟未得閒轉。${has(c.deadline) ? `麻煩${c.deadline}前` : '方便時'}安排過數並send返入數紙畀我對紀錄，唔該。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}檢查戶口時未見到${has(c.item) ? c.item : '本期租金'}${has(c.amountFormatted) ? `${c.amountFormatted}` : ''}嘅紀錄。如果你已經轉咗數，麻煩話我知聲或傳回單據；如未安排，請於${has(c.deadline) ? `${c.deadline}前` : '這兩日'}協助處理，謝謝。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openWritten(c.recipient)}${has(c.item) ? c.item : '本期租金'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}已過原定交租日，我方戶口仍未收到款項。請於${has(c.deadline) ? `${c.deadline}前` : '今明兩日內'}完成轉帳並傳送入數證明，如遇實際困難請主動聯絡說明確實交款日期。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}就${has(c.item) ? c.item : '欠交租金'}${has(c.amountFormatted) ? `${c.amountFormatted}` : ''}一事，請貴租客立即核實並按時清繳。請最遲於${has(c.deadline) ? `${c.deadline}` : '兩個工作天內'}完成過數並提供轉帳紀錄，以便更新租金帳目。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openWritten(c.recipient)}此前已提醒${has(c.item) ? c.item : '本期租金'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}逾期，至今仍未收到任何付款。請務必於${has(c.deadline) ? `${c.deadline}前` : '指定限期前'}悉數繳清並提供證明。如仍未收到款項，我會按租約相關程序再跟進處理。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}這是關於${has(c.item) ? c.item : '逾期租金'}${has(c.amountFormatted) ? `${c.amountFormatted}` : ''}的最後書面提醒。請最遲於${has(c.deadline) ? `${c.deadline}前` : '限期屆滿前'}完成入數並回傳單據。若仍未收到款項，本人將再作進一步跟進處理。${signOff(c.sender)}`,
    ],
  },

  // 7. 催同事交文件/資料 (港式書面語)
  'nudge-colleague': {
    polite: [
      (c) =>
        `${openWritten(c.recipient)}想跟進一下${has(c.item) ? c.item : '先前需要嘅文件/資料'}準備得點。${has(c.deadline) ? `如果趕得及，麻煩${c.deadline}畀我整合，` : '方便的話請話我知大約幾時交得，'}有咩需要我幫手都可以出聲。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}唔知你手頭上嘅${has(c.item) ? c.item : '相關資料'}幾時可以畀到我呢？${has(c.deadline) ? `我這邊預計要${c.deadline}開始做下一步，` : '我準備緊下一步整合，'}到時你一搞掂send過嚟就得，唔該。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openWritten(c.recipient)}我仍等緊你交回${has(c.item) ? c.item : '相關文件/資料'}。${has(c.deadline) ? `請務必於${c.deadline}交畀我，` : '請今日內提供預計交稿時間，'}如果再遲交會影響成個項目同其他同事嘅排期，唔該優先處理。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}麻煩優先完成${has(c.item) ? c.item : '你負責嘅部分'}，目前下游工作全部等緊呢份資料開工。${has(c.deadline) ? `請於${c.deadline}準時發畀我，` : '請盡快交齊，'}若有阻礙請即時話我知，唔好等到最後一刻。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openWritten(c.recipient)}${has(c.item) ? c.item : '相關文件/資料'}已過原定時間仍未收到，已影響整體交付進度。請最遲於${has(c.deadline) ? c.deadline : '今日下班前'}交回；如仍無法如期提供，我需要先向上司/團隊匯報情況並調整分工安排。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}這是最後提醒：我必須於${has(c.deadline) ? c.deadline : '指定截止時間前'}收到${has(c.item) ? c.item : '你負責嘅文件'}。如屆時仍未收到，為免拖累整體死線，我會按現有進度先行提交並註明欠交項目，再跟進處理。${signOff(c.sender)}`,
    ],
  },

  // 8. 催客人確認稿件/設計/報價 (港式書面語)
  'nudge-client': {
    polite: [
      (c) =>
        `${openWritten(c.recipient)}早前發給你的${has(c.item) ? c.item : '稿件/報價'}，唔知你有冇時間睇過呢？${has(c.deadline) ? `如方便的話，麻煩${c.deadline}回覆確認或提出修改意見，` : '有咩需要調整隨時話我知，'}方便我們安排下一步製作。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}想輕輕跟進${has(c.item) ? c.item : '早前提供嘅初稿'}是否符合預期。我們正預留製作檔期，${has(c.deadline) ? `麻煩於${c.deadline}或之前確認，` : '方便時請回覆確認，'}確認後便可隨即開工，謝謝。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openWritten(c.recipient)}我們正等待貴司確認${has(c.item) ? c.item : '相關稿件/報價'}，確認後才能進行下一步。${has(c.deadline) ? `請於${c.deadline}回覆，` : '請盡快確認，'}如回覆時間延後，原定交貨或上線日期亦需要順延。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}為免影響原定排期，請於${has(c.deadline) ? c.deadline : '兩個工作天內'}明確確認${has(c.item) ? c.item : '稿件內容及報價'}，或一次過列出所有修改意見。逾期確認將會令製作週期相應延遲。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openWritten(c.recipient)}關於${has(c.item) ? c.item : '待確認稿件/報價'}，我們至今仍未收到確認回覆，現有製作檔期將難以繼續保留。請務必於${has(c.deadline) ? c.deadline : '今日結束前'}確認。如屆時仍未有回覆，項目將自動暫緩並需重新排期處理。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}這是就${has(c.item) ? c.item : '稿件/報價確認'}的最後跟進。請最遲於${has(c.deadline) ? c.deadline : '指定限期前'}回覆是否確認進行；如逾期仍未收到確認，我們將無法保證原定交付日期，並會暫時關閉是次預留檔期，待你方便時再重新跟進。${signOff(c.sender)}`,
    ],
  },

  // 9. 催供應商交貨/回覆進度 (港式書面語)
  'nudge-vendor': {
    polite: [
      (c) =>
        `${openWritten(c.recipient)}想跟進一下${has(c.item) ? c.item : '是次訂單'}嘅最新進度，唔知目前預計幾時可以交貨呢？${has(c.deadline) ? `如方便的話，麻煩${c.deadline}回覆最新時間表，` : '方便時請回覆預計到貨日，'}謝謝配合。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}唔知${has(c.item) ? c.item : '先前訂購嘅貨品'}安排得點呢？我們這邊正協調內部安排，${has(c.deadline) ? `希望${c.deadline}可以收到你嘅進度更新，` : '方便時煩請更新一下最新狀態，'}唔該。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openWritten(c.recipient)}我方仍未收到${has(c.item) ? c.item : '相關貨品'}嘅確實交貨期及進度回覆。${has(c.deadline) ? `請務必於${c.deadline}明確回覆出貨安排，` : '請盡快回覆確實出貨日期，'}延誤交貨將會影響我們對客人嘅交付承諾。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}請優先跟進${has(c.item) ? c.item : '逾期訂單'}，並於${has(c.deadline) ? c.deadline : '今日內'}提供物流單號或確實送貨時間。如出現缺貨或延遲，必須即時通知以便我方作應變安排。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openWritten(c.recipient)}${has(c.item) ? c.item : '相關訂單'}已多次跟進，至今仍未收到貨品或明確交期，已影響我們整體營運。請最遲於${has(c.deadline) ? c.deadline : '指定期限前'}作出明確交代並安排交貨。如屆時仍無進度，我們會再作跟進處理，並考慮調整後續採購安排。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}這是就${has(c.item) ? c.item : '訂單延誤'}發出的最後通知。請務必於${has(c.deadline) ? c.deadline : '限期前'}確認確實送達日期或退款方案。如仍未有回覆或如期交貨，我方將再作進一步跟進處理，並暫停相關新訂單安排。${signOff(c.sender)}`,
    ],
  },
};
