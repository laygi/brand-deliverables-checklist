# 品牌檔案繳交憑證

繁中與英文共用草稿，提供七類品牌檔案的繳交紀錄。

## 客戶流程

1. 填寫專案、品牌、繳交人及繳交日期。
2. 各類選「已提供／不提供／待補」，勾選本次提供的細項，貼一個雲端檔案或資料夾連結，可填檔名與備註。
3. 預覽繳交憑證，核對連結、檔名與狀態，下載 JSON／JPG 或列印 PDF。
4. 按「準備寄信」，填入收件 Email，按「開啟寄信」。在自己的信箱附上憑證與本次檔案後送出。可用「複製信件內容」手動貼到網頁信箱。
5. 團隊依憑證盤點，再以回信確認收件及缺件。

憑證是客戶填寫的繳交紀錄，並附上裝置時間與時區。團隊的收件確認需要另行進行。勾選數量代表細項數，實際檔案請以檔名清單與附件核對。

網站沒有上傳檔案或寄信伺服器。草稿、連結及收件 Email 只存在本機瀏覽器。mail 存取由裝置設定的郵件軟體處理，附件需由客戶自行加入。mail URL 較長時會開啟簡短信件，可複製完整內容補入，或以憑證附件提供完整紀錄。雲端權限由檔案擁有者設定。

## 舊資料

新版本使用獨立的 v2 草稿。首次開啟時保留舊需求單的專案名稱、繳交人、勾選與備註，需求狀態及確認日期需要重新填寫為繳交狀態與繳交日期。舊需求草稿仍留在原本的儲存鍵。JSON 匯出使用 schemaVersion 2，列出收件確認狀態為 false。

## 本機開啟

可直接開啟 `index.html` 試用，無須安裝套件。各瀏覽器對直接開啟本機檔案時的草稿儲存支援有所差異，可在本目錄啟動本機預覽，然後開啟 `http://localhost:8000`。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## 調整內容

在 `catalog.js` 修改中文類別名稱、用途及子項，並在 `locales.js` 的 `catalogEnglish` 同步更新英文內容。保留原有類別與子項 `id` 可以沿用已有的草稿。頁面中文文字位於 `index.html`，英文對照及動態標籤位於 `locales.js`，視覺樣式位於 `styles.css`。

## 部署到 GitHub Pages

GitHub Free 的 Pages 需要公開儲存庫。網站和原始碼都可由網路存取。只有取得公開許可後才啟用 Pages。私人儲存庫支援的 Pages 方案與網站存取權，請參閱 [GitHub Pages 發布來源說明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)與[網站可見度說明](https://docs.github.com/en/enterprise-cloud@latest/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site)。

1. 將本目錄的原始碼上傳至 GitHub，包含隱藏目錄 `.github`。
2. 在儲存庫的 **Settings → Pages → Build and deployment**，將 **Source** 設成 **GitHub Actions**。
3. 在 **Actions** 選擇 **Publish checklist to GitHub Pages**，按 **Run workflow** 並選擇主要分支。部署成功後，從工作流程或 Pages 設定取得網址。每次更新檔案後可手動重跑。

部署流程只打包 `index.html`、`styles.css`、`catalog.js`、`locales.js` 與 `app.js`。資源使用相對路徑，因此可在 GitHub Pages 專案子路徑運作。

首次開啟會顯示三頁精簡說明，頁尾可重開。桌面版繳交摘要固定於右側。預覽與列印使用同一份表格，JPG 為文字摘要。
