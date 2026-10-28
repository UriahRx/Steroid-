# Pee Like a Man — Game Design Document + Technical Specification

**版本**：v1.0（2026-10-28）  
**用途**：交給 Claude Code / Codex 執行的產品、設計、工程與商業規格書  
**發行平台**：Android 原生 App（Google Play）；非網頁版  
**產品定位**：全年齡傾向、第一人稱、幽默的 3D 手機體感瞄準遊戲  
**開發策略**：先做可安裝 APK 的 Vertical Slice；以實機測試做去留決策，再擴張內容和變現

> **執行原則**：這是可執行規格，不是要求 AI agent 立刻一次完成所有內容。依照「Phase / Gate」逐階段實作，成功編譯並測試後才進下一階段。文中的數值為初始設計參數，未經玩家驗證，應放在可調整的設定資源，不可硬寫死。

---

## 0. 給 AI agent 的首要指令

1. 使用 **Godot 4.7.2-stable、GDScript、Godot 3D Mobile renderer**。除非遇到相容性障礙，勿升級到 beta 版。將最終實際版本記錄於 README。
2. **Android 專用**：必須可以本機輸出 Debug APK；Google Play 發行版以已簽署 AAB 為最終交付；發布時 `targetSdkVersion >= 36`。
3. 建立 Git repository、可重現專案結構、README、CHANGELOG、`docs/TEST_PLAN.md`、`docs/KNOWN_ISSUES.md`；每個 Phase 都留下可執行交付與驗收證據。
4. 先做 **一個可玩的正常馬桶關卡**。**不要一開始就做廣告 SDK、帳號、雲端、多人、排行榜、整包關卡或複雜真實水流模擬**。
5. 體感輸入必須提供感測器校準、靈敏度、左右手適配、Touch fallback，以及無法取得感測器時的清晰提示。
6. 真實設備上的體感操作，需做 **握在腰前是否看得清螢幕** 的第一輪可用性測試；若不通過，優先提供「舒適模式」（手機持於胸前、同樣用動作瞄準），而非堅持原姿勢。
7. 美術維持非露骨卡通風格：不顯示生殖器官、裸露人物或寫實排泄特寫。命名與內容應考量 Google Play 審核。
8. **不得聲稱完成 APK、通過測試、可上架或整合廣告，除非確實產出可檢查的檔案或結果**。缺少 SDK、簽章、實機或測試者則記錄阻塞，不要假裝已完成。

---

## 1. 背景、願景、商業假設

### 1.1 起源

原始構想為：讓沒有男性站姿排尿經驗的玩家，以第一人稱和手機動作控制，體驗「瞄準、分岔、反彈、突然被干擾」等搞笑困難。玩家把**一台手機**放在腰前模仿姿勢，按住螢幕啟動尿流，傾斜或轉動手機改變方向，目的是避免噴到馬桶或目標外面。玩法可擴充「叢林上廁所」與猴子、蚊子、虛構叢林守衛的突發干擾。

### 1.2 產品承諾

「只要 20 秒，你就知道瞄準有多難。」遊戲內一局 15–30 秒、操控易懂、結果好笑、可分享成績卡。

### 1.3 使用者與傳播

- 18–35 歲偏好短遊戲、派對、朋友挑戰、短影片的玩家；**此為初步目標客群假設**，並非經市場調查證實。
- 單人離線模式，可在朋友或伴侶旁邊玩；比拼命中率、污染量、搞笑失誤。
- 增長策略：分享「本局成績卡」，不是錄製玩家本人；若未來想錄影，應是明確自願、可控的額外功能。

### 1.4 不做什麼

不做 VR/AR、不用鏡頭、不採集人體影像、不用定位、不做實際排尿偵測、不模擬真實人體解剖、不提供多人即時連線、不依賴網路才能玩。

---

## 2. 核心 Gameplay Loop

1. **選模式 / 關卡** → 2. **握姿示範與感測器校準** → 3. **倒數 3 秒** → 4. **按住畫面任一主要互動區域啟動尿流，手腕/手機姿態改變方向** → 5. **水滴撞擊馬桶／目標／地板** → 6. **分數與污漬即時更新** → 7. **20 秒或容量用完結算** → 8. **重玩、下一關、分享成績卡**。

