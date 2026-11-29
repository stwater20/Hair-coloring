# 今日限定銀髮研究所

以「銀白髮怎麼染」為主題的互動式染髮知識網站：純靜態 HTML/CSS/JS，不需要建置步驟。

## 內容
- **Hero 刷色畫布**：用滑鼠／手指刷過黑髮，頭髮會依真實漂髮順序變成紅棕 → 橙 → 黃 → 銀白，刷滿解鎖「今日限定」，還能一鍵染回黑髮。
- **漂髮層次儀**：1～10 度滑桿，顯示底色、需要漂幾次、髮質負擔。
- **補色原理**：可點的色相環＋紫色調混色器（示範「剛好中和」與「過頭變紫」）。
- **24 小時捲動劇場**：從過敏測試、三次漂、上色調到填色染回黑髮。
- **可行性診斷**：5 題小測驗。
- **完整中文攻略＋FAQ**：含安全清單，且有 Article / HowTo / FAQPage 結構化資料。
- **髮色卡產生器**：產生 1080×1350 圖卡，可下載或分享（#今日限定銀髮）。

## 本機預覽
```bash
python3 -m http.server 5178
```
然後打開 http://localhost:5178/

## 上線前
1. 目前網址設為 GitHub Pages：https://stwater20.github.io/Hair-coloring/ ，換網域時記得改 `index.html`、`robots.txt`、`sitemap.xml`。
2. 重新產生分享圖（選用）：`python3 tools/make_og.py`（需 Pillow 與 macOS 內建中文字型）。
3. 部署到任何靜態主機（GitHub Pages、Cloudflare Pages、Netlify、Vercel）。
4. 到 Google Search Console 提交 sitemap，並請求索引首頁。

## 聲明
美髮知識僅供參考，實際操作請洽專業設計師。
