import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

function readFile(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('contact page, email consistency, and unified navigation', () => {
  it('/contact/ page exists with exact email, 3 mailto subjects, no form, and privacy link', () => {
    const contact = readFile('src/pages/contact.astro');
    expect(contact).toContain("const CONTACT_EMAIL = '852kit.hello@gmail.com'");
    expect(contact).toContain('title="聯絡我們｜852Kit"');
    expect(contact).toContain('工具計錯、資料過時或者有新工具建議，電郵話畀我哋知。');
    expect(contact).toContain('報告工具錯誤');
    expect(contact).toContain('建議新工具');
    expect(contact).toContain('合作查詢');
    expect(contact).toContain('href="/privacy/"');
    expect(contact).toContain('唔承諾特定回覆時間');
    expect(contact).not.toMatch(/<form\b/i);
  });

  it('zero occurrences of contact@852kit.com across src, public, and scripts', () => {
    const dirs = ['src', 'public', 'scripts'];
    const hits: string[] = [];

    function walk(dir: string) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (/\.(astro|ts|tsx|js|mjs|json|css|html|md|svg)$/i.test(entry.name)) {
          // Ignore this test file itself
          if (full.endsWith('contact-and-nav.test.ts')) continue;
          const content = fs.readFileSync(full, 'utf8');
          if (content.includes('contact@852kit.com')) {
            hits.push(path.relative(root, full));
          }
        }
      }
    }

    dirs.forEach((d) => walk(path.join(root, d)));
    expect(hits).toEqual([]);
  });

  it('privacy page displays 852kit.hello@gmail.com mailto link', () => {
    const privacy = readFile('src/pages/privacy.astro');
    expect(privacy).toContain('href="mailto:852kit.hello@gmail.com"');
    expect(privacy).not.toContain('contact@852kit.com');
  });

  it('BaseLayout header has desktop nav, dropdown, overlay search, mobile menu with 聯絡我們, and footer nav', () => {
    const layout = readFile('src/layouts/BaseLayout.astro');

    // Desktop nav order
    const idxHome = layout.indexOf('aria-current={isHomeActive');
    const idxCat = layout.indexOf('id="desktopCatBtn"');
    const idxContact = layout.indexOf('aria-current={isContactActive');
    const idxSearch = layout.indexOf('id="desktopSearchBtn"');
    expect(idxHome).toBeGreaterThan(-1);
    expect(idxCat).toBeGreaterThan(idxHome);
    expect(idxContact).toBeGreaterThan(idxCat);
    expect(idxSearch).toBeGreaterThan(idxContact);

    // Search Enter navigates to /search/?q=
    expect(layout).toContain("'/search/?q=' + encodeURIComponent(q)");
    expect(layout).toContain('placeholder="搜尋工具名、簡介或tag(撳Enter睇結果頁)"');

    // Mobile drawer includes 聯絡我們
    const drawerStart = layout.indexOf('id="globalNavDrawer"');
    const drawerEnd = layout.indexOf('id="globalNavBackdrop"');
    const drawerHtml = layout.slice(drawerStart, drawerEnd);
    expect(drawerHtml).toContain('id="globalSearchInput"');
    expect(drawerHtml).toContain('href="/"');
    expect(drawerHtml).toContain('href="/contact/"');
    expect(drawerHtml).toContain('聯絡我們');

    // Footer includes nav links and exact bottom line
    expect(layout).toContain('class="footer-nav"');
    expect(layout).toContain('href="/contact/"');
    expect(layout).toContain('私隱政策與免責聲明');
    expect(layout).toContain('852Kit香港日常小工具 · 你入嘅資料只喺自己部機計，唔會上傳Server。');
  });

  it('homepage keeps in-place filter bar with 篩選工具 label', () => {
    const index = readFile('src/pages/index.astro');
    expect(index).toContain('篩選工具');
    expect(index).toContain('class="h-scroll cat-bar"');
  });

  it('sitemap and service worker include /contact/', () => {
    expect(readFile('src/pages/sitemap.xml.ts')).toContain("'/contact/'");
    expect(readFile('public/sw.js')).toContain("'/contact/'");
  });
});
