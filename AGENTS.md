# Stretch Flow (`stretch-flow`)

- **產品定位**：Top 100 #065｜健康健身與醫療照護。對標 Bend / StretchIt 的 80/20 純淨核心：免付費牆、免問卷註冊、3 秒即開的晨間／辦公／跑後／睡前 4 套伸展引導計時器，內建左右換邊提示音、建築線條動作圖解與本機練習紀錄。
- **目前版本與階段**：`v001 · Beta`（`version.js` 為 `const RELEASE = 'v001';`，頁首低調顯示 `v001 · Beta by TaiOne`）。
- **裝置與平台定位**：全裝置響應式（行動裝置優先：390×844 首屏直覺操作；桌面 1280×800 雙欄無需捲動）。
- **地區分類**：**(C) 可泛化工具** — 通用健康伸展工具，不標記公開清單 `data-region`。
- **分享按鈕二分歸類（R053）**：屬於「純個人即時工具」→ 常駐分享按鈕收於「？」說明頁頂端，並於高動機的「整套完成畫面」提供摘要分享（R102）。
- **語系政策（Beta 期）**：模板殼層 18 語系完整保留；產品領域文案採繁體中文 (`zh-TW`) ＋ 英文 (`en`) 完整雙語（其餘語系暫回退英文）；`tools/directory-names.json` 已填妥全 18 語系公開顯示名稱。轉正前須補齊其餘 16 語系領域文案並通過 Persona QA。
- **儲存與隱私**：僅使用單一 `localStorage` 鍵 `stretch-flow:v1`（含 `schemaVersion: 1`），支援 JSON 匯出／匯入備份與 Undo 復原。零上傳、零外部 CDN；GoatCounter 僅於正式站 `https://peterkuo.github.io/stretch-flow/` 連線瀏覽時計數一次。
- **專案例外與調整**：
  - `index.html` 與 `offline.html` 頁尾保留 `https://peterkuo.github.io/webApps/`（`#otherApps`）連結，已於本專案 `tools/verify.mjs` 與 `tools/history.mjs` 精確白名單放行（遵守 R042）。
  - `#language` 下拉選單依 R100 收折於「？」說明頁頂端，主頁頂列維持極簡單列。
- **共用規範快照**：`docs/WEBAPP-RULES.md`（基準紀錄於 `.webapp-kit`）。
- **指令**：
  - 準備預覽與離線單檔：`node tools/prepare-preview.mjs`
  - 靜態測試：`node --test tools/verify.mjs`
  - 本機預覽：`node tools/preview.mjs`
  - 重建圖示：`node tools/icons.mjs`
