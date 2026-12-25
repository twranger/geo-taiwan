# 給在這個專案工作的 AI 助手

**海佃地圖**（geo.twranger.com）：康軒五上社會的補充互動網頁，地圖與真實資料為主，給國小五年級學生和上課投影用。

**動手前先讀完下面這份共用規範**（twranger 全部網站都遵守同一份）：

@WEB-STANDARDS.md

這個專案已經有 `DESIGN.md`（2026-11-13 確認）。三份有衝突時：`DESIGN.md` ＞ `WEB-STANDARDS.md` ＞ 你的習慣。

## 這個專案怎麼運作

- 純靜態網站，沒有建置步驟：根目錄的 `.html` 就是上線的檔案，共用的導覽與樣式在 `assets/`（`site-nav.js`、`site-nav.css`、`site.css`）。部署在 GitHub Pages（`CNAME`）。
- 會定時更新的資料（地震、水庫、台電發電）在**公開的** `twranger/geo-taiwan-data` 倉庫，由那邊的 GitHub Actions 更新（2026-12-14 搬過去，因為本倉庫要改成私人，私人倉庫的排程會用掉付費額度）。網頁用 `https://raw.githubusercontent.com/twranger/geo-taiwan-data/<分支>/...` 讀：`index.html` 水庫、`quakes.html` 地震、`energy.html` 發電（`power-data` 分支）。要改抓取程式去那個倉庫改。本倉庫 `data/` 剩下的是固定資料。
- 每次改到 `*.html` 或 `assets/`，`.github/workflows/impeccable.yml` 會自動用最新版 Impeccable 掃描，結果在 `audit` 分支；改完去看有沒有新問題。
- 本機預覽：在專案根目錄跑 `python3 -m http.server 8000`。

## 上線基本功還缺的（2026-11-26 用 Impeccable 4.11.1 檢查，尚未逐項人工確認）

網站圖示、分享預覽圖、README（目前只有標題，沒有本機執行說明）、部分文字對比；有單檔超過 1,000 行的頁面，新增功能時不要再往裡面加，拆成獨立檔。改到相關地方時順手補上。

## 和其他對話串協調

對話串之間不能直接傳訊息。做了會影響別人的決定就寫進這一頁；合併前先把 `origin/main` 併進自己的分支再測一次。
推到 `main` 就會直接上線（GitHub Pages），所以合併等於部署：要等使用者明確說「合併」。

## 共用元件紀錄

- **全班一起玩的座號上鎖（2026-12-24 資安修正）**：學生的平板先做 Firebase 匿名登入，`cid` 就是登入編號；坐座號一律走 `assets/class-seat.js` 的 `claimFs`／`claimRt`，不要再列出全班的 `nmth_live`／`cl_live`。規則在 `nmth-host.html` 的 `RULES`，發布順序與 Realtime Database 的規則見 `docs/class-rules.md`。

- **投影模式（2026-11-30）**：`assets/present.js` 會在每個 `section.unit` 右上角加「全螢幕」按鈕。全螢幕時自動縮放（CSS `zoom`，並設 `--pz-z` 變數），讓整個小單元剛好放進螢幕、不用捲動；內容太長時自動分成幾頁，下方有「上一頁／下一頁」（簡報筆的 PageUp/PageDown 也可以）。分頁時，`.duo`、`.mapbox`、`.tabs`、`p`、`ul` 等不會被切開（清單在 `present.js` 的 `ATOM`）。新頁面只要照樣用 `section.unit` 並在 `site-nav.js` 後面引入 `present.js` 就有。全螢幕時不要用 `vh` 訂元件高度（會和自動縮放互相影響），改用固定高度，例如 `assets/timewalk.js` 的 `.pz-on .tw-stage{height:560px}`。

- **第四單元七章外殼（2026-12-03）**：`unit4.html` 的程式全部搬到 `assets/unit4/`（`u4-data.js`、`u4-common.js`、每個舊小單元一個 `old-<id>.js`）。`<main>` 分成 `div.chap#ch1`～`#ch7`，每章一個 `chN.js`。各章只改自己的 `div.chap`；分工、引用格式（兩本書不能放進專案）寫在 `docs/unit4-redesign.md`。

