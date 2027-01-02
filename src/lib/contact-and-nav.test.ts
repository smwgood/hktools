import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

function readFile(rel: string): string {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('contact page, email consistency, and unified navigation', () => {
  it('/contact/ page exists with exact email, no subject buttons, no form, and privacy link', () => {
    const contact = readFile('src/pages/contact.astro');
    const body = contact.slice(contact.indexOf('<nav class="tool-nav"'));
    expect(contact).toContain("const CONTACT_EMAIL = '852kit.hello@gmail.com'");
    expect(contact).toContain('title="聯絡我們｜852Kit"');
    expect(contact).toContain('如果工具計錯，請電郵話畀我哋知，謝謝。');
    expect(contact).toContain('<h2>電郵</h2>');
    expect(body).not.toContain('資料過時');
    expect(body).not.toContain('新工具建議');
    expect(body).not.toContain('電郵聯絡');
    expect(body).not.toContain('class="contact-actions"');
    expect(body).not.toContain('data-contact-subject');
    expect(body).not.toContain('?subject=');
    expect(body).not.toContain('建議新工具');
    expect(body).not.toContain('合作查詢');
    expect(contact).not.toContain('contact@852kit.com');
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

    // Desktop search button shows icon only with aria-label (no visible 搜尋工具 text)
    const sBtnStart = layout.indexOf('id="desktopSearchBtn"');
    const sBtnEnd = layout.indexOf('</button>', sBtnStart);
    const sBtnHtml = layout.slice(sBtnStart, sBtnEnd);
    expect(sBtnHtml).toContain('aria-label="搜尋工具"');
    expect(sBtnHtml).not.toContain('<span>搜尋工具</span>');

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

  it('homepage keeps in-place filter bar with clean 篩選工具 label (no parenthetical note)', () => {
    const index = readFile('src/pages/index.astro');
    expect(index).toContain('<p class="cat-filter-label">篩選工具</p>');
    expect(index).not.toContain('留喺主頁即時篩選');
    expect(index).toContain('class="h-scroll cat-bar"');
  });

  it('sitemap and service worker include /contact/', () => {
    expect(readFile('src/pages/sitemap.xml.ts')).toContain("'/contact/'");
    expect(readFile('public/sw.js')).toContain("'/contact/'");
  });
});
