import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('mobile menu fixed PWA install entry', () => {
  const layout = readFileSync(resolve(process.cwd(), 'src/layouts/BaseLayout.astro'), 'utf8');
  const manifest = JSON.parse(readFileSync(resolve(process.cwd(), 'public/manifest.json'), 'utf8'));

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

  it('uses multi-signal installed check (standalone, localStorage flag, getInstalledRelatedApps) and clears flag on beforeinstallprompt', () => {
    expect(layout).toContain("var INSTALLED_KEY = 'hktools:pwa-installed';");
    expect(layout).toContain('isStandaloneMode() || readInstalledFlag() || relatedAppInstalled');
    expect(layout).toContain('navigator.getInstalledRelatedApps');
    expect(layout).toContain('markInstalled();');
    expect(layout).toContain('clearInstalledFlag();');
    expect(layout).toContain('.global-nav-install-item[hidden]');
    expect(layout).toContain('display: none !important;');

    // beforeinstallprompt must clear local installed flag so uninstalled users see install row again
    const bipIdx = layout.indexOf("window.addEventListener('beforeinstallprompt'");
    const bipBlock = layout.slice(bipIdx, bipIdx + 260);
    expect(bipBlock).toContain('relatedAppInstalled = false;');
    expect(bipBlock).toContain('clearInstalledFlag();');
    expect(bipBlock).toContain('syncInstallVisibility();');

    // appinstalled must persist local installed state
    const aiIdx = layout.indexOf("window.addEventListener('appinstalled'");
    const aiBlock = layout.slice(aiIdx, aiIdx + 260);
    expect(aiBlock).toContain('relatedAppInstalled = true;');
    expect(aiBlock).toContain('markInstalled();');
    expect(aiBlock).toContain('syncInstallVisibility();');

    // manifest declares related_applications for webapp detection
    expect(Array.isArray(manifest.related_applications)).toBe(true);
    expect(manifest.related_applications[0]).toEqual({
      platform: 'webapp',
      url: 'https://www.852kit.com/manifest.json',
    });
  });

  it('theme toggle does not alter pwaInstallItem visibility or hktools:pwa-installed', () => {
    const themeIdx = layout.indexOf("var themeBtn = document.getElementById('themeToggle');");
    const themeBlock = layout.slice(themeIdx, themeIdx + 650);
    expect(themeBlock).not.toContain('pwaInstallItem');
    expect(themeBlock).not.toContain('installItem');
    expect(themeBlock).not.toContain('hktools:pwa-installed');
    expect(themeBlock).not.toContain('clearInstalledFlag');
  });

  it('simulates installed visibility transitions cleanly', () => {
    function createState() {
      let store: Record<string, string> = {};
      let standalone = false;
      let relatedInstalled = false;
      let theme = 'light';
      const isHidden = () => standalone || store['hktools:pwa-installed'] === '1' || relatedInstalled;
      return {
        getHidden: isHidden,
        setStandalone: (v: boolean) => { standalone = v; },
        onAppInstalled: () => { relatedInstalled = true; store['hktools:pwa-installed'] = '1'; },
        onRelatedAppsFound: (apps: unknown[]) => {
          if (apps.length > 0) {
            relatedInstalled = true;
            store['hktools:pwa-installed'] = '1';
          }
        },
        onThemeToggle: () => { theme = theme === 'light' ? 'dark' : 'light'; },
        onBeforeInstallPrompt: () => {
          relatedInstalled = false;
          delete store['hktools:pwa-installed'];
        },
        getTheme: () => theme,
        getStoredFlag: () => store['hktools:pwa-installed'],
      };
    }

    // 1. Fresh uninstalled user sees install row
    const s1 = createState();
    expect(s1.getHidden()).toBe(false);

    // 2. Standalone mode hides row regardless of theme toggle
    s1.setStandalone(true);
    expect(s1.getHidden()).toBe(true);
    s1.onThemeToggle();
    expect(s1.getTheme()).toBe('dark');
    expect(s1.getHidden()).toBe(true);

    // 3. appinstalled persists flag so Chrome tab hides row across theme toggles & reloads
    const s2 = createState();
    s2.onAppInstalled();
    expect(s2.getStoredFlag()).toBe('1');
    expect(s2.getHidden()).toBe(true);
    s2.onThemeToggle();
    expect(s2.getHidden()).toBe(true);
    s2.onThemeToggle();
    expect(s2.getHidden()).toBe(true);

    // 4. Empty getInstalledRelatedApps must NOT unhide when local flag is set
    s2.onRelatedAppsFound([]);
    expect(s2.getHidden()).toBe(true);

    // 5. Uninstall followed by beforeinstallprompt clears flag and shows row again
    s2.onBeforeInstallPrompt();
    expect(s2.getStoredFlag()).toBeUndefined();
    expect(s2.getHidden()).toBe(false);
  });

  it('records mobile menu install entry rule in .antigravity/rules.md', () => {
    const rules = readFileSync(resolve(process.cwd(), '.antigravity/rules.md'), 'utf8');
    expect(rules).toContain('安裝852Kit');
    expect(rules).toContain('加入主畫面');
    expect(rules).toContain('hktools:pwa-installed');
    expect(rules).toContain('beforeinstallprompt');
  });
});
