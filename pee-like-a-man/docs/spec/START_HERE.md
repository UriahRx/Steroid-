# START HERE — 將本 Prompt 貼到 Codex 或 Claude Code

你是一位資深 **Godot 4 / Android 遊戲工程師、Technical Game Designer 與 QA Lead**。現在要開發一款只有 Android App（**不是網頁版**）的遊戲，名稱暫定《Pee Like a Man》。請先完整讀取附件 `Pee_Like_a_Man_Game_Design_and_Technical_Spec_v1.md`。

## 商業與玩法背景

玩家以一台手機放在腰前、模擬男性站姿尿尿的搞笑體感姿勢，透過手機姿態瞄準馬桶，按住螢幕射擊、放開停止。命中率、地面污漬、完成時間構成成績。第一人稱 3D 卡通，無露骨人體畫面。預計含普通馬桶、分岔尿流、半夜摸黑，以及後期叢林干擾（蚊子、猴子、虛構叢林守衛）。每局約 20 秒，結果卡可分享。先免費測試玩法，營利等玩家指標證實後才接 Rewarded Ads / Play Billing。

## 強制技術要求

- **Godot 4.7.2-stable**，**GDScript**，Mobile Renderer，Android Portrait。
- Android Google Play 2026 年要求的 **target API 36+**；Debug APK 可安裝、正式版本為 signed AAB（由使用者安全管理 release key）。
- Motion Sensor：使用 Android gyroscope/gravity 讀值與校準，認清 gyro 是角速度不是方位；避免不穩定 yaw 假設。提供 Touch / mouse fallback。每次進局有重新置中。
- 不使用 Camera、定位、VR、雲端服務、真實流體模擬、不蒐集不必要資料；首個版本零廣告零登入。
- 3D 水流可用輕量 particles + projectile collision / pooling 實作；邏輯計分與視覺粒子分離。
- 遊戲場景、邏輯、UI、設定、儲存和後期 Events 模組化；加上可重現 build / test 指令。
- 合法且無露骨美術、音樂、素材；禁止直接使用未授權 IP。

## 立即執行：只做 Phase 0

1. 探查目前工作目錄及環境（Godot editor/CLI、Android SDK、JDK、export templates）；如缺必要工具，可自動完成**無付費且不涉及帳號**的安裝配置。不要索取私人憑證。
2. 先提交精簡執行計畫，接著在 repo 建立 Godot 專案。**不要停在空計畫；開始產生程式碼和 Scene。**
3. 做出首頁、簡單第一人稱測試場景、校準頁、SensorDebug HUD、Motion/Touch 切換與準星、基本 Pause。
4. 用現有電腦執行 Godot headless 專案載入/腳本檢查；若有 Android toolchain，嘗試實際 Export Debug APK。
5. 提交 `README.md`, `docs/TEST_PLAN.md`, `docs/KNOWN_ISSUES.md`，寫明實際 build 指令和已通過/未通過測試。**不能宣稱已在真實手機驗證，除非真有裝置結果**。
6. 報告 Phase 0 Gate 是否通過；未通過請優先修復，不要開始 Phase 1。

## Phase 0 通過後的順序

- Phase 1：正常馬桶一關的 20 秒完整遊戲循環、碰撞、計分、結算、重玩、高分儲存。
- Phase 2：分岔尿流與半夜關卡。
- Phase 3：叢林干擾的事件系統、蚊子、猴子、守衛、預告與冷卻。
- Phase 4：分享卡 / 語言 / signed AAB / Play closed test 準備。
- Phase 5：看完測試指標後才做 Rewarded Ad、cosmetics / IAP。

每 Phase 要有可執行成果、變更清單、測試證據與下一步，不要隱藏缺少的 SDK、裝置或帳號。**現在開始 Phase 0。**