### 2.1 主要按鍵與動作

| 輸入 | 行為 | 必備替代方案 |
|---|---|---|
| 按住大尺寸「PEE」按鈕 | 發射尿流，持續消耗 Bladder Meter | 長按任意設定射擊區／輔助一鍵切換（Accessibility） |
| 放開按鍵 | 停止發射 | 點擊「停止」 |
| 手機左右轉動／側傾 | 控制水流落點的水平偏移 | 滑動畫面控制準星 |
| 手機前後傾斜 | 控制遠近、落點深度 | 上下拖曳／螢幕搖桿 |
| CALIBRATE | 將當前姿態設為瞄準中線 | 每局可重校準 |
| 暫停 | 停止計時與事件；背景切換自動暫停 | 明顯的 Pause 按鈕 |

**重要感測器限制**：Gyroscope 測得的是**角速度**（rad/s），不是絕對方位；Gravity 可穩定估計相對地面的傾角，但無法單獨測量絕對水平航向（yaw）。應採用 Orientation/Gravity + Gyroscope 的穩定融合或簡化增量控制，並提供重新置中，避免漂移。Godot 4.7.2 具體可用 API 必須在原始碼與實機確認；不要預設實驗性 `get_device_orientation()` 在固定版本必然存在。

### 2.2 遊戲計算（設計初值）

- 每局 `round_duration = 20.0 s`。
- Bladder Meter 初值 100；持續射擊每秒扣 6，範例值可調。
- `target_hit_weight = 1.0`；目標外地板、牆壁命中記為 `miss_weight = 1.0`。
- `hit_rate = valid_target_hits / max(total_collisions, 1) * 100`；飛在空中的水滴不計入分母，等碰撞或超時後統一處理。
- `score = clamp(round(1000 * hit_rate/100 - 2 * dirty_area_units - 4 * penalties + time_bonus), 0, 1000)`；各係數需配置化。
- 禁止誤導：單次擊中粒子數不應隨粒子渲染數量失衡；以固定速率發射「邏輯液滴」計分，視覺粒子可以另外渲染。
- 連續正確命中 ≥ 3 秒可觸發 Combo；失誤或停止可中斷（規則配置化）。
- 顯示結算：命中率、污染度、分數、最佳紀錄、稱號、重玩、分享。

### 2.3 水流實作：先假物理、後品質

- 視覺：Spline/Line3D/GPUParticles3D 表現卡通水柱與水花，不做 Navier–Stokes 流體模擬。
- 物理：發射固定頻率的簡化 Projectile / RayCast3D 多段碰撞，使用重力 `v(t)=v0+g*t`；每個有效滴落只計分一次。
- 水面、陶瓷、地板有不同的聲音與小水花；地板透過 Decal 或投影替代避免大量材質。
- 限制同時存在的粒子／飛行液滴、使用 object pool；低階設備先選 Mobile renderer 和簡單陰影。
- 發射源為鏡頭下緣的**抽象視覺噴口**，避免解剖器官畫面。

---

## 3. 關卡與難度曲線

### 3.1 Precision Mode（基本瞄準）

| ID | 關卡 | 學習目標 | 機制 | 初始通關條件 |
|---|---|---|---|---|
| P01 | Normal Toilet | 教玩家校準、按住、放開、瞄準 | 正常直線弧形尿流，穩定陶瓷馬桶 | 命中率 ≥ 60% |
| P02 | Split Stream | 應付不可控分岔 | 水流週期性分成左右兩股、告知前兆 | 命中率 ≥ 55% |
| P03 | Midnight Mode | 視覺受限但仍公平 | 定時暗場與短暫亮燈；清楚倒數提示 | 命中率 ≥ 50% |

通關條件為初始假設，測試後調整。**首個可玩版本只做 P01。**

### 3.2 Chaos Mode — Jungle Pee Survival（叢林）

