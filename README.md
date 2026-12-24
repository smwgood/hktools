# 香港工具站(hktools)

專為香港日常需要而設的手機優先實用工具站，免登入、零彈出廣告、零檔案上載、純瀏覽器前端運算。

- 線上網址：https://hktools.somywhat.workers.dev/
- 專案規則：[.antigravity/rules.md](.antigravity/rules.md)
- 工具總數：共6大分類、30個純輸入生活工具
- 技術架構：Astro(靜態輸出)+ TypeScript + Vitest + Cloudflare Workers Static Assets + PWA

## 常用指令

```bash
npm run dev     # 本地開發伺服器
npm test        # 執行Vitest單元測試
npm run build   # 建置靜態網站至dist/
npm run preview # 預覽建置結果
```

## 開發規範摘要
- 唯一工具資料源：`src/data/tools.ts`
- 純運算邏輯與測試：`src/lib/*.ts`及`src/lib/*.test.ts`
- 所有顯示文案須遵守[.antigravity/rules.md](.antigravity/rules.md)內的「中文排版與用語規矩」。
- 計算結果僅供日常參考。
