# 種下日南｜GA4 + Meta Pixel 接入與驗收

範圍：正式入口 https://rinancommons.com/#/play （Vercel my-app，rinan/frontend）。不改 Wall、Kiosk、Admin、API、Supabase 或 LINE 登入流程。分析碼在兩個 ID 未設定時完全停用。

## 上線前設定

- Vercel my-app → Settings → Environment Variables：新增 `VITE_GA4_MEASUREMENT_ID`（G-…）與 `VITE_META_PIXEL_ID`（數字）。兩者都是公開 ID，不是 API token。先設定 Preview；驗收後才設定 Production 並重新部署。
- GA4：Web Data Stream → Enhanced Measurement 關閉（尤其 history pageviews、form interactions、site search；本模組只使用手動事件）；關閉 Google Signals 與廣告個人化；不得使用 User-ID。建立 `surface`、`plant_type` 自訂事件維度，將 `plant_success` 設為重要事件。報表使用 `play_view` 和 `surface=grounded_play`，不要把網站的 / 路徑和 hash 混為一談。
- Meta Events Manager：停用 Automatic Advanced Matching、Automatic Events 及額外 event setup rules；不啟用自訂受眾或再行銷；僅使用成人主動同意後的廣告成效衡量。Meta 事件名稱以 Rinan 開頭，將 RinanPlantSuccess 設成自訂轉換，不把種植視為 Lead 或 Purchase。
- 核對展場隱私說明（資料使用目的、第三方、保留政策、撤回方式）；目前提供內嵌統計設定，拒絕不影響種植。若不同意 Meta，含 fbclid 的連結不啟用 GA，避免跨平台傳送 Meta click ID。LINE 認證、未知 query/hash 以及 referrer 含 query/hash 時不載入分析碼。
- 不採用 Meta 自動匹配、不傳暱稱、留言、LINE user ID、access token、planting ID 或任意錯誤/URL。已同意者的訪問統計可能與伺服器種植總數不相等，未同意者、阻擋器、網路錯誤、LIFF 不安全 URL 會造成缺口。

## 事件
| GA4 | Meta custom | 定義 |
|---|---|---|
| page_view / play_view | PageView / RinanPlayView | 同意後在安全 Play URL 每文件一次 |
| line_login_click | RinanLineLoginClick | LINE 或網頁登入按鈕 |
| line_ready | RinanLineReady | 確認已登入 |
| plant_select | RinanPlantSelect | 選擇或改選固定六種植物 |
| plant_story_view | RinanPlantStoryView | 點讀故事 |
| plant_submit | RinanPlantSubmit | 有效送出請求 |
| plant_success | RinanPlantSuccess | API 成功回傳 |
| plant_error | RinanPlantError | API 失敗（不含原始錯誤內容） |
| share_intent | RinanShareIntent | 點擊分享照片 |
| share_sheet_complete | RinanShareSheetComplete | 原生分享 Promise resolve，不代表已送達 |
| wall_open | RinanWallOpen | 點擊看牆面，不包含植物唯一 ID |
| plant_again | RinanPlantAgain | 點再種一株 |

## 驗收
1. `cd rinan/frontend && node --test tests/playAnalytics.test.js`；`npm ci && npm run build`（若本專案根目錄未有 lockfile 則使用既有 Vercel 安裝流程）。
2. 無 ID、拒絕、未成年不勾選 Meta 時檢查 Network，不應載入相應 SDK。不同意不影響種植。
3. Preview 使用測試 GA property / Meta Pixel；Google DebugView、Meta Test Events 對照事件。僅在測試環境執行真實種植測試，不污染正式花園紀錄。
4. 測試網址含 LIFF credential、未知參數、/wall、/kiosk、/admin，均不得載入 SDK；切換到牆面後不應出現分析請求；React Router pushState 路由亦會撤回分析授權並重載文件，確保 SDK 不留在投影或後台。
5. 確認所有事件 payload 無 PII、重複 pageview、未同意前事件；驗收成功再 Production 部署。
6. 未開放自動事件、未確認第三方設定與隱私政策、未通過真實網路測試前，不應啟用正式 ID。
