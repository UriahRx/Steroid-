# 康速得藥局 線上商店

保健食品線上賣場：前台購物 → LINE Pay 掃碼付款＋回報序號 → 後台對帳 → 超商店到店批次出貨。
功能規劃見 [`../docs/pharmacy-shop-plan.md`](../docs/pharmacy-shop-plan.md)。

## 本機執行

```bash
npm install
ADMIN_PASSWORD=你的密碼 npm run dev
```
- 前台：http://localhost:3000
- 後台：http://localhost:3000/admin（帳號 `admin`）

需要 Node.js 22 以上（使用內建 SQLite，不需另外安裝資料庫）。

## 上線部署（Vercel）

資料存在 **Turso**（雲端 SQLite），圖片存在 **Vercel Blob**，兩者都可在 Vercel 後台一鍵建立。

1. vercel.com 以 GitHub 登入 → Add New → Project → 匯入此 repo
2. **Root Directory** 設為 `shop`
3. Settings → Git → **Production Branch** 設為程式所在分支（或先合併到 main）
4. Storage → 建立 **Turso** 資料庫並連結此專案（會自動帶入 `TURSO_DATABASE_URL`、`TURSO_AUTH_TOKEN`）
5. Storage → 建立 **Blob** 並連結此專案（自動帶入 `BLOB_READ_WRITE_TOKEN`）
6. Settings → Environment Variables 加入 `ADMIN_PASSWORD`、`PUBLIC_BASE_URL`（= 你的 vercel.app 網址）
7. Deployments → Redeploy

注意：Vercel 單次上傳上限約 4.5MB，商品圖片請先縮小。

### 自架（Docker）

也可用 `Dockerfile` 部署到有持久化磁碟的平台，掛載 `/data`，不設定 Turso／Blob 時自動改用本機檔案。

## 第一次上線設定清單

1. 登入後台 →「修改密碼」
2. 「商店設定」：上傳 LINE Pay 商家收款碼、運費、免運門檻、客服資訊、寄件人姓名／手機
3. 「商品分類」→「商品管理」：新增商品（或用 CSV 匯入後補圖片再上架）
4. 「帳號權限」：替出貨人員建立「出貨人員」帳號
5. 申請綠界物流後填入 `ECPAY_*`，先用 `ECPAY_MODE=stage` 測試，再改 `prod`

## 綠界物流

- 未設定：結帳時顧客手動填門市店號；出貨人員用 7-11 交貨便／全家店到店自行建單，再把寄件代碼填回訂單
- 已設定：結帳開啟電子地圖選店；出貨工作台一鍵建單、批次列印託運單；到店／取貨狀態自動回寫
- 綠界後台需設定的回呼網址：`{PUBLIC_BASE_URL}/api/ecpay/logistics-notify`
- ⚠ 綠界串接（簽章、建單、列印、狀態碼對應）尚未在綠界測試環境實測，上線前務必用測試帳號跑完一輪

## 訂單狀態

待付款 →（顧客回報序號）付款待確認 →（後台確認）待出貨 → 已建物流單 → 已出貨 → 已到店 → 已完成
逾時未付款自動取消並回補庫存；取消／退回可回補庫存。
