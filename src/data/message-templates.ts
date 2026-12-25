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
const openInline = (r: string) => (r ? `${r}，你好，` : '');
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
        `${openSpoken(c.recipient)}我直接講明，借錢我真係幫唔到，亦唔會做擔保。${has(c.deadline) ? `${c.deadline}之後` : ''}唔好再就${has(c.item) ? c.item : '借錢'}搵我，謝謝。${signOff(c.sender)}`,
    ],
  },

  // 3. 婉拒免費幫忙 (自然真人WhatsApp講法，無公文腔、無「你好。」獨立行)
  'decline-free-work': {
    polite: [
      (c) =>
        `${openInline(c.recipient)}多謝你諗起我，不過${has(c.item) ? c.item : '呢件事'}我免費幫唔到手。${has(c.reason) ? `加上${c.reason}，` : ''}如果你想搵我做，我可以報價畀你參考。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}唔好意思呀，${has(c.item) ? c.item : '呢類工作'}我會收費，唔係好方便免費幫手。${has(c.reason) ? `因為${c.reason}，` : ''}如果有預算，歡迎同我傾下點樣收費。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openInline(c.recipient)}坦白講，${has(c.item) ? c.item : '呢類工作'}我會收費，免費真係幫唔到手。${has(c.reason) ? `另外${c.reason}。` : ''}如果你想搵我做，直接話我知，我報價畀你。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}直接覆你，${has(c.item) ? c.item : '呢項幫忙'}我唔會免費接。${has(c.reason) ? `主要係${c.reason}。` : ''}確定要做收費嘅話，再搵我傾詳情就得。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openInline(c.recipient)}講清楚啲，${has(c.item) ? c.item : '呢類工作'}我唔會免費做，亦唔會繼續免費畀意見或改稿。${has(c.deadline) ? `${c.deadline}前` : ''}如果想改做收費合作，我隨時可以報價；否則呢件事我就先放低。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}為免大家再花時間，我明確講一次：${has(c.item) ? c.item : '今次嘅工作'}必須收費先會處理。${has(c.deadline) ? `${c.deadline}前` : ''}未有預算的話，建議你搵其他人幫手。${signOff(c.sender)}`,
    ],
  },

  // 4. 朋友AA未找數 (自然廣東話；只有polite講法1提及PayMe/FPS，不用食飯/尾數/核數)
  'chase-aa': {
    polite: [
      (c) =>
        `${openSpoken(c.recipient)}唔知你係咪忙唔記得咗，${has(c.item) ? c.item : '上次夾錢'}你嗰份${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}仲未找。${has(c.deadline) ? `方便的話${c.deadline}或之前` : '你得閒時'}用PayMe或FPS轉返畀我就得，唔該晒。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}提你一聲，${has(c.item) ? c.item : '上次夾錢'}未找嗰筆數${has(c.amountFormatted) ? `係${c.amountFormatted}` : '我仲未收到'}。${has(c.deadline) ? `麻煩${c.deadline}前` : '方便時'}轉返畀我，轉完話聲我知。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openSpoken(c.recipient)}${has(c.item) ? c.item : '上次夾錢'}你嗰份${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}我仲未收到。${has(c.deadline) ? `麻煩你${c.deadline}或之前` : '麻煩盡快'}轉返畀我，轉完講聲方便對數。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}想跟進返${has(c.item) ? c.item : '之前夾錢'}未找嗰筆數${has(c.amountFormatted) ? `，金額係${c.amountFormatted}` : ''}。${has(c.deadline) ? `最遲${c.deadline}` : '方便的話盡快'}過返數畀我，唔該你。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openSpoken(c.recipient)}${has(c.item) ? c.item : '上次夾錢'}未找嗰筆數${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}到而家仲未收到。${has(c.deadline) ? `請喺${c.deadline}前` : '請盡快'}轉返畀我，唔好再拖住條數喇。${signOff(c.sender)}`,
      (c) =>
        `${openSpoken(c.recipient)}同你講明，${has(c.item) ? c.item : '之前夾錢'}你嗰份${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}要清數。${has(c.deadline) ? `最遲${c.deadline}` : '有消息請'}覆我實際幾時轉到，謝謝。${signOff(c.sender)}`,
    ],
  },

  // 5. 客人/公司發票逾期未付 (自然港式書面，無公文腔、無「你好。」獨立行)
  'chase-invoice': {
    polite: [
      (c) =>
        `${openInline(c.recipient)}想跟進下${has(c.item) ? c.item : '早前張發票'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}嘅付款進度。${has(c.deadline) ? `方便的話，麻煩${c.deadline}前` : '方便時'}話我知預計幾時入帳，謝謝。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}對數時留意到${has(c.item) ? c.item : '張發票'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}仲未見到入帳。如果已經轉數，唔好意思阻你，覆我一聲就得；如未安排，${has(c.deadline) ? `麻煩${c.deadline}前` : '方便時'}確認一下付款日期。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openInline(c.recipient)}${has(c.item) ? c.item : '張發票'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}已經過咗付款期，戶口暫時未見到入帳。${has(c.deadline) ? `請於${c.deadline}或之前` : '請盡快'}安排找數，並傳返入數紀錄畀我對帳。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}我仲未收到${has(c.item) ? c.item : '逾期發票'}嘅款項${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}。麻煩優先跟進，${has(c.deadline) ? `於${c.deadline}前` : ''}話我知確實轉帳安排。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openInline(c.recipient)}${has(c.item) ? c.item : '張發票'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}到而家都未入帳，我需要你畀一個確實嘅付款日期。${has(c.deadline) ? `請於${c.deadline}前` : '請盡快'}付款並傳回證明，唔好再拖落去。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}再確認一次，${has(c.item) ? c.item : '未付嘅發票'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}仲未收到款項。${has(c.deadline) ? `最遲${c.deadline}` : '請直接回覆'}講明幾時找數，等我可以跟進記錄。${signOff(c.sender)}`,
    ],
  },

  // 6. 租客遲交租 (自然港式書面，無「本期」「至今仍未」「仍未繳清」「清楚交代」)
  'chase-rent': {
    polite: [
      (c) =>
        `${openInline(c.recipient)}提你一聲，${has(c.item) ? c.item : '今個月租金'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}戶口仲未見到入帳。${has(c.deadline) ? `方便的話，麻煩${c.deadline}前` : '方便時'}轉返畀我，過咗數話聲我知就得。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}查數時未見到${has(c.item) ? c.item : '呢期租金'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}。如果你已經交咗，麻煩傳返紀錄畀我核對；未交的話，${has(c.deadline) ? `麻煩${c.deadline}前` : '有消息話我知幾時'}安排。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openInline(c.recipient)}${has(c.item) ? c.item : '今個月租金'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}已經過咗交租日，我仲未收到。${has(c.deadline) ? `請於${c.deadline}或之前` : '請盡快'}轉數並發返入數紀錄畀我確認。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}想跟進返${has(c.item) ? c.item : '逾期租金'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}。如果時間上有困難，請主動講明確實幾時交到；否則${has(c.deadline) ? `麻煩${c.deadline}前` : '請盡快'}過數。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openInline(c.recipient)}${has(c.item) ? c.item : '呢期租金'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}仲未收到，我需要確實回覆。${has(c.deadline) ? `請於${c.deadline}前` : '請盡快'}交齊並傳回轉帳紀錄，講清楚實際情況。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}再確認一次，${has(c.item) ? c.item : '未交嘅租金'}${has(c.amountFormatted) ? `(${c.amountFormatted})` : ''}仲未入帳。${has(c.deadline) ? `最遲${c.deadline}` : ''}請直接覆我幾時交到，好方便我跟進。${signOff(c.sender)}`,
    ],
  },

  // 7. 催同事交文件 (自然香港講法，無「你好。」獨立行、「所需文件」「交回畀我」「我這邊」)
  'nudge-colleague': {
    polite: [
      (c) =>
        `${openInline(c.recipient)}想問下${has(c.item) ? c.item : '之前講嗰份資料'}整理得點？${has(c.deadline) ? `方便的話，麻煩${c.deadline}傳畀我，` : '方便時話我知大約幾時交得，'}唔該晒。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}唔知${has(c.item) ? c.item : '你手頭嗰份嘢'}準備好未呢？我準備緊整合，${has(c.deadline) ? `${c.deadline}收到` : '搞掂時傳畀我'}就啱啱好。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openInline(c.recipient)}我仲等緊${has(c.item) ? c.item : '你嗰部分嘅資料'}先可以接住做。${has(c.deadline) ? `請於${c.deadline}發畀我。` : '麻煩盡快話我知幾時交得。'}如果有位卡住，直接出聲講。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}跟進返${has(c.item) ? c.item : '份文件'}嘅進度。${has(c.deadline) ? `麻煩${c.deadline}傳畀我，` : '請盡快發過嚟，'}等我可以接住處理下一步。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openInline(c.recipient)}${has(c.item) ? c.item : '份資料'}到而家仲未收到，唔收到就繼續唔到落去。${has(c.deadline) ? `最遲${c.deadline}` : '請直接覆我'}發畀我，或者講明仲爭咩未搞掂。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}講清楚啲，我要先收到${has(c.item) ? c.item : '相關資料'}先做到下一步。${has(c.deadline) ? `${c.deadline}前` : ''}如果仍然未交得，請直接講個確實時間。${signOff(c.sender)}`,
    ],
  },

  // 8. 催客人確認稿件 (自然港式書面，無「我這邊」、無重複「確認」、無「你好。」獨立行)
  'nudge-client': {
    polite: [
      (c) =>
        `${openInline(c.recipient)}早前傳畀你嘅${has(c.item) ? c.item : '內容'}，唔知你有冇時間睇過？${has(c.deadline) ? `方便的話，麻煩${c.deadline}覆我意見，` : '有咩意見歡迎隨時話我知，'}方便繼續下一步。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}想輕輕跟進返${has(c.item) ? c.item : '之前傳畀你嘅內容'}。${has(c.deadline) ? `如果趕得切，希望${c.deadline}收到你嘅回覆，` : '方便時覆一聲就得，'}咁我就可以接住跟進。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openInline(c.recipient)}之前傳畀你確認嘅${has(c.item) ? c.item : '內容'}，仲等緊你回覆先可以繼續。${has(c.deadline) ? `請於${c.deadline}講低係照做定有嘢要改。` : '麻煩盡快覆我決定。'}${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}跟進一下${has(c.item) ? c.item : '待落實嘅內容'}。${has(c.deadline) ? `麻煩${c.deadline}或之前` : '有空請盡快'}覆我係咪照原案進行，方便安排下一步。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openInline(c.recipient)}關於${has(c.item) ? c.item : '之前傳畀你嘅內容'}，目前仍未收到回覆。${has(c.deadline) ? `請最遲於${c.deadline}覆我，` : '請直接覆我'}決定繼續定係暫時唔做，以免大家一直等。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}直接問多次：${has(c.item) ? c.item : '待定嘅內容'}要等你落實先可以開工。${has(c.deadline) ? `麻煩${c.deadline}前` : '請盡快'}畀一個清楚決定，係照做定係要再改。${signOff(c.sender)}`,
    ],
  },

  // 9. 催供應商交貨 (自然港式書面，無公文腔、「至今仍未」「清楚交代」「你好。」獨立行)
  'nudge-vendor': {
    polite: [
      (c) =>
        `${openInline(c.recipient)}想問下${has(c.item) ? c.item : '訂單'}目前去到邊一步，預計幾時交貨？${has(c.deadline) ? `方便的話，麻煩${c.deadline}覆我最新進度，` : '有消息話我知聲就得，'}唔該。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}跟進一下${has(c.item) ? c.item : '先前落嗰張單'}嘅安排。${has(c.deadline) ? `如果方便，希望${c.deadline}收到預計到貨時間，` : '方便時更新一下預計交期，'}謝謝。${signOff(c.sender)}`,
    ],
    firm: [
      (c) =>
        `${openInline(c.recipient)}暫時未收到${has(c.item) ? c.item : '訂單'}嘅確實交期。${has(c.deadline) ? `請於${c.deadline}回覆` : '請盡快回覆'}預計出貨時間；如果有延遲或唔齊貨，亦請直接講明。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}想確認${has(c.item) ? c.item : '今次訂貨'}嘅出貨進度。${has(c.deadline) ? `麻煩${c.deadline}前` : '請盡快'}畀返確實送貨時間或者進度更新我。${signOff(c.sender)}`,
    ],
    final: [
      (c) =>
        `${openInline(c.recipient)}${has(c.item) ? c.item : '張訂單'}到而家都未有確實交期。${has(c.deadline) ? `麻煩於${c.deadline}前` : '請盡快'}講明實際幾時送到，或者目前有咩問題未交到貨。${signOff(c.sender)}`,
      (c) =>
        `${openInline(c.recipient)}就${has(c.item) ? c.item : '相關訂單'}需要一個清楚回覆：到底實際邊日可以交到貨。${has(c.deadline) ? `最遲${c.deadline}` : ''}直接通知我最新狀況，好方便決定下一步安排。${signOff(c.sender)}`,
    ],
  },
};
