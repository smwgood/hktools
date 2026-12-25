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
  hint?: string;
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
  {
    id: 'final',
    label: '最後通牒版',
    desc: '界線明確，唔留含糊空間',
    hint: '適合已經講過一次、對方仍然未處理時使用。',
  },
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
    reasonPlaceholder: '例：嗰晚有事走唔開',
  },
  {
    id: 'decline-money',
    category: 'decline',
    label: '婉拒借錢',
    style: 'spoken',
    showAmount: false,
    showReason: true,
    itemPlaceholder: '例：週轉嗰筆錢',
    deadlinePlaceholder: '例：今個星期',
    reasonPlaceholder: '例：自己最近手頭都緊',
  },
  {
    id: 'decline-free-work',
    category: 'decline',
    label: '婉拒免費幫忙',
    style: 'written',
    showAmount: false,
    showReason: true,
    itemPlaceholder: '例：設計海報',
    deadlinePlaceholder: '例：下星期',
    reasonPlaceholder: '例：近期時間比較緊',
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
    itemPlaceholder: '例：季度報表',
    deadlinePlaceholder: '例：星期三下午3點前',
  },
  {
    id: 'nudge-client',
    category: 'nudge',
    label: '催客人確認稿件/報價',
    style: 'written',
    showAmount: false,
    showReason: false,
    itemPlaceholder: '例：設計初稿',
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
    deadlinePlaceholder: '例：下星期一前',
  },
];

type VariantFn = (c: TemplateContext) => string;

const openSpoken = (r: string) => (r ? `${r}，` : '');
const openWritten = (r: string) => (r ? `${r}，你好。\n` : '你好。\n');
const signOff = (s: string) => (s ? `\n${s}` : '');
const has = (v: string) => v.length > 0;