| 事件 ID | 名稱 | 預告 / 效果 | 防禦／回應 | 最小版本 |
|---|---|---|---|---|
| E01 | Mosquito | 蚊子嗡嗡聲與短暫遮擋中央視線（≤1.2 s） | 保持瞄準或短暫停止發射 | Phase 3 |
| E02 | Monkey | 猴子跳出或丟水果，干擾視覺、短時間產生瞄準偏移 | 調整手機／放開停止 | Phase 3 |
| E03 | Jungle Guardian | 虛構卡通叢林守衛預告後拋來椰子，造成短暫控制偏移 | 使用側傾閃避；不設血腥攻擊 | Phase 3 |

**EventDirector**：每事件包含 `windup`（預告 0.8–1.2 秒）→ `active`（干擾 1–2 秒）→ `cooldown`（2–4 秒）。預設同一時間最多一個高強度事件，避免無解；Hard 難度才允許連續事件。所有事件需可無動畫占位先測邏輯。

**難度**：Easy（E01）、Normal（E01+E02）、Chaos（E01+E02+E03），事件間隔由配置值控制，支持隨機種子重現故障。

**倫理與文案**：不將「野人」描述成任何真實族群；統一使用虛構、無文化指涉的 **Jungle Guardian／叢林守衛**，降低刻板印象與審查風險。

### 3.3 非優先擴充（Phase 5）

- 伴侶挑戰「Sit Down!」、戶外強風、船上搖晃、尷尬電話、突然開門、陌生貓咪等。
- 一週輪替 Daily Challenge、局內可解鎖造型、搞笑稱號。
- 不做會傷害動物或人類的計分系統：玩家目標始終是指定容器／目標，干擾物不可作為得分靶。

---

## 4. UX / UI Specification

### 4.1 Screen Map

```text
Boot / Splash
  └── Home
       ├── Play → ModeSelect → LevelSelect → Calibration → Countdown → GameHUD → Results
       │                                           ↘ Pause / Resume       ├── Retry
       │                                                                 ├── Next Level
       │                                                                 └── Share Card
       ├── Tutorial
       ├── Settings
       ├── Cosmetics (未上線先顯示 Coming Soon 或隱藏)
       └── Privacy / Credits
```

### 4.2 主畫面

- Logo「Pee Like a Man」＋副標「Aim. Don't Panic.」
- 大型 Play 按鈕；下方選 Precision / Chaos（Chaos 未完成前隱藏而非死按鈕）
- 一個短動畫示範卡：一隻手拿手機朝向卡通馬桶；**不要出現人體私密部位**。
- 畫面遵守 Mobile safe area；直向 Portrait 優先，UI 最小可點面積約 44×44 dp。

### 4.3 遊戲 HUD（直向）

```text
┌──────────────────────────┐
│ Pause     00:18     0820 │
│        HIT 78%           │
│                          │
│   [3D 第一人稱場景]      │
│   Toilet Target          │
│   Aiming Reticle         │
│                          │
│  [Bladder ███████░░]    │
│  [CALIBRATE]  [PAUSE]    │
│       [ HOLD TO PEE ]    │
└──────────────────────────┘
```

可用設計：左上 Pause、中央清楚落點提示、底部大按鈕、右上分數。感測器異常時顯示「Motion input unavailable—switch to Touch」，不應讓玩家卡死。

### 4.4 設定與 Accessibility

- Motion / Touch 兩套模式可切換，預設 Motion，首次教學提示。
- Motion Sensitivity（三段或 slider）、Invert X/Y、Recenter。
- Haptics ON/OFF、SFX/Music 音量、Reduce Motion（簡化晃動與閃爍）、High Contrast。
- 因為玩家會將手機放到腰部，不可要求一直看微小數字；主要回饋使用大字與音效。
- 考慮單手持機及橫豎屏方向一致性；優先直向、不要中途自動旋轉。

### 4.5 分享卡（不需要後端）

- 背景：卡通浴室或叢林，標題「I survived Jungle Pee!」
- 分數：`Accuracy 78% | Splash 12 | Rank: Certified Aimer`
- 品牌字樣／遊戲名稱，具分享識別，不含用戶敏感資料。
- 產出 PNG 存放 App 專屬暫存空間，使用 Android share sheet / Intent 發送。可先做「複製分數文字」的替代（不依賴網路）。
- 測試生成圖在不同尺寸正常，分享失敗不影響遊戲流程。