- **資料來源放最下面（2026-12-07，老師的要求）**：段落、卡片裡不再放「出處：…」。`assets/refs.js` 在 `present.js` 後面、各頁程式前面引入，會把 `.src-line`、`p.src`、`a.src` 收走，依段落（第四單元依章）列在頁面最下面的「資料來源」，同一本書的篇章自動併成一行。程式畫出來的卡片：初始化時呼叫 `window.cite('#段落id', '出處 html')` 登記，不要畫在卡片上；整頁共用的清單用 `window.cite('*', …)`。已套用：`unit4.html`、`voc.html`、`spanish-north.html`、`tuntian.html`、`sinkan.html`、`villages-1650.html`、`pingpu.html`、`koxinga-faces.html`。第四單元 F 版還有兩處在畫面上的出處沒有收（`ch6-v3.js` 詞輪下方、`ch7-v3.js` 地圖 HUD），請負責第四單元的對話串改用 `window.cite`。

- **第四單元字級與版面（2026-12-07，老師說 F 版字太小、左右長短不一）**：這個單元主要在教室大螢幕投影：內文 19px、說明和想一想 20px、最小的標籤 18px、小單元標題 28px，畫布地圖標籤 17–18px。版面寫在 `assets/unit4/u4-readable.css`（放在第四單元所有樣式最後）：說明、舞台、想一想、延伸閱讀左右切齊；寬螢幕右側說明欄 440px，裡面的卡片撐滿整欄。新加的字不要小於 18px，說明文字用 19px 以上。標題和說明改成白話，不用「稜鏡、探照燈、鑑定鏡、暗房、真相」這類花俏名稱。

- **第四單元新增與拆分（2026-12-07）**：第四章新增 `#plants`「400 年前，哪些水果和作物傳進臺灣？」（`assets/unit4/ch4-plants.js`、`ch4-plants.css`），12 種水果作物，各標原產地、傳來的路、證據等級（荷蘭鄭氏時代紀錄／清初地方志／只有後來的說法）。第六章原本的 `#words` 拆成兩個小單元：`#words`（同一個人、同一件事，好多種叫法，大字句子機）和 `#legend`（鄭成功真的去過那裡嗎？傳說地圖，`koxinga-faces.html` 連到這裡）。程式仍在 `ch6-v3.js`，靠 id 找元素。

- **選單分組與 voc.html 搬家（2026-12-17，老師同意）**：`site-nav.js` 每個頁面可加 `h`（小標），選單在那一頁前面畫一條分組小標；第三、四單元分「主課／延伸／互動任務」，第四單元延伸再分荷西、平埔、鄭氏三組，`nmth-quest.html` 兩個單元都列（第三、四單元複習）。`voc.html` 只剩轉址：公司能做什麼 `unit4.html#voc`、1649 賺錢排行 `unit4.html#profit`（新搬進第三章，樣式在 `ch3-voc.css`）、芒果黃牛 `columbian.html#leftover`；三處都共用 `assets/voc/voc.js`（找得到元素才動作）。**頁面先不合併**（平埔三頁、鄭氏兩頁用選單分組，不用頁籤合併，免得投影分頁與舊連結壞掉）；`unit3.html` 1 MB 待另外拆。
- **參考書新內容（2026-12-17）**：第三單元新頁 `austronesian.html`「臺灣給世界的禮物」（南島語族航程、同一個字、家族樹；程式 `assets/austronesian/`，地圖陸地由 `tools/columbian/build-land.py 40 290 30 -50 assets/austronesian/land.png` 產生），列在選單第三單元「延伸」。第四單元新增三個小單元，程式與樣式共用 `assets/unit4/u4-books.js`、`u4-books.css`（找得到元素才動作）：第三章 `#lamey`（1636 小琉球）、第五章 `#crossroads`（鄭家的三個岔路口，放在 `#luermen` 前）、第六章 `#temple`（上帝公廟說法來源，放在 `#sources` 前；`.tp-top` 包住標題和題目，投影分頁才不會只剩標題）。小琉球的人數各書不同，頁面上兩本書並列，不要只挑一個數字。
- **`austronesian.html` 的 `#family`（2026-12-26）**：「一千多種語言，分成十個大家族」：先猜幾支只在臺灣，再看 1,280 種南島語言的位置。程式 `assets/austronesian/langs.js`，資料 `langs.json` 由 `tools/austronesian/build-langs.py` 從 Glottolog 5.4（Zenodo，CC BY 4.0）產生；新版的第一層分支若和對照表不同，程式會停下來，要先改 `ZH`、`NAME` 和頁面上寫的「十支、九支、1,280」。分法是 Glottolog 的，頁面要一直寫「別的書可能分成不一樣多支」。
- **第五章 `#confucius`（2026-12-22）**：「孔子的話，怎麼來到臺灣？」放在 `#treaty` 後面（程式樣式同 `u4-books.*`）：臺南孔廟四個時代、「全臺首學」兩種說法、「為什麼換了好幾個統治者，大家都推崇孔子？」（老師 12-22 要求：用高年級聽得懂的話講權力怎麼運作；四排「統治者喜歡的一半／被跳過的一半」＋四個時代（明鄭、清、日本、國民政府戒嚴時期）各一件有出處的雙標證據＋權力的老規則；解嚴後的政黨不放）、「孔子真的這樣說嗎？」六句（原文依中國哲學書電子化計劃）。日治時期中止儒學演說（1924、1928）那兩件事，國立臺灣圖書館原文連不到、還沒核實，沒有放；現代政黨的評論不放進給小學生的頁面。
- **第三章 `#voc`（2026-12-07）**：「統治臺灣南部的，是一家公司」放在 `#c3-power` 前面，8 件事的「今天的公司可以嗎？」互動，程式共用 `assets/voc/voc.js`（它只在找得到 `#sortList`、`#pGuess`、`#evBox` 時才動作），樣式在 `assets/unit4/ch3-voc.css`。完整版在 `voc.html`。

