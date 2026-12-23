/* inquiry.html 專題探究五步驟：固定內容（單元與可延伸的問題、選題八原則、來源類型、自評表、老師給的資料包）。
   這裡只放自己的話，不放課本原文與頁碼。連結在 2026-12-23 核對過（見 CLAUDE.md「專題探究五步驟」）。
   k：'geo' 本站頁面、'sound' 海佃溪遊記（sound.twranger.com）、'gov' 政府或教育單位網站。 */
(function (root) {
  'use strict';
  var S = 'https://sound.twranger.com/';

  var UNITS = [
    { id: 'u1', code: '第一單元', title: '臺灣我的家', items: [
      { from: '臺灣的位置', q: '臺灣附近有些島，不只一個國家說是自己的。每一方的理由是什麼？',
        links: [{ k: 'geo', u: 'unit1.html', n: '世界上有爭議的領土' }] },
      { from: '公共設施要放哪裡', q: '大家都需要、可是沒有人想住在隔壁的設施（像焚化爐、基地台），要蓋在哪裡才公平？',
        links: [{ k: 'sound', u: S + 'inq-siting.html', n: '焚化爐和基地台要蓋哪裡' }, { k: 'sound', u: S + 'inq-rail.html', n: '鐵路沉到地下，城市縫合了嗎' }] },
      { from: '網路與法律', q: '做報告用網路上的圖、把同學的合照傳上網，要先注意什麼？',
        links: [{ k: 'gov', u: 'https://eliteracy.edu.tw/Tip.aspx?id=4104&from=et', n: '教孩子遵守《著作權法》（中小學數位素養教育資源網）' },
          { k: 'gov', u: 'https://www.junyiacademy.org/video/AB7aAoeso9Y?parent-topic-id=h4cfl-f', n: '資訊生活中的法律常識（均一教育平台）' }] },
      { from: '海女與牽罟', q: '捕魚的方法越來越新，海女、牽罟這些老方法還要保存嗎？變成觀光活動以後，還算是原來的文化嗎？', links: [] },
      { from: '新住民', q: '從別的國家搬來臺灣的人，生活上最需要哪些幫忙？', tip: '這一題很適合用「訪問」當資料。', links: [] },
      { from: '優先席', q: '看不出來不舒服的人坐了優先席，旁邊的人該怎麼判斷？規定和體貼，哪一個比較有用？', links: [] },
      { from: '飛過臺灣上空的飛機', q: '飛機沒有降落，只是飛過臺灣上空，為什麼也要付費？這和臺灣的位置有什麼關係？', links: [] },
      { from: '節目分級', q: '家長、醫師、小學生對節目分級的看法不一樣，怎麼同時顧到保護和自由？', links: [] }
    ] },
    { id: 'u2', code: '第二單元', title: '臺灣的自然環境與生活', items: [
      { from: '被填平的水塘與魚塭', q: '水塘、魚塭被填平蓋房子以後，下大雨時，水會流去哪裡？',
        links: [{ k: 'sound', u: S + 'gis.html', n: '探究地景（任務「被填平的水塘，會淹回來嗎」）' }, { k: 'sound', u: S + 'hand.html', n: '離河多高' }, { k: 'sound', u: S + 'flood-radar.html', n: '雷達看見淹水了嗎' }] },
      { from: '海岸與沙洲', q: '家鄉附近的沙洲和海岸，這十年有什麼改變？',
        links: [{ k: 'sound', u: S + 'inq-coast.html', n: '七股的沙洲會不會消失' }, { k: 'geo', u: 'sealevel.html', n: '如果海平面上升了' }] },
      { from: '上學路上的熱', q: '上學的路上，哪一段最熱？有樹蔭和沒樹蔭差多少？',
        links: [{ k: 'sound', u: S + 'school-route.html', n: '通學路體檢' }, { k: 'sound', u: S + 'feel.html', n: '這裡為什麼熱' }, { k: 'sound', u: S + 'heat-check.html', n: '比平常熱嗎' }] },
      { from: '颱風與防災', q: '颱風帶來災害，也帶來水。都市、農村、海邊的防災準備，哪裡不一樣？',
        links: [{ k: 'geo', u: './#typhoon', n: '影響臺灣的颱風路徑' }, { k: 'gov', u: 'https://kids.ey.gov.tw/Page/EF3C8C5994B7C301', n: '行政院兒童網：防災知識營' },
          { k: 'gov', u: 'https://edu.cwa.gov.tw/PopularScience/kids_cate.html', n: '中央氣象署數位科普網：兒童區' }, { k: 'gov', u: 'https://www.junyiacademy.org/video/tZwbj8L3CDg?parent-topic-id=coocele-t5', n: '臺灣的氣候災害（均一教育平台）' }] },
      { from: '板塊與地震', q: '臺灣為什麼地震多？我住的地方，地面每年往哪裡移動？',
        links: [{ k: 'geo', u: 'quakes.html', n: '臺灣底下的地震' }, { k: 'geo', u: 'gnss.html', n: '臺灣每年都在移動' }, { k: 'gov', u: 'https://www.nmns.edu.tw/park_921/index.html', n: '921 地震教育園區' }] },
      { from: '魚塭上的光電板', q: '魚塭上蓋了光電板，來過冬的黑面琵鷺還有地方吃飯嗎？',
        links: [{ k: 'sound', u: S + 'inq-solar.html', n: '魚塭上的光電板和黑面琵鷺' }, { k: 'sound', u: S + 'inq-pond.html', n: '黑面琵鷺的魚塭月曆' }] },
      { from: '地形與產業', q: '山坡地從種茶變成科學園區、從伐木變成森林遊樂區，對住在那裡的人是好還是壞？',
        links: [{ k: 'geo', u: './#landform', n: '臺灣島的五大地形' }, { k: 'gov', u: 'https://www.junyiacademy.org/video/RSBLuXXvmUA?parent-topic-id=coocele-t5', n: '臺灣的五大地形與特殊地形（均一教育平台）' }] },
      { from: '水庫', q: '蓋水庫可以解決缺水，可是有村子被淹掉、動物失去住的地方。要怎麼取捨？',
        links: [{ k: 'geo', u: './#reservoir', n: '颱風與水庫蓄水量' }] },
      { from: '我們用的電', q: '風力發電機、太陽能板……我們現在用的電是從哪裡來的？',
        links: [{ k: 'geo', u: 'energy.html', n: '臺灣現在用什麼發電？' }, { k: 'sound', u: S + 'roof-solar.html', n: '學校屋頂能發多少電' }] },
      { from: '以前的人怎麼防災', q: '以前的人蓋擋風的菜宅、可以扛著走的竹籠茨，對現在的防災有什麼啟發？', links: [] }
    ] },
    { id: 'u3', code: '第三單元', title: '尋根探源話臺灣', items: [
      { from: '老地名', q: '老地名和一百年前的地圖，藏著以前的人怎麼生活的線索嗎？',
        links: [{ k: 'sound', u: S + 'gazetteer.html', n: '百年前的臺灣地名辭典' }, { k: 'sound', u: S + 'gis.html', n: '探究地景（任務「古地名尋寶」）' }] },
      { from: '史前人住哪裡', q: '史前的人為什麼常常選河邊的平地住？從石器到鐵器，生活變了什麼？',
        links: [{ k: 'geo', u: 'unit3.html#sites', n: '如果你是史前人類，要住在哪裡？' }, { k: 'geo', u: 'prehistory.html', n: '史前生存大冒險' }] },
      { from: '臺灣玉', q: '幾千年前沒有大船，臺灣的玉怎麼會出現在海的另一邊？',
        links: [{ k: 'geo', u: 'unit3.html#jade', n: '臺灣玉之路' }, { k: 'geo', u: 'austronesian.html', n: '臺灣給世界的禮物' }] },
      { from: '平埔族群', q: '平埔族群去哪裡了？為什麼在統計表上看不到？',
        links: [{ k: 'geo', u: 'pingpu.html', n: '平埔族群去哪裡了？' }, { k: 'geo', u: 'villages-1650.html', n: '400 年前的臺灣村社' }] },
      { from: '傳說與禁忌', q: '原住民族的傳說和禁忌，怎麼保護山林和河流？和現在的法律像不像？',
        links: [{ k: 'geo', u: 'unit3.html#wisdom', n: '與自然共存的智慧' }, { k: 'geo', u: 'unit3.html#legend', n: '魯凱族的鬼湖傳說' }] },
      { from: '原住民族的語言', q: '臺灣原住民族的語言，和太平洋上其他島的語言為什麼這麼像？',
        links: [{ k: 'geo', u: 'austronesian.html', n: '臺灣給世界的禮物' }] },
      { from: '考古遺址的保存', q: '保存考古遺址，和現在的人要用那塊地（蓋房子、拜拜）有衝突時，要怎麼決定？',
        links: [{ k: 'geo', u: 'unit3.html#dig', n: '當一次考古學家' }] }
    ] },
    { id: 'u4', code: '第四單元', title: '大航海時代的臺灣', items: [
      { from: '台江內海', q: '課本上的台江內海，是怎麼一步一步從海變成陸地的？',
        links: [{ k: 'geo', u: 'unit4.html#taijiang', n: '台江內海怎麼變成陸地？' }, { k: 'sound', u: S + 'gis.html', n: '探究地景（任務「海變陸：台江時光機」）' }, { k: 'sound', u: S + 'trace.html', n: '舊圖對照自己描' }] },
      { from: '安平的古蹟', q: '海水變高的話，安平的古蹟會泡水嗎？',
        links: [{ k: 'sound', u: S + 'inq-sea.html', n: '海水變高，安平的古蹟會泡水嗎' }, { k: 'geo', u: 'sealevel.html', n: '如果海平面上升了' }] },
      { from: '梅花鹿', q: '以前西部平原有很多梅花鹿，為什麼後來幾乎看不到？現在復育又遇到什麼新問題？',
        links: [{ k: 'geo', u: 'unit4.html#deerskin', n: '一船一船的鹿皮去哪裡了？' }] },
      { from: '外來的作物和動物', q: '芒果、黃牛真的是荷蘭人帶來的嗎？這種說法要怎麼查證？',
        links: [{ k: 'geo', u: 'columbian.html#leftover', n: '芒果、黃牛是荷蘭人帶來的嗎？' }, { k: 'geo', u: 'unit4.html#plants', n: '400 年前，哪些水果和作物傳進臺灣？' }] },
      { from: '叫「紅毛」的東西', q: '名字裡有「紅毛」的東西，都和荷蘭人有關嗎？地名和俗語的由來要怎麼查？',
        links: [{ k: 'geo', u: 'unit4.html#names', n: '叫「紅毛」的東西，都和荷蘭人有關嗎？' }] },
      { from: '鄭成功', q: '同一個鄭成功，不同時代的人為什麼說法差這麼多？傳說和史實要怎麼分？',
        links: [{ k: 'geo', u: 'koxinga-faces.html', n: '好多個鄭成功' }, { k: 'geo', u: 'unit4.html#legend', n: '鄭成功真的去過那裡嗎？' }] },
      { from: '軍隊開墾留下的地名', q: '左營、林鳳營這些地名是怎麼來的？軍隊開墾對原本住在那裡的人有什麼影響？',
        links: [{ k: 'geo', u: 'tuntian.html', n: '從地名找回鄭氏的兵營' }] },
      { from: '用羅馬字寫自己的話', q: '西拉雅人用羅馬字寫自己的話、訂契約，後來對他們有什麼影響？',
        links: [{ k: 'geo', u: 'sinkan.html', n: '用羅馬字寫自己的話' }] },
      { from: '改名的城堡', q: '同一座城堡為什麼換過這麼多名字？古蹟要怎麼同時顧到保存和觀光？',
        links: [{ k: 'geo', u: 'unit4.html#renames', n: '一個地方，四百年換了幾個名字' }] }
    ] },
    { id: 'u5', code: '主題探究', title: '守護臺灣最美的風景', items: [
      { from: '景點的問題', q: '景點人太多、有垃圾、生態被破壞，要怎麼解決？有什麼看得到的數字或紀錄可以當證據？',
        links: [{ k: 'geo', u: 'explore.html', n: '守護臺灣最美的風景' }, { k: 'sound', u: S + 'land.html', n: '土地 3D 變遷' }, { k: 'sound', u: S + 'sound.html', n: '聲音地景' }] },
      { from: '家鄉的風景', q: '我們的家鄉有哪些值得守護的風景？政府和遊客各自可以做什麼？',
        links: [{ k: 'geo', u: 'explore.html#risks', n: '美景會一直美下去嗎？' }] }
    ] }
  ];

  var KIND = { geo: '本站', sound: '海佃溪遊記', gov: '政府或教育網站' };

  /* 選題八原則（整理自老師的專題探究研習筆記） */
  var PRINCIPLES = [
    { id: 'p1', t: '範圍不會太大', d: '縮到一個地方、一段時間或一件事，小學生做得完。', ex: '「臺灣的環境問題」太大；「家附近被填平的魚塭，下雨時水去哪裡？」剛好。' },
    { id: 'p2', t: '可以用查資料來回答', d: '要動手做實驗才知道的題目，比較適合自然課。', ex: '「哪一種橡皮擦擦得最乾淨？」要做實驗，不適合這次。' },
    { id: 'p3', t: '用臺灣習慣的說法', d: '用臺灣常用的詞，搜尋才找得到本地資料。', ex: '「短視頻」改成「短影音」。' },
    { id: 'p4', t: '沒有先決定答案', d: '題目先下了結論，查資料時就只會找支持自己的。', ex: '「為什麼大家都愛喝咖啡？」已經先認定大家都愛。' },
    { id: 'p5', t: '適合小學生查', d: '不查暴力、犯罪的細節。關心這類事情，可以改問法律和制度怎麼保護人。', ex: '改成「法律怎麼保護兒童和少年？」' },
    { id: 'p6', t: '不會變得太快', d: '變化很快的事，報告還沒做完就過時了。', ex: '「現在哪一個 AI 最厲害？」下個月答案就不一樣。' },
    { id: 'p7', t: '不是一查就有標準答案', d: '查一個網站就知道答案的題目，要再往下問「為什麼」「怎麼解決」。', ex: '「遺址在哪裡？」改成「保存遺址和使用土地有衝突時，怎麼決定？」' },
    { id: 'p8', t: '奇怪的題目也換個問法留下來', d: '不用丟掉自己的好奇心，改問「為什麼會有」「它有什麼用」。', ex: '「傳說是真的嗎？」改成「這個傳說怎麼保護了山林？」' }
  ];

  var ANGLES = [
    { t: '以前和現在', d: '以前為什麼這樣？現在變成什麼樣子？為什麼會變？' },
    { t: '兩邊都有道理', d: '要開發的人和要保存的人，各自在乎什麼？' },
    { t: '它有什麼用', d: '看起來奇怪的習俗或老方法，其實在保護什麼？' },
    { t: '問題和辦法', d: '現在遇到什麼問題？政府、居民和我們可以怎麼做？' }
  ];

  /* 來源類型。ev:true 是「自己從圖或現場得到的證據」，表單會多問幾格。 */
  var SOURCE_TYPES = [
    { id: 'gov', n: '政府或官方網站', official: true },
    { id: 'news', n: '新聞報導' },
    { id: 'acad', n: '學術或博物館資料', official: true },
    { id: 'book', n: '書或繪本', noUrl: true },
    { id: 'talk', n: '訪問（家人、師長、專家）', noUrl: true },
    { id: 'map', n: '地圖圖資（地圖上的圖層）', ev: true, official: true, ask: '我看的是哪一張地圖、哪一個圖層？', seen: '我在圖上看到什麼？（地點、年份、數字）' },
    { id: 'old', n: '新舊地圖套疊', ev: true, ask: '我比的是哪一年和哪一年的地圖？', seen: '兩張圖哪裡不一樣？' },
    { id: 'obs', n: '自己實測或觀察', ev: true, noUrl: true, official: true, ask: '我在哪一天、哪個地方、用什麼方法量或觀察？', seen: '我量到或看到什麼？（寫出數字或次數）' }
  ];
  var STANCES = [{ id: 'mid', n: '只講事實，沒有偏向哪一邊' }, { id: 'pro', n: '支持、看到好處' }, { id: 'con', n: '反對、擔心壞處' }];
  var KW_RESULTS = [{ id: 'many', n: '太多，找不到重點' }, { id: 'few', n: '太少，幾乎沒有' }, { id: 'off', n: '有資料，但不是我要的' }, { id: 'ok', n: '剛好，找到了' }];
  var CMP = [{ id: 'same', n: '和我猜的一樣' }, { id: 'fix', n: '要修正一部分' }, { id: 'flip', n: '和我猜的相反' }];

  /* 自評表：列是向度，欄是三個程度。依交接資料的重點整理，不是競賽用的正式評分表。 */
  var LEVELS = ['還在練習', '做到了', '做得很好'];
  var RUBRIC = [
    { id: 'r1', t: '題目', d: ['題目還很大，或一查就有答案', '題目縮小了，要比對資料才答得出來', '八個原則都檢查過，還說得出為什麼這樣改'] },
    { id: 'r2', t: '子題和猜想', d: ['子題還沒分清楚', '有 3 個以上子題，每個都先寫了猜想', '查不到時改過子題，也記下為什麼改'] },
    { id: 'r3', t: '資料夠不夠、多不多樣', d: ['有的子題只有 1 筆資料', '每個子題至少 2 筆，來自不同地方', '每個子題 3 筆以上，有不同來源、不同看法'] },
    { id: 'r4', t: '判斷資料', d: ['直接抄下來，沒有判斷', '每筆都評了星等、寫了理由，用自己的話列重點', '還檢查了對象、地方合不合，數字題找了有數字的資料'] },
    { id: 'r5', t: '和猜想比一比', d: ['沒有回頭看原來的猜想', '說得出哪些猜對、哪些要修正', '說得出是哪一筆資料讓我改變想法'] },
    { id: 'r6', t: '結論和研究限制', d: ['結論有些地方是憑感覺', '結論都找得到資料支持，也寫了研究限制', '回答了反方的問題，還沒有答案的地方也老實寫出來'] }
  ];

  var MODES = [
    { id: 'full', n: '完整五步驟', d: '從想問題做到寫結論。', steps: [1, 2, 3, 4, 5] },
    { id: 'topic', n: '只練定題和架構', d: '做第 1 到 3 步，適合配合課本、一兩節課練習。', steps: [1, 2, 3] },
    { id: 'data', n: '從找資料開始', d: '老師先給題目和子題，全班從第 4 步開始；也可以直接給 3 筆資料練習判讀。', steps: [3, 4, 5] }
  ];

  /* 老師給的資料包：只給標題和網址，重點、星等要學生自己讀了再填。 */
  var PACKS = [
    { id: 'typhoon', n: '颱風來之前', topic: '颱風來之前，都市、農村和海邊要做的準備有什麼不一樣？', unit: 'u2',
      subs: ['颱風會帶來哪些災害？', '不同地方的人要做哪些準備？'],
      srcs: [{ sub: 0, type: 'gov', title: '中央氣象署數位科普網：兒童區', url: 'https://edu.cwa.gov.tw/PopularScience/kids_cate.html' },
        { sub: 1, type: 'gov', title: '行政院兒童網：防災知識營', url: 'https://kids.ey.gov.tw/Page/EF3C8C5994B7C301' },
        { sub: 0, type: 'acad', title: '臺灣的氣候災害：梅雨、颱風、寒流、地震（均一教育平台）', url: 'https://www.junyiacademy.org/video/tZwbj8L3CDg?parent-topic-id=coocele-t5' }] }
  ];

  /* 範例只做到第 3 步，資料要自己找。猜想是學生的猜測，不是事實。 */
  var DEMO = {
    unit: 'u2', pick: '水塘、魚塭被填平蓋房子以後，下大雨時，水會流去哪裡？',
    q0: '魚塭不見了會怎樣？', why: '我家附近以前有魚塭，現在變成房子。下大雨的時候路上會積水，我想知道有沒有關係。',
    topic: '我家附近的魚塭被填平蓋房子以後，下大雨時積水有沒有變多？', target: '住在重劃區的居民', place: '學校附近的重劃區',
    subs: [{ title: '這裡的魚塭是哪幾年被填平的？', owner: '1 號', predict: '我猜是最近五年。' },
      { title: '魚塭原本可以裝多少雨水？', owner: '2 號', predict: '我猜魚塭可以幫忙裝水，所以以前比較不會淹。' },
      { title: '填平以後，哪些地方下雨會積水？', owner: '3 號', predict: '我猜低的地方會積水。' }]
  };

  var api = { UNITS: UNITS, KIND: KIND, PRINCIPLES: PRINCIPLES, ANGLES: ANGLES, SOURCE_TYPES: SOURCE_TYPES, STANCES: STANCES,
    KW_RESULTS: KW_RESULTS, CMP: CMP, LEVELS: LEVELS, RUBRIC: RUBRIC, MODES: MODES, PACKS: PACKS, DEMO: DEMO };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.InqData = api;
})(typeof self !== 'undefined' ? self : this);