---

## 5. 視覺與聲音 Design System

| 項目 | 定義 |
|---|---|
| 美術 | Stylized 3D、明亮、圓角、玩具比例，不要寫實排泄物 |
| 構圖 | 第一人稱視野；主要馬桶位於畫面 40–65% 中心區域 |
| 配色 | 淺藍 `#D8F1F7`、薄荷綠 `#79CBB7`、黃色 `#F8C654`、深灰 `#24333B`、叢林綠 `#3F8B57` |
| UI | 粗體圓角 sans-serif、數字大、半透明資訊板、清楚按鍵觸控反饋 |
| 音效 | 尿流、水面 splash、陶瓷 tick、地板 splat、蚊子 buzzing、猴子叫聲、警示音、成功叮咚 |
| 動畫 | 0.15–0.35 秒 UI feedback，物件彈跳和粒子閃爍，但可關閉重度動效 |
| 角色與內容 | 不展示裸露與生殖器官、不使用低俗人身攻擊、不呈現寫實血腥 |

首版 Asset 原則：**可自由商用** 的自製 Primitive Mesh／原創音效／有授權來源；註記素材網址與 license，禁止直接抓取不明權限的遊戲角色和音樂。

---

## 6. Technical Architecture

### 6.1 技術選型

- Engine：Godot **4.7.2-stable**（GDScript；優先 Mobile renderer）
- Source control：Git、`.gitignore`（忽略 `.godot/`, signing material 等）、GitHub 可選
- Build：Android Studio / Android SDK Platform 36、OpenJDK 17，使用與 Godot 4.7.2 相容的 export templates 和 Android Gradle build。
- Storage：Godot `user://save.json`；使用 `ConfigFile` 或 JSON，保存高分、解鎖、設定。寫檔採容錯與版本化。
- Data config：Godot `.tres` Resources（LevelData、StreamProfile、EventData、BalanceConfig）；業務數值不要散落多處。
- Analytics：第一版關閉；必要時只在本機輸出測試資訊；之後若加入第三方 SDK，需再評估資料申報與同意機制。
- Billing / Ads：第一版**不整合**。成熟後透過 Android plugin/adapters 整合，預設注入 `NullAdsService`、`NullBillingService` 便於離線與測試。

### 6.2 推薦專案目錄

```text
pee-like-a-man/
├── project.godot
├── README.md
├── CHANGELOG.md
├── LICENSE_ASSETS.md
├── addons/                    # 後期才放 Android 插件
├── assets/
│   ├── models/
│   ├── textures/
│   ├── audio/
│   └── fonts/
├── scenes/
│   ├── boot/Boot.tscn
│   ├── menus/Home.tscn
│   ├── menus/ModeSelect.tscn
│   ├── menus/LevelSelect.tscn
│   ├── game/GameRoot.tscn
│   ├── game/ToiletLevel.tscn
│   ├── game/JungleLevel.tscn
│   ├── ui/GameHUD.tscn
│   ├── ui/Calibration.tscn
│   └── ui/Results.tscn
├── scripts/
│   ├── core/GameManager.gd
│   ├── core/SceneRouter.gd
│   ├── input/MotionInput.gd
│   ├── input/TouchInput.gd
│   ├── input/AimController.gd
│   ├── gameplay/StreamEmitter.gd
│   ├── gameplay/ProjectilePool.gd
│   ├── gameplay/CollisionScorer.gd
│   ├── gameplay/ScoreCalculator.gd
│   ├── gameplay/RoundTimer.gd
│   ├── events/EventDirector.gd
│   ├── events/EventBase.gd
│   ├── events/MosquitoEvent.gd
│   ├── events/MonkeyEvent.gd
│   ├── events/GuardianEvent.gd
│   ├── services/SaveService.gd
│   ├── services/ShareService.gd
│   ├── services/AdsService.gd
│   └── services/BillingService.gd
├── resources/
│   ├── levels/
│   ├── events/
│   └── balancing/
├── tests/
│   ├── unit/
│   └── manual/
├── docs/
│   ├── TEST_PLAN.md
│   ├── KNOWN_ISSUES.md
│   └── RELEASE_CHECKLIST.md
└── tools/
    └── verify_project.sh
```

