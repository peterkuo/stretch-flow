# 專案知識庫（`stretch-flow`）

## 1. 🎯 願景、憲法與真人原話（神聖不可動）
- Top 100 #065 久坐伸展拉筋引導 **Stretch Flow**，對標 Bend / StretchIt。
- 80/20 純淨核心：「高額月費牆且強制填問卷註冊 → 晨間/辦公/跑後/睡前 4 套伸展流程、左右換邊提示音與關節放鬆計時」。
- 技術紅線：100% 純前端靜態網頁（零後端、免登入、零廣告、3 秒即開），開箱即有預設範例可立刻互動體驗，支援桌面（1280×800）與手機（390×844）RWD，嚴防 iOS Safari 記憶體與相容性坑；附一鍵 JSON 備份與 PWA 加入主畫面引導。
- 首發鐵律：本機驗收、提交、登記 Local 清單並釋放鎖後即收尾，交由「GH 發布員」單線建倉與發布，嚴禁個別開發對話分散呼叫 `gh repo create`。

## 2. 💡 給人看的技術真相與決策依據
- **為什麼不用 MP3 音效檔或真人照片影片？** 保持零體積與 100% 離線單檔可帶走（`offline.html` 體積 < 100 KB），用 Web Audio API 即時合成頌缽單音／上揚雙音換邊／和弦完成，並用純向量建築線條 SVG 畫 23 個伸展動作（右側 CSS 鏡像翻轉），iOS Safari 記憶體占用極低且不卡頓。
- **為什麼 `version.js` 不寫 `Beta`？** `sw.js`、`prepare-preview.mjs`、`history.mjs`、`verify.mjs` 全部嚴格驗證 `const RELEASE = 'v001';` 格式，因此 `Beta` 只呈現在頁首 UI 顯示（`v001 · Beta by TaiOne`）。
- **為什麼 `app.js` 嚴格只呼叫 `localStorage.getItem/setItem/removeItem`？** `tools/history.mjs` 打包歷史版本時會自動加上版本前綴隔離儲存，遇到別名變數或 `clear()` 會直接拒絕封存。
- **手機背景限制**：Web Audio 提示音會受系統靜音鍵、切換 App 或鎖屏限制，因此介面內建「提醒＋試聽提示音」並自動嘗試申請 Screen Wake Lock。

## 3. ⭐ 核心決策與踩坑解法
- `R042` 頁尾連結 `#otherApps`（`https://peterkuo.github.io/webApps/`）保留在 `offline.html`，同步於本專案 `tools/verify.mjs` 與 `tools/history.mjs` 精確白名單放行。
- `R100` 頂列減肥將 `#language` 放入「？」頂端，同步更新 `tools/smoke.mjs` 在驗證 `de`/`ar` 前先開啟 `#helpDialog`。
- `#toast` 使用 `popover="manual"`，預設 `display: none`，僅在 `:popover-open` 或 `.show` 時切換 `display: flex`，避免 UA 樣式衝突與隱形元件遮擋。

## 4. 📥 近期收件區
- 2026-12-26：完成 `v001 · Beta` 從零建立與本機交付，待 GH 發布員單線建倉、啟用 Pages 與投遞 `directory-queue`。
