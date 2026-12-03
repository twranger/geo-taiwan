# 西班牙人在北臺灣（spanish-north.html）

2026-12-03，Claude。分支：`claude/project-thread-r3qsr2`（這個工作環境只能推到這個分支名稱）。

## 做了什麼

| 檔案 | 內容 |
|---|---|
| `spanish-north.html` | 新頁面，七個 `section.unit`：為什麼要來（先猜再看史料）、一座島六個名字、三張古地圖、巴賽人站哪邊、傳教士和教堂、1642 投降還是打到底、還有更多（菲律賓士兵、賺不到錢、誰被怪罪、Teodoro）。每個小單元都有「全螢幕」按鈕（引入 `present.js`）。 |
| `assets/spanish-north/spanish.js` | 四個互動：猜原因、六個名字、古地圖分頁（左右鍵可切換）、投降投票。內容寫在 HTML 和 JS 裡，不讀外部 JSON，所以沒有「資料載入失敗」；古地圖圖片載不到時會顯示說明和連結。 |
| `assets/spanish-north/spanish.css` | 這一頁的樣式，色票、字級照 `DESIGN.md`；有深色模式、投影模式（固定高度，不用 `vh`）。 |

**沒有改** `unit4.html`、`assets/site-nav.js`、`present.js`、`timewalk.js`、`.github/workflows/impeccable.yml`（其他分支改到同一些行）。

## 要接上全站時要做的（合併時一起處理）

1. `assets/site-nav.js` 第四單元的頁面清單加一行（照 villages 分支的寫法）：頁名「西班牙人在北臺灣」，說明「巴賽人、古地圖、1642 年該不該投降」，網址 `spanish-north.html`。
2. `unit4.html`：可以在「西班牙人留下的」地名卡片或 1642 年那一段下面加一行連結到 `spanish-north.html`。
3. `.github/workflows/impeccable.yml` 線上掃描清單加上 `spanish-north.html`。

## 和其他分支的分工（不重複）

- `unit4.html` 已經有：1626、1628、1642 的時間軸、聖薩爾瓦多城／紅毛城／三貂角等地名卡片。這一頁不再介紹地名由來，改談「人怎麼看這個地方」：巴賽人、荷蘭人、西班牙人各自的名字和地圖。
- villages-1650（臺南一帶村社）、koxinga、鹿皮和條約：沒有重疊。

## 每段內容的出處

「史料紀錄」＝當時的人寫下、研究者整理過的紀錄；我看到的是整理後的網頁或書的試讀本，原始檔案沒有直接看過。

