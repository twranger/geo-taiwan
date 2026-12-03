/* 第四單元第六章 6-4：史料實境——走進 400 年前的大員港（第二版全面重構）
   完全去除 vh 高度、毛玻璃與重疊彈窗，改採 .u4-atlas 編輯級左右對開古地圖檢視器，
   保留三張公有領域十七世紀原圖、高解析載入、自動導覽、朗讀、海浪聲、限時挑戰、
   第一站 0–360° 連續羅盤轉正實驗室與古地圖廊、第四站史料偵探、拼圖與探險家證書。 */
(function () {
  'use strict';
  const root = document.getElementById('twApp');
  if (!root) return;

  const C = 'https://upload.wikimedia.org/wikipedia/commons/';
  const ACTS = [
    { key: 'a1', stamp: '港', name: '第一站 1626 大員港', title: '1626 年：西班牙人偷偷畫的大員港',
      lo: C + 'thumb/4/43/Description_of_the_Dutch_port_on_Formosa_Island_%28Taiwan%29%2C_drawing_1626.jpg/1920px-Description_of_the_Dutch_port_on_Formosa_Island_%28Taiwan%29%2C_drawing_1626.jpg',
      hi: C + 'thumb/4/43/Description_of_the_Dutch_port_on_Formosa_Island_%28Taiwan%29%2C_drawing_1626.jpg/3840px-Description_of_the_Dutch_port_on_Formosa_Island_%28Taiwan%29%2C_drawing_1626.jpg',
      w: 1920, h: 1380,
      intro: '荷蘭人來到大員才兩年，對手西班牙人就畫了這張「情報地圖」。注意：這張圖的<b>上方是東邊</b>，下方是西邊的大海（臺灣海峽）。',
      src: { who: '西班牙人（傳為 Pedro de Vera 繪）', when: '約 1626 年', where: '西班牙馬德里海軍博物館（現在看到的是後來的抄本）', page: 'https://commons.wikimedia.org/wiki/File:Description_of_the_Dutch_port_on_Formosa_Island_(Taiwan),_drawing_1626.jpg' },
      spots: [
        { id: 'fort', now: '臺南市安平區的「安平古堡」', x: 66, y: 74.5, t: '荷蘭人的城堡', orig: 'Fuerça del Olandes puesta en un alto', zh: '荷蘭人的城堡，蓋在高處', p: '1624 年荷蘭人來到大員，在這個沙洲的高處蓋城堡。這座城堡後來叫做<b>熱蘭遮城</b>，就是今天臺南的<b>安平古堡</b>。' },
        { id: 'guns', x: 55, y: 71, t: '入口的 6 門小砲', orig: 'En esta punta están puestas 6 piezas pequeñas de la entrada', zh: '這個岬角上放了 6 門守入口的小砲', p: '船要進港，一定要經過這個狹窄的入口。在這裡放大砲，就能管住誰可以進來。' },
        { id: 'ships', x: 39, y: 48, t: '港裡的荷蘭大帆船', orig: 'Aquí dentro es el fondo de 4 brazas', zh: '這裡面水深 4 噚（大約 7 公尺）', p: '西班牙人特別記下港內的水深，是要知道<b>大船能不能開進來</b>。這是一份打仗用的情報。' },
        { id: 'junk', x: 24, y: 87, t: '中國帆船', p: '這種帆船從福建開過來，載著生絲、瓷器來大員交易。荷蘭人再把這些貨運去日本和巴達維亞（今天的雅加達）賣。' },
        { id: 'note', x: 9.5, y: 60, t: '地圖上的人數說明', orig: 'Ay en todo esto 220 Olandeses … Ay también 5U000 chinas y 160 japones', zh: '這裡一共有 220 個荷蘭人……還有 5000 個中國人和 160 個日本人', p: '220 個荷蘭人裡，城堡 100 人、農場的小堡 10 人、商館 8 人，其他在船上。（5U000 的 U 是西班牙舊寫法的「千」）。想一想：人數最多的是誰？' },
        { id: 'fac', x: 25, y: 59, t: '荷蘭人的商館', orig: 'Fatoria del Olandes', zh: '荷蘭人的商館', p: '商館就是做生意、存放貨物的地方。紅色的圍牆把它圍起來保護。' },
        { id: 'jp', x: 13, y: 49, t: '日本人住的地方', orig: 'Lugar de los japones', zh: '日本人住的地方', p: '那時候日本商人也來大員買生絲和鹿皮。荷蘭人想向他們收稅，雙方還吵過架。' },
        { id: 'hunt', x: 84, y: 42, t: '原住民在打獵', orig: 'Campaña de caza', zh: '打獵的原野', p: '畫裡的人拿著長矛在追鹿。原住民打到的鹿，鹿皮會賣給漢人和荷蘭人，再運到日本。' },
        { id: 'vil', x: 9, y: 36, t: '原住民的村子', orig: '… de los naturales', zh: '……原住民的（村子）', p: '圖的左上方畫了好幾個村子，旁邊都寫著「原住民的」。這一帶住的是<b>西拉雅族</b>。' },
        { id: 'sak', now: '臺南市中西區，赤崁樓一帶', x: 66, y: 24, t: '對岸的赤崁', orig: 'Chacam, lugar de chinos pescadores y ladrones', zh: '赤崁，中國漁民和盜賊住的地方', p: '對岸是赤崁（今天臺南市區）。旁邊還畫了荷蘭人的小堡和養牛的地方。<b>小心！</b>「盜賊」是西班牙人的說法，他們和荷蘭人、漢人海商是競爭對手。' }
      ],
      tasks: [{ q: '找到荷蘭人的城堡', a: 'fort' }, { q: '找到地圖上寫的人數', a: 'note' }, { q: '找到原住民在做什麼', a: 'hunt' }],
      quiz: { q: '照這張地圖的說明，住在大員一帶、人數最多的是哪一群人？', o: ['從中國來的漢人（約 5000 人）', '荷蘭人（220 人）', '日本人（160 人）'], a: 0,
        e: '荷蘭人雖然管理這裡，但人數很少。來做生意、捕魚、後來種田的，大多是從福建來的漢人。' }
    },
    { key: 'a2', stamp: '城', name: '第二站 熱蘭遮城與市鎮', title: '約 1670 年出版：熱蘭遮城和大員市鎮',
      lo: C + 'thumb/1/13/AMH-6844-KB_View_of_city_and_Fort_Zeelandia_on_Taiwan.jpg/1920px-AMH-6844-KB_View_of_city_and_Fort_Zeelandia_on_Taiwan.jpg',
      hi: C + '1/13/AMH-6844-KB_View_of_city_and_Fort_Zeelandia_on_Taiwan.jpg',
      w: 1920, h: 1575,
      intro: '這是從海上看大員的版畫。圖的最上面有一排說明，A 到 L 分別是：長官的房子、教堂、秤重所、打鐵鋪、法院、肉市場、市場、監獄、住宿區、小堡和城堡。',
      src: { who: '荷蘭出版商 Jacob van Meurs，收在 Olfert Dapper 寫的中國見聞書裡', when: '約 1670 年出版', where: '荷蘭', page: 'https://commons.wikimedia.org/wiki/File:AMH-6844-KB_View_of_city_and_Fort_Zeelandia_on_Taiwan.jpg' },
      spots: [
        { id: 'castle', now: '臺南市安平區的「安平古堡」', x: 60.5, y: 60, t: '熱蘭遮城', orig: "L. 't Casteel", zh: 'L. 城堡', p: '掛著旗子的就是熱蘭遮城。城牆一層一層，越裡面越高，是荷蘭人在臺灣最重要的據點，長官就在這裡辦公。' },
        { id: 'town', now: '安平的延平街（安平老街）一帶', x: 22, y: 66, t: '大員市鎮', orig: 'Stadt … Zelandia', zh: '熱蘭遮市鎮', p: '城堡旁邊有一整條街的房子，住了很多漢人商人。說明裡列出的教堂、市場、法院、監獄，就在這一帶。這裡像一個熱鬧的小城市。' },
        { id: 'ind', x: 92.5, y: 51.5, t: '荷蘭東印度公司的大船', p: '圖片說明寫著：右邊是東印度公司的大帆船。它們從巴達維亞開來，再把貨物運往日本或歐洲。' },
        { id: 'junk2', x: 9.5, y: 85, t: '中國帆船', p: '左下角這艘大帆船有好幾面四方形的帆，是中國式的帆船。港裡還停了很多艘。' },
        { id: 'bar', now: '臺南市安平區', x: 86, y: 63, t: '彎彎的沙洲', p: '大員本來是台江內海外面的一個<b>沙洲島</b>。後來泥沙越積越多，今天已經和陸地連在一起，就是臺南的安平。' },
        { id: 'mt', x: 11, y: 47, t: '對面的山', p: '隔著台江內海，遠方就是臺灣本島。畫家把山畫得很高很近，跟真實的樣子不太一樣。' },
        { id: 'boat', x: 34, y: 80, t: '划槳的小船', p: '大船吃水深，不能直接靠岸，要靠小船在大船和岸邊之間來回載人、載貨。' },
        { id: 'net', x: 31, y: 92, t: '岸邊的漁網', p: '前面淺水的地方架著漁網。除了做大生意，也有人靠捕魚過日子。' }
      ],
      tasks: [{ q: '找到熱蘭遮城', a: 'castle' }, { q: '找到從遠方來的東印度公司大船', a: 'ind' }, { q: '找到漢人住的大員市鎮', a: 'town' }],
      quiz: { q: '為什麼熱蘭遮城要蓋在沙洲上、靠近港口的入口？', o: ['可以管住進出台江內海的船', '沙洲上的土最適合種田', '離原住民的村子最近'], a: 0,
        e: '城堡守在入口，所有進出的船都看得到、管得到。這樣荷蘭人才能控制貿易、收稅。' }
    },
    { key: 'a3', stamp: '戰', name: '第三站 1661 圍城', title: '1661 年：鄭成功包圍熱蘭遮城',
      lo: C + '8/84/Herport_Albrecht_Zeelandia_1669.jpg', hi: null, w: 1201, h: 945,
      intro: '畫圖的人叫赫波特（Albrecht Herport），是瑞士人，1661 年正在臺灣替荷蘭東印度公司當兵。他回到歐洲後，1669 年出書，這張圖就在書裡。圖上的小數字是他標的記號。',
      src: { who: '赫波特（瑞士人，當時在臺灣當兵）', when: '1669 年出版', where: '瑞士伯恩', page: 'https://commons.wikimedia.org/wiki/File:Herport_Albrecht_Zeelandia_1669.jpg' },
      spots: [
        { id: 'inset', x: 33, y: 25, t: '城堡放大圖', p: '畫家怕城堡太小看不清楚，另外在上面的布條裡把熱蘭遮城放大畫一次。' },
        { id: 'z1', now: '臺南市安平區的「安平古堡」', x: 60, y: 47.5, t: '熱蘭遮城（記號 1）', p: '荷蘭人躲在城裡守了大約 <b>9 個月</b>。城裡大約有 1700 多人，其中軍人約 900 人。' },
        { id: 'z2', x: 60.5, y: 39.5, t: '烏特勒支堡（記號 2）', p: '城堡後面山丘上的小堡。1662 年 1 月，鄭軍用大砲攻下它。從這裡可以直接打進城堡，不久雙方就開始談判。' },
        { id: 'z3', x: 39.7, y: 45.5, t: '大員市鎮（記號 3）', p: '鄭軍一來就占領了城外的市鎮，把城堡團團圍住。' },
        { id: 'z6', now: '赤崁樓（臺南市中西區）', x: 5, y: 21.5, t: '對岸的赤崁（記號 6）', p: '對岸赤崁的普羅民遮城（今天的赤崁樓），在鄭軍登陸後沒幾天就投降了。' },
        { id: 'z8', x: 93.8, y: 58, t: '爆炸的大船（記號 8）', p: '這是荷蘭人在臺灣最大的戰船赫克托號，被很多艘中國帆船包圍後爆炸沉沒。<b>偵探提醒：</b>研究者指出，這場海戰其實發生在另一邊的海面，畫家可能是為了讓畫面更精彩才把它畫進來。' },
        { id: 'army', x: 52, y: 85, t: '鄭成功的軍隊', p: '前面一排排的是鄭軍，拿著長刀、長矛和弓箭。鄭成功帶了兩萬多名士兵、幾百艘船來到臺灣。' }
      ],
      tasks: [{ q: '找到熱蘭遮城（有記號 1）', a: 'z1' }, { q: '找到正在爆炸的大船', a: 'z8' }, { q: '找到鄭成功的軍隊', a: 'army' }],
      quiz: { q: '1661 年 4 月 30 日鄭軍來到，熱蘭遮城大約守了多久，雙方才簽約、荷蘭人交出城堡？', o: ['大約 9 個月', '大約 9 天', '大約 9 年'], a: 0,
        e: '1661 年 4 月底被包圍，到 1662 年 2 月 1 日雙方簽下條約，大約 9 個月。荷蘭士兵舉著旗子、打著鼓走出城堡，2 月 9 日搭船離開臺灣。' }
    }
  ];

  const DET = [
    { q: '三張圖裡，哪一張的作者<b>從來沒有來過臺灣</b>，是根據別人的說法編出來的？', o: ['第二站：Dapper 書裡的熱蘭遮城版畫', '第一站：西班牙人的情報地圖', '第三站：赫波特的圍城圖'], a: 0, e: '收藏單位的說明寫著：Dapper 寫了很多外國的書，但他自己<b>沒有去過</b>那些地方。所以圖上的山、房子不一定準確。' },
    { q: '哪一張圖把<b>不在那裡發生的事</b>也畫了進去，讓畫面更刺激？', o: ['第三站：爆炸的赫克托號', '第一站：港內的水深', '第二站：岸邊的漁網'], a: 0, e: '赫波特真的在臺灣，但他畫的爆炸大船，海戰其實發生在另一邊。親身經歷的人畫的圖，也可能加油添醋。' },
    { q: '西班牙地圖說赤崁是「漁民和盜賊住的地方」，我們應該怎麼看這句話？', o: ['西班牙人是對手，要再找其他史料對照', '地圖上寫的一定是真的', '古代的東西一定都是假的'], a: 0, e: '史料會帶著畫圖的人的立場。好的歷史偵探會問：誰畫的？為什麼畫？再找其他資料互相比對。' }
  ];

  const GAL = [
    { t: '荷蘭人的大員海圖', who: '荷蘭測量員 Lootsman 畫，1625 年', dir: '上＝東', img: C + 'thumb/3/32/AMH-4839-NA_Map_of_the_Taouan_peninsula.jpg/1920px-AMH-4839-NA_Map_of_the_Taouan_peninsula.jpg', note: '荷蘭人剛到大員第二年畫的航海圖。上面是一排山，左下角是澎湖的島，到處是給船看方向的放射線。', page: 'https://commons.wikimedia.org/wiki/File:AMH-4839-NA_Map_of_the_Taouan_peninsula.jpg' },
    { t: '西班牙人的大員港情報圖', who: '西班牙人畫，約 1626 年', dir: '上＝東', img: ACTS[0].lo, note: '就是第一站那張。圖上直接寫著 ORIENTE（東）在上面。', page: ACTS[0].src.page },
    { t: '熱蘭遮城與大員市鎮', who: 'Dapper 書中的版畫，約 1670 年', dir: '從海上往東看', img: ACTS[1].lo, note: '就是第二站那張。畫的人好像站在海上，看著前面的城堡、市鎮和遠方的山。', page: ACTS[1].src.page },
    { t: '康熙臺灣輿圖（局部）', who: '清帝國時期繪製，約 1699–1704 年', dir: '上＝東、左＝北', img: C + '2/24/%E5%BA%B7%E7%86%99%E8%87%BA%E7%81%A3%E8%BC%BF%E5%9C%96.jpg', note: '全長 5 公尺多的長卷，是國寶，收藏在國立臺灣博物館。從臺灣海峽上空往東看，北方在左、南方在右。', page: 'https://openmuseum.tw/muse/curation/4869c7accc36c12df7ce1f068cf45e9a' },
    { t: '乾隆年間臺灣地圖（北端局部）', who: '清帝國繪製，1700 年代中期，故宮收藏', dir: '上＝東、左＝北', img: C + '4/44/%E5%8F%A4%E5%9C%B0%E5%9C%96%E5%B1%95-%E5%8F%B0%E7%81%A3%E5%9C%B0%E5%9C%96a.jpg', note: '臺灣最北邊：左邊大海裡的小島上寫著「大雞籠城」（今基隆和平島）。北方在左邊，所以北部海岸朝左。', page: 'https://commons.wikimedia.org/wiki/File:%E5%8F%A4%E5%9C%B0%E5%9C%96%E5%B1%95-%E5%8F%B0%E7%81%A3%E5%9C%B0%E5%9C%96a.jpg' }
  ];

  const WHY = [
    { o: '船都是從西邊的海上開過來的', ok: true },
    { o: '地圖是給船長、領航員用的，要方便對照眼前的景色', ok: true },
    { o: '他們熟悉海邊，對東邊的高山知道得很少', ok: true },
    { o: '那時候的人還不知道東西南北', ok: false, why: '第四個不對喔：這張圖上明明寫著東、西、南、北四個方向，畫圖的人很清楚方位，是<b>故意</b>這樣擺的。' }
  ];
  const CLUES = [
    { i: '看', t: '站在哪裡看？', p: '從福建、澎湖、巴達維亞來的船，都是從西邊的臺灣海峽靠近大員。站在船頭往前看：大海在腳下，沙洲、港口和遠方的山在前面，東邊自然就在上面。' },
    { i: '用', t: '畫給誰用？', p: '這張是西班牙人的情報圖。最仔細的是港口入口、水深、大砲和兵力，都是船長、軍官最想知道的，跟眼前景色一對照馬上看得懂。' },
    { i: '知', t: '他們知道多少？', p: '外來的人只熟悉西邊海岸和港口，東邊高山很少人去過。熟悉的海岸畫在下面、畫得仔細；不熟的山放上面當遠景。' }
  ];

  let SAVE = {};
  try { SAVE = JSON.parse(localStorage.getItem('tw-prog') || '{}'); } catch (_) {}
  const save = () => { try { localStorage.setItem('tw-prog', JSON.stringify(SAVE)); } catch (_) {} };
  ACTS.forEach(a => { SAVE[a.key] = SAVE[a.key] || { seen: [], quiz: null }; });
  SAVE.det = SAVE.det || [null, null, null];

  let cur = 0, view = { z: 1, x: 0, y: 0 }, fit = 1, openId = null, touring = false, tourT = null, chal = null;
  let AC = null, amb = null;

  function sound(on) {
    if (on) {
      try {
        AC = AC || new (window.AudioContext || window.webkitAudioContext)();
        AC.resume();
        const len = AC.sampleRate * 4, buf = AC.createBuffer(2, len, AC.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const d = buf.getChannelData(ch);
          let last = 0;
          for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.0; }
        }
        const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
        const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650;
        const g = AC.createGain(); g.gain.value = 0.25;
        src.connect(lp); lp.connect(g); g.connect(AC.destination); src.start();
        amb = { src };
      } catch (_) {}
    } else if (amb) {
      try { amb.src.stop(); } catch (_) {}
      amb = null;
    }
  }

  root.innerHTML = `<div class="tw2-acts" role="tablist" aria-label="史料實境探險站">
    ${ACTS.map((a, i) => `<button type="button" role="tab" data-i="${i}"><span class="tw2-st">${a.stamp}</span>${a.name}</button>`).join('')}
    <button type="button" role="tab" data-i="3"><span class="tw2-st">證</span>第四站 史料偵探與證書</button>
  </div>
  <div class="tw2-prog" aria-hidden="true"><i id="tw2Bar"></i></div>
  <div id="tw2Main"></div>`;

  const tabs = [...root.querySelectorAll('.tw2-acts button')];
  const main = root.querySelector('#tw2Main');
  const actDone = i => { const a = ACTS[i], s = SAVE[a.key]; return a.tasks.every(t => s.seen.includes(t.a)) && s.quiz === a.quiz.a; };
  const detDone = () => SAVE.det.every((v, i) => v === DET[i].a);

  function progress() {
    let n = 0, tot = DET.length;
    ACTS.forEach(a => {
      tot += a.tasks.length + 1;
      const s = SAVE[a.key];
      n += a.tasks.filter(t => s.seen.includes(t.a)).length + (s.quiz === a.quiz.a ? 1 : 0);
    });
    n += SAVE.det.filter((v, i) => v === DET[i].a).length;
    $('#tw2Bar').style.width = (n / tot * 100) + '%';
    ACTS.forEach((_, i) => tabs[i].classList.toggle('done', actDone(i)));
    tabs[3].classList.toggle('done', detDone());
  }

  let stage, layer, stageRO = null;
  function stopTour() {
    if (!touring) return;
    touring = false; clearTimeout(tourT);
    const b = main.querySelector('[data-act="tour"]');
    if (b) { b.setAttribute('aria-pressed', 'false'); b.innerHTML = U4_IC.play + '導覽'; }
  }
  function endChal() {
    if (chal) { clearInterval(chal.timer); chal = null; }
    const el = main.querySelector('.tw2-chal');
    if (el) el.hidden = true;
    const b = main.querySelector('[data-act="chal"]');
    if (b) b.setAttribute('aria-pressed', 'false');
  }

  function clampV() {
    const W = stage.clientWidth, H = stage.clientHeight, a = ACTS[cur];
    const w = a.w * view.z, h = a.h * view.z;
    view.x = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, view.x));
    view.y = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, view.y));
  }
  function applyView(anim) {
    clampV();
    layer.style.transition = anim && !U4_RM() ? 'transform 0.65s ease-out' : 'none';
    layer.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.z})`;
    layer.style.setProperty('--inv', (1 / view.z).toFixed(4));
    const hi = layer.querySelector('img.hi');
    if (hi && view.z / fit > 1.6 && !hi.src) { hi.src = hi.dataset.src; hi.onload = () => hi.classList.add('on'); }
  }
  function home(anim) {
    if (!stage || !stage.clientWidth || !stage.clientHeight) return;
    const a = ACTS[cur];
    fit = Math.min(stage.clientWidth / a.w, stage.clientHeight / a.h);
    view.z = fit; view.x = 0; view.y = 0;
    applyView(anim);
  }
  function zoomAt(z, cx, cy, anim) {
    z = clamp(z, fit, fit * 6);
    const ix = (cx - view.x) / view.z, iy = (cy - view.y) / view.z;
    view.z = z; view.x = cx - ix * z; view.y = cy - iy * z;
    applyView(anim);
  }
  function flyTo(h) {
    const a = ACTS[cur], W = stage.clientWidth, H = stage.clientHeight;
    const z = fit * 2.4;
    view.z = z; view.x = W / 2 - h.x / 100 * a.w * z; view.y = H / 2 - h.y / 100 * a.h * z;
    applyView(true);
  }

  function speakSpot(h) {
    if (!('speechSynthesis' in window)) return;
    const strip = t => t.replace(/<[^>]+>/g, '');
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(h.t + '。' + (h.zh ? '圖上寫著：' + h.zh + '。' : '') + strip(h.p));
    u.lang = 'zh-TW'; u.rate = 0.95;
    speechSynthesis.speak(u);
  }

  function renderSide() {
    const side = main.querySelector('#tw2Side');
    if (!side) return;
    const a = ACTS[cur], s = SAVE[a.key];
    const ready = a.tasks.every(t => s.seen.includes(t.a));
    const h = openId ? a.spots.find(x => x.id === openId) : null;
    const idx = h ? a.spots.indexOf(h) : -1;

    let body = '';
    if (h) {
      body = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <span class="pill" style="background:#8a5a12">放大檢視 ${idx + 1} / ${a.spots.length}</span>
          <button type="button" class="bigbtn alt" id="tw2Back" style="min-height:44px;padding:0 12px">回到本站任務</button>
        </div>
        <h3>${h.t}</h3>
        ${h.orig ? `<div class="tw2-orig">圖上原文：<i>${h.orig}</i>意思：「${h.zh}」</div>` : ''}
        <p>${h.p}</p>
        ${h.now ? `<div class="tw2-now">${U4_IC.pin}今天位置：${h.now}</div>` : ''}
        <div class="u4-nav-row">
          <button type="button" class="bigbtn alt" id="tw2Prev">${U4_IC.prev}上一個</button>
          <button type="button" class="bigbtn alt" id="tw2Read">${U4_IC.sound}朗讀</button>
          <button type="button" class="bigbtn cta" id="tw2Next">下一個${U4_IC.next}</button>
        </div>`;
    } else {
      const q = a.quiz;
      body = `
        <h3>${a.title}</h3>
        <p>${a.intro}</p>
        <p class="src"><b>作者：</b>${a.src.who}（${a.src.when}）｜<b>典藏：</b>${a.src.where}｜<a href="${a.src.page}" target="_blank" rel="noopener">維基共享資源（公有領域）</a></p>
        <div style="margin-top:6px">
          <b style="font-size:14px">本站尋找任務（點左圖亮點完成）：</b>
          <ul class="tw2-tasks">${a.tasks.map(t => {
            const ok = s.seen.includes(t.a);
            return `<li class="${ok ? 'ok' : ''}">${ok ? U4_IC.check : U4_IC.lens}<span>${t.q}</span></li>`;
          }).join('')}</ul>
        </div>
        <div style="margin-top:8px;padding-top:10px;border-top:1px solid var(--line)">
          ${ready ? `<h4>動動腦：${q.q}</h4>
            <div class="tw2-quiz-opts">${q.o.map((o, i) => `<button type="button" data-q="${i}" class="${s.quiz === i ? (i === q.a ? 'right' : 'wrong') : ''}">${o}</button>`).join('')}</div>
            ${s.quiz != null ? `<p style="margin-top:8px;font-size:15px">${s.quiz === q.a ? `<b class="ok">答對了！拿到「${a.stamp}」印章。</b> ${q.e}` : '<b class="no">再想想，回到古圖找線索！</b>'}</p>
              ${s.quiz === q.a ? `<div class="u4-nav-row"><button type="button" class="bigbtn cta" id="tw2GoNext">前往${cur < 2 ? ACTS[cur + 1].name : '第四站 史料偵探'}${U4_IC.next}</button></div>` : ''}` : ''}`
            : `<p class="note">完成上方 3 個尋找任務（已完成 ${a.tasks.filter(t => s.seen.includes(t.a)).length} / 3），本站「動動腦」就會打開。</p>`}
        </div>`;
    }
    side.innerHTML = body;

    if (h) {
      $('#tw2Back').onclick = () => { openId = null; layer.querySelectorAll('.tw2-hs').forEach(b => b.classList.remove('cur')); home(true); renderSide(); };
      $('#tw2Read').onclick = () => speakSpot(h);
      $('#tw2Prev').onclick = () => { stopTour(); openSpot(a.spots[(idx - 1 + a.spots.length) % a.spots.length].id); };
      $('#tw2Next').onclick = () => { stopTour(); openSpot(a.spots[(idx + 1) % a.spots.length].id); };
    } else {
      side.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { s.quiz = +b.dataset.q; save(); progress(); renderSide(); });
      const gn = $('#tw2GoNext');
      if (gn) gn.onclick = () => go(cur + 1);
    }
  }

  function openSpot(id) {
    const a = ACTS[cur], h = a.spots.find(x => x.id === id), s = SAVE[a.key];
    if (!h) return;
    if (chal) {
      if (id === chal.list[chal.k].id) {
        chal.k++;
        if (chal.k >= chal.list.length) {
          const sec = ((performance.now() - chal.t0) / 1000 + chal.miss * 3).toFixed(1);
          clearInterval(chal.timer);
          main.querySelector('.tw2-chal').innerHTML = `<span><b>全部找到了！</b>成績 ${sec} 秒（點錯 ${chal.miss} 次）</span><button type="button" class="bigbtn alt" id="tw2ChalClose" style="min-height:44px">關閉</button>`;
          $('#tw2ChalClose').onclick = endChal;
          chal = null;
          return;
        }
      } else { chal.miss++; }
      drawChal();
      return;
    }
    openId = id;
    layer.querySelectorAll('.tw2-hs').forEach(b => b.classList.toggle('cur', b.dataset.id === id));
    flyTo(h);
    if (!s.seen.includes(id)) {
      s.seen.push(id); save();
      const b = layer.querySelector(`[data-id="${id}"]`);
      if (b) b.classList.add('seen');
      const dc = main.querySelector('#tw2DockCount');
      if (dc) dc.textContent = `${s.seen.length} / ${a.spots.length}`;
      progress();
    }
    renderSide();
  }

  function drawChal() {
    if (!chal) return;
    const sec = ((performance.now() - chal.t0) / 1000).toFixed(1);
    main.querySelector('.tw2-chal').innerHTML = `<span>第 ${chal.k + 1}/${chal.list.length} 題：找出<b>「${chal.list[chal.k].t}」</b>（${sec} 秒・點錯 ${chal.miss} 次）</span>
      <button type="button" class="bigbtn alt" id="tw2ChalStop" style="min-height:44px">結束挑戰</button>`;
    $('#tw2ChalStop').onclick = endChal;
  }

  function bindPan() {
    let drag = false, moved = false, start = null, last = null, downHs = null;
    stage.addEventListener('pointerdown', e => {
      if (e.target.closest('.tw2-bar,.tw2-chal')) return;
      stopTour(); drag = true; moved = false;
      start = last = { x: e.clientX, y: e.clientY };
      downHs = e.target.closest('.tw2-hs');
      layer.style.transition = 'none';
    });
    stage.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - last.x, dy = e.clientY - last.y;
      if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 7) return;
      moved = true; downHs = null; layer.classList.add('drag');
      view.x += dx; view.y += dy; last = { x: e.clientX, y: e.clientY };
      applyView(false);
    });
    const up = () => {
      if (drag && !moved && downHs) openSpot(downHs.dataset.id);
      drag = false; downHs = null; layer.classList.remove('drag');
    };
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('wheel', e => {
      e.preventDefault(); stopTour();
      const r = stage.getBoundingClientRect();
      zoomAt(view.z * Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top, false);
    }, { passive: false });
  }

  /* 第一站下方：連續羅盤轉正實驗室＋五張東方朝上古地圖廊 */
  function renderOrientLab() {
    const el = main.querySelector('#tw2Lab');
    if (!el) return;
    let deg = SAVE.rot ? 90 : 0;
    el.innerHTML = `<div class="panel pad tw2-lab">
      <div>
        <h3>方位挑戰：轉動羅盤，把 1626 年地圖轉成「北方朝上」</h3>
        <p class="note" style="margin-top:4px">這張西班牙情報圖的上方寫著 <i>ORIENTE</i>（東）、左邊寫著 <i>SEPTENTRIÓN</i>（北）。拖曳角度滑桿或點旋轉鈕，讓北方跑到上面！</p>
      </div>
      <div class="tw2-rot-grid">
        <div class="tw2-rotbox"><img id="tw2RotImg" src="${ACTS[0].lo}" alt="可旋轉的 1626 年大員港古地圖"><span class="tw2-n">北 ↑</span></div>
        <div style="display:grid;gap:12px">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="bigbtn alt" data-r="-90">${U4_IC.rotL}往左轉 90°</button>
            <button type="button" class="bigbtn alt" data-r="90">${U4_IC.rotR}往右轉 90°</button>
          </div>
          <label style="font-size:14px;font-weight:700">微調角度（<span class="num" id="tw2DegV">${deg}°</span>）：
            <input type="range" id="tw2DegR" min="0" max="360" step="15" value="${deg}" style="width:100%;height:32px;accent-color:#8a5a12">
          </label>
          <p id="tw2RotMsg" aria-live="polite"></p>
        </div>
      </div>
      <div style="border-top:1px solid var(--line);padding-top:16px">
        <h3>為什麼大員的古地圖，常常把「東」畫在上面？</h3>
        <p class="note" style="margin:6px 0 12px">不只這一張！看看荷蘭人、西班牙人和清國官員畫的古地圖，上方都是東邊：</p>
        <div class="tw2-gal">${GAL.map(g => `<figure><img src="${g.img}" alt="${g.t}" loading="lazy"><figcaption><span class="tw2-dir">${g.dir}</span><b>${g.t}</b>${g.who}<br>${g.note}<br><a href="${g.page}" target="_blank" rel="noopener">查看原圖出處</a></figcaption></figure>`).join('')}</div>
      </div>
      <div>
        <p style="font-weight:700;margin-bottom:8px">先猜猜看為什麼這樣畫？（可複選）</p>
        <div class="tw2-guess">${WHY.map((w, i) => `<label><input type="checkbox" value="${i}"> ${w.o}</label>`).join('')}</div>
        <button type="button" class="bigbtn cta" id="tw2WhyGo" style="margin-top:12px">核對線索</button>
        <div id="tw2WhyOut" aria-live="polite" style="margin-top:12px"></div>
      </div>
    </div>`;

    const upd = () => {
      const d = ((deg % 360) + 360) % 360;
      $('#tw2DegV').textContent = d + '°';
      $('#tw2DegR').value = d;
      const sc = Math.abs(Math.sin(d * Math.PI / 180)) * -0.28 + 1;
      $('#tw2RotImg').style.transform = `rotate(${d}deg) scale(${sc.toFixed(2)})`;
      const ok = d >= 75 && d <= 105;
      $('#tw2RotMsg').innerHTML = ok
        ? '<b class="ok">轉對了！</b>現在北方朝上：臺灣海峽在左邊（西邊）、沙洲上的荷蘭城堡在左下、對岸赤崁在右邊（東邊），和今天臺南地圖方向一樣了。'
        : d === 0 ? '現在上方是東邊（ORIENTE）。試著往右轉 90° 看看！' : '繼續轉轉看，讓左邊的北方（SEPTENTRIÓN）轉到正上方。';
      if (ok && !SAVE.rot) { SAVE.rot = 1; save(); }
    };
    el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { deg += +b.dataset.r; upd(); });
    $('#tw2DegR').addEventListener('input', e => { deg = +e.target.value; upd(); });
    $('#tw2WhyGo').onclick = () => {
      const pick = [...el.querySelectorAll('.tw2-guess input')].map(c => c.checked);
      el.querySelectorAll('.tw2-guess label').forEach((l, i) => { l.classList.toggle('ok', WHY[i].ok); l.classList.toggle('no', !WHY[i].ok && pick[i]); });
      const right = WHY.filter((w, i) => w.ok && pick[i]).length;
      $('#tw2WhyOut').innerHTML = `<p>你想到了 <b>${right} / 3</b> 個原因。${WHY[3].why}</p>
        <div class="tw2-clues">${CLUES.map(c => `<div class="tw2-clue"><b><span class="cb" style="--cb:#8a5a12">${c.i}</span>${c.t}</b><p>${c.p}</p></div>`).join('')}</div>
        <div class="qbox"><b>換你當領航員</b>1661 年跟著鄭成功船隊從金門出發要開進鹿耳門，你會把地圖哪一邊畫在上面？為什麼？</div>`;
    };
    upd();
  }

  /* 第四站：史料偵探＋拼圖＋證書 */
  function renderDet() {
    main.innerHTML = `<div class="panel pad" style="display:grid;gap:18px">
      <div><h3>史料偵探：這三張圖，哪裡可以相信？</h3><p class="note" style="margin-top:4px">古圖不是照片，每一張都是某個人、為了某個目的畫的。對照三位作者，回答這三題：</p></div>
      <div class="tw2-gal">${ACTS.map(a => `<figure><img src="${a.lo}" alt="${a.title}" loading="lazy"><figcaption><b>${a.name}</b>${a.src.who}（${a.src.when}）</figcaption></figure>`).join('')}</div>
      <div id="tw2DetQ" style="display:grid;gap:14px"></div>
      <div id="tw2Puz"></div>
      <div id="tw2Cert" style="border-top:1px solid var(--line);padding-top:16px"></div>
    </div>`;

    const qBox = main.querySelector('#tw2DetQ');
    qBox.innerHTML = DET.map((d, k) => `<div data-k="${k}"><h4>${k + 1}. ${d.q}</h4>
      <div class="tw2-quiz-opts">${d.o.map((o, i) => `<button type="button" data-i="${i}" class="${SAVE.det[k] === i ? (i === d.a ? 'right' : 'wrong') : ''}">${o}</button>`).join('')}</div>
      <p class="note" style="margin-top:6px" id="tw2De${k}">${SAVE.det[k] != null ? (SAVE.det[k] === d.a ? '<b class="ok">答對了！</b>' + d.e : '<b class="no">再想想：</b>畫的人是誰？他真的來過臺灣嗎？') : ''}</p>
    </div>`).join('');
    qBox.addEventListener('click', e => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      const k = +b.closest('[data-k]').dataset.k;
      SAVE.det[k] = +b.dataset.i; save(); progress(); renderDet();
    });

    /* 加分 4×3 古地圖拼圖 */
    const pEl = main.querySelector('#tw2Puz');
    const COLS = 4, ROWS = 3, N = COLS * ROWS;
    let order = [...Array(N).keys()].sort(() => Math.random() - 0.5), sel = null, moves = 0;
    const drawPuz = () => {
      pEl.innerHTML = `<h4 style="font-size:18px;margin-bottom:6px">加分挑戰：把 1626 年古地圖拼回來</h4>
        <div class="tw2-puz${order.every((v, i) => v === i) ? ' won' : ''}" style="grid-template-columns:repeat(${COLS},1fr);aspect-ratio:1920/1380">
          ${order.map((v, i) => `<button type="button" data-p="${i}" aria-label="第 ${i + 1} 塊" class="${sel === i ? 'sel' : ''}" style="background-image:url('${ACTS[0].lo}');background-size:${COLS * 100}% ${ROWS * 100}%;background-position:${(v % COLS) / (COLS - 1) * 100}% ${Math.floor(v / COLS) / (ROWS - 1) * 100}%"></button>`).join('')}
        </div>
        <p class="note" style="margin-top:6px">${order.every((v, i) => v === i) ? `<b class="ok">拼好了！</b>共用了 ${moves} 步。` : `點兩塊交換位置（已換 ${moves} 步）。`}</p>`;
      pEl.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
        const i = +b.dataset.p;
        if (sel === null) sel = i;
        else { if (sel !== i) { [order[sel], order[i]] = [order[i], order[sel]]; moves++; } sel = null; }
        drawPuz();
      });
    };
    drawPuz();

    /* 探險家證書 */
    const cEl = main.querySelector('#tw2Cert');
    const done = ACTS.map((_, i) => actDone(i)), all = done.every(Boolean) && detDone();
    if (!all) {
      cEl.innerHTML = `<p class="note">收集 4 個印章就能領取「大員港史料探險家」證書。目前進度：${ACTS.map((a, i) => `${a.stamp}${done[i] ? '（已得）' : '（未完成）'}`).join('・')}・證${detDone() ? '（已得）' : '（未完成）'}</p>`;
    } else {
      cEl.innerHTML = `<h4>你收集到 4 個印章了！</h4>
        <div class="tw2-cert-row"><label>你的名字 <input id="tw2Name" maxlength="12" placeholder="寫上你的名字"></label><button type="button" class="bigbtn cta" id="tw2Make">製作我的證書</button></div>
        <div id="tw2Out"></div>`;
      $('#tw2Make').onclick = () => {
        const name = ($('#tw2Name').value || '').trim() || '小小探險家';
        const cv = drawCert(name);
        const out = $('#tw2Out'); out.innerHTML = ''; out.appendChild(cv);
        const a = document.createElement('a'); a.className = 'bigbtn alt'; a.style.marginTop = '10px';
        a.textContent = '下載證書圖片'; a.download = '大員港史料探險證書.png'; a.href = cv.toDataURL('image/png');
        out.appendChild(a);
      };
    }
  }

  function drawCert(name) {
    const W = 1600, H = 1100, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), F = '"Huninn","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
    const bg = g.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 900); bg.addColorStop(0, '#fbf3dc'); bg.addColorStop(1, '#e6d2a2');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#8a5a12'; g.lineWidth = 14; g.strokeRect(40, 40, W - 80, H - 80); g.lineWidth = 3; g.strokeRect(68, 68, W - 136, H - 136);
    g.textAlign = 'center'; g.fillStyle = '#6b3f0a'; g.font = `700 92px ${F}`; g.fillText('大員港史料探險家', W / 2, 250);
    g.font = `500 38px ${F}`; g.fillStyle = '#4a3a20'; g.fillText('證　書', W / 2, 320);
    g.font = `700 84px ${F}`; g.fillStyle = '#2b2418'; g.fillText(name, W / 2, 470);
    g.strokeStyle = '#8a5a12'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - 300, 500); g.lineTo(W / 2 + 300, 500); g.stroke();
    g.font = `500 36px ${F}`; g.fillStyle = '#3a2e1a';
    ['走過 1626 年的大員港、熱蘭遮城和 1661 年的圍城，', '看懂了四百年前的古地圖，', '也學會問：「這是誰畫的？可以相信嗎？」'].forEach((t, i) => g.fillText(t, W / 2, 580 + i * 54));
    ['港', '城', '戰', '證'].forEach((s, i) => {
      const x = W / 2 - 330 + i * 220, y = 880;
      g.save(); g.translate(x, y); g.rotate((i % 2 ? 1 : -1) * 0.12);
      g.strokeStyle = '#b0281a'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 74, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#b0281a'; g.font = `700 66px ${F}`; g.textBaseline = 'middle'; g.fillText(s, 0, 4); g.restore();
    });
    const d = new Date(); g.textBaseline = 'alphabetic'; g.font = `500 28px ${F}`; g.fillStyle = '#5a4a2e';
    g.fillText(`海佃地圖 · 第四單元　${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`, W / 2, 1010);
    return cv;
  }

  function go(i) {
    endChal(); stopTour();
    if (stageRO) { stageRO.disconnect(); stageRO = null; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    cur = i; openId = null;
    tabs.forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
    if (i === 3) { renderDet(); progress(); return; }

    const a = ACTS[i], s = SAVE[a.key];
    main.innerHTML = `
      <div class="duo u4-atlas">
        <div class="u4-map-col" style="background:#191510">
          <div class="tw2-stage" tabindex="0" aria-label="${a.title}，可拖曳和縮放">
            <div class="tw2-layer"><img alt="${a.title}" src="${a.lo}">${a.hi ? `<img class="hi" alt="" data-src="${a.hi}">` : ''}
              ${a.spots.map(h => `<button type="button" class="tw2-hs${s.seen.includes(h.id) ? ' seen' : ''}" data-id="${h.id}" style="left:${h.x}%;top:${h.y}%" aria-label="${h.t}"><i></i><span>${h.t}</span></button>`).join('')}
            </div>
            <div class="tw2-bar">
              <div class="tw2-tools">
                <button type="button" data-act="tour" aria-pressed="false">${U4_IC.play}導覽</button>
                <button type="button" data-act="lab" aria-pressed="false">${U4_IC.tag}名稱</button>
                <button type="button" data-act="snd" aria-pressed="${!!amb}">${U4_IC.wave}海浪</button>
                <button type="button" data-act="chal" aria-pressed="false">${U4_IC.timer}挑戰</button>
              </div>
              <div class="tw2-tools">
                <button type="button" data-z="1.5" aria-label="放大古圖">${U4_IC.zoomIn}</button>
                <button type="button" data-z="0.67" aria-label="縮小古圖">${U4_IC.zoomOut}</button>
                <button type="button" data-z="0" aria-label="看整張古圖">${U4_IC.home}</button>
              </div>
            </div>
            <div class="tw2-chal" hidden></div>
          </div>
          <div class="u4-map-dock" style="font-size:13px;color:var(--muted)">
            滾輪或按鈕縮放・拖曳移動・點擊橘色亮點查看 400 年前原文與解說（已探索 <span id="tw2DockCount">${s.seen.length} / ${a.spots.length}</span> 點）
          </div>
        </div>
        <div class="u4-side card" id="tw2Side" aria-live="polite"></div>
      </div>
      ${i === 0 ? '<div id="tw2Lab"></div>' : ''}`;

    stage = main.querySelector('.tw2-stage');
    layer = main.querySelector('.tw2-layer');
    layer.style.width = a.w + 'px'; layer.style.height = a.h + 'px';
    layer.querySelectorAll('.tw2-hs').forEach(b => b.addEventListener('click', e => {
      if (e.detail === 0) openSpot(b.dataset.id);
    }));
    if (stageRO) { stageRO.disconnect(); stageRO = null; }
    if (typeof ResizeObserver !== 'undefined') {
      stageRO = new ResizeObserver(() => {
        if (stage && stage.clientWidth && stage.clientHeight) {
          const prevFit = fit || 1;
          const relZ = view.z / prevFit;
          fit = Math.min(stage.clientWidth / a.w, stage.clientHeight / a.h);
          view.z = Math.max(fit, fit * relZ);
          applyView(false);
        }
      });
      stageRO.observe(stage);
    }

    main.querySelectorAll('[data-z]').forEach(b => b.onclick = () => {
      const z = +b.dataset.z;
      if (z) zoomAt(view.z * z, stage.clientWidth / 2, stage.clientHeight / 2, true);
      else home(true);
    });
    main.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const act = b.dataset.act;
      if (act === 'lab') { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); stage.classList.toggle('labels', on); }
      else if (act === 'snd') { sound(!amb); b.setAttribute('aria-pressed', String(!!amb)); }
      else if (act === 'tour') {
        if (touring) { stopTour(); return; }
        touring = true; b.setAttribute('aria-pressed', 'true'); b.innerHTML = U4_IC.pause + '停止';
        let k = 0;
        const nextStep = () => { if (!touring) return; openSpot(a.spots[k].id); k = (k + 1) % a.spots.length; tourT = setTimeout(nextStep, 5500); };
        nextStep();
      } else if (act === 'chal') {
        if (chal) { endChal(); return; }
        stopTour(); home(true);
        chal = { list: [...a.spots].sort(() => Math.random() - 0.5).slice(0, 5), k: 0, t0: performance.now(), miss: 0, timer: null };
        b.setAttribute('aria-pressed', 'true');
        main.querySelector('.tw2-chal').hidden = false;
        chal.timer = setInterval(drawChal, 150);
        drawChal();
      }
    });

    bindPan();
    renderSide();
    if (i === 0) renderOrientLab();
    requestAnimationFrame(() => home(false));
    progress();
  }

  tabs.forEach(b => b.onclick = () => go(+b.dataset.i));
  go(0);
})();