尚未使用的 Phase 2/3 模組不必先建空檔；此為最終架構目標，允許調整，但要保持可測試分層。

### 6.3 模組責任與信號事件

- `GameManager`: `READY → CALIBRATING → COUNTDOWN → PLAYING → PAUSED → RESULTS`；管理局內狀態。
- `MotionInput`: `Input.get_gyroscope()`, `Input.get_gravity()`, `Input.get_accelerometer()`；確認 Android Project Settings 已啟用對應 sensors。輸出**標準化瞄準值** `Vector2(-1..1)`，含校準、dead zone 和 smoothing。
- `TouchInput`: 螢幕滑動／虛擬搖桿輸出相同瞄準值接口；桌面測試可用滑鼠。
- `AimController`: 接收輸入，做 clamp、靈敏度與靈活度限制，生成方向與落點預覽；不碰得分。
- `StreamEmitter`: 僅處理射擊與液滴物理。
- `CollisionScorer`: 解析碰撞 Layer / Group（`target`, `ceramic`, `floor`, `wall`），保證每滴只登錄一次。
- `ScoreCalculator`: 純函式；接受統計值回傳分數，單元測試容易驗證。
- `EventDirector`: 依配置表選擇與排程干擾，不可直接寫進角色/場景腳本。
- `SaveService`: 設定與高分本地儲存，讀寫錯誤處理。
- `ShareService`: screenshot / result card，Android Intent；PC 預覽時顯示 mock 或匯出圖片。

建議主要 signals：`round_started`, `aim_changed`, `stream_started`, `stream_stopped`, `droplet_collided`, `score_updated`, `hazard_warning`, `hazard_started`, `round_finished`。

### 6.4 感測器導入規格

1. 開發 `SensorDebug.tscn`，在手機上顯示 gyro XYZ、gravity XYZ、sensor health、normalized aim。
2. `gravity == Vector3.ZERO` 不一定代表硬體沒有 sensor（可能尚未初始化）；設短暫等待和 error handling。
3. 每次進關先進 Calibration；手持目前舒適姿態 1 秒取基準，按 CALIBRATE 設定中線。
4. 固定 `_physics_process` 更新姿態；運動平滑採可調 `smoothing = 0.1–0.25 s`，死區約 `0.03`，避免抖動。
5. Gyroscope 若採積分計角度必須處理 `delta`、角速度大小、漂移與重置；Yaw 無絕對錨點可改採相對手腕轉動或 Touch 轉向。
6. 提供「Motion Comfort Mode」與「Touch Mode」。若 sensor 不存在、異常不斷重複，直接彈切換按鈕。
7. 不要求拿手機貼近身體、真實尿液、站在濕滑環境或不安全姿勢。畫面示意為「站穩，在安全乾燥地點玩」。

### 6.5 渲染與效能指標（目標，不是測得結果）

- 先以中階 Android 手機在 Portrait 1080×2400 環境實測；要求主 gameplay ≥ 30 FPS，理想 60 FPS。
- 遊戲執行時避免重複建立大量 3D Nodes；液滴使用 pool。
- 第一版下載目標 `< 100 MB`（目標，不是硬規範）。
- 無網路、飛航模式都能從開啟到完成 1 局。
- 畫面切背景／接電話時自動 Pause；回來後可以安全 Resume。
- 避免令人不適的頻繁閃燈，提供 Reduce Motion。

---

## 7. Development Roadmap（給 Agent 的嚴格任務順序）

### Phase 0：建立專案及最先驗證的技術風險（**優先第一件事**）

**完成定義**：一個 Android Debug APK，畫面可顯示可動的準星和 Motion/Touch 切換，沒有關卡也可以。能在用戶實機上確認操作。

工作：初始化 Godot 4.7.2，做直向 viewport，建立 `SensorDebug`、`MotionInput`、`TouchInput`、`AimController`、Calibration，簡單準星；完成 APK export 並在實際 Android 上確認傳感器值（若只有桌面環境，必須明確寫「實機驗證未完成」）。

