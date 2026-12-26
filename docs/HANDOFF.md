# 專案交接（`stretch-flow`）

> **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**

## 目標與使用情境
- **Top 100 #065｜健康健身與醫療照護**：久坐伸展拉筋引導 **Stretch Flow**（對標 Bend / StretchIt）。
- 針對高額月費牆與強制問卷註冊痛點，提供 80/20 純淨核心：免註冊、零廣告、3 秒即開，打開即可選擇 **晨間／辦公／跑後／睡前** 4 套伸展流程，搭配建築線條姿態圖解、呼吸提示、Web Audio 左右換邊提示音與關節放鬆計時。
- 主要情境：晨起喚醒、久坐辦公桌旁短休、跑後放鬆、睡前拉筋；支援單手手機操作與桌面大字遠看。

## 使用者已確認的偏好、專案例外及原因
- 使用者當次明確授權：依專業判斷一次完成從零建立、實作、自動化驗收、本機 `git init`（`main`）與首次提交、填妥 18 語目錄名稱與交接文件、登記 Local 清單並釋放鎖，且嚴禁本對話執行 `gh repo create` 或推送 GitHub。
- **Beta 發表標記**：頁首版號顯示 `v001 · Beta by TaiOne`（`version.js` 嚴格保持 `const RELEASE = 'v001';` 以相容 SW 與歷史封存檢查）。
- **R053 分享二分**：純個人即時工具，常駐分享按鈕收在「？」頂端，並於完成畫面附「分享成果」摘要按鈕（R102）。
- **R100 頂列減肥**：`#language` 下拉選單收折於「？」頂端，主頁頂列只留標題、版號／署名、提示音開關與「？」。
- **R042 頁尾連結**：`#otherApps` 連結 `https://peterkuo.github.io/webApps/` 同時保留於 `offline.html` 並僅針對精確網址列入 `tools/verify.mjs` 與 `tools/history.mjs` 白名單。
- **無硬地區限定**：屬 (C) 類可泛化健康工具，公開清單不加 `data-region`。

## 檔案分工、資料保存、版本與快取機制
- `index.html`：主畫面結構、4 套流程分頁、環形計時與姿態 SVG 舞台、控制列、步驟清單、`#helpDialog` 與 Top Layer `#toast`（`popover="manual"`）。
- `style.css`：溫潤亞麻＋鼠尾草綠低彩度樣式、桌機雙欄／手機 390×844 首屏排版、`ar` RTL 支援與 `prefers-reduced-motion`。
- `poses.js`：4 套流程定義與 23 組純向量建築線條伸展姿態 SVG（右側動作透過 CSS `scaleX(-1)` 鏡像提示）。
- `locales.js`：18 語系殼層完整翻譯 ＋ `en` / `zh-TW` 雙語伸展領域文案。
- `app.js`：零漂移 `performance.now()` 計時狀態機、左右換邊與休息間隔、Web Audio 頌缽提示音、Wake Lock、Undo Toast、JSON 備份匯出／匯入與錯誤逃生出口。
- `site.js`：SW 更新守衛（`canApplyUpdate()` 呼叫 `isSessionActive()`）、GoatCounter 正式站單次瀏覽統計（`/stretch-flow/`）。
- `sw.js` / `download.js` / `versions.js` / `offline.html`：瀏覽器／獨立安裝雙快取隔離、離線單檔下載、歷史版本入口。
- **資料保存**：僅使用 `localStorage` 單一鍵 `stretch-flow:v1`（含 `schemaVersion: 1`），最多保留最近 500 筆練習紀錄；匯入驗證 `app === 'stretch-flow'` 並依 `ts` 去重。

## 單檔離線版產生與驗收、授權和素材來源
- `offline.html` 由 `node tools/prepare-preview.mjs` 呼叫 `tools/offline.mjs` 產生，完整內嵌 CSS、JS、MIT 授權與 `version.js`，僅白名單保留 `#feedback` 與 `#otherApps` 外部連結，無任何執行期 CDN。
- 全部程式、23 組姿態向量 SVG、Web Audio 合成音色與 180/192/512 PNG 圖示（`tools/icons.mjs` SDF 演算法）均為原創，採用 MIT 授權與 `TaiOne` 署名（詳見 `docs/RIGHTS.md`）。

