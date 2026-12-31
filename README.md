# 雲集 YUNJI APP｜你的口袋健身房＋隨身智能教練

[![Live Demo](https://img.shields.io/badge/Live%20Demo-yunji--kappa.vercel.app-FF5500?style=for-the-badge)](https://yunji-kappa.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-15%20App%20Router-111111?style=for-the-badge)](https://nextjs.org)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20Auth%20%2B%20RLS-10B981?style=for-the-badge)](https://supabase.com)
[![Gemini AI](https://img.shields.io/badge/Google%20Gemini-AI%20Food%20Vision-4285F4?style=for-the-badge)](https://ai.google.dev)

> **雲集 YUNJI APP** 是一個以「OMO 線上線下整合 ＋ 社群打卡 ＋ 三層級教練生態圈 ＋ AI 拍照熱量辨識」為核心的 Mobile-First 雲端健身平台（繁體中文 zh-TW）。

- **線上正式網址**：https://yunji-kappa.vercel.app
- **GitHub 儲存庫**：https://github.com/github212410368/YUNJI
- **視覺設計語言**：Template A｜純白極簡運動風（`#FFFFFF` 主底色、`#F5F6F8` 卡片灰、`#111111` 主文字、`#FF5500` 電光橘單一強調色；視訊教室採獨立劇院深色模式）

---

## 核心功能一覽

| 模組 | 路由 | 功能亮點 |
| --- | --- | --- |
| **登入／註冊／登出** | `/login` | 類 Facebook 俐落登入頁、支援 **Supabase Auth 真人註冊與跨裝置登入**、一鍵示範帳號體驗、註冊選擇身分（學員／教練）與所在行政區 |
| **探索首頁** | `/home` | 今日熱量儀表板（已攝取／目標／剩餘 kcal ＋ 蛋白質／碳水／脂肪進度條）、每日喝水與連續打卡、六大運動快選、依目標智能推薦教練、合作夥伴入口 |
| **AI 拍照記熱量** | 全站浮動入口 & `/api/ai/analyze-food` | 相機拍照／相簿選圖、前端 Canvas 自動壓縮（1024px / JPEG 0.8）、雷射掃描動畫、**Google Gemini (`gemini-3.5-flash-lite`)** 繁體中文台灣飲食辨識（便當／健康餐盒／手搖飲／麵食）、支援勾選品項與 `0.5x–2x` 份量倍率即時重算 |
| **找教練＋GPS 雷達** | `/coaches` | 隱私安全 GPS 行政區配對（半徑約 10 公里內，**僅顯示「同區域／鄰近區域」，絕不公開精準座標**）、**全部／熱門教練／明星教練／附近區域／真人進駐**五大精選篩選、三層級認證教練、即時在線篩選、餘額檢查＋預約扣款與 15%–30% 自動拆帳 |
| **即時視訊互動教室** | `/session/[id]` | 劇院深色介面、主畫面教練視角＋學員子母畫面、麥克風／鏡頭控制、AI 動作矯正即時字幕、倒數計時與課後評分彈窗 |
| **社群與挑戰賽** | `/community` | 每日喝水打卡、拍照卡路里／訓練心得動態牆、按讚留言、30 天減脂／居家核心挑戰賽排行榜、「挑戰成為達人體格教練」申請表單 |
| **課程商城與錢包** | `/store` | 雲集代幣錢包與交易流水抽屜、4 檔階梯儲值（買越多送越多）、月訂閱方案（購課 85 折＋免費團課）、課程包購買 |
| **個人中心與 AI 顧問** | `/profile`, `/ai-advisor` | 身體數據／熱量與蛋白質目標編輯、預約課表、安全登出、Phase 2 AI 智能健身顧問預覽 |
| **教練模式工作台** | `/coach`, `/coach/courses`, `/coach/earnings` | 頂部一鍵切換 `用戶 | 我是教練`；查看客戶預約排程（確認／完成／取消）、**附近學員隱私安全雷達（一鍵發送試課邀請）**、**我的公開教練檔案編輯上架（真人進駐）**、課程管理與 15%–30% 平台拆帳收益報表 |

---

## 技術架構與資料儲存

- **前端框架**：Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS + Lucide Icons + Zustand
- **雲端資料庫與身分驗證**：**Supabase PostgreSQL + Supabase Auth + Row-Level Security (RLS)**（專案 `yunji-app`，東京節點 `ap-northeast-1`）
  - `public.profiles`：用戶個人與健康檔案（RLS 限本人讀寫）
  - `public.coach_directory`：真人註冊與公開教練名單（僅存行政區標籤，絕無精準定位；公開可讀、RLS 限本人編輯）
  - `public.learner_directory`：附近學員隱私雷達（僅存暱稱、目標與行政區標籤；RLS 限本人更新）
  - `public.session_bookings`：雲端預約帳本（RLS 限本人讀寫）
  - `private.handle_new_auth_user()`：於非公開 `private` schema 建立的 `AFTER INSERT ON auth.users` 觸發器，新用戶註冊當下即自動寫入 `profiles` 與對應教練／學員名單
- **AI 視覺辨識**：`@google/genai` + Structured Output (`responseSchema`)
- **部署與分享**：Vercel Production + PWA (`public/manifest.json` & `public/icon.svg`)

---

## 本地開發與環境變數

1. 安裝相依套件：
   ```bash
   npm install
   ```
2. 複製 `.env.example` 為 `.env.local` 並填入以下環境變數：
   ```env
   NEXT_PUBLIC_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_YOUR_KEY"
   GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
   GEMINI_VISION_MODEL="gemini-3.5-flash-lite"
   ```
3. 啟動開發伺服器：
   ```bash
   npm run dev
   ```
   開啟 http://localhost:3000 即可預覽（桌面版自動以手機比例居中呈現）。

---

## 更新日誌（Changelog）

> 每次版本更新與功能推進皆會同步記錄於此區塊。

### v0.13.1 — 2026-12-31｜還原首頁／社群／商城／個人中心完整版面與課表，保留新版「找教練」大圖設計
- 保留 **v0.12.0 全新「找教練」頁面**（2×2 清楚標示用途下拉選單 ＋ 16:9 棚拍大圖卡片 ＋ 地區膠囊）與極簡頂部導覽列。
- 還原探索首頁（`/home`）、社群（`/community`）、商城（`/store`）與個人中心（`/profile`）之完整內容、今日餐點紀錄列、預約排程／視訊教室入口與打卡工具列。

### v0.13.0 — 2026-12-31｜全站五大分頁極簡留白重構（乾淨俐落、只留重點）
- **探索首頁（[`src/app/home/page.tsx`](src/app/home/page.tsx)）**：收斂為 4 大核心區塊（時段問候、今日熱量與喝水焦點卡、AI 菜單與訓練排課入口、目標下拉選單＋16:9 大照片推薦教練），移除冗餘廣告與多餘橫向標籤列。
- **社群打卡（[`src/app/community/page.tsx`](src/app/community/page.tsx)）**：改為「1 行極簡喝水列 ＋ 雙分頁（動態牆｜挑戰與轉教練）」，動態分類改用單一清楚下拉選單，排行榜預設收合。
- **課程商城（[`src/app/store/page.tsx`](src/app/store/page.tsx)）**：改為「精簡錢包條 ＋ 三分頁（代幣儲值｜月訂閱｜精選課程）」，精選課程導入 2 欄標示明確下拉選單與 16:9 攝影大圖卡片。
- **我的中心（[`src/app/profile/page.tsx`](src/app/profile/page.tsx)）**：整合為俐落個人檔案＋三項身體數據、分組式設定清單（教練模式切換、外觀色調、AI 規劃師、分享 App）、預約課表與登出按鈕。
- **懸浮按鈕減法（[`src/components/layout/MobileShell.tsx`](src/components/layout/MobileShell.tsx)）**：`拍照記熱量` 浮動按鈕僅於首頁與社群出現，避免遮擋找教練、商城與個人頁面卡片。

### v0.12.0 — 2026-12-31｜找教練頁全面視覺翻新（標示明確的下拉選單 ＋ 16:9 攝影大圖教練卡片）
- **六大運動分類攝影大圖封面（`public/coaches/*.jpg` & [`src/lib/coachVisuals.ts`](src/lib/coachVisuals.ts)）**：
  - 新增健身重訓、HIIT 有氧、瑜珈、普拉提斯、塑形舞蹈與物理復健共 6 張 16:9 商業級棚拍大圖，對應呈現於每位教練卡片上方。
- **極簡清楚的「找教練」版面重構（[`src/app/coaches/page.tsx`](src/app/coaches/page.tsx)）**：
  - 移除原先堆疊的 7 層雜亂篩選標籤列，全面收斂為 **「右上角地區膠囊（可展開全台 22 縣市／368 區與 GPS 定位）＋ 2×2 清楚標示用途的下拉選單（精選推薦／教練層級／運動項目／連線狀態）」**，讓用戶一眼明白每個框框的用途。
  - 每張教練卡片改為 **大照片視覺卡片**：封面疊加教練姓名、認證勾勾、評分、單堂定價與單一焦點徽章，下方僅保留精簡兩行核心資訊（區域距離、最快時段、一句亮點與「查看與預約」按鈕），點擊即開啟完整詳情與預約抽屜。

### v0.11.1 — 2026-12-26｜頂部導覽列極簡化整理
- 精簡 [`src/components/layout/TopHeader.tsx`](src/components/layout/TopHeader.tsx) 與 [`src/app/home/page.tsx`](src/app/home/page.tsx) 頂部區域：移除頂部雜亂的「用戶／我是教練」切換器、分享鈕與月亮色調鈕，僅保留乾淨的 **「雲集 YUNJI」品牌標誌 ＋ 代幣餘額徽章**，讓整體版面更俐落清爽。
- 將「切換教練工作台」「外觀色調（自動晝夜／日間白／夜間黑）」與「分享 App」統一收納至 **我的（`/profile`）** 頁面。

### v0.11.0 — 2026-12-26｜晝夜隨時間自動切換色調、動態時段問候與 Gemini AI 客製菜單／訓練規劃師
- **動態時段問候與晝夜自動色調切換（[`src/lib/timeGreeting.ts`](src/lib/timeGreeting.ts) & [`src/app/globals.css`](src/app/globals.css)）**：
  - 依本地真實時間自動顯示 **早安 (`05:00–11:59`) / 下午好 (`12:00–17:59`) / 晚上好 (`18:00–22:59`) / 夜深了 (`23:00–04:59`)** 與專屬激勵文案（例如「準備好一早起來喚醒今天的精神了嗎？」）。
  - 介面自動於白天（`06:00–17:59`）切換為**日間純白極簡模式**、晚間（`18:00–05:59`）切換為**夜間極致深色護眼模式**；頂部導覽列與首頁亦提供一鍵切換（自動／日間白／夜間黑）。
- **真實 Gemini AI 飲食菜單與週訓練課表規劃師（[`src/app/api/ai/plan-coach/route.ts`](src/app/api/ai/plan-coach/route.ts) & [`src/app/ai-advisor/page.tsx`](src/app/ai-advisor/page.tsx)）**：
  - 用戶可選擇目標（減脂／增肌／健身塑形／復健／健康維護）、微調身高體重體脂、每週天數、時長、場地器材、台灣飲食偏好並自由輸入客製需求。
  - 由 `gemini-3.5-flash-lite` Structured Output 即時產出每日建議熱量與 P/C/F 營養素、**台灣實戰一日四餐配餐菜單**（含外食替代建議）及**每週專屬訓練課表**（動作、組數次數、休息秒數、發力提示），並支援 **一鍵套用為首頁每日熱量目標** 與分享到社群動態牆。
  - 於探索首頁（`/home`）加入顯眼的 **AI 專屬飲食菜單＆訓練排課** 快捷入口與 3 個熱門預設情境晶片。

### v0.10.0 — 2026-12-26｜全站資安加固（HTTP 安全標頭、CSP、API 限流防刷爆與 Vercel WAF 防火牆）
- **HTTP 安全標頭與 CSP（[`next.config.ts`](next.config.ts)）**：
  - 關閉 `X-Powered-By` 標頭，新增全站 `Strict-Transport-Security (HSTS)`、`X-Frame-Options: DENY`（防點擊劫持）、`X-Content-Type-Options: nosniff`、`Referrer-Policy`、`Permissions-Policy`（相機／麥克風／GPS 僅限本網域使用）以及 `Content-Security-Policy (CSP)` 白名單防護。
- **API 層防護模組（[`src/lib/server/security.ts`](src/lib/server/security.ts)）**：
  - 實作同源驗證（`isAllowedOrigin` 防跨站盜連）、IP 頻率限制（`checkRateLimit`）與圖片上傳格式白名單＋ 4MB 容量上限檢查（`validateImageUpload`）。
  - 全面套用至 `/api/ai/analyze-food`（每分鐘 10 次／IP、4MB 上限防刷爆 Gemini 帳單）、`/api/directory`、`/api/coach-applications` 與 `/api/admin/overview`。
- **Vercel WAF 防火牆規則（分階段安全上線）**：
  - 已透過 `vercel firewall` 暫存兩條邊緣防護草案（`Monitor exploit probes` 監控漏洞掃描路徑、`Rate limit AI food scanner` 邊緣節點限流），先以 `log` 模式供確認流量後一鍵發布生效。

### v0.9.0 — 2026-12-26｜老闆專屬營運管理後台（`/admin`）、真實轉教練雲端審核與認證教練權限把關
- **Supabase Migration 002（RBAC 安全權限升級）**：
  - 建立 `private.admin_emails`（設定最高管理員為 `yunji.gym@gmail.com`）與 `private.is_yunji_admin()` 權限函式。
  - 建立 `public.coach_applications` 雲端審核佇列資料表，並為 `public.profiles` 新增 `is_admin`、`is_verified_coach`（含防自我提權保護觸發器），為 `public.coach_directory` 新增 `is_published` 上下架控制。
  - 更新註冊觸發器 `private.handle_new_auth_user()`：一般用戶註冊選「我是教練」將自動建立 `PENDING` 審核單送入後台，避免未審核帳號直接上架。
- **建立營運總控後台 [`src/app/admin/page.tsx`](src/app/admin/page.tsx) 與 [`src/app/api/admin/overview/route.ts`](src/app/api/admin/overview/route.ts)**（僅 `yunji.gym@gmail.com` 可見入口與存取，電腦版自動展開寬螢幕操作）：
  - **審核中心**：查看全台轉教練申請，一鍵 **「✅ 核准並上架教練」**（自動解鎖該帳號老師工作台並上架公開名片）或 **「❌ 退回補件」**。
  - **教練總管**：內建中文「手動新增合作教練」表單（含全台灣 22 縣市 / 368 區選擇器），並可一鍵切換 **🔥 熱門教練 / ⭐ 明星教練 / 👁️ 公開上架或暫停下架**。
  - **老師後台總覽**：老闆視角一次檢視所有老師排程、平台 15%–30% 服務費與老師實得淨額。
  - **會員資料**：即時讀取 Supabase `public.profiles` 註冊會員與認證狀態，附原始資料表快捷入口。
- **認證教練權限把關**：未審核通過之一般學員切換至「我是教練」(`/coach`) 將顯示資格審核狀態與快速申請表單，核准後自動解鎖完整老師工作台。

### v0.8.0 — 2026-12-26｜全台灣 22 縣市 × 368 鄉鎮市區「兩段式聯動地區選擇器」
- 新增 [`src/data/taiwanRegions.ts`](src/data/taiwanRegions.ts) 完整收錄 **全台灣 22 縣市（含離島澎湖／金門／連江）、368 個鄉鎮市區**與中心點座標。
- 升級 [`src/lib/geo.ts`](src/lib/geo.ts) GPS 模糊區域對應引擎，支援全台 368 區自動配對約 10 公里內附近區域，持續維持「不公開精準座標」的隱私保護原則，並 100% 向下相容既有行政區 ID。
- 新增共用 [`src/components/ui/TaiwanRegionSelector.tsx`](src/components/ui/TaiwanRegionSelector.tsx) 兩段式聯動下拉選單（先選 `??市／縣` → 自動聯動該縣市所有 `??區／鄉／鎮`），全面整合至：
  - 註冊頁（`/login`）
  - 找教練隱私 GPS 定位列（`/coaches`）
  - 教練工作台附近學員雷達（`/coach`）
  - 教練公開檔案編輯器（`/coach/courses`）

### v0.7.0 — 2026-12-26｜Supabase 雲端資料庫＋跨裝置真人註冊同步＋README 自動維護
- **建立 Supabase 雲端專案 `yunji-app`**（東京節點 `ap-northeast-1`），完成 PostgreSQL 資料表建置與全表 Row-Level Security (RLS) 安全政策，通過 Supabase Security Advisors 零漏洞驗證。
- **接通真實 Supabase Auth 與跨裝置同步**：
  - 新增 [`src/lib/supabase.ts`](src/lib/supabase.ts) 瀏覽器／伺服器雙端客戶端與型別轉換層。
  - 升級 [`src/app/api/directory/route.ts`](src/app/api/directory/route.ts) 直接讀寫 Supabase PostgreSQL (`public.coach_directory` & `public.learner_directory`)，實現 **A 手機註冊教練，B 手機立刻看得到**。
  - 升級 [`src/store/useYunjiStore.ts`](src/store/useYunjiStore.ts) 與 [`src/app/login/page.tsx`](src/app/login/page.tsx) 串接真實 `signUp` / `signInWithPassword` / `signOut` 及雲端個人檔案載入。
- **建立完整 `README.md` 與更新日誌**，並同步配置 Vercel 線上環境變數與推送至 GitHub。

### v0.6.0 — 2026-12-26｜隱私安全 GPS 區域雷達、真人進駐名單與熱門／明星教練
- 新增 [`src/lib/geo.ts`](src/lib/geo.ts) 台灣主要行政區與約 10 公里（單區＋相鄰區）隱私安全配對引擎，GPS 經緯度僅於前端即時換算行政區標籤（預設新北市淡水區），**絕不儲存或公開精準位置**。
- 升級 `/coaches`（找教練）：加入頂部隱私 GPS 定位列、行政區切換器、以及 **全部 / 熱門教練 / 明星教練 / 附近區域 / 真人進駐** 五大精選頁籤。
- 升級教練模式：`/coach` 新增 **附近學員雷達** 與一鍵 **發送試課邀請**；`/coach/courses` 新增 **我的公開教練檔案（真人進駐）** 即時編輯上架功能。

### v0.5.0 — 2026-12-26｜登入註冊登出系統＋雙角色全域切換（用戶 ⇄ 我是教練）
- 新增 [`src/app/login/page.tsx`](src/app/login/page.tsx) 登入／註冊頁面與 Auth Guard 守衛機制，支援既有帳號登入、新用戶註冊、一鍵體驗示範帳號，以及於 `/profile` 安全登出。
- 實作頂部 **`用戶 | 我是教練`** 全域模式切換器與動態底部導覽列：
  - 教練模式專屬頁面：`/coach`（客戶預約排程總覽與狀態管理）、`/coach/courses`（負責課程與新增課程）、`/coach/earnings`（收益與 15%–30% 平台拆帳統計）。

### v0.4.0 — 2026-12-24｜Template A 純白極簡運動重設計、PWA 化與 Vercel 線上部署
- 全面翻新全站視覺為 **Template A｜純白極簡運動風格**（高對比俐落白底＋單一電光橘 `#FF5500` 點綴；`/session/[id]` 維持獨立劇院深色主題）。
- 加入 PWA Manifest、品牌圖示與頂部一鍵「分享」按鈕，並成功部署至 Vercel 正式站 https://yunji-kappa.vercel.app 。

### v0.3.0 — 2026-12-11｜Gemini AI 拍照識別食物與自動熱量入帳
- 建立 [`src/app/api/ai/analyze-food/route.ts`](src/app/api/ai/analyze-food/route.ts) 串接 `@google/genai` (`gemini-3.5-flash-lite`) Structured Output 辨識台灣常見飲食並計算三大營養素，含無金鑰 Demo 降級與有金鑰詳細錯誤回饋。
- 新增前端 Canvas 圖片壓縮、雷射掃描動畫、品項勾選與 `0.5x–2x` 份量倍率重算，並於 `/home` 加入今日熱量環形圖與 P/C/F 進度條。

### v0.2.0 — 2026-12-11｜完整六大資料模型、五大核心頁面、視訊教室與商業拆帳
- 建立 `types/yunji.ts`、`data/mockSeed.ts`、`useYunjiStore.ts`、Prisma Schema 與 11 支後端 API Route 骨架。
- 完成 `/home`、`/coaches`、`/session/[id]`、`/community`、`/store`、`/profile`、`/ai-advisor` 全閉環互動與 375px 行動端 E2E 驗收。

### v0.1.0 — 2026-12-11｜專案初始化與 Design System
- 初始化 Next.js App Router + TypeScript + Tailwind CSS + Lucide Icons 架構、建立色彩系統、共用 UI 元件庫與固定底部五大頁面導覽列。