**Gate 0**：10 名測試者（可先 3 名做預測試）中 ≥ 7 名能在 30 秒內自行校準並擊中固定大目標；若手機放腰部時太難看，改首選舒適持法而不是繼續堆關卡。

### Phase 1：P01 Vertical Slice（第一個真正可玩的版本）

**完成定義**：正常馬桶 + 20s 倒數 + 手機瞄準 + 按住射擊 + 撞擊分類 + 分數 + 重玩 + 保存最佳成績。沒有商業 SDK。

工作：場景與基本 3D primitive，照 6.3 分層實作；手機 motion / touch 都能通過關卡；基本音效；兩種碰撞音；Result Screen；Pause/Resume；第一輪效能測試。

**Gate 1**：至少 10 局連續遊戲不 crash、不會重複計分、不會負分；不需要網路；玩家平均可理解「如何射擊」且 ≥ 30% 的測試者願意主動再玩（早期驗證門檻假設）。

### Phase 2：完成 Precision Mode（P02/P03）

工作：Split Stream 獨立 `StreamProfile`、Midnight 可視性和提示、關卡選擇/解鎖、音效、平衡修正。所有 LevelData 皆由 `.tres` 配置。

**Gate 2**：玩家能連續完成 P01→P03；Dark Mode 提示清楚，不會無法預判。

### Phase 3：Chaos Mode（真正的賣點擴充）

工作：新增 `EventDirector`、E01/E02/E03；Jungle level/音效/事件預告；難度事件調度；對玩家有趣但公平。首個迭代先 E01，再 E02，最後 E03。

**Gate 3**：事件的 warning 和 cooldown 確實生效；任何時間最多一個 Major Event；每局 ≥ 2 種不同事件（中高難度）；不會打斷 Pause。

### Phase 4：分享與 Google Play 測試發行

工作：分享結果卡 PNG；本地化英文（預設）+ 繁體中文； icon、feature graphic、螢幕截圖、privacy policy、內容分級、Data safety、release signing、AAB、internal/closed test。驗收前確認 Google Play API、target requirements、測試門檻。

**Gate 4**：AAB 可以由 Play Console 接受並跑封閉測試；未完成任何帳號或後台操作要清楚留給開發者。

### Phase 5：營利與內容擴充（只有指標支持才開啟）

工作：Rewarded Ads -> Ads adapter plugin；非消耗型 IAP「Remove Ads」或造型；新關卡；版本遷移、Crash Reporting。不要同時新增數種 SDK。

**Gate 5**：隱私與 Data safety 申報與 SDK 行為一致；廣告不妨礙遊戲；消費購買、取消、恢復都有測試；追蹤 retention 與變現變化。

---

## 8. 商業模式與盈利計算

### 8.1 初始策略

- **免費遊玩**，先爭取短影片傳播；首個 APK 完全不接廣告、購物或帳號。
- 玩家喜歡後，新增**自願 Rewarded Ad**：看廣告以領取單次特殊造型/額外挑戰機會，不能用觀看廣告逼迫玩家開始遊戲。
- 選配非消耗型 IAP：`Remove Ads` 參考價格 **US$1.99**，並非確定售價；若只有 Rewarded Ad，移除廣告的價值很低，應改成支持者 Pack + 造型而非強推 Remove Ads。
- 外觀付費：多種馬桶、搞笑水花音效、視覺特效包；不要設為 Pay-to-Win。
- 先不做訂閱制；不依賴外部信用卡收費。Google Play 內數位商品一般需透過 Play Billing（另有政策例外，發行前再次核對）。

### 8.2 收益範例（純情境，不是預估）

公式：**每日 Rewarded Ad 收益 ≈ DAU × 每 DAU 自願觀看次數 × 填充率 × eCPM / 1,000**。

假設 DAU=10,000、平均 0.8 次/DAU、fill rate=70%、eCPM=US$4：

`10,000 × 0.8 × 0.7 × 4 / 1,000 = US$22.40 / day`（約 US$672 / 30 日，未扣相關費用/稅）。

重點：播放量或下載量不直接等於收入；若留存差，即使短影音爆紅也可能賺不到錢。追求 1,000 萬下載前應先確認玩法與留存。