## 本次更新的通用偏好與範本同步狀態
- 2026-12-26 依 `C:\projects\webApp\webapp-kit` 最新範本建立，並已寫入 `docs/WEBAPP-RULES.md` 與 `.webapp-kit` 基準。
- 完整對齊：TASTE v1、R034 分段加粗、R042 署名與連結、R053 分享二分、R098 Top Layer Toast、R099 Undo 防誤觸、R100 頂列減肥、R102 摘要分享、意見許願箱入口、離線白名單。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- **Local 清單（`webapp-kit/webApps.html`）**：收尾時以 `node tools/catalog.mjs --add stretch-flow` 與 `--refresh` 登記完成（待驗證紀錄見本次回報）。
- **GitHub 公開目錄（`webApps`）**：**尚未同步（待 GH 發布員單線處理）**。`tools/directory-names.json` 已填妥全 18 語系在地名稱。

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
- 待 GH 發布員後續單線發布流程：建立公開 Repo `peterkuo/stretch-flow` → 推送 `main` → 啟用 Pages（`main` 根目錄）→ 核對 `https://peterkuo.github.io/stretch-flow/` → 投遞 `directory-queue` 同步公開目錄。

## GitHub 儲存庫、分支、Pages 來源、正式網址
- **預期儲存庫**：`https://github.com/peterkuo/stretch-flow`（尚未建立，待 GH 發布員單線建倉）
- **本機分支**：`main`
- **預期 Pages 來源**：`main` 分支根目錄
- **預期正式網址**：`https://peterkuo.github.io/stretch-flow/`
- **建議英文 About**：`Four guided offline stretch routines (Morning, Desk, Post-Run, Bedtime) with L/R switch chimes and joint-relief timers. Zero ads, zero login.`

## 如何查核線上版本與本機待發布內容
- 尚未發布線上版；目前全部內容皆位於本機獨立 Git 儲存庫 `main` 分支首次提交。
- 待 GH 發布員推上後，比對 `git ls-remote origin refs/heads/main` 與 `https://peterkuo.github.io/stretch-flow/version.js`（應回傳 `const RELEASE = 'v001';`）。

## 統計、搜尋驗證及索引狀態
- GoatCounter 端點 `https://taione.goatcounter.com/count`，固定路徑 `/stretch-flow/`、標題 `stretch-flow`（模擬測試通過；正式站尚未上線）。
- Google Search Console 尚未設定（待正式上線後逐案評估）。

## 已測項目與結果、實機待測項目
- **自動化測試（本機已完成，細節見交付摘要）**：
  - `tools/verify.mjs`（18 語系、離線單檔、SW 雙快取、GoatCounter 隔離、歷史版本封存守衛、`preview.mjs` 放行清單、無孤兒控制項、18 語目錄名稱驗證）
  - `webapp-kit/tools/stability-lint.mjs`（靜態地雷與 SW 一致性）
  - `webapp-kit/tools/stability-smoke.mjs` + 精簡無頭 Edge CDP 核心流程驗收（桌機 `1280×800` / 手機 `390×844` / 橫向 `844×390` 無溢位、首屏可見、零 `console.error`/`pageerror`、損毀 `localStorage` 自癒、`file://` 離線單檔、`de`/`ar` RTL 檢查、4 套流程切換、播放/暫停/下一步/重設 Undo、JSON 匯出下載）
- **實機待測**：iPhone / iPad Safari 與 Android Chrome 加入主畫面、靜音鍵與鎖屏下的 Web Audio 提示音行為、Screen Wake Lock 實際表現。

## 已知限制與下一步
- Beta 期伸展領域文案目前為 `en` + `zh-TW` 雙語，其餘 16 語系暫回退英文；轉正前建議補齊 16 語系並執行 5 角色黑盒假人驗貨（Persona QA）。
- **下一步**：由常駐窗口「GH 發布員」單線排隊建倉、推送 `main`、啟用 Pages 並投遞 `directory-queue`。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T15:57:19.366Z
- **GitHub 儲存庫**：https://github.com/peterkuo/stretch-flow（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/stretch-flow/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs stretch-flow --sync --queue` 投遞至 `webApps` 待合批收錄。