| 內容 | 類型 | 出處 | 核對情形 |
|---|---|---|---|
| 1626 年 5 月 11 日三貂角、12 日雞籠港、16 日占領典禮；糧荒、吃狗和老鼠、漢人送糧；1627–28 淡水衝突；1632 年 80 人進臺北盆地；巴賽人的生計、聘禮改用銀幣；傳教、Esquivel 的辭彙和教義書；菲律賓士兵；經濟、Esquivel 建議引進農民 | 史料紀錄 | [維基百科〈臺灣西班牙統治時期〉](https://zh.wikipedia.org/zh-tw/臺灣西班牙統治時期) | 已核對網頁 |
| 1628 年聖多明哥城 | 史料紀錄 | [〈西治臺灣歷史年表〉](https://zh.wikipedia.org/zh-tw/西治臺灣歷史年表)；英文維基寫 1629，頁面上兩種都寫 | 已核對 |
| 1637 裁軍；1641 年 205 名荷軍＋約 500 淡水原住民、燒大雞籠社 | 史料紀錄 | [〈雞籠之戰〉](https://zh.wikipedia.org/zh-tw/雞籠之戰)、[〈第一次聖薩爾瓦多城戰役〉](https://zh.wikipedia.org/zh-tw/第一次聖薩爾瓦多城戰役) | 已核對 |
| 1642 年每天戰況、10 比 200 多發、108 發、6 人陣亡、斷水源、26 日投降、1,000 巴賽弓箭手、1643 回馬尼拉、Portillo 留在望加錫、總督坐牢 4 年 | 史料紀錄 | 〈雞籠之戰〉 | 已核對 |
| 守軍 60 人、30–40 原住民弓箭手、援軍兩艘小船 20 士兵、荷軍 369 人、總督坐牢 5 年 | 史料紀錄 | [英文維基〈Battle of San Salvador (1642)〉](https://en.wikipedia.org/wiki/Battle_of_San_Salvador_(1642))，引 Borao 2009 pp. 228–231 | 已核對網頁 |
| Portillo 的命令「到死為止，絕不投降」、船隊 690 人、Borao 猜測他故意避免流血、Teodoro 1644 年、六個噶瑪蘭村社 | 研究 | [Borao 2009 試讀本](https://hkupress.hku.hk/image/catalog/pdf-preview/9789622090835.pdf) p. 28、目錄（附錄 17、表 3.3） | 已核對試讀本；命令是本站翻譯 |
| 受洗原住民「將近 1,800 人」 | 研究 | [Borao 2007 論文](https://homepage.ntu.edu.tw/~borao/2Profesores/Paper%20Macao%20Overview.pdf) | 已核對 |
| 「約 5,000 人」改信 | 研究 | [英文維基〈Spanish Formosa〉](https://en.wikipedia.org/wiki/Spanish_Formosa) | 已核對 |
| 六個名字（Tuman、大雞籠嶼、社寮島 1870 年代、和平島與改名說法） | 史料／研究 | [〈和平島〉](https://zh.wikipedia.org/zh-tw/和平島)、[〈基隆市〉](https://zh.wikipedia.org/zh-tw/基隆市)（雞籠名稱兩說） | 已核對。〈和平島〉另一種改名說法和二二八事件有關，考量五年級讀者沒有放，頁面寫「有好幾種說法，例如…」 |
| 諸聖教堂 2014 年發現、2019 年起挖掘、21 具遺骸、甕棺、更早的文化層 | 考古紀錄 | [〈諸聖教堂 (和平島)〉](https://zh.wikipedia.org/zh-tw/諸聖教堂_(和平島))、[Taipei Times 2014-05-30](https://www.taipeitimes.com/News/taiwan/archives/2014/05/30/2003591592)、[公視 2016-11-11](https://news.pts.org.tw/article/340432) | 已核對 |
| 巴賽語：1632 Esquivel 首次提到、辭彙遺失、1936 淺井惠倫記錄約 1,000 詞、2025 年開課約 30 人 | 研究／報導 | [Taipei Times 2026-01-25](https://www.taipeitimes.com/News/feat/archives/2026/01/25/2003851168)、〈巴賽族〉 | 已核對 |
| 巴賽人做買賣、語言能力、蟒甲 | 研究 | [梁廷毓 2023](https://file.moc.gov.tw/001/Upload/497/relfile/11903/187565/a626a9f2-a115-40c5-a323-7c240c874c5f.pdf)（整理翁佳音、康培德、陳宗仁、簡宏逸） | 已核對 |
| 1654 年地圖的方向、村社對照、最早畫出臺北盆地 | 研究 | [〈大臺北古地圖〉](https://zh.wikipedia.org/zh-tw/大臺北古地圖)，引翁佳音 1998 | 已核對 |
| 古地圖上的字（MONTES GRANDES DE MUCHA MADERA、圖名翻譯） | 本站翻譯 | 我看圖讀出來的；圖名原文來自檔案館目錄 | 1626 年圖上港口入口的小字只確定是在講水深，數字沒寫 |

## 古地圖（全部公有領域）

| 圖 | 收藏 | 維基共享資源 |
|---|---|---|
| 1626 年西班牙雞籠港圖，Pedro de Vera | 西班牙印度群島總檔案館 MP Filipinas 6 | [File:Map of the Spanish Port in Jilong, Taiwan, 1626.jpg](https://commons.wikimedia.org/wiki/File:Map_of_the_Spanish_Port_in_Jilong,_Taiwan,_1626.jpg) |
| 約 1630 年荷蘭「敵人在雞籠和淡水的情況圖」 | 荷蘭國家檔案館 VELH0141 | [File:AMH-7131-NA ...](https://commons.wikimedia.org/wiki/File:AMH-7131-NA_Map_of_Spanish_fort_at_Tamsui,_later_in_hands_of_the_VOC.jpg) |
| 約 1654 年〈淡水與其附近村社暨雞籠島略圖〉 | 荷蘭國家檔案館 VEL1127 | [File:AMH-4602-NA ...](https://commons.wikimedia.org/wiki/File:AMH-4602-NA_Map_of_Tamsuy_and_Kelang.jpg) |

**已知限制**：圖片是直接從 `upload.wikimedia.org` 載入的縮圖（500／960／1280 px），沒有放進專案。這個工作環境連不到維基共享資源，下載不了圖檔。WEB-STANDARDS 第 4 節希望資源放在自己的網域，之後可以把這三張縮圖下載成 webp 放到 `assets/spanish-north/`，再改 `src`。網址我在使用者電腦的瀏覽器裡確認過都打得開。

## 還沒查證、沒有放進頁面的

- 1636 年 Francisco Váez 神父的死：Borao 書的附錄有標題，但試讀本沒有內文，頁面只寫「甚至有傳教士因此被殺」。
- 〈臺灣西班牙統治時期〉寫 8 月 28 日投降，〈雞籠之戰〉和 Borao 寫 26 日，頁面用 26 日。
- 巴賽村社名稱對照（Taparri、Quimaurri 對應金包里社還是大雞籠社）兩篇維基百科說法相反，頁面只寫西班牙文拼法，沒有對應到中文社名。

## 怎麼在本機測試

```
python3 -m http.server 8000
```

打開 http://localhost:8000/spanish-north.html 。

我實際做過的檢查（2026-12-03）：

- Playwright：桌機 1280、手機 390，主控台沒有錯誤（字型、圖片在測試時擋掉），沒有左右溢出；深色模式；圖片載不到時顯示說明。
- 投影模式 1366×768、1920×1080：七個小單元都能開，太長的自動分頁（1366 寬時「為什麼要來」5 頁、「投降」3 頁）。
- 鍵盤：Tab 走過所有按鈕和連結，焦點外框看得到；古地圖分頁可以用左右鍵。
- Impeccable（npx impeccable@latest）：`detect http://localhost:8000/spanish-north.html` 0 個問題。只掃原始碼時會報 `cramped-padding`（`section.unit` 的底線），和 villages 分支一樣是誤判。
- 測試時圖片用同尺寸的假圖代替；真的圖只在使用者電腦瀏覽器單獨打開確認過，沒有在整頁裡看過。沒有在真的平板、投影機上看過。