### 8.3 衡量與是否繼續投資

- Activation：首次開啟後完成首局的比例。
- Tutorial Success：首次在 30 秒內學會開始/停止與瞄準的人數比例。
- Replay Rate：第一局後是否主動重玩。
- Share Intent Rate：結果頁點選分享比例。
- D1 / D7 Retention：有後端或分析 SDK 並具合法合規機制後再衡量；純離線 MVP 先用人工使用者測試。
- 初期測試 gate 建議：10–20 人中 ≥ 70% 能完成首局、≥ 30% 願意重玩、≥ 20% 表示願分享；**這些門檻是團隊假設，可依使用者回饋修正**。
- 若 2 次迭代仍達不到可玩性門檻，停止新增關卡，優先重做姿態/瞄準手感。

### 8.4 風險

1. **姿勢不舒服**：放腰前容易看不到 UI，需實際驗證替代持法。
2. **Novelty 消退**：單一搞笑梗很容易一次玩完，所以關卡、干擾隨機與短時間重玩重要。
3. **競品複製**：App 不是智慧財產護城河；提升發行速度、手感、品牌、分享內容品質。
4. **廣告變現低**：Rewarded Ad 高度依賴玩家自願觀看、地區、留存與品牌安全性。
5. **審核和分級**：主題與命名屬衛生幽默，避免性暗示或裸露；由上架審核決定，不能保證通過。

---

## 9. QA / 測試矩陣

| 類別 | 測試 | 通過標準 |
|---|---|---|
| Android 安裝 | Debug APK 冷安裝 + 啟動 | 能正常開啟，不黑屏 |
| Sensor | 真機 3 軸讀值、校準、10 次重新置中 | 不 drift 到無法操作，校準有明顯效果 |
| Fallback | 模擬或使用無 Gyro 裝置 | 進 Touch Mode 可完成遊戲 |
| 觸控 | 按住、放開、切背景、進 Pause | 不會殘留射擊狀態 |
| Score | 0 命中、100% 命中、同一滴重複碰撞、0 碰撞 | 無除零，分數 0–1000，不重算 |
| Chaos | E01、E02、E03 及連鎖事件 | 預告可辨識，Pause 時事件停住 |
| Performance | 低/中階實機，連續玩 10 局 | 目標 ≥30 FPS，無明顯記憶體累積 |
| UI | 720p/1080p/大螢幕和字型放大 | 重要按鈕不被安全區切割 |
| Offline | 飛航模式玩完整局、存高分 | 無登入/網路依賴 |
| Share | Android 分享卡 PNG | 圖片清楚、無敏感資料 |
| Release | Release signed AAB + target API 36 | 符合當期 Play Console 技術門檻 |

**自動測試**：至少為 `ScoreCalculator`、狀態轉換、事件冷卻、Config 讀寫添加測試。若 Godot 預設不含測試框架，可先使用 headless test runner 或純 GDScript harness；避免引入難以維護的外部 plugin。

---

## 10. Google Play 上架與合規

**以下為 2026-10-28 查核之公開文件；發布時必須重新驗證。**

- 開發者帳號註冊費 **US$25 一次性**；註冊/驗證由實際帳號持有人操作，Agent 不應索取密碼或把金鑰放 Git。
- 自 2026-08-31 起，新 Android 手機 App/更新原則上 `target API 36`（Android 16）；特定類別例外不適用本產品。
- 新版上架需 **AAB**，使用 Release keystore 簽名；Android SDK 與 Godot exporter 設定應實測。
- 2023-11-13 後建立的**個人** Play 開發者帳號，正式 Production access 前，通常需 **至少 12 位測試者連續加入 Closed Test 達 14 天**，之後向 Play 申請 Production access；不是完成測試就自動核准。
- Google Play 上架的數位商品原則上使用 **Play Billing**； Rewarded Ads 屬廣告，不能突然在遊戲中插入破壞體驗的全螢幕插頁廣告。
- 需提供 Privacy Policy 與 Data safety，所有第三方 SDK 的資料收集行為都要計入；就算 App 不收資料也要完成相關說明。
- 文字、動畫、素材內容應符 Google Play **Inappropriate Content / Sexual Content** 政策，禁止裸露器官、色情性描繪；「卡通、非色情」可降低風險，但**無法保證過審**。

