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
| **登入／註冊／登出** | `/login`, `/auth/callback` | 極簡純白登入與註冊頁、支援 **LINE ＋ Facebook ＋ Google 一鍵社群登入**、**英數混合圖形驗證碼** ＋ **Supabase Auth 信箱認證連結**、註冊選擇身分（學員／教練）與台灣 368 行政區；內建 `/privacy` 與 `/terms` 條款頁 |
| **探索首頁** | `/home` | Nike Training 極簡風格（首頁零充值元素）、醒目純淨「日程表」入口、今日剩餘熱量環＋AI 拍照記餐主按鈕、輕量心率／步數／喝水列、OMO 混合預約大卡、點擊區塊展開完整詳情 |
| **全能日程表** | `/schedule` | 週一～週日切換、碳循環排程（高／中／低碳日自動聯動每日熱量與碳水目標）、已預約 OMO 課程與自主訓練紀錄、飲食與喝水、睡眠時數品質、體重／身高／腰臀胸臂圍度追蹤、選用經期週期紀錄與強度建議 |
| **AI 拍照記熱量** | 全站入口 & `/api/ai/analyze-food` | 相機拍照／相簿選圖、前端 Canvas 自動壓縮（長邊 ≤ 1024px / JPEG 0.8）、**Google Gemini (`gemini-2.5-flash`，保留 `GEMINI_VISION_MODEL` 覆寫)** 繁體中文台灣飲食辨識、有 Key 失敗即回饋錯誤不靜默降級、支援勾選刪單品與 `0.5x–2x` 份量倍率即時重算入帳 |
| **找教練＋GPS 雷達** | `/coaches` | 隱私安全 GPS 行政區配對（半徑約 10 公里內，**僅顯示「同區域／鄰近區域」，絕不公開精準座標**）、三層級認證教練（專業教練／達人體格教練／物理治療背景去醫療化之運動傷害預防與姿勢評估）、OMO 實體／線上／混合預約、餘額檢查＋預約扣款與 15%–30% 自動拆帳 |
| **即時視訊互動教室** | `/session/[id]` | 劇院深色介面、主畫面教練視角＋學員子母畫面、麥克風／鏡頭控制、AI 動作矯正即時字幕、倒數計時與課後評分彈窗 |
| **運動筆記與賽事** | `/community` | **台灣公開運動賽事報名專區**（臺北馬拉松、運動筆記全台賽事、伊貝特報名網、萬金石、HYROX 附真實報名連結）＋ **小紅書風格雙欄圖文筆記瀑布流**（支援上傳壓縮照片、`#話題標籤`、內文互動按讚收藏）＋「挑戰成為達人體格教練」審查通道 |
| **課程商城與錢包** | `/store` | 雲集代幣錢包與交易流水抽屜、4 檔階梯儲值（買越多送越多）、月訂閱 VIP 方案（購課 9 折＋免費團課）、課程包購買 |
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
   GEMINI_VISION_MODEL="gemini-2.5-flash"
   ```
3. 啟動開發伺服器：
   ```bash
   npm run dev
   ```
   開啟 http://localhost:3000 即可預覽（桌面版自動以手機比例居中呈現）。

---

## 更新日誌（Changelog）

> 每次版本更新與功能推進皆會同步記錄於此區塊。

### v0.16.1 — 2027-01-01｜禁止重複信箱註冊（後端 Supabase 即時查重 ＋ 空 identities 攔截）
- **後端信箱查重 API（[`src/app/api/auth/check-email/route.ts`](src/app/api/auth/check-email/route.ts)）**：
  - 註冊送出前即時比對 `public.profiles`（不分大小寫）與 `auth.users`（含尚未點擊認證信的待確認帳號），同一組 Email 嚴格禁止重複註冊，同時節省寄信額度。
- **前端雙重防護與引導（[`src/store/useYunjiStore.ts`](src/store/useYunjiStore.ts)、[`src/app/login/page.tsx`](src/app/login/page.tsx)）**：
  - 針對 Supabase 開啟信箱驗證時重複 `signUp` 會靜默回傳空 `identities: []` 的行為加以攔截，立即提示「同一組信箱不可重複註冊」，並提供一鍵帶入信箱跳回登入頁按鈕。

### v0.16.0 — 2027-01-01｜多元社群一鍵登入（LINE ＋ Facebook ＋ Google OAuth 串接 ＋ 隱私權政策與服務條款頁）
- **LINE Login OAuth 2.0 完整後端串接（[`src/app/api/auth/line/route.ts`](src/app/api/auth/line/route.ts)、[`src/app/api/auth/line/callback/route.ts`](src/app/api/auth/line/callback/route.ts)）**：
  - 採用 CSRF `state` Cookie 驗證、LINE Authorization Code 交換與 Profile 讀取；通過驗證後透過 Supabase Admin API 自動建立／查找用戶、綁定 `profiles.line_user_id`，並簽發一次性認證憑證導回 `/auth/callback` 自動完成雲端登入。
  - 已於 Vercel 寫入 `LINE_CHANNEL_ID` 與加密 `LINE_CHANNEL_SECRET`（`sensitive`），並完成 LINE Developers 後台開啟 Web app 與設定 Callback URL。
- **Facebook ＋ Google 一鍵登入與統一認證中繼頁（[`src/app/auth/callback/page.tsx`](src/app/auth/callback/page.tsx)、[`src/app/login/page.tsx`](src/app/login/page.tsx)、[`src/store/useYunjiStore.ts`](src/store/useYunjiStore.ts)）**：
  - 登入頁新增極簡 **LINE 官方綠按鈕**與 **Facebook／Google** 並列快捷按鈕；支援 Supabase 原生 `signInWithOAuth` 與 `/auth/callback` 統一處理 `token_hash`、`code` 與 Hash 回跳，若 Facebook／Google 尚未於 Supabase 填入 App Key 亦提供友善繁體中文提示。
- **合規法務頁面（[`src/app/privacy/page.tsx`](src/app/privacy/page.tsx)、[`src/app/terms/page.tsx`](src/app/terms/page.tsx)、[`src/components/layout/MobileShell.tsx`](src/components/layout/MobileShell.tsx)）**：
  - 新增免登入公開可讀之「隱私權政策」與「服務條款」頁，供 LINE Developers 與 Meta for Developers 審核填入。

### v0.15.2 — 2027-01-01｜註冊與登入流程對齊「信箱認證連結」體驗（點擊認證信連結自動回站登入）
- **登入／註冊引導頁升級（[`src/app/login/page.tsx`](src/app/login/page.tsx)）**：
  - 保留英數混合圖形驗證碼（防機器人驗證），將原本要求輸入 6 位數驗證碼的畫面改為清楚的 **「請至信箱點擊認證連結」** 3 步驟引導頁，明確告知用戶系統寄送的是 `Confirm email address` 認證連結信，不需輸入驗證碼、點擊連結即可開通帳號。
  - 登入頁分頁同步調整為「密碼登入」與「信箱認證連結登入」，並支援 60 秒重寄倒數。
- **認證連結回跳自動登入（[`src/store/useYunjiStore.ts`](src/store/useYunjiStore.ts)）**：
  - `signUp`、`signInWithOtp`、`resend` 全面附帶 `emailRedirectTo` 指向目前站台 `/login`，並在 `hydrateAuth` 加入 `supabase.auth.onAuthStateChange("SIGNED_IN")` 監聽：用戶點擊信箱認證連結回到網站時自動載入雲端帳號並跳轉首頁；同時移除未認證帳號繞過驗證的舊本機 fallback。

### v0.15.1 — 2027-01-01｜登入與註冊雙重真人驗證（圖形英數混合驗證碼 ＋ Supabase 信箱 6 位數 OTP 驗證碼）
- **英數混合圖形驗證碼（[`src/components/auth/AlphanumericCaptcha.tsx`](src/components/auth/AlphanumericCaptcha.tsx)）**：
  - 使用 HTML5 Canvas 動態繪製 5 碼英數混合驗證碼（自動排除易混淆字元 `0 / O / 1 / I / L`），加入隨機旋轉角度、干擾線與雜訊點，支援點擊畫布或「換一張」即時刷新。
  - 密碼登入、信箱驗證碼登入與新帳號註冊全面強制通過圖形驗證碼才可送出，驗證失敗自動刷新驗證碼。
- **Supabase 信箱 6 位數 OTP 驗證流程（[`src/store/useYunjiStore.ts`](src/store/useYunjiStore.ts)、[`src/app/login/page.tsx`](src/app/login/page.tsx)）**：
  - 修正註冊時未完成信箱驗證就直接跳入首頁的問題：開啟 Supabase Email 驗證後，註冊完成自動進入「輸入信箱 6 位數驗證碼」畫面，驗證通過（`supabase.auth.verifyOtp`）才正式登入與寫入雲端檔案。
  - 新增「信箱驗證碼登入（免密碼 OTP）」模式（`signInWithOtp`）與 60 秒倒數「重新發送驗證碼」（`resend`）。
  - 同步將 `/login` 視覺升級為極簡純白風格（大留白、清晰粗體標題），移除示範帳號快速登入區塊以符合正式封測體驗。

### v0.15.0 — 2027-01-01｜封測上線全雲端同步（Supabase Migration 003：日程表／每日習慣／小紅書筆記跨裝置同步 ＋ LINE 綁定欄位預留）
- **Supabase Migration 003（[`supabase/migrations/003_closed_beta_cloud_sync.sql`](supabase/migrations/003_closed_beta_cloud_sync.sql)）**：
  - 於正式專案 `yunji-app` 建立 5 張全新雲端資料表並全面啟用 **Row-Level Security (RLS)** 與索引，通過 Supabase Security Advisors 零 RLS 漏洞驗證：
    - `public.user_schedule_states`：每位會員專屬的週碳循環排程、自主訓練清單、睡眠、身高圍度與經期週期（嚴格限本人讀寫）。
    - `public.daily_habit_logs`：依日期儲存每日 AI 餐食紀錄、喝水、心率與步數（嚴格限本人讀寫）。
    - `public.community_notes`、`public.community_note_likes`、`public.community_note_comments`：小紅書風格社群筆記、按讚與留言（公開可讀、本人寫入刪除，實現 **A 手機發文、B 手機即時看見**）。
  - 於 `public.profiles` 新增 `line_user_id` 唯一欄位，預留 **LINE 官方帳號／LINE Login 綁定與推播通知**整合。
- **前後端全雲端雙向同步（[`src/lib/supabaseCloudSync.ts`](src/lib/supabaseCloudSync.ts)、[`src/store/useYunjiStore.ts`](src/store/useYunjiStore.ts)、[`src/app/api/health/route.ts`](src/app/api/health/route.ts)）**：
  - 登入或重新載入時自動從 Supabase 拉取個人日程表、今日餐食／喝水／心率步數與社群筆記，所有異動皆即時同步寫回雲端（未登入示範帳號亦優雅保留本機體驗）。
  - 修正 `/api/health` 整合狀態檢查，完整回報 Supabase、Gemini AI 與 LINE 串接狀態。

### v0.14.3 — 2027-01-01｜移除全站頂部 Logo 欄、全面拉大留白間距與減法排版、VIP 改為 9 折、商城／教練統一顯示代幣餘額
- **移除每頁頂部品牌 Logo 欄（[`src/components/layout/TopHeader.tsx`](src/components/layout/TopHeader.tsx)、[`src/components/layout/MobileShell.tsx`](src/components/layout/MobileShell.tsx)）**：
  - 學員模式完全移除頂部「雲集 YUNJI」標題列，改以寬鬆原生 App 上緣留白開場（`pt-6 pb-8`），視覺更純粹沉浸。
- **全站拉大留白間距與減法精簡（[`src/app/home/page.tsx`](src/app/home/page.tsx)、[`src/app/coaches/page.tsx`](src/app/coaches/page.tsx)、[`src/app/community/page.tsx`](src/app/community/page.tsx)、[`src/app/store/page.tsx`](src/app/store/page.tsx)、[`src/app/profile/page.tsx`](src/app/profile/page.tsx)、[`src/app/schedule/page.tsx`](src/app/schedule/page.tsx)）**：
  - 全面擴大區塊間距（`space-y-6` / `space-y-7`）與卡片內距（`p-5` / `p-6`），移除多餘副標與重複資訊行，確保每個頁面一屏更寬敞乾淨。
- **VIP 統一改為 9 折 ＋ 商城與教練一致顯示代幣餘額（[`src/data/mockSeed.ts`](src/data/mockSeed.ts)、[`src/app/store/page.tsx`](src/app/store/page.tsx)、[`src/app/coaches/page.tsx`](src/app/coaches/page.tsx)）**：
  - 將 VIP 訂閱方案購課折扣全面調整為 **9 折（10% off）**（同步套用於方案資料、教練單堂顯示價與商城課程包結帳邏輯）。
  - 於「商城」與「教練」頁頂部右側統一放置可點擊檢視流水的「目前代幣餘額」膠囊徽章，首頁與其他頁面持續保持零充值純淨。

### v0.14.2 — 2027-01-01｜日程表再精簡與兩段式訓練快選 ＋ 教練全幅形象照融合卡片
- **日程表精簡化與兩段式訓練項目快選（[`src/app/schedule/page.tsx`](src/app/schedule/page.tsx)）**：
  - 精簡標題、節日條與週碳循環摘要列，減少多餘說明文字讓視覺更清爽。
  - 新增 **兩段式連動快選「新增訓練」**：先選大類（`健身`／`跳舞`／`有氧`／`瑜珈`／`普拉提斯`／`功能訓練`），立即切換對應細項（例如 `健身 → 練腿／練胸／練背／練肩／手臂／核心腹肌`、`跳舞 → Locking／Hip-Hop／K-Pop／Popping／Jazz Funk`），一鍵加入當天日程。
- **教練卡片全幅照片無縫融合（[`src/app/coaches/page.tsx`](src/app/coaches/page.tsx)、[`src/components/coaches/CoachDetailDrawer.tsx`](src/components/coaches/CoachDetailDrawer.tsx)、[`src/lib/coachVisuals.ts`](src/lib/coachVisuals.ts)）**：
  - 保留原有俐落卡片格式，將 `/public/coaches/*.jpg` 專屬教練形象照以全幅漸層遮罩無縫融入卡片底層，學員在列表與預約詳情抽屜都能清楚辨識所選教練。

### v0.14.1 — 2027-01-01｜日程表升級為「每週一次碳循環設定」＋ 台灣／國際特別節日自動標註
- **每週碳循環自動排程（[`src/lib/taiwanHolidays.ts`](src/lib/taiwanHolidays.ts)、[`src/app/schedule/page.tsx`](src/app/schedule/page.tsx)、[`src/store/useYunjiStore.ts`](src/store/useYunjiStore.ts)）**：
  - 改為**每週設定一次**（無需每天重設）：提供常用週配比快捷鈕（經典減脂 `2高/2中/3低`、進階燃脂 `2高/0中/5低`、增肌平衡 `3高/2中/2低`），並支援自訂本週高碳天數／低碳天數（其餘自動為中碳日）與點擊單日微調。
  - 日程表七日週曆與首頁會依本週設定自動標示每天為 `高碳日`／`中碳日`／`低碳日`，並自動聯動對應每日建議熱量與碳水。
- **真實週曆切換 ＋ 台灣與國際特別節日標註**：
  - 日程表新增 `上一週／本週／下一週` 真實日期切換，自動標註元旦、農曆除夕／春節／元宵、西洋情人節、228、清明節、母親節、端午節、父親節、七夕、中秋節、國慶日、萬聖節、感恩節、冬至、平安夜、聖誕節與跨年夜。
  - 遇到特別節日時於週曆與當日橫幅自動標示節日名稱、提供專屬飲食／運動提醒，聚餐型節日亦支援一鍵「聚餐日・設高碳」。

### v0.14.0 — 2027-01-01｜全站框架 1:1 全面替換為 `yunji_ntc_keep_template` 極簡運動範本系統
- **統一外框與導覽系統（[`src/components/layout/MobileShell.tsx`](src/components/layout/MobileShell.tsx)、[`src/components/layout/TopHeader.tsx`](src/components/layout/TopHeader.tsx)、[`src/components/layout/BottomNav.tsx`](src/components/layout/BottomNav.tsx)、[`src/app/globals.css`](src/app/globals.css)）**：
  - 全面對齊 `yunji_ntc_keep_template` 的留白比例（396px 精緻框架、`px-5 py-4` 內距）、純文字「雲集 YUNJI」極簡頂部（移除雜訊方塊圖示與多餘側欄）、去框線柔和灰卡（`#F6F6F7` / 夜間 `#16161A`）與純淨底部五分頁導覽列。
- **五大核心分頁全面無框線化改版**：
  - **首頁（[`src/app/home/page.tsx`](src/app/home/page.tsx)）**：1:1 還原範本視覺比例，保留醒目純淨「日程表」按鈕（無 Emoji）、零充值、AI 拍照熱量環卡、OMO 混合課程深色大卡與橫向探索活動卡。
  - **教練（[`src/app/coaches/page.tsx`](src/app/coaches/page.tsx)）**：改為 NTC 底線三層級分頁＋單排 OMO／附近 10km／真人進駐篩選條＋無框線精簡教練卡，將搜尋／368 區 GPS 定位／六大分類收納至「篩選」抽屜。
  - **商城（[`src/app/store/page.tsx`](src/app/store/page.tsx)）**：全面改為 Keep 風格黑金 VIP 方案卡＋ 2×2 階梯儲值方塊＋精簡續課課包列表。
  - **我的（[`src/app/profile/page.tsx`](src/app/profile/page.tsx)）**：極簡用戶標頭＋心率與步數卡＋FIFO 點數效期明細＋細底線（`divide-y`）極簡功能清單（含完整日程表、教練模式切換、身體數據編輯、外觀色調、分享、管理員後台與登出）。

### v0.12.0 — 2026-12-31｜Nike Training 極簡大改版、全能「日程表」、台灣公開賽事 × 小紅書風格社群與 Gemini 2.5 Flash 對齊
- **首頁極簡與漸進式展開（[`src/app/home/page.tsx`](src/app/home/page.tsx) & [`src/components/layout/TopHeader.tsx`](src/components/layout/TopHeader.tsx)）**：
  - 徹底移除首頁與頂部所有充值、加值與 VIP 推銷元素（商業儲值與 VIP 統一收斂於 `/store`），Logo 旁保持純淨無多餘標籤。
  - 首頁僅保留高焦點三大區塊：**今日熱量環＋AI 拍照識別食物（附輕量心率 BPM／步數／飲水列）**、**今日 OMO 預約課程深色大卡**、以及**探索與活動橫向卡**；點擊任一卡片即可展開對應完整詳情彈窗。
  - 全站中文字體大標題統一採用清晰粗體（`font-bold` / 700），視覺比照 Nike Training Club 乾淨留白節奏。
- **全新全能「日程表」中心（[`src/app/schedule/page.tsx`](src/app/schedule/page.tsx)）**：
  - 將首頁原「每日打卡」升級為高對比醒目純淨「**日程表**」按鈕（無 Emoji），點擊進入獨立 `/schedule` 頁面。
  - 支援週一～週日切換，整合 **碳循環排程（高／中／低碳日自動聯動每日熱量與碳水目標）**、**已預約 OMO 課程與自主訓練紀錄（組數／重量／完成打勾）**、**飲食與喝水**、**睡眠時數與品質**、**體重／體脂／身高與腰臀胸臂圍度**、**心率／步數** 以及可自由開關之 **經期生理週期與訓練強度建議**，並持久化儲存於 `localStorage`。
- **社群全面升級：台灣公開運動賽事 × 小紅書風格雙欄筆記牆（[`src/app/community/page.tsx`](src/app/community/page.tsx) & [`src/data/taiwanEvents.ts`](src/data/taiwanEvents.ts)）**：
  - 移除流水帳式「某某剛吃了什麼／做了什麼」動態。
  - 新增 **台灣公開運動賽事報名專區**（臺北馬拉松、運動筆記全台賽事、伊貝特報名網、萬金石馬拉松、HYROX 體能賽），每張賽事卡皆附真實官網／報名外部連結。
  - 用戶發文全面改版為 **小紅書風格雙欄圖文瀑布流**，支援上傳照片（Canvas 自動壓縮至 1024px）、填寫標題、內文與 `#話題標籤`，支援按 `#標籤` 篩選與點開筆記詳情按讚、收藏、留言。
- **核心規格與模型對齊（[`src/app/api/ai/analyze-food/route.ts`](src/app/api/ai/analyze-food/route.ts) & [`src/data/mockSeed.ts`](src/data/mockSeed.ts)）**：
  - 將 AI 食物視覺辨識預設模型對齊為 **`gemini-2.5-flash`**（保留 `process.env.GEMINI_VISION_MODEL` 覆寫），維持有 Key 失敗必回傳明確錯誤、不靜默退回假資料之防呆機制。
  - 全面檢核並「去醫療化」復健治療師文案，聚焦於物理治療背景之**運動傷害預防與姿勢評估**（標明非醫療行為）。
  - 於 `/store` 與 `/profile` 補充 **FIFO 點數效期優先扣除** 與 **續課降抽成（防跳單）** 說明。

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
