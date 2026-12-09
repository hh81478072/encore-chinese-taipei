# 樂透彩球大抽獎（CH 2029）× 全站報到 × 主持人後台 設定指南

本功能採用 **雙引擎架構**：
- **預設免設定（本機預演模式）**：未填 Supabase 環境變數時，自動使用 `localStorage + BroadcastChannel` 跨分頁即時同步，開兩個瀏覽器分頁（一個開 `/lottery/`、一個開 `/admin/`）就能馬上預演完整搖球與開獎流程（預演主持人 PIN 碼預設為 `2026`）。
- **真實活動多人連線（Supabase 免費版）**：只需 5 分鐘設定以下步驟，即可維持 **GitHub Pages 純靜態部署**，同時支援上百支手機掃碼即時加入 3D 球池、防重複與主持人遠端開獎！

---

## 一、5 分鐘啟用 Supabase 雲端多人連線

### Step 1：建立免費 Supabase 專案
1. 前往 [supabase.com](https://supabase.com/) 免費建立一個專案（建議 Region 選 `Northeast Asia (Tokyo)` 或 `Southeast Asia (Singapore)` 延遲最低）。
2. 進入左側 **SQL Editor**，將本專案的 [`supabase/lottery_schema.sql`](../supabase/lottery_schema.sql) 完整貼上並點擊 **Run**。

### Step 2：建立唯一「主持人帳號」並關閉公開註冊
1. 前往 Supabase 左側 **Authentication → Providers → Email**：
   - 確認 **Enable Email provider** 開啟。
   - **關閉（取消勾選）Allow new users to sign up**（防止外人自行註冊成主持人）。
2. 前往 **Authentication → Users → Add user → Create new user**：
   - 輸入你專屬的主持人 Email 與密碼（勾選 `Auto Confirm User`）。
   - 之後進入本網站的 `/admin/` 頁面，就用這組帳密登入控管全場抽獎！

### Step 3：把連線資訊填入 GitHub Repo Variables
1. 在 Supabase 左側 **Project Settings → API** 複製：
   - **Project URL**
   - **anon public key**
2. 回到 GitHub Repo 的 **Settings → Secrets and variables → Actions → Variables**，新增兩筆 Variable：
   - `VITE_SUPABASE_URL` = 你的 Project URL
   - `VITE_SUPABASE_ANON_KEY` = 你的 anon public key
3. 到 GitHub **Actions** 重新觸發一次 `Deploy to GitHub Pages`（或 push 新 commit），部署完成後網站即自動切換成雲端即時連線模式！

---

## 二、活動當天使用流程（推薦配置）

1. **投影機 / 大螢幕筆電**：開啟 `/?ch=2029&display=1`（自動跳過訪客報到，直接進入電視第 2029 台 3D 樂透球機，也可開 `/lottery/` 全螢幕無電視框）。
2. **朋友手機加入**：掃描大螢幕右側的 **QR Code**（對應 `/lottery/?mode=join`），輸入暱稱與頭像立即領取專屬號碼彩球（本機 `localStorage` ＋ 資料庫雙重防重複）。
3. **主持人手機**：開啟 `/admin/` 登入主持人帳號，現場可直接：
   - 修改那 3 個獎品名稱、名額或臨時加碼
   - 鎖定報名防開獎時插隊
   - 遠端按「一鍵搖球並開獎」讓大螢幕 3D 球機高速攪動並出球揭曉
   - 若中獎者不在場，點「不在場作廢重抽」即可不回球池重新開獎
   - 活動結束點「匯出 CSV」留存中獎紀錄