- **第四章 `#pacht`、第六章案件四（2026-12-07）**：`#pacht`「贌社：一年喊價一次」放在 `#deerskin` 後面（`assets/unit4/ch4-pacht.js`、`.css`），喊價遊戲和 1646–1654 六個村社的贌金，數字來自吳聰敏講義。`#sources` 加了案件四「西班牙人看見了飛碟？」（`ch6-v3.js` 的 `CASES`）。`#plants` 加了甘蔗。參考書加入賴祥蔚《穿越臺灣趣歷史》1–3（見 `docs/unit4-redesign.md`）。

- **阿美族棒球遊戲（2026-12-10）**：`baseball.html`，從 `geo03.html` 上方「用這支隊伍打一場」進入，讀 `localStorage` 的 `geo03.v9.lineup`。程式在 `assets/baseball/`（規則與模擬 `bb-engine.js`、`bb-physics.js`；3D 畫面 `bb3d-*.js`；投球、揮棒動作用 `bb3d-pose.js` 的「手腳目標位置＋IK」，不要再對骨頭硬塞角度），球員與對手資料在 `assets/baseball/data/`（由 `tools/baseball/make-game-ratings.js` 產生）。3D 人物與動作是 Quaternius CC0（`assets/baseball/models/`），three.js r170 放在 `assets/vendor/three/`。投球、揮棒優先用 Driveline OpenBiomechanics 的職業／大學球員關節中心資料（`assets/baseball/models/obm/*.json`，CC BY-NC-SA 4.0，`bb3d-obm.js` 依方向驅動骨頭，轉換程式 `tools/baseball/obm-extract.py`）；短打、傳接球用 CMU 動作捕捉（`assets/baseball/models/mocap.glb`，由 `tools/baseball/bvh-to-clip.js` 從 CMU 124、09、33 的 BVH 轉出；`bb3d-mocap.js` 套用，失敗才退回 `bb3d-pose.js`）。另有重播 `bb-replay.js`、球種圖鑑 `bb-pitch-guide.js`、逐球紀錄與成績表 `bb-log.js`、原創合成音樂 `bb-music.js`。改規則或能力後跑 `node tests/baseball-sim-check.js`，14 項都要通過。比賽畫面用 1600×900 座標整塊縮放；選單是一般排版，1366×768 要一屏看完。人物身形在載入時由 `bb3d-body.js` 依骨頭權重修瘦、磨平（不用模型的法線貼圖）；重播 `bb3d-replaycap.js` 錄整個場景（每個人的骨頭、球、鏡頭），安打出局會從投球一路播到守備結束。擊球後的轉播鏡頭在 `bb3d-broadcast.js`（`fitShot` 把球、落點、野手框進畫面）。音效與配樂在 `assets/baseball/audio/`（來源見 `baseball.html` 頁尾）；擊球、接球、觸殺、風聲與應援團循環由 `tools/baseball/make-sfx.py` 合成（2026-12-10 發現 neon 給的擊球、接球、觸殺三個檔是無聲的；換音檔後用 `ffmpeg -af volumedetect` 確認不是靜音）。選單不放音樂；比賽中阿美族進攻放應援團、對手進攻放球場音樂（`bb-music.js` 的 `startGameBgm`）。選單「守備跑壘」預設電腦自動（`cfg.fieldingMode`，2026-12-14 使用者指定），可改自己操控。
  - 人物（2026-12-10）：底模是 Quaternius 免費版唯一的「Superhero_Male」健美體型。`bb3d-body.js` 的 `loosenUniform` 把球衣做成寬鬆筒狀、袖子褲管放寬，不要再改回貼身。帽子、頭盔尺寸是照頭骨在畫面上量的（`buildBaseballCap`），釘鞋直接畫在腳上（皮膚材質 y<0.118）。打者雙手握棒：`bb3d-obm.js` 依兩手位置放球棒，再用 IK 把兩手放到握把上。
  - 轉播（2026-12-10）：攻守交換有中央字卡＋空拍（`startHalfTransition`），每位打者上場有左下名牌＋特寫（`startBatterIntro`）；主審、一壘審手勢在 `bb3d-ump.js`（`director.umpCall`）；投手投完會轉身看球。重播用前後兩格內插、球飛向本壘時每格都錄，擊球那一刻球會對到球棒甜蜜點（`Replay.alignContact`）。測試要用 Playwright 的 `page.clock` 一格一格推進（swiftshader 太慢，用真實時間會跳格）。
  - neon 第 6–8 輪（2026-12-11）：投球九宮格、投球數據卡（標「遊戲估算」）、3D 頭像（`bb3d-portrait.js`，**不放真人照片**，neon 給的維基照片沒有收）、傳球小鑽石與方向鍵、多視角、單一跑者操控、中職風格配球（`bb-cpbl-cal.js`，聯盟平均用查證過的 2024 數字，其餘是估計）。線上 1v1（`bb-online.js`、`server/`）程式在，但選單按鈕 `#bbOnlineBtn` 先藏起來：介面太工程師、跨網路邀請碼含 IP，要改成學生看得懂、只在校內連線再開放。驗收 neon 的東西一定要每種模式都開一次（第 8 輪曾把所有模式都變成一個人）。
  - 音效版（2026-12-14，壓縮檔 `geo-taiwan-baseball-final.zip`）：只收音效與配樂：`bb-sound.js`、`bb-music.js`（AudioContext 自動恢復、關鍵時刻配樂 `clutch`、管風琴、ABS 挑戰、牽制、再見全壘打音效）、新音檔，以及 `server/bb-pvp-relay.js` 加固與它的測試。壓縮檔裡比 `main` 舊的部分沒有收：載入畫面（老師 12-13 的要求）、重新打開線上 1v1。
  - **球員頭像用使用者自己的（2026-12-14，使用者指定）**：`assets/baseball/portraits/*.jpg` 是使用者繪製的 104 張插圖頭像，清單與參考照片授權在 `data/wiki-portraits.json`，`photo-credits.html` 由它產生。`bb3d-portrait.js` 的 `getUrl` 先用這些檔，所有顯示頭像的地方都經過它。真人照片（`bb-photos.js`、`photos/`、連到 cpbl.com.tw 的圖）已移除，不要再加回來。
  - neon 第 10 輪（2026-12-14，`geo-taiwan-baseball-v10-final.zip`，使用者決定只上畫面）：只收 `bb3d-model.js`＋新檔 `bb3d-stylized.js`（Q 版 2.4 頭身公仔、賽璐璐光影、外輪廓線）、`bb3d-scene.js`／`bb3d-director.js`（明亮午後球場、曝光）、`bb3d-crowd.js`（觀眾配色）、`bb.css` 最後的轉播字卡樣式（拿掉 `backdrop-filter`：底色 94% 不透明，看不出來又耗效能）。v10 其他檔案是舊版改回去的（載入畫面、線上 1v1、頭像、刪測試），沒有收。**球員確定用 Q 版公仔（使用者 2026-12-14 決定），不要再改回寫實比例**，但要做得更精緻、不要廉價感。投完球卡頓、觀眾造型還沒做；第 11 輪任務說明見交給 neon 的 `NEON-TASK.md`。
  - neon 第 11 輪（2026-12-14，第一次照 `make-delivery.js` 只交改過的 9 個檔）：Q 版觀眾（`bb3d-crowd.js`，InstancedMesh、依核心數減量、20fps 更新、全壘打起立）、Q 版球員細節（`bb3d-stylized.js`）、`syncHud` 只在內容變了才重畫計分板與球員卡（`_lastScoreKey` 等）、得分與再見重播、攻守交換重設視角、ABS 視窗結束 1.5 秒內 C 鍵不切鏡頭。收件時修了三處：快取鍵加上隊名與安打失誤、每場開賽清空快取、3D 載入完再 `syncHud` 一次（不然球員卡停在背號、不會換上頭像）；重播字卡拿掉 emoji。neon 沒附效能數字，卡頓有沒有改善還沒量。
  - 日本隊與牽制（2026-12-14，`geo-taiwan-baseball-latest.zip`，整包、以第 11 輪基底 `d3cee02` 改的，沒有含第 11 輪交件）：收了新對手「2023 WBC 日本隊」（`wbc_japan`：`opponents.json`、`opponent-players.json`、`scouting.json`、`game-ratings.json` 各加 13 人，`portraits/jp_*.jpg` 13 張頭像，`wiki-portraits.json` 只加新的 13 筆）、牽制演出與重播（`bb-ui.js` 的 `doPickoff`、`director.playPickoffSequence`、`bb3d-broadcast.js`）、接球手臂平滑（`applyGloveIK` 依 dt 保持與收回，併入第 11 輪「捕手只追前方來球」）、重播手臂平滑、rig 快取。沒有收：載入畫面、線上 1v1、頭像讀取方式、守備預設、`wiki-portraits.json` 拿掉來源授權、刪測試、`bb.css` 加回 `backdrop-filter`，以及把第 11 輪觀眾、球員細節改回舊版。收件時修了：牽制呼叫不存在的 `Replay.beginPlay`（改 `startPitch`）、`bb3d-broadcast.js` 呼叫不存在的 `poseThrow`（改 `poseField(…,'throw',…)`；原本牽制會讓比賽卡在 fielding）、`OWN_PORTRAITS` 加入日本隊 13 人、`photo-credits.html` 加日本隊一行。
  - **轉場時的輸入（2026-12-14）**：打者名牌、攻守交換時按空白鍵／Enter／點畫面／按投球鈕，只會略過轉場；這一下的放開也吃掉，略過後 250ms 內不接受投球、揮棒（`bb-ui.js` 的 `inCutscene`、`skipCutscene`）。瀏覽器測試 `tests/baseball-skip-input.browser.cjs`（先開 `python3 -m http.server 8000`）。