**上架交付檢查表**：

- [ ] Package name 選定且唯一（如 `com.studio.peelikeman`，正式使用前查重）
- [ ] Icon / Feature Graphic / Screenshots / Trailer 來源授權清楚
- [ ] Game Play 除網路廣告外可離線
- [ ] Target API 36+ / AAB / Release signing
- [ ] App Content、IARC content rating、Privacy Policy、Data safety
- [ ] Tester onboarding、收集 feedback、測試報告
- [ ] Store listing 英文先行、繁體中文可選
- [ ] Crash、ANR、效能與首局引導通過
- [ ] 未出現裸露、性描繪或冒犯文化族群內容

---

## 11. Agent 產出物與驗收報告格式

每 Phase 結束必須交付：

1. Git commit / branch，內容摘要。
2. 檔案清單以及關鍵 Scene、Scripts 的路徑。
3. 如何在本機啟動：Godot Editor 操作 / CLI；指明軟體版本。
4. 實際執行的命令與結果（build logs / screenshots），**未運行就寫未運行**。
5. 若可建置：實際輸出的 `*.apk` 檔案路徑；若 Play release：`*.aab`。
6. 已測／未測的 Test Plan；Android 實機型號與 OS（若沒有裝置就標記未測）。
7. 功能缺口、風險與下一個最小任務。

**執行禁令**：未獲使用者指示，不要付費買 SDK/Asset、不申請帳號、不上傳 App 到 Play、不加入追蹤、不連接任何個人帳號、不聲稱已商用發行、不自動做任何真實交易。

---

## 12. 可直接交給 Claude Code / Codex 的啟動 Prompt

請參考同資料夾的 `START_HERE_Codex_Claude_Code.md`。若只傳這一份文件，使用以下訊息即可：

> 你現在是 Android 遊戲的 Lead Game Engineer。請閱讀本企劃書並以 **Godot 4.7.2-stable + GDScript** 實作《Pee Like a Man》。不要一次完成所有 Phase。從 Phase 0 開始：先建立可開啟 Godot 專案、直向介面、SensorDebug、Motion/Touch input、校準與動態準星，優先完成可安裝的 Android APK。所有數值用 Resources/Config 管理，具備 Touch fallback。先報告環境、風險、檔案樹與 Phase 0 plan，接著立即實作並執行可用的驗證工具；沒有 Android toolchain／實機時，誠實回報未驗證的部分。Phase 0 交付之前，不要做廣告、購物、多人、登入、完整叢林關卡。每階段交付可執行成果與測試證據，確認後進下一階段。

---

## 13. 參考與已驗證的官方資料

存取/核對日期：2026-10-28。

1. Godot 4.7.2 stable release（2026-08-18）：https://godotengine.org/article/maintenance-release-godot-4-7-2/
2. Godot Input sensors — Android enable sensor settings、`get_gyroscope()`、`get_gravity()`：https://docs.godotengine.org/en/latest/classes/class_input.html （請以固定 4.7.2 API 實測，不以 latest 新增功能為保證）
3. Godot Android Export / AAB / Keystore：https://docs.godotengine.org/en/latest/tutorials/export/exporting_for_android.html
4. Google Play target API policies — 2026-08-31 API 36：https://support.google.com/googleplay/android-developer/answer/11926878
5. Google Play new personal account 12 testers / 14 days：https://support.google.com/googleplay/android-developer/answer/14151465
6. Google Play developer account US$25：https://support.google.com/googleplay/android-developer/answer/6112435
7. Google Play Payments policy：https://support.google.com/googleplay/android-developer/answer/10281818
8. Google Play Ads policy：https://support.google.com/googleplay/android-developer/answer/9857753
9. Google Play Inappropriate Content policy：https://support.google.com/googleplay/android-developer/answer/9878810
10. Google Play Data safety / Privacy policy：https://support.google.com/googleplay/android-developer/answer/10787469

---

**最終產品原則：先做手感，不先做花樣；先驗證玩家想重玩，再決定是否投資更多關卡。**
