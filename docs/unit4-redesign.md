# 第四單元重新設計：七章的外殼和分工規格

2026-12-03。外殼由對話串「重新設計第四單元七章」做好，分支 `claude/project-thread-l615w7`。其他章的對話串從這個分支開自己的分支接著做。

## 現在 `unit4.html` 長什麼樣子

- 內嵌的大段程式已經全部搬出去，`unit4.html` 從 2,063 行變成約 1,100 行（剩下的大多是 `<style>`）。
- `<main>` 裡是八個 `<div class="chap">`：`#ch1`～`#ch7` 和 `#end`（小測驗）。每章開頭是 `<header class="chap-head">`，裡面一個 `<h2 class="chap-t">` 和一段 `.chap-lede`。章裡面放這一章的 `section.unit`。
- 段落列（`#rail`）只列七章和小測驗。`railSpy()` 改成照段落列的連結找目標，所以連到章的 `div` 也會亮。
- 「從歐洲開船到亞洲」（`#voyage`）已經砍掉。

| 章 | `id` | 目前放的舊小單元 | 誰做 |
|---|---|---|---|
| 一　世界為什麼來到東亞？ | `ch1` | 已改成新章（`ch1.js`、`ch1.css`）：`before`、精簡的 `powers`（保留美國）、新的 `seaban`（海禁） | 本串 |
| 二　臺灣為什麼被看見？ | `ch2` | 新的 `seen`（誰來到臺灣附近）、`merchants`（商人／海盜／官員）寫在 `ch2.js`、`ch2.css`；`hub` 還是舊的 | 本串 |
| 三　誰住在臺灣、誰來了？ | `ch3` | `rulers` | 「重寫第四單元第三、四章」 |
| 四　貿易怎麼改變臺灣？ | `ch4` | `deer`、`trade` | 同上 |
| 五　1661–1662 鄭荷之戰 | `ch5` | `luermen` | 「重寫第四單元第五到七章」 |
| 六　同一段歷史，不同的說法 | `ch6` | `timewalk`、`legend`、`sources` | 同上 |
| 七　地名裡的四百年 | `ch7` | `taijiang`、`names` | 同上 |
| 小測驗 | `end` | `quiz` | 最後依新內容重出（等各章都好了） |

## 程式放哪裡

```
assets/unit4/
  u4-data.js      地圖資料 RELIEF、LANDS（只放資料，不要改）
  u4-common.js    共用工具：$、$$、clamp、reliefMap、flatMap、zoomButtons、marker、quiz、railSpy、lineChart，
                  還有顏色 NL、ES、ZH、QG、NA（全域變數）
  old-<id>.js     舊小單元的程式，原封不動搬出來，每個檔自己包在 (function(){ … })() 裡
  u4-init.js      最後執行：railSpy()、body.dataset.ready
  u4-shell.css    章標題的樣式
  chN.js / chN.css   新的一章（自己建）
```

`unit4.html` 底部的 `<script defer>` 依序載入：`u4-data` → `u4-common` → 各 `old-*.js` → `u4-init`。新的章加在 `u4-init.js` 前面。

## 做新的一章要改的地方（只改自己的範圍，避免衝突）

1. 在 `assets/unit4/` 新增 `chN.js`（和需要的話 `chN.css`）。可以直接用 `u4-common.js` 的工具。
2. 在 `unit4.html` 只改自己那個 `<div class="chap" id="chN">` 裡面：改 `chap-lede`、換掉或新增 `section.unit`。
3. 舊小單元被取代時：刪掉它的 `section`、刪掉 `assets/unit4/old-<id>.js`、刪掉 `unit4.html` 底部對應的那一行 `<script>`。舊小單元在 `<style>` 裡的樣式先不用刪（大家共用同一段 `<style>`，最後再一起清）。
4. 新的 `<script>`／`<link>` 各加一行，放在自己章的位置附近（`<script>` 放在 `u4-init.js` 前面），版本號從 `?v=1` 開始。
5. 不要動別章的 `div.chap`、`u4-common.js`、`u4-data.js`。真的需要改共用工具，在這份文件最下面「共用工具改動紀錄」寫一行再改。

## 內容規則（老師定的）

- 兩本主要引用來源：周婉窈《少年臺灣史》（2019 增訂版）、李文成《一歷百憂解 1：上癮臺灣史》（2023）。整理檔放在專案資料夾 `/mnt/project-files/unit4-redesign/books-private/`，**不可以放進這個公開專案**：不貼原文、不放書上的圖。用自己的話改寫，每段註明出處，格式：`出處：周婉窈《少年臺灣史》第二篇 3`。
- 史實和數字以《少年臺灣史》為主；《上癮臺灣史》只補故事，數字不單獨用它。
- 2026-12-06 老師再加兩本引用來源：吳宜蓉《開箱臺灣史》（時報出版）、黃震南《臺灣史上最有梗的臺灣史》。規則和《上癮臺灣史》一樣：只補故事和角度，數字要另外找到出處對過才用；書裡的說法和官方資料不一樣時（例如「黃牛是荷蘭人帶來的」），兩種都寫出來，讓學生比較證據。出處格式：`出處：吳宜蓉《開箱臺灣史》第二篇〈荷蘭豆、土檨仔、黃牛〉`、`出處：黃震南《臺灣史上最有梗的臺灣史》第 2 章`。
- 圖、表自己畫（SVG），不用書上的圖。
- 書以外的出處照舊附網址；數字標清楚是史料紀錄、還是遊戲設定或示意。
- 已經上線、不要退回的修正：時間軸地圖上一直有原住民村社；1664–1668 荷蘭人重回雞籠；海上強權不用「接力、交棒」的比喻。
- 其他照 `CLAUDE.md`、`WEB-STANDARDS.md`、`DESIGN.md`：文字寫給五年級、不用 emoji 當圖示、全螢幕不用 `vh`。

