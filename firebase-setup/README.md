# design02：Google 登入與管理員後台

此分支保留現有工程頁面，新增 Google 登入、登入狀態檢查、會員名單與登入歷史。先設定 Firebase 再發布。

1. Firebase 專案 Sup01（sup01-93541）→ 安全性 → Authentication → 開始使用 → Sign-in method → Google → 啟用；選擇支援電子郵件並儲存。
2. Authentication → Settings → Authorized domains → Add domain → `amm860122-ctrl.github.io`（不加 https、斜線或 design02.github.io 路徑）。GitHub Pages 同一 host 的其他專案也共用原點；不使用其他不可信網站或腳本。
3. 資料庫和儲存空間 → Firestore Database → 建立資料庫 → Standard / Production mode。區域建立後不宜任意更改。Firestore 規則分頁，確認為此新專案，再用 `firebase-setup/firestore.rules` 全部取代初始規則並發布。若已有其他應用使用的規則，需先合併，不可直接覆蓋。
4. Google 登入測試：合併後訪問 login.html，使用自己的 Google 帳號登入。頁面須能儲存初次登入紀錄；若失敗檢查 Google provider、授權網域、規則。
5. Firebase Authentication → Users，找到指定管理員 Google 信箱，複製其 UID。Firestore Database → Data → Start collection：Collection ID = admins；Document ID = **管理員 UID**（不是 email）；新增欄位 enabled，類型 boolean，值 true。管理員資料只由 Firebase 控制台維護，網站沒有自動升級管理員的能力。
6. 開啟 admin.html，確認會員清單與歷史登入紀錄。一般 Google 帳號登入 admin.html 應顯示無管理員權限。以無痕視窗直接開啟所有功能頁面應要求先登入，並確認登入後返回原始頁面。

## 限制
- GitHub Pages 的 HTML、圖說、照片及靜態檔案本身仍公開；前端登入檢查不能真正限制下載原始碼。不要放機密/個資，不要把實際查驗資料交給未授權的人。已有文件若包含敏感資料，評估移除與 Git 歷史處理，日後改用具真正身分驗證的後端及受保護儲存。
- 原本工程紀錄仍使用各頁既有的本機儲存機制與資料鍵，沒有自動同步或按 Google 帳號隔離。多個 GitHub Pages 專案的來源相同，瀏覽器 localStorage 可能共用。暫時僅用測試資料；不同使用者用各自瀏覽器設定檔。
- 登入紀錄以 Firebase 驗證權杖的 auth_time 去重；伺服器寫入時間與驗證時間分開。刷新頁面不重複計數。裝置是瀏覽器推估；免費前端記錄不保證捕捉刻意繞過應用程式的每次 Google 驗證。若需要完整稽核，另規劃可信後端/Identity Platform 及費用。
- 本分支不啟用 Analytics，不改原本工程資料，不要求 Cloud Storage / Blaze。Google 登入用按鈕觸發彈出視窗；手機若封鎖須允許彈出視窗，或在 Safari / Chrome 正常頁面開啟。
