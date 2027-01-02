import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('mobile menu fixed PWA install entry', () => {
  const layout = readFileSync(resolve(process.cwd(), 'src/layouts/BaseLayout.astro'), 'utf8');

  it('places 安裝852Kit button at bottom of mobile drawer after 聯絡我們 without href', () => {
    const drawerStart = layout.indexOf('id="globalNavDrawer"');
    const drawerEnd = layout.indexOf('id="globalNavBackdrop"');
    const drawer = layout.slice(drawerStart, drawerEnd);

    const idxContact = drawer.indexOf('聯絡我們');
    const idxInstall = drawer.indexOf('id="pwaInstallBtn"');
    expect(idxContact).toBeGreaterThan(-1);
    expect(idxInstall).toBeGreaterThan(idxContact);
    expect(drawer).toContain('安裝852Kit');
    expect(drawer).toContain('global-nav-install-icon');
    expect(drawer).toContain('<svg');
    // Button must not be an anchor link with href
    expect(drawer.slice(idxInstall - 40, idxInstall + 80)).toContain('<button');
    expect(drawer.slice(idxInstall - 40, idxInstall + 80)).not.toContain('href=');
  });

  it('does not add install entry to desktop nav or footer', () => {
    const dNavStart = layout.indexOf('class="desktop-nav"');
    const dNavEnd = layout.indexOf('class="header-actions"');
    expect(layout.slice(dNavStart, dNavEnd)).not.toContain('安裝852Kit');

    const footerStart = layout.indexOf('class="site-footer"');
    const footerEnd = layout.indexOf('</footer>');
    expect(layout.slice(footerStart, footerEnd)).not.toContain('安裝852Kit');
  });

  it('handles beforeinstallprompt, appinstalled, standalone, iPhone Safari, and fallback copy verbatim', () => {
    expect(layout).toContain("window.addEventListener('beforeinstallprompt'");
    expect(layout).toContain("window.addEventListener('appinstalled'");
    expect(layout).toContain('(display-mode: standalone)');
    expect(layout).toContain('iPhone安裝方法：撳瀏覽器下面嘅分享掣，再揀『加入主畫面』，桌面就會多個852Kit圖示。');
    expect(layout).toContain('呢個瀏覽器暫時唔支援直接安裝，可以用瀏覽器menu入面嘅『安裝應用程式』或者『加入主畫面』。');
    expect(layout).toContain('知道');
  });

  it('records mobile menu install entry rule in .antigravity/rules.md', () => {
    const rules = readFileSync(resolve(process.cwd(), '.antigravity/rules.md'), 'utf8');
    expect(rules).toContain('安裝852Kit');
    expect(rules).toContain('加入主畫面');
  });
});
