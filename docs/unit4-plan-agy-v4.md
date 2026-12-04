# 第四單元重新設計（方案丁第四版）實作報告

> 實作日期：2026-12-04｜分支：`agy-unit4-v4`（底：`main`）
> 依據企劃：[docs/unit4-v4-plan.md](file:///D:/claude/antigravity/geo-taiwan-ag/docs/unit4-v4-plan.md)
> 實作範圍：`unit4.html` 與 `assets/unit4/`（保留共用地形底圖 `assets/unit4/u4-data.js`，未修改 `assets/unit4/` 以外之站上檔案）。

---

## 一、檔案結構與行數總覽

全單元移除外部 d3 CDN 依賴，改採純原生 JS／SVG／Canvas 實作，所有新檔皆收於 `assets/unit4/` 且單檔遠低於 1,000 行上限：

| 檔案 | 行數 | 角色 |
|---|---:|---|
| [unit4.html](file:///D:/claude/antigravity/geo-taiwan-ag/unit4.html) | 217 | 第四單元頁面外殼（保留 `site-nav.*`、`site.css`、`present.js`、7 個 `section.unit`） |
| [assets/unit4/u4v4.css](file:///D:/claude/antigravity/geo-taiwan-ag/assets/unit4/u4v4.css) | 402 | 全幅地圖舞台、Okabe–Ito 色票、浮動 HUD、響應式與 `.pz-on` 固定高度（零 `vh`） |
| [assets/unit4/u4v4-core.js](file:///D:/claude/antigravity/geo-taiwan-ag/assets/unit4/u4v4-core.js) | 287 | 麥卡托／地形投影、GeoJSON 路徑、1.8px 線條 SVG 圖示庫、離屏與閒置省電動畫控制器 |
| [assets/unit4/u4v4-data.js](file:///D:/claude/antigravity/geo-taiwan-ag/assets/unit4/u4v4-data.js) | 413 | 企劃第三節全部核對史料、帳本（24 年鹿皮／19 年蔗糖）、條約、古圖與出處連結 |
| [assets/unit4/scene1-monsoon.js](file:///D:/claude/antigravity/geo-taiwan-ag/assets/unit4/scene1-monsoon.js) | 360 | 幕 1：全球季風與白銀流向 |
| [assets/unit4/scene2-lens.js](file:///D:/claude/antigravity/geo-taiwan-ag/assets/unit4/scene2-lens.js) | 294 | 幕 2：史料透視鏡（1624–1668） |
| [assets/unit4/scene3-ledger.js](file:///D:/claude/antigravity/geo-taiwan-ag/assets/unit4/scene3-ledger.js) | 398 | 幕 3：帳本連動平原（1636–1659） |
| [assets/unit4/scene4-tide.js](file:///D:/claude/antigravity/geo-taiwan-ag/assets/unit4/scene4-tide.js) | 450 | 幕 4：1661–1662 台江潮汐戰場與城門條約點交 |
| [assets/unit4/scene5-frontier.js](file:///D:/claude/antigravity/geo-taiwan-ag/assets/unit4/scene5-frontier.js) | 325 | 幕 5：1661–1684 擴張漣漪與棄留天平 |
| [assets/unit4/scene6-swipe.js](file:///D:/claude/antigravity/geo-taiwan-ag/assets/unit4/scene6-swipe.js) | 251 | 幕 6：拉開四百年台江刮幕與全臺遺產探測 |
| [assets/unit4/scene7-sources.js](file:///D:/claude/antigravity/geo-taiwan-ag/assets/unit4/scene7-sources.js) | 380 | 幕 7：史料實境古圖放大鏡、真傳濾鏡與立場組句台 |
| [assets/unit4/u4v4-boot.js](file:///D:/claude/antigravity/geo-taiwan-ag/assets/unit4/u4v4-boot.js) | 16 | 填入各幕出處、啟動段落導覽追蹤與 `data-ready` 旗標 |
| `assets/unit4/u4-data.js` | 3（沿用） | 既有 `RELIEF.tw`、`RELIEF.tjNow`、`RELIEF.tjOld`、`LANDS.ea` 底圖資料 |

---

## 二、每幕實際做了什麼、怎麼玩

### 幕 1｜全球季風與白銀流向（`#s1`）
- **做了什麼**：以 `LANDS.ea` 繪製 99°E–144°E、9°S–39°N 深色東亞海圖，疊加 Canvas 季風流線粒子、美洲波托西白銀（1565 馬尼拉大帆船）入流標註、大明海禁封鎖圖層（澳門 1622 受阻、澎湖風櫃尾 1624 拆城）及 4 顆史料浮標（1582 澳門船遇難、1603 陳第〈東番記〉21 天、李旦 1617–1625 停臺 7 次與鄭芝龍、1622–1624 風櫃尾四稜堡配砲 29 門）。嚴格不用「接力、交棒」比喻。
- **怎麼玩**：點左下 4 種船隻放船出海；按右上旋轉「季風羅盤」（或鍵盤左右鍵）即時切換「夏・西南風 ↗」與「冬・東北風 ↙」，看海面風紋與航行船隻同步轉向；開啟「大明海禁封鎖層」看荷蘭艦隊改道轉進大員；點金色浮標讀史料短卡。

### 幕 2｜史料透視鏡（`#s2`）
- **做了什麼**：以 `RELIEF.tw` 建立雙層臺灣地圖。底層外來視角覆半透明羊皮紙迷霧，但**始終保留綠色三角形原住民族村社錨點**（遵守不可退回規則）；透視鏡內透過 SVG `clipPath` 顯影西拉雅四大社、中部大肚王國聯盟、北臺巴賽人海陸商道、1636 地方會議連線、1650 四集會區（315 社、15,249 戶、68,657 人）以及山區與東部「外來政權管不到」。頂部 5 個年代節點完整涵蓋 `1626`、`1636`、`1642`、`1650` 與 **`1664 荷返雞籠`（1664–1668）**，1645 後小琉球標記自動淡化。
- **怎麼玩**：直接拖動中央 220px 圓形透視鏡（或點擊地圖任一處／方向鍵移動）掃描原住民世界，也可按「全開透視」一鍵投影全島；切換 5 個年代觀察據點與勢力變化；點 4 位在地主角徽章（新港社理加、巴賽貿易人、大肚王甘仔轄・阿拉米、拉美島族人）看短卡，並於相關處連結 `villages-1650.html` 與 `spanish-north.html`。

### 幕 3｜帳本連動平原（`#s3`）
- **做了什麼**：單一全幅舞台切分為上 70% 嘉南平原動態實景地圖（`RELIEF.tw` 嘉南裁切＋Canvas 鹿群、蔗田格網、贌社貿易弧線、1652 郭懷一事件 5,000 起事／4,000 喪生點陣衝擊波、1653 普羅民遮城新建）與下 30% **1636–1659 真實雙指標帳本波形**（完整 24 年鹿皮紀錄＋19 年蔗糖紀錄、缺年留空不補值）。右上附明確區隔之「生態壓力試試看（教學示意）」模式。
- **怎麼玩**：手指／滑鼠左右刷讀（或鍵盤左右鍵）底部 1636–1659 帳本波形，上方嘉南平原即時隨年份活起來（1637 鹿皮最高 151,980 張、1644 贌社、1650 蔗糖最高 35,000 擔、1651 暴跌剩 8,000 擔、1652 郭懷一起事）；切換「生態壓力試試看」可自由調整開墾面積與收購強度觀察鹿群退縮。

### 幕 4｜台江潮汐戰場與城門條約點交（`#s4`）
- **做了什麼**：滿版 1661–1662 台江內海沙盤，含頂部太陽弧軌、動態縮放的鹿耳門水下淺灘、大員港道熱蘭遮城紅砲射界、右上即時吃水剖面浮窗（船需 1.8 公尺 vs 當前水深，明標「教學示意」）、4 處 285 天圍城事件點（4/30 鹿耳門登陸、5/4 普羅民遮城投降、赫克托號與颱風阻援、1662/1/25 籧篨攻克烏特勒支碉堡）與 1662/2/1 締和條約 6 項物資點交（第 2–8 條）。鄭軍兵力誠實標示為「一萬多到兩萬多人」。
- **怎麼玩**：先切換月相（初一／初八／十五／廿三）並拖動頂部太陽改時辰，直接把左側鄭軍船隊拖向大員港道（遭砲擊退回）或鹿耳門（淺灘卡船／夜間警示／大潮白天破浪登陸禾寮港，亦提供鍵盤方向鍵與「試闖鹿耳門」按鈕）；再點開「1662 城門條約點交」，把 6 項物資直接拖放到地圖上的「熱蘭遮城」或「荷蘭帆船」（或點選後再點目標）查看對應條文。

### 幕 5｜擴張漣漪與棄留天平（`#s5`）
- **做了什麼**：以等距修正投影無縫整合 `LANDS.ea`（江浙閩粵沿海）與 `RELIEF.tw`，透過單一主按鈕達成**一鏡到底平滑推拉鏡頭**（零傳統分頁列）：
  - 鏡頭一（1661–1683）：以承天府為圓心的金色可拉動「開墾前線環」、8 處關鍵據點（1665 臺南孔廟、官田、林鳳營、柳營、新營、左營、後勁前鎮、1670 沙轆社之役）與左上角「學界推估：人口翻轉」點陣（1650s 漢人約 3–5 萬 → 1680 漢人估 11–12 萬）。
  - 鏡頭二（1683–1684）：鏡頭拉遠納入澎湖與東南四省，顯示 1683 施琅澎湖海戰航線、海峽上方的「棄／留」SVG 天平、4 枚〈恭陳臺灣棄留疏〉歷史籌碼，以及 1684 臺灣府三縣（臺灣、鳳山、諸羅）版圖。
- **怎麼玩**：先往上拉動金色開墾圓點（或用方向鍵）看營盤亮起、人口翻轉與 1670 沙轆社衝突警示（附連結 `tuntian.html`、`pingpu.html`）；再按右下主按鈕推進到 1683 年，點擊 4 枚籌碼在「棄臺」與「留臺」間切換，看天平傾倒與海防警告／1684 三縣疆域變化。

### 幕 6｜拉開四百年（`#s6`）
- **做了什麼**：雙鏡頭滿版舞台。鏡頭 A 以 `RELIEF.tjNow` 與 `RELIEF.tjOld` 實作 1624 ↔ 2026 台江內海古今刮幕（於 `http(s)` 環境支援疊加內政部國土測繪中心 EMAP 街道圖），標出泡在 1624 內海中的**海佃國小**及熱蘭遮堡遺構（2023 更名）、赤崁樓、鹿耳門、孔廟。鏡頭 B 切換為全臺 `RELIEF.tw` 四百年遺產探測，涵蓋「古蹟遺構」（含風櫃尾、淡水紅毛城、和平島諸聖教堂考古 21 具遺骸）、「地名變身條」（大員→安平、赤崁→臺南、打狗→高雄、雞籠→1664–68 荷返→基隆、三貂角／富貴角）與「文字與食物」（新港文書用至 1813 年＋`sinkan.html`、黃牛與荷蘭豆／芒果／蓮霧、1593 番薯與美洲作物、19 世紀紅毛塗水泥誤會辨證）。
- **怎麼玩**：左右拖曳刮幕拉桿（或左右方向鍵）拉開 400 年海陸變遷；切換「全臺四百年遺產探測」後點右上三分類與地圖點位展開變身條或密碼卡。

### 幕 7｜史料實境與視角濾鏡（`#s7`）
- **做了什麼**：深色檔案標本檢驗台，收錄三份實體切換捲軸：
  - **捲軸 A（17 世紀真古圖放大鏡）**：載入 4 張企劃列的公有領域維基共享資源原圖——1626 西班牙大員情報圖（含縮放平移與 4 處實證熱點）、1630 VELH0141 vs 1654 VEL1127 北臺古圖疊層刮幕對照、1669 赫波特圍城版畫（含 3 處熱點），皆具離線載入失敗提示與原圖連結。
  - **捲軸 B（鄭成功真／傳濾鏡地圖）**：全臺地圖上以藍色光學濾鏡區隔臺南／澎湖史實與龜山島／鶯歌石／劍潭／鐵砧山傳說。
  - **捲軸 C（立場組句台與查證三問）**：即時替換「明國／明朝／中國 × 國姓爺／朱成功／鄭成功／Koxinga × 攻下／來到／開拓／收復」，並附「福爾摩沙名稱（翁佳音 2006）」與「鄭軍人數（一萬多到兩萬多人）」兩張查證三問卡；頁末提供 `koxinga-faces.html` 與 `nmth-quest.html` 兩張延伸入口卡。
- **怎麼玩**：切換三份捲軸，分別進行古圖拖放縮放點選熱點／1630 vs 1654 刮幕、向右拉動史料濾鏡掃描全島、點選用詞組裝句子觀察立場變化。

---

## 三、和企劃的差異

1. **檔案存放路徑依實作指令統一放於 `assets/unit4/`**：企劃原稿曾草擬 `assets/unit4-v4/`，但第二步指令明確要求「整個 `unit4.html` 和 `assets/unit4/` 都歸你、不要修改 `assets/unit4/` 以外的檔案」，故所有新 CSS／JS 全數命名為 `assets/unit4/u4v4-*.js`、`assets/unit4/scene1-7*.js` 與 `assets/unit4/u4v4.css`，並直接沿用既有 `assets/unit4/u4-data.js`。
2. **資料檔改用 `u4v4-data.js` 而非 `u4v4-data.json`**：為確保無論經由本機 HTTP 伺服器或直接雙擊 `file://` 開啟 `unit4.html` 都不會受瀏覽器 CORS 阻擋 `fetch`，將結構化資料以 `window.U4D` 放入 `assets/unit4/u4v4-data.js`（仍完整保留每筆 `kind: "record" | "estimate" | "model"` 與出處）。
3. **古圖維持維基共享資源公有領域原圖直連，未另下載落地圖檔**：因本輪不得執行下載等 shell 指令，幕 7 四張 17 世紀古圖直接沿用本站既有 `assets/timewalk.js` 與 `spanish-north.html` 已驗證之 Wikimedia Commons 公有領域 URL，並加上 `onerror` 友善提示與原圖連結備援。
4. **移除外部 d3.js CDN**：依 `WEB-STANDARDS.md` 與企劃「不依賴外部 CDN 卡畫面」原則，改在 `u4v4-core.js` 實作精簡麥卡托／等距投影與 GeoJSON 繪製函式，完全零外部 JS 依賴。
5. **為相容 `present.js` 投影分頁加上 `.mapbox` 標記類名**：檢視 `assets/present.js` 發現其 `ATOM` 清單含 `.mapbox`，因此在 7 個 `.u4-stage` 容器併掛 `mapbox` 類名，確保全螢幕簡報時絕不會拆散舞台內部的浮動 HUD 圖層。

---

## 四、應刪除檔案清單

以下 21 個位於 `assets/unit4/` 的舊版第四單元檔案已完全不再被 `unit4.html` 引用，請協助刪除（**請務必保留 `assets/unit4/u4-data.js`**）：

### 舊版樣式檔（8 個）
- `assets/unit4/u4-shell.css`
- `assets/unit4/ch1.css`
- `assets/unit4/ch2.css`
- `assets/unit4/ch3.css`
- `assets/unit4/ch4.css`
- `assets/unit4/ch5.css`
- `assets/unit4/ch6.css`
- `assets/unit4/ch7.css`

### 舊版程式檔（13 個）
- `assets/unit4/u4-common.js`
- `assets/unit4/u4-init.js`
- `assets/unit4/old-hub.js`
- `assets/unit4/old-taijiang.js`
- `assets/unit4/old-quiz.js`
- `assets/unit4/ch1.js`
- `assets/unit4/ch2.js`
- `assets/unit4/ch3.js`
- `assets/unit4/ch4.js`
- `assets/unit4/ch5.js`
- `assets/unit4/ch5-treaty.js`
- `assets/unit4/ch6.js`
- `assets/unit4/ch7.js`

---

## 五、自我檢查清單（寫完逐檔重讀結果）

- [x] **史實與數字核對**：所有史實、年份與數據皆出自企劃第三節清單，並於每幕頁面（`#s1Src`–`#s7Src`）列出處與連結；推估與教學示意（季風流場、鹿群農田示意、吃水 1.8m 潮汐、1650s→1680 人口推估、400 年前台江示意）皆在舞台內明掛標籤。
- [x] **已上線不可退回項目**：幕 2 時間軸地圖上原住民村社綠色三角形從 1624 到 1668 一直存在；明確收錄 `1664–1668 荷蘭重返雞籠`（幕 2 第五年代與幕 6 雞籠變身條）；全頁零「接力、交棒」比喻。
- [x] **零老套互動與零回合制**：全頁無 `.duo` 左圖右卡、無回合制桌遊、無選擇題牆；7 幕提供 7 種獨立即時地圖操作手感。
- [x] **視覺與無障礙規範**：國小五年級白話文、段落 `max-width: 40em`；全頁零 emoji 圖示；所有 SVG 圖示皆設 `width`、`height` 與 `viewBox`；採 Okabe–Ito 色票＋形狀雙重編碼；按鈕與觸控點 ≥ 44×44px；支援鍵盤操作與 `prefers-reduced-motion`。
- [x] **投影模式與效能省電**：每幕皆為獨立 `section.unit` 且 `.u4-stage` 併掛 `.mapbox` 相容 `present.js`；全螢幕 `.pz-on` 與常規模式皆採固定像素高度、完全不用 `vh`；`U4.createTicker` 透過 `IntersectionObserver`、`visibilitychange` 與 14 秒閒置休眠確保離屏與靜止時零動畫空轉。
- [x] **逐檔重讀除錯紀錄**：重讀時發現並已修正：(1) `u4v4.css` 原 1,036 行已精簡至 402 行；(2) `u4v4-core.js` 的 `el()` 忽略 `null`/`false` 屬性且 `scene6-swipe.js` 修正 `emapBtn` 的 `hidden` 屬性避免在 `http(s)` 下被誤隱藏；(3) 幕 4 圍城事件點座標已對齊 960×560 沙盤並補上條約晶片實體拖放與 `getScreenCTM()` 空值防呆；(4) 各拖曳互動均補齊 `pointercancel` 與 `window.resize` 重算。
- [ ] **瀏覽器實測（未執行）**：依規範本輪未執行 shell 指令或開啟瀏覽器，實際畫面排版、觸控拖曳手感、高解析古圖外部載入與 Impeccable 自動檢測待使用者開瀏覽器驗證。
