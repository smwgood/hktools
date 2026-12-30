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

const privRe = /唔會上傳|唔上傳|絕不上傳|只存本機|只存於|只儲存|只會喺你部|只喺.{0,8}機|本地計算|本地生成|本地運算|本地運作|本地處理|純瀏覽器|純前端|唔會傳去.{0,5}GA4|唔傳送.{0,5}GA4|唔入GA4|分享唔包私人|唔入網址|唔會放入網址|唔入URL|唔會上傳伺服器|唔會儲存或上傳|不會上傳/;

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

  // 1. Check privacy sentence count (max 1 visible block per page)
  const blocks = main
    .split(/<\/?(?:p|div|li|summary|h[1-6]|section|details|footer|span|small|br)[^>]*>/i)
    .map((s) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const privHits = blocks.filter((b) => privRe.test(b));
  if (privHits.length !== 1) {
    errors.push(`${slug}: expected exactly 1 privacy notice, found ${privHits.length}: ${JSON.stringify(privHits)}`);
  }

  // 2. Check DataSourceNote contains zero privacy sentences
  const dsMatch = main.match(/<section[^>]*source-note-card[^>]*>([\s\S]*?)<\/section>/);
  if (dsMatch) {
    const dsText = dsMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (privRe.test(dsText)) {
      errors.push(`${slug}: DataSourceNote must not contain privacy sentence -> "${dsText.slice(0, 80)}"`);
    }
  }

  // 3. Check footer standard disclaimer matches disclaimerKind exactly (no missing, no both)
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
}

if (errors.length > 0) {
  console.error('DIST HYGIENE AUDIT FAILED:\n' + errors.map((e) => '  - ' + e).join('\n'));
  process.exit(1);
}

console.log(`DIST HYGIENE AUDIT PASSED: ${checked}/${checked} rendered tool pages compliant.`);