## 標題層級

章標題是 `h2.chap-t`（36px）。章裡面小單元原本的 `h2` 先維持 `h2`，`u4-shell.css` 讓它在章裡面小一號（28px）。新做的小單元也用 `h2`，這樣全螢幕時每個小單元還是有自己的大標題。

## 本機測試

```
python3 -m http.server 8000
```

工作環境如果連不到 cdnjs，`unit4.html` 的 d3 會載不到。測試時可以用 Playwright 把 `d3.min.js` 換成本機的檔（`npm pack d3@7.8.5` 解開後的 `package/dist/d3.min.js`）：

```js
await page.route(/d3\.min\.js/, r => r.fulfill({ body: fs.readFileSync('d3.min.js'), contentType: 'text/javascript' }));
```

外殼這一步的驗證：每個舊小單元搬家前後，畫出來的元素數量一樣、主控台沒有錯誤、截圖除了段落列的亮點以外沒有差別。

## 合併順序

各章分支先把 `claude/project-thread-l615w7` 併進來；合併前再把 `origin/main` 併進來測一次。老師說「合併」才推 `main`。

## 共用工具改動紀錄

- 2026-12-03：`railSpy()` 改成照段落列連結找目標（原本只找 `section.unit`）。
- 2026-12-03（第三、四章）：沒有改共用工具。保留舊的 `section` id `rulers`、`deer`、`trade`（`sinkan.html` 連到 `unit4.html#rulers`）。新增 `#c3-sha`、`#c3-pop`、`#c3-kuo`、`#c4-data`、`#c4-after`。出處那一行用 `p.src`（定義在 `ch3.css`、`ch4.css`，其他章要用可以照抄）。
- 2026-12-03（合併 main 的鹿皮頁和條約）：`#deerskin` 放進第四章（在 `#deer` 後面），第四章的帳本 `#c4-data` 改成只放蔗糖；`#treaty` 先放在第五章 `#luermen` 後面，第五章那串可以再調整。`deerskin.js`、`treaty.js` 留在 `assets/`。

## 第五到七章（2026-12-03，分支 `claude/project-thread-rb9tkn`）

- 第五章 `#ch5`：`#luermen`（領航員挑戰，程式 `ch5.js`）→ `#siege`（圍城九個月：時間軸、示意地圖、鄭軍人數說法）→ `#treaty`（上半「1662 年，打開真正的條約」分類互動 `ch5-treaty.js`，原本是 main 上的 `assets/treaty.js`；下半「說好的事，做到了嗎？」在 `ch5.js`）。
- 第六章 `#ch6`：`#words`（好多種叫法＋寫一句話）→ `#legend` → `#sources`（加了「鄭軍到底有幾個人？」）→ `#timewalk`。程式 `ch6.js`；史料實境仍是 `assets/timewalk.js`。
- 第七章 `#ch7`：`#taijiang`（`old-taijiang.js` 沒有改）→ `#renames`（一個地方換了幾個名字）→ `#names`（拿掉和 `tuntian.html` 重複的「鄭氏軍隊屯墾」分頁，改成連到兵營頁）。程式 `ch7.js`。

- 條約分類互動原本的 `assets/treaty.js` 搬到 `assets/unit4/ch5-treaty.js`，和「說好的事，做到了嗎？」放在同一個 `#treaty`。

## 新頁「一家會打仗的公司」（2026-12-06，分支 `claude/voc-page`）

- `voc.html`＋`assets/voc/`：荷蘭東印度公司能做哪些國家才能做的事、1649 年各據點獲利排行（日本 38.8%、臺灣 25.6%）、芒果／荷蘭豆／黃牛／羅馬字的證據強弱。主要依《少年臺灣史》第二篇 2、《開箱臺灣史》第二篇、《臺灣史上最有梗的臺灣史》第 2 章，另附網路出處。
- 第四單元 F 版上線後，原本 `#trade` 底下那一行連結跟著拿掉了；目前從網站導覽進這頁。要不要在第四章加連結，由負責第四單元的對話串決定。`site-nav.js` 加了這頁，版本號全站改成 `?v=9`。
- 和現有內容的分工：鹿皮、糖、轉口貿易只放連結到第二、四章；新港文只放連結到 `sinkan.html`；鄭成功的不同形象（《開箱臺灣史》第三篇、《最有梗》第 3 章）已經由 `koxinga-faces.html` 和第六章處理，這頁不重做。