- **首頁、第三單元、海平面拆檔（2026-12-25）**：`index.html`、`unit3.html`、`sealevel.html` 原本把樣式、程式、資料、圖片全塞在一個檔，現在分開放在 `assets/unit2/`、`assets/unit3/`、`assets/sealevel/`，HTML 只剩內容。同一個資料夾的 `.js` 照 HTML 裡的順序載入、共用最外層的變數（不要各自包函式），改了檔案要把那一行的 `?v=` 加一。第三單元和海平面共用的底層樣式在 `assets/unit-base.css`；`energy`、`gnss`、`unit1` 等頁還各自留著一份同樣的樣式，要拆時改用這一份。海平面的高度圖讀 `data/sealevel/`，一開始只讀臺南，全臺、世界、3D 按了才讀；第三單元的馬太鞍溪空照捲到附近才讀。函式庫放在 `assets/vendor/`，不要改回外部 CDN。
- **和 sound.twranger.com（海佃聲景地圖）互連（2026-12-25）**：八組相關題材的段落最後有 `<div class="ext-link to-sound">`，樣式在 `assets/site.css`（改了要把各頁 `site.css?v=` 加一），投影全螢幕時會收起來，才不會多分一頁。那邊用 `.to-geo` 連回 `quakes`、`gnss`、`sealevel`、`energy`、`index.html#typhoon`、`index.html#reservoir`、`columbian`、`villages-1650`、`tuntian`、`unit4.html#taijiang`、`unit4.html#renames`；**改檔名或 `id` 時兩邊一起改**。
