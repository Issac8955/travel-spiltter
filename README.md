✈️ 旅行分賬 App (Travel Split App)

一個專為手機單手操作設計、極簡暖黃色卡片風格嘅多幣種旅行分賬 Web App / PWA。幫你同旅伴喺 10 秒內完成記帳、自動換算匯率，並用最簡單嘅方式化簡債務，一鍵複製結算結果分享去 WhatsApp / Signal。

✨ 核心功能

多旅行管理與防混淆邀請碼：支援建立多個旅行團、側邊欄快速切換，自動產生 6 位防混淆邀請碼（剔除 0, O, 1, I）。

加入前選擇／建立身份：朋友輸入邀請碼後，可直接揀選現有名單或即場新增自己，自動鎖定個人視角。

多幣種與精準運算：支援 HKD、JPY、KRW，全系統採用整數 Minor Units 運算，徹底杜絕浮點數誤差。

智慧匯率記憶：切換外幣時自動預填上次使用匯率，每筆支出獨立鎖定當下匯率。

彈性分攤方式：支援「平均分攤（一鍵全選／清空）」及「自訂金額分攤」，配合確定性四捨五入確保總結餘永等於 0。

每日花費視覺化：暖黃色直條圖支援即時切換「我的每日花費」與「群組每日花費」。

債務最小化與一鍵還款：透過貪婪演算法將債務化簡為最少轉帳次數，支援「標記已還款 (Settle Up)」及一鍵複製 WhatsApp 結算文字。

安全防誤刪 (Soft Delete)：刪除單筆支出或整個旅行均採用軟刪除機制，保障資料安全。

PWA 手機體驗：適配 iPhone Safe Area，支援「加入主畫面 (Add to Home Screen)」。

🛠️ 技術架構 (Tech Stack)

前端框架：Next.js (App Router) + React + TypeScript

樣式與圖表：Tailwind CSS v4 + Lucide Icons + Recharts

後端與資料庫：Next.js Route Handlers + MongoDB + Mongoose

資料驗證：Zod