export const TEMPLATE_BANK: Record<ScenarioId, Record<TemplateTone, [VariantFn, VariantFn]>> = {
  // 1. 婉拒聚會 (自然廣東話)
  'decline-gathering': {
    polite: [
      (c) =>
        `${openSpoken(c.recipient)}多謝你約我${has(c.item) ? `去${c.item}` : ''}。${has(c.reason) ? `不過${c.reason}，` : ''}今次真係唔太方便，唔好意思呀。下次有機會再夾時間。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}唔好意思呀，${has(c.item) ? c.item : '今次聚會'}我夾唔到時間。${has(c.reason) ? `因為${c.reason}，` : ''}你哋玩得開心啲，下次再約。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openSpoken(c.recipient)}同你講聲，${has(c.item) ? c.item : '今次聚會'}我唔參加喇。${has(c.reason) ? `因為${c.reason}。` : ''}你哋唔使預我位，直接照常安排就得。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}${has(c.item) ? c.item : '呢次飯局'}我決定唔去，早啲講聲免得你難安排。${has(c.reason) ? `原因係${c.reason}。` : ''}唔使留位畀我喇。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openSpoken(c.recipient)}講清楚啲，${has(c.item) ? c.item : '今次聚會'}我確實唔會出席。${has(c.reason) ? `因為${c.reason}。` : ''}${has(c.deadline) ? `${c.deadline}之前` : ''}幫我剔走個名，唔使再留位。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}確定覆你一次，${has(c.item) ? c.item : '呢次活動'}我唔會去。${has(c.reason) ? `係因為${c.reason}。` : ''}唔需要再就呢次聚會預我喇。${signOff(c.sender)}`,
    ],
  },

  // 2. 婉拒借錢 (自然廣東話，無虛構前文、無關係威嚇)
  'decline-money': {
    polite: [
      (c) =>
        `${openSpoken(c.recipient)}多謝你信得過我，${has(c.item) ? `不過${c.item}` : '不過講到借錢'}我真係幫唔到。${has(c.reason) ? `因為${c.reason}，` : ''}唔好意思呀，希望你搵到其他合適嘅方法。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}唔好意思呀，我唔慣同朋友有金錢借貸。${has(c.reason) ? `加上${c.reason}，` : ''}${has(c.item) ? c.item : '今次嘅借款'}我真係借唔到畀你，希望你明白。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openSpoken(c.recipient)}坦白同你講，${has(c.item) ? c.item : '借錢'}我係幫唔到嘅。${has(c.reason) ? `因為${c.reason}。` : ''}我唔會私下借錢畀人，唔好再就呢件事問我喇。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}我考慮過，${has(c.item) ? c.item : '呢筆錢'}我唔會借出。${has(c.reason) ? `主要係${c.reason}。` : ''}麻煩你另行諗辦法啦。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openSpoken(c.recipient)}呢件事我態度好明確：我唔會借錢，亦唔會改變決定。${has(c.reason) ? `因為${c.reason}。` : ''}${has(c.item) ? `關於${c.item}，` : ''}唔使再問我喇，多謝體諒。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}我只能講明，無論點我都無辦法借${has(c.item) ? c.item : '呢筆款項'}，亦唔會做擔保。${has(c.deadline) ? `${c.deadline}之後` : ''}唔好再就借錢搵我，謝謝。${signOff(c.sender)}`,
    ],
  },

  // 3. 婉拒免費幫忙 (港式書面語)
  'decline-free-work': {
    polite: [
      (c) =>
        `${openWritten(c.recipient)}多謝你諗起我。${has(c.item) ? `關於${c.item}，` : ''}${has(c.reason) ? `因為${c.reason}，` : ''}暫時未能免費抽空協助。如果日後有預算安排收費合作，歡迎再傾。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}唔好意思，${has(c.item) ? c.item : '呢件事'}我暫時幫唔到免費處理。${has(c.reason) ? `因為${c.reason}，` : ''}如果方便考慮按項目收費，我可以報價畀你參考。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openWritten(c.recipient)}${has(c.item) ? c.item : '呢項工作'}屬於我嘅收費範圍，無法免費提供服務。${has(c.reason) ? `另外${c.reason}。` : ''}如果有預算，我可以按實際工作量報價。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}直接回覆你，我唔接${has(c.item) ? `${c.item}嘅` : ''}免費幫忙。${has(c.reason) ? `原因係${c.reason}。` : ''}需要我處理的話，請先確認付費安排。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openWritten(c.recipient)}講清楚啲，${has(c.item) ? c.item : '相關工作'}我唔會免費承接，亦唔會繼續無償提供修改或意見。${has(c.deadline) ? `如你於${c.deadline}前` : '如果你'}想正式委託，可以先傾好報價；否則呢件事我就先放下。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}為免雙方再花時間，我明確說明${has(c.item) ? c.item : '今次嘅需求'}必須收費處理。${has(c.deadline) ? `${c.deadline}前` : ''}如果未有預算安排，請另找合適人選。${signOff(c.sender)}`,
    ],
  },

  // 4. 朋友AA未找數 (自然廣東話；只有polite講法1提及付款方式，不用尾數/核數/呢兩日內)
  'chase-aa': {
    polite: [
      (c) =>
        `${openSpoken(c.recipient)}唔知你係咪忙唔記得咗，${has(c.item) ? c.item : '上次食飯'}你嗰份${has(c.amountFormatted) ? `係${c.amountFormatted}` : ''}。${has(c.deadline) ? `方便的話${c.deadline}或之前` : '你得閒嘅時候'}用PayMe或FPS轉返畀我就得，唔該晒。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}提你一聲，${has(c.item) ? c.item : '上次夾錢'}未找嗰筆數${has(c.amountFormatted) ? `係${c.amountFormatted}` : ''}。${has(c.deadline) ? `麻煩${c.deadline}前` : '方便時'}轉返畀我啦，轉完話聲我知。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openSpoken(c.recipient)}${has(c.item) ? c.item : '上次夾錢'}你嗰份${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}我仲未收到。${has(c.deadline) ? `麻煩你${c.deadline}或之前` : '麻煩盡快'}轉返畀我，轉完講聲方便對數。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}想跟進返${has(c.item) ? c.item : '上次食飯'}未找嗰筆數${has(c.amountFormatted) ? `，金額係${c.amountFormatted}` : ''}。${has(c.deadline) ? `最遲${c.deadline}` : '方便的話盡快'}過返數畀我，唔該你。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openSpoken(c.recipient)}${has(c.item) ? c.item : '上次夾錢'}未找嗰筆數${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}到而家仲未收到。${has(c.deadline) ? `請喺${c.deadline}前` : '請盡快'}轉返畀我，唔好再拖住條數喇。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}同你講明，${has(c.item) ? c.item : '之前夾錢'}你嗰份${has(c.amountFormatted) ? `${c.amountFormatted}` : ''}需要清數。${has(c.deadline) ? `最遲${c.deadline}` : '有消息請'}覆我實際幾時轉到，謝謝。${signOff(c.sender)}`,
    ],
  },

  // 5. 客人/公司發票逾期未付 (自然港式書面語，無公文腔/無編造後果)
  'chase-invoice': {
    polite: [
      (c) =>
        `${openWritten(c.recipient)}想跟進一下${has(c.item) ? c.item : '相關發票'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}嘅付款情況。${has(c.deadline) ? `方便的話，麻煩${c.deadline}前` : '方便時麻煩'}話我知預計幾時入帳，謝謝。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}對數時留意到${has(c.item) ? c.item : '早前發出嘅發票'}${has(c.amountFormatted) ? `${c.amountFormatted}` : ''}仲未見到入帳。如果已經轉數，唔好意思阻你，覆我一聲就得；如未安排，${has(c.deadline) ? `麻煩${c.deadline}前` : '方便時麻煩'}協助確認付款日期。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openWritten(c.recipient)}${has(c.item) ? c.item : '該筆發票'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}已經過咗原定付款期，戶口暫時未見到入帳。${has(c.deadline) ? `請於${c.deadline}或之前` : '請盡快'}安排找數，並回覆入數紀錄以便核對。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}仍未收到${has(c.item) ? c.item : '逾期發票'}款項${has(c.amountFormatted) ? `${c.amountFormatted}` : ''}。麻煩優先跟進，${has(c.deadline) ? `於${c.deadline}前` : ''}話我知確實轉帳安排。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openWritten(c.recipient)}${has(c.item) ? c.item : '相關發票'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}至今仍未入帳，我需要你畀一個明確嘅付款日期。${has(c.deadline) ? `麻煩於${c.deadline}前` : '請盡快'}完成付款並傳回證明，唔好再繼續拖延。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}就${has(c.item) ? c.item : '未付發票'}${has(c.amountFormatted) ? `${c.amountFormatted}` : ''}最後確認一次，戶口仍然未收到款項。${has(c.deadline) ? `請最遲於${c.deadline}` : '請直接回覆'}交代何時找數清楚，方便我記錄同跟進。${signOff(c.sender)}`,
    ],
  },

  // 6. 租客遲交租 (自然港式書面語，無本人/貴租客/公文威脅)
  'chase-rent': {
    polite: [
      (c) =>
        `${openWritten(c.recipient)}提你一聲，${has(c.item) ? c.item : '今期租金'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}戶口仲未見到入帳。${has(c.deadline) ? `方便的話，麻煩${c.deadline}前` : '方便時'}轉返畀我，過咗數話我知就得。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}查數時暫時未見到${has(c.item) ? c.item : '本期租金'}${has(c.amountFormatted) ? `${c.amountFormatted}` : ''}。如果你已經交咗，麻煩傳返紀錄畀我對數；未交的話，${has(c.deadline) ? `麻煩${c.deadline}前` : '有消息話我知幾時'}安排。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openWritten(c.recipient)}${has(c.item) ? c.item : '今期租金'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}已經過咗交租日，暫時仍未收到。${has(c.deadline) ? `請於${c.deadline}或之前` : '請盡快'}轉數並發返入數紀錄畀我確認。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}想跟進返${has(c.item) ? c.item : '逾期租金'}${has(c.amountFormatted) ? `${c.amountFormatted}` : ''}。如果資金安排有問題，請主動講明確實幾時交到；否則${has(c.deadline) ? `麻煩${c.deadline}前` : '請盡快'}過數清楚。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openWritten(c.recipient)}${has(c.item) ? c.item : '本期租金'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}仍然未收到，我需要確實回覆。${has(c.deadline) ? `請於${c.deadline}前` : '請盡快'}繳清並傳回轉帳紀錄，清楚交代情況。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}就${has(c.item) ? c.item : '未交租金'}${has(c.amountFormatted) ? `${c.amountFormatted}` : ''}最後確認，至今仲未入帳。${has(c.deadline) ? `最遲${c.deadline}` : ''}請直接覆我幾時交到款項，我好安排下一步。${signOff(c.sender)}`,
    ],
  },

  // 7. 催同事交文件 (自然港式書面語，無斜線/無編造後果)
  'nudge-colleague': {
    polite: [
      (c) =>
        `${openWritten(c.recipient)}想問下${has(c.item) ? c.item : '之前講嗰份資料'}整理得點？${has(c.deadline) ? `方便的話，麻煩${c.deadline}傳畀我，` : '方便時話我知大約幾時交得，'}唔該晒。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}唔知${has(c.item) ? c.item : '你手頭嗰份文件'}準備好未呢？我這邊準備緊整合，${has(c.deadline) ? `${c.deadline}收到` : '搞掂時傳畀我'}就啱啱好。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openWritten(c.recipient)}我仲等緊${has(c.item) ? c.item : '你嗰部分嘅資料'}先可以接住做。${has(c.deadline) ? `請於${c.deadline}交畀我。` : '麻煩盡快話我知確實幾時交得。'}如果有位卡住，直接出聲講。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}想跟進返${has(c.item) ? c.item : '未收到嘅文件'}進度。${has(c.deadline) ? `麻煩${c.deadline}發畀我，` : '請盡快安排，'}等我可以準確跟住下一步做。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openWritten(c.recipient)}${has(c.item) ? c.item : '所需文件'}到而家仲未收到，我無辦法繼續向下做。${has(c.deadline) ? `最遲${c.deadline}` : '請直接回覆'}交回畀我，或者即刻講明仲爭咩未能交。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}講清楚少少，我必須先收到${has(c.item) ? c.item : '相關資料'}先可以推進。${has(c.deadline) ? `${c.deadline}前` : ''}如果仍然交唔到，請明確回覆實際時間，唔好繼續拖落去。${signOff(c.sender)}`,
    ],
  },

  // 8. 催客人確認稿件 (自然港式書面語，無「稿件/報價」斜線、無「今日結束前」、無「自動暫緩」)
  'nudge-client': {
    polite: [
      (c) =>
        `${openWritten(c.recipient)}早前傳畀你嘅${has(c.item) ? c.item : '內容'}，唔知你有冇時間睇過？${has(c.deadline) ? `方便的話，麻煩${c.deadline}回覆確認或講低修改意見，` : '有咩意見歡迎隨時話我知，'}方便繼續下一步。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}想輕輕跟進返${has(c.item) ? c.item : '之前傳畀你確認嘅內容'}。${has(c.deadline) ? `如果趕得切，希望${c.deadline}收到你嘅確認，` : '方便時麻煩覆一聲確認，'}咁我就可以接住跟進。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openWritten(c.recipient)}我這邊仲等緊你確認${has(c.item) ? c.item : '之前傳畀你確認嘅內容'}，未確認之前開展唔到下一步。${has(c.deadline) ? `請於${c.deadline}回覆確認或一次過列出需要改嘅地方。` : '麻煩盡快覆我確實決定。'}${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}跟進一下${has(c.item) ? c.item : '待確認嘅內容'}。${has(c.deadline) ? `麻煩${c.deadline}或之前` : '有空請盡快'}確認是否照做，方便我安排跟住落嚟嘅步驟。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openWritten(c.recipient)}關於${has(c.item) ? c.item : '之前傳畀你確認嘅內容'}，目前仍未收到你嘅確認回覆。${has(c.deadline) ? `請最遲於${c.deadline}覆我，` : '請直接覆我'}確認繼續定係暫時唔做，以免大家一直等。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}明確跟進一次：${has(c.item) ? c.item : '待確認嘅內容'}需要你落實先可以推進。${has(c.deadline) ? `麻煩${c.deadline}前` : '請盡快'}畀一個清楚決定，確定係照做定需要再調整。${signOff(c.sender)}`,
    ],
  },

  // 9. 催供應商交貨 (自然港式書面語，無公文腔/無編造後果)
  'nudge-vendor': {
    polite: [
      (c) =>
        `${openWritten(c.recipient)}想問下${has(c.item) ? c.item : '訂單'}目前去到邊一步，預計幾時可以交貨？${has(c.deadline) ? `方便的話，麻煩${c.deadline}覆我最新進度，` : '有消息話我知聲就得，'}唔該。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}跟進一下${has(c.item) ? c.item : '先前落嗰張單'}嘅安排。${has(c.deadline) ? `如果方便，希望${c.deadline}收到預計到貨時間，` : '方便時請更新一下預計交期，'}謝謝。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openWritten(c.recipient)}暫時未收到${has(c.item) ? c.item : '訂單'}嘅確實交期。${has(c.deadline) ? `請於${c.deadline}回覆` : '請盡快回覆'}預計出貨時間；如果有延遲或唔齊貨，亦請直接講明。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}想確認${has(c.item) ? c.item : '今次訂貨'}嘅出貨進度。${has(c.deadline) ? `麻煩${c.deadline}前` : '請盡快'}畀返確實送貨時間或者進度更新我。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openWritten(c.recipient)}${has(c.item) ? c.item : '張訂單'}至今仍未有確實交期。${has(c.deadline) ? `麻煩於${c.deadline}前` : '請盡快'}明確交代幾時送到，或者直接講明目前有咩問題未能交貨。${signOff(c.sender)}`,
      (c) =>
        `${openWritten(c.recipient)}就${has(c.item) ? c.item : '相關訂單'}需要一個清楚回覆：到底實際邊日可以交到貨。${has(c.deadline) ? `最遲${c.deadline}` : ''}請直接通知我最新狀況，好方便決定下一步安排。${signOff(c.sender)}`,
    ],
  },
};
