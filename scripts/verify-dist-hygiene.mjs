import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist', 'tools');
const toolsSrc = fs.readFileSync(path.join(root, 'src', 'data', 'tools.ts'), 'utf8');

// Parse disclaimerKind and privacyNoticePlacement per tool strictly inside TOOLS array
const toolsArraySrc = (toolsSrc.match(/export const TOOLS[\s\S]*$/) || [toolsSrc])[0];
const toolMeta = new Map();
for (const m of toolsArraySrc.matchAll(
  /id:\s*'([^']+)'[\s\S]*?disclaimerKind:\s*'(calculation|tool)'[\s\S]*?privacyNoticePlacement:\s*'(input|footer)'/g
)) {
  toolMeta.set(m[1], { disclaimerKind: m[2], privacyNoticePlacement: m[3] });
}

// Tightened synonym regex covering all privacy/storage/local/no-upload/no-share phrasings
const privRe = /唔會上傳|唔上傳|絕不上傳|無連網同步|同步或上傳|只存.{0,6}(?:本機|裝置|瀏覽器|自己|機)|只放喺.{0,8}(?:本機|裝置|瀏覽器|自己|機)|只儲存|只會儲存在|儲存喺.{0,4}(?:本機|瀏覽器|裝置)|儲存在.{0,4}(?:本機|瀏覽器|裝置)|保存[於在].{0,6}(?:本機|瀏覽器|裝置)|存於.{0,4}(?:本機|瀏覽器|裝置)|暫存於目前瀏覽器|記喺.{0,4}(?:你部機|本機|瀏覽器|裝置)|唔怕誤關|只會喺你部|只喺.{0,8}機|計數只存|本地計算|本地計數|本地生成|本地運算|本地運作|本地處理|純瀏覽器|純前端|唔會傳去.{0,5}GA4|唔傳送.{0,5}GA4|唔入GA4|分享唔包|唔會包含.{0,8}(?:私人|人工|收款|文字|號碼)|唔包.{0,6}(?:私人|人工|收款|文字|號碼)|唔會儲存.{0,8}(?:電話|最近|號碼|資料)|唔儲存.{0,8}(?:電話|最近|號碼|資料)|唔入網址|唔入分享連結|唔會寫入網址|唔會放入分享|唔會放入網址|唔會上傳伺服器|唔會儲存或上傳|不會上傳|localStorage/i;

// Emergency & medical advice regex (excludes formatted large currency amounts like 999,999 or 1.999)
const medRe = /(?<![\d.,])999(?![\d,])|緊急情況|醫療建議|醫療診斷|皮膚診斷|健康診斷/;

// Disallowed pointer-only FAQ / privacy tails & duplicate phrases
const pointerRe = /私隱說明見|詳情見頁底|私隱詳情見|見輸入區下方提示|見上面輸入區提示|場地時間同費用由你自填，場地時間同費用由你自行填寫/;

const errors = [];
let checked = 0;

for (const slug of fs.readdirSync(distDir).sort()) {
  if (slug === 'text-helper') continue;
  const htmlPath = path.join(distDir, slug, 'index.html');
  if (!fs.existsSync(htmlPath)) continue;

  const meta = toolMeta.get(slug);
  if (!meta) {
    errors.push(`${slug}: missing disclaimerKind/privacyNoticePlacement in tools.ts`);
    continue;
  }

  checked++;
  const html = fs.readFileSync(htmlPath, 'utf8');
  const main = (html.match(/<main[\s\S]*?<\/main>/) || [html])[0]
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '');

  // Split visible text blocks across cards, result box, advanced, folds & FAQs
  const blocks = main
    .split(/<\/?(?:p|div|li|summary|h[1-6]|section|details|footer|span|small|br)[^>]*>/i)
    .map((s) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  // 1. Privacy notice count (exact 1 visible block per page)
  const privHits = blocks.filter((b) => privRe.test(b));
  if (privHits.length !== 1) {
    errors.push(`${slug}: expected exactly 1 privacy notice, found ${privHits.length}: ${JSON.stringify(privHits)}`);
  }

  // 2. Emergency / medical advice count (max 1 FAQ item / visible block per page)
  // Treat each <details> FAQ question+answer pair as a single block for emergency/medical check
  const medMain = main.replace(/<details\b[^>]*>([\s\S]*?)<\/details>/gi, (full, inner) => {
    const clean = inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return medRe.test(clean) ? '<p>__MED_FAQ_BLOCK__</p>' : '';
  });
  const medBlocks = medMain
    .split(/<\/?(?:p|div|li|summary|h[1-6]|section|footer|span|small|br)[^>]*>/i)
    .map((s) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const medHits = medBlocks.filter((b) => b === '__MED_FAQ_BLOCK__' || medRe.test(b));
  if (medHits.length > 1) {
    errors.push(`${slug}: expected at most 1 emergency/medical notice, found ${medHits.length}: ${JSON.stringify(medHits)}`);
  }

  // 3. Check DataSourceNote contains zero privacy sentences
  const dsMatch = main.match(/<section[^>]*source-note-card[^>]*>([\s\S]*?)<\/section>/);
  if (dsMatch) {
    const dsText = dsMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (privRe.test(dsText)) {
      errors.push(`${slug}: DataSourceNote must not contain privacy sentence -> "${dsText.slice(0, 80)}"`);
    }
  }

  // 4. Check footer standard disclaimer matches disclaimerKind exactly (no missing, no both)
  const discMatch = main.match(/<div[^>]*disclaimer-box[^>]*>([\s\S]*?)<\/div>/);
  const discText = discMatch ? discMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';
  const hasCalc = discText.includes('計算結果僅供日常參考');
  const hasTool = discText.includes('工具結果僅供日常參考');
  if (meta.disclaimerKind === 'calculation' && (!hasCalc || hasTool)) {
    errors.push(`${slug}: expected only "計算結果僅供日常參考" in footer, got "${discText}"`);
  }
  if (meta.disclaimerKind === 'tool' && (!hasTool || hasCalc)) {
    errors.push(`${slug}: expected only "工具結果僅供日常參考" in footer, got "${discText}"`);
  }

  // 5. Check zero pointer-only privacy tails / filler duplicates
  const ptrMatch = main.match(pointerRe);
  if (ptrMatch) {
    errors.push(`${slug}: disallowed pointer/duplicate wording found -> "${ptrMatch[0]}"`);
  }

  // 6. Check no duplicate footer-style share-tool button inside result box
  if (main.includes('btc-tool-share-row') || (main.match(/id="btcShareToolBtn"/g) || []).length > 0) {
    errors.push(`${slug}: duplicate share-tool button inside result box`);
  }
}

if (errors.length > 0) {
  console.error('DIST HYGIENE AUDIT FAILED:\n' + errors.map((e) => '  - ' + e).join('\n'));
  process.exit(1);
}

console.log(`DIST HYGIENE AUDIT PASSED: ${checked}/${checked} rendered tool pages compliant (privacy=1, emergency/medical<=1, clean DataSourceNote, standard footer disclaimer).`);
