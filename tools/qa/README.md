# 品質檢查腳本

改版前後都可以跑，用 Playwright（Chromium）實際開網頁檢查

先在別的資料夾安裝 axe-core：`npm i axe-core@4.10.2`，再用 `NODE_PATH=那個資料夾/node_modules` 執行

| 腳本 | 檢查什麼 | 用法 |
|---|---|---|
| `audit.js` | 320～2560 共 10 種寬度：有沒有超出畫面、主控台錯誤、小於 44px 的按鈕、axe 無障礙檢查、截圖 | `node tools/qa/audit.js <網站資料夾> <輸出資料夾>` |
| `variants.js` | 深色、高對比、字級 130%、深色加高對比，各跑一次 axe | `node tools/qa/variants.js <網站資料夾> <輸出資料夾>` |
| `func.js` | 中英文各 16 項功能：資格檢查、試算、搜尋、輔具中心、特約店、分享、語音、閱讀設定、鍵盤焦點、手機主線步驟與更多主題 | `node tools/qa/func.js <網站資料夾> <結果.json>` |
| `cls.js` | 手機在慢速網路下載入時版面會不會跳動（CLS） | `node tools/qa/cls.js <網站資料夾> [index.html#calc]` |

這些都是本機實驗室測試，不是真實使用者的數據
