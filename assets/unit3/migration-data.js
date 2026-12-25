/* 遷徙路線圖的資料：地點、來源、族群、方向、路線、事件（unit3.html #migration，畫面在 migration.js） */
const MigrationData = (() => {
// 地點以經度、緯度標示。折線只連結代表地點，並用於教學示意。
const place = (name, lon, lat, label = name, side = 'right') => ({ name, point: [lon, lat], label, side });

const places = {
  houlong: place('苗栗後龍新港社', 120.795, 24.625, '後龍新港社', 'left'),
  tongxiao: place('苗栗通霄社', 120.677, 24.493, '通霄社', 'left'),
  dajia: place('臺中大甲西社一帶', 120.613, 24.350, '大甲西社', 'left'),
  tanzi: place('臺中潭子阿里史社', 120.707, 24.211, '阿里史社', 'left'),
  dongshi: place('臺中石岡、東勢與新社一帶', 120.811, 24.249, '臺中東勢', 'top'),
  miaoli: place('苗栗內山（大湖一帶）', 120.873, 24.420, '苗栗內山', 'right'),
  fuxing: place('桃園復興（大嵙崁溪）', 121.356, 24.814, '桃園復興', 'top'),
  yilan: place('宜蘭五圍（今宜蘭市）', 121.753, 24.754, '宜蘭五圍', 'right'),
  fengyuan: place('臺中豐原、神岡一帶', 120.702, 24.253, '豐原、神岡', 'left'),
  longjing: place('臺中龍井水裡社', 120.519, 24.206, '龍井水裡社', 'left'),
  changhua: place('彰化平原（半線社一帶）', 120.541, 24.076, '彰化平原', 'left'),
  caotun: place('南投草屯北投社', 120.667, 23.973, '草屯北投社', 'left'),
  puli: place('南投埔里盆地', 120.966, 23.969, '埔里盆地', 'right'),
  ailan: place('埔里愛蘭（烏牛欄臺地）', 120.943, 23.974, '埔里愛蘭', 'bottom'),
  dapinding: place('埔里大坪頂一帶', 120.925, 24.019, '埔里大坪頂', 'top'),
  sixiang: place('埔里眉溪四庄', 120.984, 24.017, '眉溪四庄', 'right'),
  jiali: place('臺南佳里蕭壠社', 120.176, 23.163, '佳里蕭壠社', 'left'),
  dongshan: place('臺南東山吉貝耍', 120.446, 23.290, '東山吉貝耍', 'top'),
  yujing: place('臺南玉井盆地', 120.460, 23.122, '臺南玉井', 'left'),
  jiaxian: place('高雄甲仙一帶', 120.589, 23.081, '高雄甲仙', 'bottom'),
  neimen: place('臺南與高雄交界（內門一帶）', 120.461, 22.943, '臺南、高雄交界', 'left'),
  liugui: place('高雄六龜、荖濃一帶', 120.654, 23.060, '六龜、荖濃', 'left'),
  dazhuang: place('花蓮富里大庄（今東里村）', 121.306, 23.268, '富里大庄', 'right'),
  fangliao: place('屏東枋寮一帶', 120.595, 22.368, '屏東枋寮', 'left'),
  dawu: place('臺東大武（舊稱巴塱衛）', 120.893, 22.361, '臺東大武', 'bottom'),
  beinan: place('卑南（今臺東市一帶）', 121.124, 22.776, '臺東卑南', 'right'),
  changliang: place('花蓮玉里長良（舊庄一帶）', 121.288, 23.277, '玉里長良', 'right'),
  wujie: place('宜蘭五結加禮宛社', 121.831, 24.685, '五結加禮宛', 'left'),
  xincheng: place('花蓮新城嘉里（加禮宛）', 121.607, 24.025, '花蓮嘉里', 'right'),
  xinshe: place('花蓮豐濱新社', 121.536, 23.652, '豐濱新社', 'right'),
  changbin: place('臺東長濱樟原一帶', 121.484, 23.419, '臺東長濱', 'right'),
  hsinchu: place('新竹竹塹城一帶', 120.965, 24.805, '新竹竹塹城', 'left'),
  hsinchuOld: place('新竹北門城外舊社一帶', 120.975, 24.821, '竹塹舊社', 'left'),
  zhubei: place('新竹竹北新社（采田福地一帶）', 120.993, 24.837, '竹北新社', 'right'),
  dajiaInland: place('臺中大甲社一帶', 120.624, 24.348, '臺中大甲社', 'left'),
  luodong: place('宜蘭羅東一帶', 121.771, 24.677, '宜蘭羅東', 'right'),
  suaomasai: place('宜蘭蘇澳馬賽一帶', 121.830, 24.631, '蘇澳馬賽', 'right'),
  dongluo: place('彰化北斗、溪州一帶（東螺社域）', 120.521, 23.864, '東螺社', 'left'),
  ashu: place('彰化和美頭前寮一帶（阿束社）', 120.501, 24.112, '和美阿束社', 'left'),
  gomach: place('臺中清水牛罵頭一帶', 120.582, 24.268, '清水牛罵頭', 'left'),
  gongliao: place('新北貢寮一帶', 121.921, 25.020, '新北貢寮', 'left'),
  zhuangwei: place('宜蘭壯圍大福一帶（社頭）', 121.821, 24.802, '壯圍社頭', 'right'),
  xinshi: place('臺南新市新港社一帶', 120.295, 23.076, '新市新港社', 'left'),
  zuozhen: place('臺南左鎮岡仔林一帶', 120.413, 23.047, '左鎮岡仔林', 'right'),
  xiaolin: place('高雄甲仙小林舊聚落', 120.653, 23.162, '小林舊聚落', 'right'),
  wulipu: place('高雄甲仙五里埔小林社區', 120.623, 23.132, '五里埔小林', 'left'),
  shanlin: place('高雄杉林月眉小林社區', 120.522, 22.980, '杉林月眉', 'left'),
  checheng: place('屏東恆春半島四重溪一帶', 120.735, 22.092, '恆春四重溪', 'left'),
  chishang: place('臺東池上一帶', 121.218, 23.123, '臺東池上', 'right'),
  wanjin: place('屏東萬巒萬金、赤山一帶', 120.610, 22.603, '萬金、赤山', 'left'),
  jiazouwan: place('臺東長濱加走灣一帶', 121.458, 23.318, '長濱加走灣', 'right'),
  ruiyan: place('南投仁愛發祥村瑞岩一帶', 121.147, 24.120, '南投瑞岩', 'left'),
  lishan: place('臺中梨山斯拉茂一帶', 121.254, 24.255, '臺中梨山', 'left'),
  huanshan: place('臺中環山（Sqoyaw）', 121.313, 24.328, '臺中環山', 'right'),
  siyuan: place('雪山山脈思源埡口一帶', 121.351, 24.396, '思源埡口', 'right'),
  dahan: place('桃園復興角板山一帶（大漢溪）', 121.350, 24.813, '角板山', 'left'),
  datongYilan: place('宜蘭大同鄉山區', 121.459, 24.540, '宜蘭大同', 'right'),
  donghe: place('苗栗南庄大東河流域', 121.026, 24.590, '南庄大東河', 'left'),
  daai: place('新竹五峰大隘部落', 121.118, 24.630, '五峰大隘', 'right'),
  junda: place('南投信義郡大溪流域', 120.982, 23.661, '南投郡大溪', 'left'),
  dafen: place('花蓮卓溪拉庫拉庫溪上游大分', 121.098, 23.374, '花蓮大分', 'right'),
  taoyuanHill: place('高雄桃源荖濃溪上游', 120.762, 23.161, '高雄桃源', 'left'),
  jingguan: place('南投仁愛合作村靜觀一帶', 121.216, 24.086, '南投靜觀', 'left'),
  qilai: place('中央山脈奇萊山區', 121.331, 24.102, '奇萊山區', 'bottom'),
  browan: place('花蓮立霧溪布洛灣舊社', 121.573, 24.171, '立霧溪布洛灣', 'left'),
  trukuFushi: place('今花蓮秀林鄉富世村山麓聚落', 121.630, 24.148, '富世村聚落', 'right'),
  trukuXiulin: place('今花蓮秀林鄉秀林村山麓聚落', 121.633, 24.126, '秀林村聚落', 'right'),
  dali: place('花蓮秀林大禮部落', 121.591, 24.174, '山上大禮', 'left'),
  tarokoGate: place('花蓮秀林太魯閣口（富世一帶）', 121.621, 24.156, '太魯閣口', 'right'),
  pingjing: place('南投仁愛平靜山區', 121.167, 24.049, '南投平靜', 'left'),
  taosai: place('花蓮陶賽溪上、中游山區', 121.420, 24.260, '花蓮陶賽溪', 'right'),
  wushe: place('南投仁愛霧社一帶', 121.132, 24.023, '仁愛霧社', 'right'),
  qingliu: place('南投仁愛川中島（今清流部落）', 120.943, 24.067, '清流部落', 'left'),
  mugua: place('花蓮木瓜溪流域', 121.486, 23.947, '花蓮木瓜溪', 'left'),
  xikou: place('花蓮壽豐溪口村一帶', 121.480, 23.819, '壽豐溪口', 'right'),
  yushan: place('玉山一帶', 120.959, 23.470, '玉山', 'right'),
  tefuye: place('嘉義阿里山特富野部落', 120.762, 23.446, '阿里山特富野', 'left'),
  heshe: place('南投信義同富村和社一帶', 120.890, 23.587, '信義和社', 'right'),
  jiumei: place('南投信義楠仔腳萬（今久美部落）', 120.858, 23.585, '信義久美', 'left'),
  oldHaocha: place('屏東霧臺山區舊好茶 Kucapungane', 120.725, 22.740, '霧臺舊好茶', 'right'),
  newHaocha: place('屏東隘寮南溪北岸新好茶 Tulalekelre', 120.695, 22.728, '新好茶', 'right'),
  rinari: place('屏東瑪家農場禮納里 Rinari', 120.642, 22.705, '屏東禮納里', 'left'),
  dashe: place('屏東三地門大社部落', 120.704, 22.833, '三地門大社', 'top'),
  majia: place('屏東瑪家原部落', 120.683, 22.678, '瑪家原部落', 'right'),
  oldQijia: place('屏東春日老七佳 Tjuvecekadan', 120.688, 22.437, '老七佳', 'right'),
  middleQijia: place('屏東春日舊七佳 Tjukarangan 一帶', 120.657, 22.414, '舊七佳', 'right'),
  newQijia: place('屏東春日加禮寮 Tjuadresir（今七佳）', 120.627, 22.406, '今七佳', 'left'),
  shiyin: place('南投日月潭南岸石印社一帶', 120.911, 23.850, '日月潭石印社', 'left'),
  itathao: place('南投魚池卜吉社（今伊達邵）', 120.932, 23.849, '伊達邵', 'right'),
  nanxi: place('臺南楠西一帶', 120.483, 23.176, '臺南楠西', 'left'),
  tengbao: place('高雄那瑪夏藤苞山周邊', 120.726, 23.250, '那瑪夏藤苞山', 'right')
};

const sources = {
  distribution: ['原民會〈地理分佈〉', 'https://www.cip.gov.tw/zh-tw/news/data-list/A9E092C6104ACAD5/0C3331F0EBD318C21343E658D0B5C9EF-info.html'],
  pan: ['《臺灣原住民族事典》〈潘賢文〉', 'https://indigenapedia-alcd.nccu.edu.tw/detail?cat=34&id=7859&race=0&search=&writer='],
  puli: ['國史館臺灣文獻館〈平埔族埔里大流亡〉', 'https://www.th.gov.tw/Epaper_Content/240/9276/'],
  ailan: ['國立臺灣史前文化博物館〈覆鼎金考古遺址〉', 'https://icloud.nmp.gov.tw/ruins/Content?a=207&rid=52&vid=1'],
  puliVillages: ['國立暨南國際大學〈「埔里」名稱由來〉', 'https://pass.ncnu.edu.tw/beaver/emag/article/200008/Pulipingpu.pdf'],
  central: ['中央研究院民族學研究所〈平埔族群的分類與分佈〉', 'https://ianthro.ioe.sinica.edu.tw/%E5%B9%B3%E5%9F%94%E6%97%8F%E7%BE%A4%E7%9A%84%E5%88%86%E9%A1%9E%E8%88%87%E5%88%86%E4%BD%88/'],
  taokas: ['苗栗縣政府〈清代道卡斯族遷徙路線〉', 'https://tcmb.culture.tw/zh-tw/detail?id=259761&indexCode=Culture_Route'],
  kaxabu: ['南投縣噶哈巫文教協會〈噶哈巫家族的見證〉', 'https://tcmb.culture.tw/zh-tw/detail?id=663274&indexCode=Culture_Object'],
  siraya: ['成大文史脈流〈西拉雅的前生今世〉', 'https://deh.csie.ncku.edu.tw/soi_detail/283'],
  sirayaEast: ['臺南市政府文化局《穿越400年：認識西拉雅族（歷史篇）》', 'https://publications.culture.tainan.gov.tw/index.php?did=1577&inter=publication'],
  taivoan: ['臺南市原民會〈臺南市原住民族歷史〉', 'https://web.tainan.gov.tw/NATION/News_Content.aspx?n=956&s=8620027'],
  dazhuang: ['國立臺南藝術大學〈從六十石山看大庄部落〉', 'https://tcmb.culture.tw/zh-tw/detail?id=652708&indexCode=Culture_Object'],
  east: ['國立臺灣圖書館〈清代東部的族群遷徙〉', 'https://www.ntl.edu.tw/public/Attachment/512416413550.pdf'],
  changliang: ['國家文化記憶庫〈花蓮玉里鎮長良〉', 'https://tcmb.culture.tw/zh-tw/detail?id=628229&indexCode=Culture_Place'],
  eastVillages: ['花蓮縣文化局〈大庄公學校〉', 'https://tcmb.culture.tw/zh-tw/detail?id=506076&indexCode=Culture_Object'],
  kavalan: ['原民會〈噶瑪蘭族〉', 'https://www.cip.gov.tw/zh-tw/tribe/grid-list/7088C08FB51F3383D0636733C6861689/info.html?cumid=D0636733C6861689'],
  wujie: ['宜蘭縣文化局〈加禮宛〉', 'https://tcmb.culture.tw/zh-tw/detail?id=284658&indexCode=Culture_Place'],
  dajia: ['《臺灣原住民族事典》〈大甲西社事件〉', 'https://indigenapedia-alcd.nccu.edu.tw/detail?cat=0&id=11738&race=0&search=&writer='],
  kavalanBattle: ['原民會《原住民族文獻》〈自加禮宛戰役／達固湖灣戰役後談噶瑪蘭族文化復振運動的緣起〉', 'https://ihc.cip.gov.tw/EJournal/EJournalCat/225'],
  dazhuangEvent: ['《臺灣原住民族事典》〈大庄事件〉', 'https://indigenapedia-alcd.nccu.edu.tw/detail?cat=0&id=10108&race=0&search=&writer='],
  zhuchien: ['原民會《原住民族文獻》〈竹塹七姓的由來與簡介〉', 'https://ihc.cip.gov.tw/EJournal/EJournalCat/145'],
  lanyangSouth: ['蘭陽博物館〈蘇澳的原住民〉', 'https://www.lym.gov.tw/ch/collection/epaper/epaper-detail/Page1760000712707/'],
  lanyangBefore: ['蘭陽博物館〈宜蘭的日本時代：日治之前〉', 'https://www.lym.gov.tw/ch/collection/epaper/epaper-detail/cf526847-5374-11ee-93d9-2760f1289ae7/'],
  easternLanyang: ['宜蘭縣政府〈噶瑪蘭族與舊社〉', 'https://www.e-land.gov.tw/cp.aspx?n=14745'],
  luodongBeitou: ['國家文化記憶庫〈羅東北投社〉', 'https://tcmb.culture.tw/zh-tw/detail?id=603405&indexCode=Culture_Place'],
  ashu: ['《臺灣原住民族事典》〈臺灣（阿束社土官）〉', 'https://indigenapedia-alcd.nccu.edu.tw/detail?id=8026'],
  dongluo: ['《臺灣原住民族事典》〈東螺社〉', 'https://indigenapedia-alcd.nccu.edu.tw/detail?id=11889'],
  lotong: ['《羅東鎮志》〈住民篇〉', 'https://www.lotong.gov.tw/TW/羅東鎮志/03_第三篇住民篇.pdf'],
  gomach: ['臺中市清水區公所〈歷史沿革〉', 'https://www.qingshui.taichung.gov.tw/982244/982248/982256/982260/1116371'],
  northHistory: ['中研院《臺灣史研究》〈清乾隆年間霧里薛溪與秀朗溪上游土地關係〉', 'https://www.ith.sinica.edu.tw/quarterly_download.php?filename=143997263512.pdf'],
  sinkan: ['臺南研究資料庫〈新港卓猴及大傑顛社的事蹟〉', 'https://trd.tnc.gov.tw/detail/7fca967780eddce52c3d2a47023be66c/'],
  fourVillages: ['《臺灣原住民族事典》〈四社熟番〉', 'https://indigenapedia-alcd.nccu.edu.tw/detail?id=11906'],
  liugui: ['長榮大學典藏〈大武壟芒仔芒社與荖濃溪流域的拓墾〉', 'https://dweb.cjcu.edu.tw/ShepherdFiles/C0203/File/20180130102653831.pdf'],
  xiaolin: ['小林平埔族群文物館〈大武壠人的遷徙〉', 'https://xiaolin.kcg.gov.tw/index.php?lang=cht&temp=exhibition'],
  xiaolinRecovery: ['莫拉克災後重建會〈日光小林永久屋落成〉', 'https://exhibition.nstm.gov.tw/morakot/webhistory/88flood/committee_news_detailf625f625.html?cn_id=797'],
  eastNmp: ['國立臺灣史前文化博物館〈平埔族群移居花東〉', 'https://icloud.nmp.gov.tw/Library/EPaperContent?a=212&id=50&nid=173'],
  atayalDahan: ['桃園市政府《大漢溪流域泰雅族傳統知識》調查', 'https://ws.tycg.gov.tw/001/Upload/1/relfile/7882/1609995/e0ef0b7b-5281-4cd6-8898-72d793d4a3fc.pdf'],
  saisiyatGenealogy: ['內政部《賽夏族族譜之編彙》', 'https://ws.moi.gov.tw/Download.ashx?u=LzAwMS9VcGxvYWQvT2xkRmlsZV9TUE5QL1Jlc3VsdFJlcG9ydC85OTEw6LO95aSP5peP5peP6K2c5LmL57eo5b2ZLeWOu%2BmZpOelluitnF9NLnBkZg%3D%3D&n=OTkxMOizveWkj%2BaXj%2BaXj%2BitnOS5i%2Be3qOW9mS3ljrvpmaTnpZborZxfTS5wZGY%3D&icon=.pdf'],
  bunun: ['原民會〈布農族〉', 'https://www.cip.gov.tw/zh-tw/tribe/grid-list/F39C8394699DD2D6D0636733C6861689/info.html?cumid=8F19BF08AE220D65'],
  dafen: ['原民會《布農族：縱橫山巒的巨人》', 'https://www.cip.gov.tw/data/news/document/201910/1570514202184-1.pdf?c=C92E292F6B03A507684586829013D40E&fn=A40D3318D5540C789118A89F28EB89F5594F4406E24BCB3C&s=E4A9955CE3AEE97E'],
  seediq: ['原民會〈賽德克族〉', 'https://www.cip.gov.tw/zh-tw/tribe/grid-list/F35F3EBC7CE2E1BCD0636733C6861689/info.html?cumid=D0636733C6861689'],
  wusheDoc: ['國立臺灣歷史博物館〈霧社名簿〉', 'https://tcmb.culture.tw/zh-tw/detail?id=11000165471&indexCode=MOCCOLLECTIONS'],
  qingliu: ['臺灣學術期刊開放取用平台〈清流部落的土地與水田〉', 'https://toaj.stpi.niar.org.tw/index/journal/volume/article/4b1141f993cfc56f0193f29122ba0a46'],
  truku: ['太魯閣國家公園〈太魯閣族〉', 'https://www.taroko.gov.tw/ch/sglarticle/taroko-tribe'],
  browan: ['國家文化記憶庫〈布洛灣〉', 'https://tcmb.culture.tw/zh-tw/detail?id=618898&indexCode=Culture_Place'],
  trukuRelocation: ['國立臺灣圖書館〈日治時期太魯閣族的集團移住〉', 'https://www.ntl.edu.tw/public/Attachment/4711956426.pdf'],
  trukuEvent: ['文化部文資局〈太魯閣申遺之路〉', 'https://twh.boch.gov.tw/taiwan/learn_detail.aspx?id=19'],
  dali: ['國家公園季刊〈大禮、大同部落〉', 'https://www.taiwan.nps.gov.tw/home/zh-tw/quarterly/7969/7492'],
  tsou: ['原民會〈鄒族〉', 'https://www.cip.gov.tw/zh-tw/tribe/grid-list/AE6EE12F5F284D59D0636733C6861689/info.html?cumid=D0636733C6861689'],
  tsouTerritory: ['原民會《鄒族傳統領域調查》', 'https://www.cip.gov.tw/data/news/document/201910/1570004557644-1.pdf?c=CA1F4C420970C014C652433F7037B157&fn=36878991E178F5F6D0636733C6861689&s=264D3AC95EE0D6D7'],
  haocha: ['國史館臺灣文獻館〈魯凱族好茶部落歷史之研究〉', 'https://www.th.gov.tw/News_Content/35/6090/'],
  haochaMap: ['中研院〈好茶部落遷移簡史〉', 'https://gis.rchss.sinica.edu.tw/mapdap/archives/7116/?page_id=188'],
  rinari: ['原住民族古道資訊網〈霧臺、好茶古道〉', 'https://trail.tacp.gov.tw/zh-hant/ExploringHistoricTrails/WutaiHaochaHistoricTrail'],
  rinariHistory: ['莫拉克災後重建會〈瑪家農場永久屋〉', 'https://exhibition.nstm.gov.tw/morakot/webhistory/88flood/news_content_detailea57ea57.html?nc_id=5023'],
  qijia: ['原住民族古道資訊網〈七佳部落〉', 'https://trail.tacp.gov.tw/zh-hant/ExploringHistoricTrails/jinshuiying/Attractions/447'],
  shiyin: ['原住民族古道資訊網〈伊達邵（卜吉社）〉', 'https://trail.tacp.gov.tw/zh-hant/ExploringHistoricTrails/shuishalianhistorictrail/Attractions/290'],
  itathao: ['國立臺灣歷史博物館〈日月潭卜吉社邵族部落〉', 'https://collections.nmth.gov.tw/CollectionContent.aspx?RNO=2002.007.0886&a=132'],
  kanakanavu: ['孔岳中〈卡那卡那富族〉，《原住民族文獻》', 'https://ihc.cip.gov.tw/EJournal/EJournalCat/185']
};

const groups = {
  taokas: { name: '道卡斯族', localName: 'Taokas' },
  pazeh: { name: '巴宰族', localName: 'Pazeh' },
  kaxabu: { name: '噶哈巫族', localName: 'Kaxabu' },
  papora: { name: '拍瀑拉族', localName: 'Papora' },
  babuza: { name: '巴布薩族', localName: 'Babuza' },
  hoanya: { name: '洪雅族', localName: 'Hoanya' },
  siraya: { name: '西拉雅族', localName: 'Siraya' },
  taivoan: { name: '大武壠族', localName: 'Taivoan' },
  makatao: { name: '馬卡道族', localName: 'Makatao' },
  kavalan: { name: '噶瑪蘭族', localName: 'Kavalan' },
  dorobiawan: { name: '哆囉美遠人' },
  atayal: { name: '泰雅族', scope: 'mountain' },
  saisiyat: { name: '賽夏族', scope: 'mountain' },
  bunun: { name: '布農族', scope: 'mountain' },
  seediq: { name: '賽德克族', scope: 'mountain' },
  truku: { name: '太魯閣族', scope: 'mountain' },
  tsou: { name: '鄒族', scope: 'mountain' },
  rukai: { name: '魯凱族', scope: 'mountain' },
  paiwan: { name: '排灣族', scope: 'mountain' },
  thao: { name: '邵族', scope: 'mountain' },
  kanakanavu: { name: '卡那卡那富族', scope: 'mountain' }
};

const directions = {
  yilan: { title: '入蘭與蘭陽溪南', color: '#006b9c' },
  puli: { title: '中部 → 埔里盆地', color: '#955600' },
  southwest: { title: '臺南 → 西南丘陵', color: '#a03d54' },
  rift: { title: '花東縱谷路線', color: '#00705d' },
  coast: { title: '北部與東部沿海', color: '#684d91' },
  north: { title: '竹塹社搬遷', color: '#34495f' },
  highland: { title: '山區拓居', color: '#006b9c' },
  policy: { title: '政策與工程移住', color: '#a03d54' },
  local: { title: '生活與就學遷居', color: '#00705d' },
  rebuild: { title: '災後重建', color: '#8a5700' },
  oral: { title: '口述路線', color: '#415f86' }
};

const routes = {
  taokasYilan: {
    group: 'taokas', direction: 'yilan', period: '1804 年起', stops: ['tongxiao', 'yilan'],
    text: '通霄、大甲等社的部分族人參與潘賢文領頭的遷徙，往蘭陽平原尋找新的生活空間。後龍新港社沒有參加這次遷徙。',
    sources: ['pan', 'taokas']
  },
  taokasPuli: {
    group: 'taokas', direction: 'puli', period: '19 世紀前半', stops: ['houlong', 'dapinding'],
    text: '中部各社陸續遷入埔里時，後龍新港社也有族人搬來。部分後代住在大坪頂，並維持回新港社祭祖的往來。',
    sources: ['taokas']
  },
  pazehYilan: {
    group: 'pazeh', direction: 'yilan', period: '1804 年', stops: ['tanzi', 'miaoli', 'fuxing', 'yilan'],
    text: '巴宰族潘賢文帶領阿里史社及中部多個部落的族人，從大甲溪一帶走進山區，經苗栗、新竹與桃園抵達蘭陽平原。',
    sources: ['pan']
  },
  pazehPuli: {
    group: 'pazeh', direction: 'puli', period: '1823 年起', stops: ['fengyuan', 'ailan'],
    text: '從豐原、神岡一帶遷來的族人，在埔里烏牛欄臺地建立烏牛欄、大馬璘和阿里史等聚落。',
    sources: ['ailan', 'puli']
  },
  kaxabuPuli: {
    group: 'kaxabu', direction: 'puli', period: '約 1820 年代', stops: ['dongshi', 'sixiang'],
    text: '部分族人從臺中石岡、新社、東勢一帶移居埔里，在眉溪附近建立牛眠山、守城份、大湳和蜈蚣崙，合稱「四庄」。',
    sources: ['kaxabu']
  },
  paporaPuli: {
    group: 'papora', direction: 'puli', period: '1823 年起', stops: ['longjing', 'puli'],
    text: '原住在大肚臺地以西的部分族人跟著移居埔里。新聚落「水裡城」沿用水裡社的地名，留下了原鄉的線索。',
    sources: ['puliVillages', 'central']
  },
  babuzaPuli: {
    group: 'babuza', direction: 'puli', period: '1823 年起', stops: ['changhua', 'puli'],
    text: '巴布薩族原先有許多部落位於彰化平原。部分族人在埔里建立「大肚城」等聚落，也有東螺社族人去了蘭陽。',
    sources: ['puliVillages', 'central']
  },
  hoanyaPuli: {
    group: 'hoanya', direction: 'puli', period: '19 世紀前半', stops: ['caotun', 'puli'],
    text: '草屯北投社等社屬於文獻所稱洪雅族的阿立昆社群。清代道光年間，這些社及部分羅亞社群的族人遷到埔里。',
    sources: ['central', 'puliVillages']
  },
  sirayaHills: {
    group: 'siraya', direction: 'southwest', period: '18 世紀後期', stops: ['jiali', 'dongshan'],
    text: '西拉雅族蕭壠社等部落的部分族人往淺山移居。蕭壠社族人與其他部落的人一同在東山吉貝耍生活。',
    sources: ['siraya', 'sirayaEast']
  },
  sirayaEast: {
    group: 'siraya', direction: 'rift', period: '19 世紀', stops: ['neimen', 'dazhuang'],
    text: '土地與生計的壓力讓部分族人向東移居，在花東縱谷與大武壠族、馬卡道族等族群共同生活。',
    sources: ['sirayaEast', 'eastVillages']
  },
  taivoanHills: {
    group: 'taivoan', direction: 'southwest', period: '18 世紀後期至 19 世紀前半', stops: ['yujing', 'jiaxian'],
    text: '部分族人從臺南玉井盆地往南、往東移居至甲仙、杉林、六龜與荖濃等地，形成不同的聚落。',
    sources: ['taivoan']
  },
  taivoanEast: {
    group: 'taivoan', direction: 'rift', period: '約 19 世紀中葉', stops: ['liugui', 'dazhuang'],
    text: '部分高雄山麓的族人越過中央山脈，到花東縱谷開墾。富里大庄至今仍有大武壠族的夜祭與牽戲傳統。',
    sources: ['east', 'dazhuang']
  },
  makataoEast: {
    group: 'makatao', direction: 'rift', period: '1829 年起', stops: ['fangliao', 'dawu', 'beinan', 'changliang'],
    text: '屏東部分族人翻過山脈到臺東大武，再到卑南，後來沿花東縱谷北移至玉里長良一帶。往東走的族人歷經好幾次搬遷。',
    sources: ['east', 'changliang']
  },
  kavalanSouth: {
    group: 'kavalan', direction: 'coast', period: '約 1840 年代起', stops: ['wujie', 'xincheng'],
    via: [[121.930, 24.525], [121.790, 24.192]],
    text: '蘭陽平原開墾增加，部落的生活空間縮小。有些噶瑪蘭族人從五結加禮宛乘船南下，在花蓮新城一帶重建聚落。',
    sources: ['wujie', 'kavalan']
  },
  kavalanCoast: {
    group: 'kavalan', direction: 'coast', period: '1878 年戰役後', stops: ['xincheng', 'xinshe'],
    text: '加禮宛戰役後，部分族人從嘉里一帶遷往花蓮豐濱新社。另有族人往臺東長濱等地移居，兩處是不同的落腳地。',
    sources: ['kavalanBattle', 'kavalan']
  },
  taokasCity: {
    group: 'taokas', direction: 'north', period: '1733 年', stops: ['hsinchu', 'hsinchuOld'],
    text: '清廷在竹塹種植刺竹築城，諭令原居城址一帶的竹塹社族人搬到北門城外，後來這裡稱為舊社。',
    reason: { title: '清廷築城與命令遷居', event: 'zhuchien' }, sources: ['zhuchien']
  },
  taokasZhubei: {
    group: 'taokas', direction: 'north', period: '1749 年', stops: ['hsinchuOld', 'zhubei'],
    text: '竹塹舊社遭頭前溪洪水後，部分社人往北搬到今竹北新社一帶。今天的采田福地仍見竹塹社族人的祭祀傳承。',
    reason: { title: '頭前溪洪水', event: 'zhuchien' }, sources: ['zhuchien']
  },
  taokasDajiaYilan: {
    group: 'taokas', direction: 'yilan', period: '1804 年', stops: ['dajiaInland', 'yilan'],
    text: '蘭陽博物館記載，大甲社與通霄社等社的部分族人響應跨社入蘭的行動。五圍是這一波遷徙的落腳處。',
    reason: { title: '中部諸社集體入蘭', event: 'intoYilan' }, sources: ['lanyangSouth', 'pan']
  },
  taokasMasai: {
    group: 'taokas', direction: 'yilan', period: '1806 年械鬥之後', stops: ['yilan', 'suaomasai'],
    text: '大甲、通霄兩社有族人離開五圍，跨到蘭陽溪南，在蘇澳馬賽一帶開墾。另一支由阿里史等五社組成，落腳羅東。',
    reason: { title: '械鬥後分支移居', event: 'lanyangSplit' }, sources: ['lanyangSouth']
  },
  pazehLuodong: {
    group: 'pazeh', alsoGroups: ['babuza', 'hoanya'], community: '巴宰族等五社', direction: 'yilan',
    period: '1806 年械鬥之後', stops: ['yilan', 'luodong'],
    text: '阿里史、岸裡、阿束、東螺及北投等社的部分族人渡過蘭陽溪，到羅東一帶再建聚落。羅東北投社的名稱保存了遷徙線索。',
    reason: { title: '械鬥後渡溪重建', event: 'lanyangSplit' }, sources: ['lanyangSouth', 'luodongBeitou']
  },
  babuzaYilan: {
    group: 'babuza', direction: 'yilan', period: '1804 年', stops: ['dongluo', 'yilan'],
    text: '東螺社的社域包括今彰化北斗、溪州等地。部分社民隨各社族人遷到五圍，後來亦有到羅東開墾的人。',
    reason: { title: '中部諸社集體入蘭', event: 'intoYilan' }, sources: ['dongluo', 'lanyangSouth']
  },
  paporaYilan: {
    group: 'papora', direction: 'yilan', period: '1804 年', stops: ['gomach', 'yilan'],
    text: '《羅東鎮志》把牛罵頭社列為參與入蘭的社之一。牛罵頭是拍瀑拉族社域，約在今臺中清水。地圖以五圍表示早期的落腳地。',
    reason: { title: '中部諸社集體入蘭', event: 'intoYilan' }, sources: ['lotong', 'gomach', 'lanyangBefore']
  },
  babuzaAshuYilan: {
    group: 'babuza', direction: 'yilan', period: '1804 年', stops: ['ashu', 'yilan'],
    text: '阿束社位於今彰化和美頭前寮一帶，也有族人加入越山入蘭的行動。地圖以出發社域和五圍作為代表地點。',
    reason: { title: '中部諸社集體入蘭', event: 'intoYilan' }, sources: ['ashu', 'lanyangSouth']
  },
  hoanyaYilan: {
    group: 'hoanya', direction: 'yilan', period: '1804 年', stops: ['caotun', 'yilan'],
    text: '原住在草屯一帶的北投社有社民參與入蘭，先到五圍，之後部分人轉往羅東。草屯與羅東都留下「北投」的地名。',
    reason: { title: '中部諸社集體入蘭', event: 'intoYilan' }, sources: ['luodongBeitou', 'lanyangSouth']
  },
  dorobiawanYilan: {
    group: 'dorobiawan', direction: 'coast', period: '約 17 世紀', stops: ['gongliao', 'zhuangwei'], evidence: '遷徙重建',
    text: '蘭陽博物館的整理指出，貢寮一帶的哆囉美遠人約在四百年前遷入蘭陽沿海。壯圍社頭與冬山里腦是文獻提到的聚落，地圖選社頭作為代表。不同研究對這個社群的分類用語有所差異。',
    reason: { title: '北海岸社群遷居蘭陽', text: '史料留下社群與聚落的線索，遷居的確切年份和動機仍待釐清。' }, sources: ['lanyangBefore', 'easternLanyang']
  },
  sirayaSinkanZuozhen: {
    group: 'siraya', direction: 'southwest', period: '清治時期', stops: ['xinshi', 'zuozhen'],
    text: '新港社是早期西拉雅重要部落。部分族人從今新市一帶遷到左鎮岡仔林。在同一時期，新化和內門一帶也有新港社人移居。',
    reason: { title: '原鄉開墾壓力增加', text: '明鄭結束後，漢人移墾增加，臺南平原的原住民族社群向丘陵分散。' }, sources: ['sinkan', 'central']
  },
  taivoanLiugui: {
    group: 'taivoan', community: '大武壠族芒仔芒社', direction: 'southwest', period: '約 18 世紀後期', stops: ['yujing', 'liugui'],
    text: '玉井盆地芒仔芒社的族人逐步在六龜荖濃溪流域開墾。研究用契約與部落地名追查移居過程，時間只能估為一段時期。',
    reason: { title: '原鄉壓力及流域開墾' }, sources: ['liugui', 'fourVillages']
  },
  taivoanXiaolin: {
    group: 'taivoan', direction: 'southwest', period: '清末至日治初期', stops: ['yujing', 'xiaolin'],
    text: '甲仙小林部分居民的祖先來自大武壠頭社。楠梓仙溪流域的阿里關、甲仙和小林，都是後來族人居住的地方。',
    reason: { title: '部落在楠梓仙溪流域拓居', text: '不同社的族人陸續在山區落腳。小林文物館指出，1915 年噍吧哖事件後官方安置與配地又改變聚落的位置和樣貌。' },
    sources: ['xiaolin', 'fourVillages']
  },
  taivoanRebuild: {
    group: 'taivoan', community: '大武壠族小林居民', direction: 'rebuild', period: '2011 年 1 月', stops: ['xiaolin', 'wulipu'],
    text: '2009 年莫拉克風災重創甲仙小林。到 2011 年 1 月，部分居民入住甲仙五里埔小林社區；另有居民選擇其他重建據點。',
    reason: { title: '莫拉克風災後重建', event: 'xiaolinMorakot' }, sources: ['xiaolin', 'xiaolinRecovery']
  },
  taivoanShanlin: {
    group: 'taivoan', community: '大武壠族小林居民', direction: 'rebuild', period: '2010 年 3 月', stops: ['xiaolin', 'shanlin'],
    text: '風災後，部分小林居民遷入杉林月眉的大愛園區小林專區。甲仙五里埔也另建小林社區，分批入住。',
    reason: { title: '莫拉克風災後分處安置', event: 'xiaolinMorakot' }, sources: ['xiaolin', 'xiaolinRecovery']
  },
  makataoWanjinCoast: {
    group: 'makatao', direction: 'coast', period: '約 1850 年代', stops: ['wanjin', 'beinan', 'jiazouwan'],
    text: '約 1851 年，萬金、赤山一帶的部分族人到卑南。文獻記錄停居數年後分隊，一隊渡過卑南溪移居加走灣等海岸區域。',
    reason: { title: '遷入卑南後再分隊北移', event: 'wanjinBranches' }, sources: ['eastLand']
  },
  makataoWanjinFuli: {
    group: 'makatao', direction: 'rift', period: '約 1850 年代', stops: ['wanjin', 'beinan', 'dazhuang'],
    text: '和渡溪往海岸的一隊同源，另一隊由卑南北上，沿縱谷到富里大庄等地。兩條線各表示同一批移民後來的一支。',
    reason: { title: '遷入卑南後沿縱谷北移', event: 'wanjinBranches' }, sources: ['eastLand']
  },
  makataoChishang: {
    group: 'makatao', direction: 'rift', period: '1891–1892 年', stops: ['checheng', 'chishang'],
    text: '已在恆春半島生活的部分馬卡道族人遇上四重溪洪水，原有田地受損，後來遷到臺東池上一帶，與早先到花東的族人會合。',
    reason: { title: '四重溪洪水後再移居', event: 'makataoFlood' }, sources: ['eastNmp']
  },
  kavalanChangbin: {
    group: 'kavalan', direction: 'coast', period: '1878 年戰役後', stops: ['xincheng', 'changbin'],
    text: '加禮宛戰役後，一部分噶瑪蘭族人從花蓮嘉里分散到長濱一帶。另有人在豐濱新社等地重建聚落。',
    reason: { title: '戰役後分散遷居', event: 'kavalanBattle' }, sources: ['kavalanBattle', 'kavalan']
  },
  atayalDahan: {
    group: 'atayal', direction: 'oral', period: '約 12 至 13 代前', stops: ['ruiyan', 'lishan', 'huanshan', 'siyuan', 'dahan'], evidence: '口述傳統',
    text: '大漢溪流域的泰雅族耆老記得，先輩從瑞岩一帶出發，經梨山、環山與思源埡口北移。族人在大漢溪上游多處落腳，角板山一帶是其中一處。',
    reason: { title: '沿山稜與溪谷尋找居地', text: '桃園市的調查記下不同群體的遷移和落腳地，年代以部落記得的世代標示。' }, sources: ['atayalDahan']
  },
  atayalYilan: {
    group: 'atayal', direction: 'highland', period: '約 18 世紀', stops: ['ruiyan', 'datongYilan'], evidence: '遷徙重建',
    text: '蘭陽博物館整理的地方史描述，從南投發祥村一帶遷出的泰雅族人有部分來到宜蘭大同、南澳的山區。圖上以大同代表其中一個落腳區域。',
    reason: { title: '山區部落向北、向東分布' }, sources: ['lanyangBefore', 'atayalDahan']
  },
  saisiyatDaai: {
    group: 'saisiyat', community: '賽夏族朱姓一支', direction: 'oral', period: '早期，口傳未記年', stops: ['donghe', 'daai'], evidence: '口述傳統',
    text: '內政部族譜研究引述早期訪談，朱姓族人一度住在南庄大東河流域，一支後來在五峰大隘定居。地圖示意這一支的移居。',
    reason: { title: '家族分支建立聚落' }, sources: ['saisiyatGenealogy']
  },
  bununDafen: {
    group: 'bunun', community: '布農族郡社群', direction: 'highland', period: '18 世紀起', stops: ['junda', 'dafen'],
    text: '來自南投信義山區的郡社群族人往東拓居，大分曾是許多族人暫住或定居的地方，也是之後前往各地的重要據點。',
    reason: { title: '越過中央山脈開拓居地' }, sources: ['bunun', 'dafen']
  },
  bununTaoyuan: {
    group: 'bunun', community: '布農族郡社群', direction: 'highland', period: '18 世紀起', stops: ['junda', 'taoyuanHill'],
    text: '布農族的移居有多條支線。郡社群部分族人後來在南方的荖濃溪、楠梓仙溪流域居住，圖上高雄桃源代表荖濃溪流域的落腳區域。',
    reason: { title: '沿中央山脈向南拓居' }, sources: ['bunun', 'dafen']
  },
  seediqToda: {
    group: 'seediq', community: '賽德克族都達群', direction: 'highland', period: '約 18 世紀', stops: ['pingjing', 'taosai'],
    text: '一支早期住在南投平靜山區的族人翻越合歡山北峰，到花蓮陶賽溪上、中游生活，形成都達群的歷史居住範圍。',
    reason: { title: '人口成長與拓展生活空間' }, sources: ['seediq']
  },
  trukuLiwu: {
    group: 'truku', direction: 'highland', period: '約 18 世紀起', stops: ['jingguan', 'qilai', 'browan'],
    text: '部分太魯閣族先民從南投仁愛一帶越過中央山脈，在立霧溪河谷陸續建立聚落。圖上以靜觀、奇萊山區與布洛灣示意越嶺方向。',
    reason: { title: '尋覓耕地與獵區', event: 'trukuCrossing' }, sources: ['seediq', 'truku', 'browan']
  },
  trukuFushi: {
    group: 'truku', community: '太魯閣族布洛灣舊社', direction: 'policy', period: '1914 年後陸續', stops: ['browan', 'trukuFushi'],
    text: '太魯閣事件後，部分布洛灣族人遷到今富世村的山麓聚落。布洛灣舊社和落腳的聚落都在今日的富世村行政範圍內，圖上分別標示兩處代表地點。',
    reason: { title: '日本殖民政府推動集團移住', event: 'trukuWar' }, sources: ['browan', 'trukuRelocation']
  },
  trukuXiulin: {
    group: 'truku', community: '太魯閣族布洛灣舊社', direction: 'policy', period: '1914 年後陸續', stops: ['browan', 'trukuXiulin'],
    text: '另有布洛灣族人遷到今秀林村。山區部落分批移住，1930 年霧社事件後，殖民政府加快執行移住政策。',
    reason: { title: '日本殖民政府推動集團移住', event: 'trukuWar' }, sources: ['browan', 'trukuRelocation']
  },
  trukuDali: {
    group: 'truku', community: '太魯閣族大禮部落', direction: 'local', period: '1980 年', stops: ['dali', 'tarokoGate'],
    text: '大禮部分居民下山遷到太魯閣口，教會也遷下山。有些族人仍持續回大禮耕作，家園與山上的土地保有往來。',
    reason: { title: '生活與就學需要', event: 'daliMove' }, sources: ['dali']
  },
  seediqQingliu: {
    group: 'seediq', community: '賽德克族德克達雅群', direction: 'policy', period: '1931 年', stops: ['wushe', 'qingliu'],
    text: '霧社事件過後，殖民政府把參與起事的六社倖存者強制遷往川中島集中居住，這裡是今天南投仁愛鄉的清流部落。霧社在圖上代表起事各社所在區域。',
    reason: { title: '霧社事件後強制移住', event: 'wushe' }, sources: ['wusheDoc', 'qingliu']
  },
  seediqXikou: {
    group: 'seediq', community: '賽德克族德克達雅群', direction: 'highland', period: '清治末期', stops: ['mugua', 'xikou'],
    text: '原民會的族群史整理記下，原居花蓮木瓜溪流域的德克達雅族人，在清治末期有人搬到壽豐溪口，也有人遷到萬榮明利。圖上選錄溪口這一支。',
    reason: { title: '東部山區族群的領域變動' }, sources: ['seediq']
  },
  tsouTefuye: {
    group: 'tsou', direction: 'oral', period: '早期，口傳未記年', stops: ['yushan', 'tefuye'], evidence: '口述傳統',
    text: '鄒族口傳將族群早期移動與玉山相連。特富野是今日嘉義阿里山的鄒族大社之一，圖以它代表口述傳統中的移居範圍。',
    reason: { title: '玉山起源與部落口傳' }, sources: ['tsou', 'tsouTerritory']
  },
  tsouJiumei: {
    group: 'tsou', community: '鄒族魯富都社', direction: 'policy', period: '日治時期', stops: ['heshe', 'jiumei'],
    text: '魯富都社原來在信義鄉同富村一帶，以和社為大社。因疾病造成人口減少，殖民政府後來把相關聚落併入楠仔腳萬，也就是現在的久美部落。',
    reason: { title: '人口減少後官方合併部落' }, sources: ['tsouTerritory']
  },
  rukaiNewHaocha: {
    group: 'rukai', community: '魯凱族好茶部落', direction: 'local', period: '1977–1979 年', stops: ['oldHaocha', 'newHaocha'],
    text: '1977 年省政府核定遷村，族人從舊好茶搬到隘寮南溪北岸的河階地，建立新好茶。舊好茶的石板屋留下以前的生活線索。',
    reason: { title: '改善生活環境的遷村案', event: 'haochaMove' }, sources: ['haocha', 'haochaMap']
  },
  rukaiRinari: {
    group: 'rukai', community: '魯凱族好茶部落', direction: 'rebuild', period: '2010 年 12 月', stops: ['newHaocha', 'rinari'],
    text: '2007 年聖帕颱風後，部分住戶先撤到隘寮營區。兩年後，莫拉克風災掩埋新好茶的家屋。2010 年底，住戶陸續在禮納里的永久屋重建家園。',
    reason: { title: '莫拉克風災後安置', event: 'rinariMorakot' }, sources: ['haocha', 'rinariHistory']
  },
  paiwanQijia: {
    group: 'paiwan', community: '排灣族七佳部落', direction: 'policy', period: '1961 年', stops: ['oldQijia', 'middleQijia'],
    text: '老七佳位於春日鄉山區。政府推行原住民住屋改善計畫時，部落從山上遷到後來稱為「舊七佳」的地方。',
    reason: { title: '住屋改善計畫', event: 'qijiaMove' }, sources: ['qijia']
  },
  paiwanQijiaStorm: {
    group: 'paiwan', community: '排灣族七佳部落', direction: 'rebuild', period: '1972 年', stops: ['middleQijia', 'newQijia'],
    text: '莉泰颱風造成災害，舊七佳、歸崇與力里等地部分住戶搬到加禮寮。這些家戶後來所在的聚落，統稱七佳社區。',
    reason: { title: '莉泰颱風後再遷村', event: 'qijiaStorm' }, sources: ['qijia']
  },
  paiwanDashe: {
    group: 'paiwan', community: '排灣族大社部落', direction: 'rebuild', period: '2010 年 12 月', stops: ['dashe', 'rinari'],
    text: '莫拉克風災後，大社部分住戶從屏東三地門山區遷到禮納里。新聚落與由瑪家、好茶搬來的住戶共同建成。',
    reason: { title: '莫拉克風災後安置', event: 'rinariMorakot' }, sources: ['rinari', 'rinariHistory']
  },
  paiwanMajia: {
    group: 'paiwan', community: '排灣族瑪家部落', direction: 'rebuild', period: '2010 年 12 月', stops: ['majia', 'rinari'],
    text: '部分原居瑪家村的住戶，在風災後遷入瑪家農場興建的禮納里。從山上到臺地的移動與大社、好茶的遷村在同一時期。',
    reason: { title: '莫拉克風災後安置', event: 'rinariMorakot' }, sources: ['rinari', 'rinariHistory']
  },
  thaoIta: {
    group: 'thao', direction: 'policy', period: '1934 年', stops: ['shiyin', 'itathao'],
    text: '日月潭水力發電工程使水位升高。住在石印等舊社的邵族人被迫離開原居地，部分居民遷到卜吉社，也就是今日的伊達邵。',
    reason: { title: '日月潭水力發電工程', event: 'sunmoonDam' }, sources: ['shiyin', 'itathao']
  },
  kanakanavuTengbao: {
    group: 'kanakanavu', direction: 'oral', period: '早期，口傳未記年', stops: ['nanxi', 'tengbao'], evidence: '口述傳統',
    text: '其中一種部落口述記得，先民經臺南楠西一帶，再往楠梓仙溪流域遷到藤苞山。另一種口述則說祖居地在東方。圖示西來說中可定位的一段。',
    reason: { title: '族人對祖居地的不同口述' }, sources: ['kanakanavu']
  }
};

Object.assign(sources, {
  jibei: ['內政部〈東山吉貝耍西拉雅族夜祭〉', 'https://taiwangods.moi.gov.tw/html/Cultural/3_0011.aspx?i=49'],
  jibeiRecord: ['成大文史脈流〈吉貝耍部落〉', 'https://deh.csie.ncku.edu.tw/poi_detail/32973'],
  eastLand: ['國立臺灣圖書館〈晚清開山撫番前 西拉雅人在東臺灣的移墾〉', 'https://www.ntl.edu.tw/wSite/public/Attachment/512416415176.pdf']
});

const routeIds = Object.keys(routes);
const puliRoutes = routeIds.filter(id => routes[id].direction === 'puli');

const routeReasons = {
  yilan: {
    title: '跨部落集體行動',
    text: '阿里史社與岸裡大社先前有社務紛爭。1804 年，潘賢文帶領來自多個部落的族人翻山到蘭陽，尋找新的開墾空間。各社參與的原因，史料有不同解讀。',
    event: 'intoYilan', sources: ['pan']
  },
  puli: {
    title: '埔里社與中部各社協議',
    text: '1815 年事件後，埔里社為求自保，與想遷入的中部部落商議。1823 年簽下入墾合約，之後各社分批遷入。',
    event: 'puliAgreement', sources: ['puli']
  },
  sirayaHills: {
    title: '開墾壓力與清廷政策',
    text: '原鄉的土地受到漢人移墾擠壓，部分蕭壠社族人往內陸尋找土地。清廷安排部落屯守的政策，也影響這一帶的遷居。',
    event: 'jibei', sources: ['jibei']
  },
  sirayaEast: {
    title: '土地與生計的壓力',
    text: '部分西拉雅族人為了尋找可以耕作與生活的地方，從臺南、高雄一帶越過山脈，陸續遷往花東縱谷。',
    event: 'settleDazhuang', sources: ['sirayaEast', 'eastVillages']
  },
  taivoanHills: {
    title: '清代遷居紀錄',
    text: '文獻記下玉井盆地不同部落在乾隆、道光年間的遷居地點。甲仙是其中一個去處，原鄉各社分成不同支線移動。',
    sources: ['taivoan']
  },
  taivoanEast: {
    title: '族人邀請赴東部開墾',
    text: '先到東部生活的族人透過布農族人協助，回到荖濃溪流域邀請更多人到花東發展。六龜一帶的大武壠族人有些也遷入大庄。',
    event: 'settleDazhuang', sources: ['east', 'dazhuang']
  },
  makataoEast: {
    title: '兩次搬遷',
    text: '1829 年，屏東部分族人因原鄉土地受侵墾，翻山往東。1836 年起，部分人在卑南與當地族人的關係緊張，又往縱谷北移。',
    event: 'makatao', sources: ['east', 'eastLand']
  },
  kavalanSouth: {
    title: '蘭陽原鄉的土地縮小',
    text: '漢人移墾後，宜蘭五結的加禮宛社生活空間縮小。約 1840 年代起，部分噶瑪蘭族人乘船南下，落腳花蓮新城一帶。',
    event: 'kavalanSouth', sources: ['wujie', 'kavalan']
  },
  kavalanCoast: {
    title: '戰役後分散遷居',
    text: '1878 年加禮宛戰役後，清軍強令遷移。部分噶瑪蘭族人沿東岸南下，在豐濱新社重建聚落。',
    event: 'kavalanBattle', sources: ['kavalanBattle']
  }
};

const events = {
  dajia: {
    date: '1731–1732 年', chip: '大甲西社事件', title: '大甲西社事件',
    place: 'dajia', routes: [], relation: '歷史背景',
    summary: '道卡斯族大甲西社等部落反抗清朝官府。',
    steps: [['1731–1732 年', '道卡斯族大甲西社起事，大肚、沙轆等社也捲入。']],
    text: '這場事件反映西部部落在清治時期面臨的壓力。圖上的入蘭與入埔里路線，則是十九世紀的遷徙紀錄。',
    link: ['intoYilan', '看 1804 年的遷徙紀錄'], sources: ['dajia']
  },
  jibei: {
    date: '1791 年文書', chip: '蕭壠往吉貝耍', title: '西拉雅族往臺南丘陵遷居',
    place: 'dongshan', routes: ['sirayaHills'], relation: '遷徙紀錄',
    summary: '18 世紀後期，佳里蕭壠社 → 東山吉貝耍。',
    steps: [['18 世紀後期', '原鄉的開墾壓力使部分蕭壠社族人向內陸尋找土地。'],
      ['1791 年文書', '記下蕭壠社在吉貝耍附近開墾。']],
    text: '清廷在這一帶施行番屯政策，安排部落守衛，影響了部落往丘陵遷居的過程。',
    sources: ['jibei', 'jibeiRecord']
  },
  intoYilan: {
    date: '1804 年', chip: '中部族群入蘭', title: '中部各社翻山到蘭陽',
    place: 'yilan', routes: ['taokasYilan', 'taokasDajiaYilan', 'pazehYilan', 'paporaYilan', 'babuzaYilan', 'babuzaAshuYilan', 'hoanyaYilan'], relation: '遷徙行動',
    summary: '1804 年，潭子阿里史社、通霄社等 → 蘭陽平原。',
    steps: [['遷徙前', '阿里史社和岸裡大社有社務紛爭，各社的遷居動機也有不同解讀。'],
      ['1804 年', '巴宰族潘賢文集結中部多個部落的部分族人。'],
      ['抵達後', '族人翻山抵達蘭陽平原的五圍，約在今天的宜蘭市一帶。']],
    text: '不同社的出發地各異，五圍是共同的落腳地。部分族人後來從五圍再遷羅東或蘇澳。',
    link: ['lanyangSplit', '接著看五圍族人渡溪遷居'], sources: ['pan', 'lanyangSouth', 'luodongBeitou', 'lotong']
  },
  guo: {
    date: '1815 年', chip: '郭百年事件', title: '郭百年事件與埔里移居',
    place: 'puli', routes: puliRoutes, relation: '遷徙之前',
    summary: '1815 年郭百年事件 → 1823 年起，中部各社分批遷入埔里。',
    steps: [['1815 年', '郭百年帶人進入水沙連侵墾，埔里一帶的部落遭到攻擊。'],
      ['1823 年', '埔里社為求自保，與有意移居的中部各社商議並簽訂入墾合約。'],
      ['1823 年起', '部分族人由苗栗、臺中、彰化及南投其他地方分批遷入埔里。']],
    text: '箭頭標的是後來遷入埔里的路線。菱形標出郭百年事件所在的埔里一帶。',
    sources: ['puli', 'ailan']
  },
  puliAgreement: {
    date: '1823 年起', chip: '各社遷入埔里', title: '中部各社分批遷入埔里',
    place: 'puli', routes: puliRoutes, relation: '協議後遷徙',
    summary: '1823 年起，苗栗、臺中、彰化及南投各地 → 埔里盆地。',
    steps: [['1815 年', '郭百年事件重創埔里一帶的部落。'],
      ['1823 年', '埔里社和中部各社談妥入墾安排。'],
      ['1823 年起', '道卡斯、巴宰、噶哈巫、拍瀑拉、巴布薩、洪雅等族群有部分族人陸續搬入。']],
    text: '點選下面的路線，可以比較不同部落的原鄉與新聚落，例如豐原、神岡一帶的巴宰族人移居埔里愛蘭。',
    sources: ['puli', 'puliVillages', 'kaxabu']
  },
  makatao: {
    date: '1829 年起', chip: '馬卡道東遷', title: '馬卡道族先往東，再沿縱谷往北',
    place: 'dawu', routes: ['makataoEast'], relation: '分段遷徙',
    summary: '1829 年枋寮 → 大武、卑南。1836 年起卑南 → 玉里長良。',
    steps: [['1829 年', '枋寮一帶有族人因土地受侵墾，翻山抵達臺東大武，再到卑南。'],
      ['1836 年起', '在卑南與當地族人的關係緊張，有些族人沿縱谷續往北，遷到玉里長良。']],
    text: '同一條遷徙路線上，族人可能在不同時間搬家，移動的方向也會改變。',
    sources: ['east', 'eastLand', 'changliang']
  },
  kavalanSouth: {
    date: '約 1840 年代起', chip: '宜蘭沿海南遷', title: '噶瑪蘭族從宜蘭搭船南遷',
    place: 'xincheng', routes: ['kavalanSouth'], relation: '土地受擠壓',
    summary: '約 1840 年代起，宜蘭五結加禮宛 → 花蓮新城。',
    steps: [['遷徙前', '漢人入墾，使蘭陽原鄉的土地與生活空間縮小。'],
      ['約 1840 年代起', '部分族人從五結加禮宛乘船南下，在花蓮新城一帶建立聚落。']],
    text: '這是圖上噶瑪蘭族南遷的第一段。約三十多年後，加禮宛戰役使部分族人再度搬家。',
    link: ['kavalanBattle', '接著看 1878 年加禮宛戰役'], sources: ['wujie', 'kavalan']
  },
  settleDazhuang: {
    date: '約 1845 年前後', chip: '定居富里大庄', title: '西南部族人在富里大庄落腳',
    place: 'dazhuang', routes: ['sirayaEast', 'taivoanEast'], relation: '不同部落陸續定居',
    summary: '19 世紀中葉，臺南、高雄一帶 → 花蓮富里大庄。',
    steps: [['19 世紀', '有些族人因土地與生計的壓力越過山脈，也有人受到已移居東部的族人邀請。'],
      ['約 1845 年前後', '西拉雅、大武壠與馬卡道等族群的部分族人陸續在富里大庄一帶生活。']],
    text: '大庄約在今天的富里東里村，原是阿美族舊部落。圖上標出西拉雅族與大武壠族往這一帶的代表路線。',
    sources: ['dazhuang', 'east', 'eastVillages', 'sirayaEast']
  },
  kavalanBattle: {
    date: '1878 年', chip: '加禮宛戰役', title: '加禮宛戰役／達固湖灣戰役',
    place: 'xincheng', routes: ['kavalanCoast', 'kavalanChangbin'], relation: '戰役後遷徙',
    summary: '1878 年戰役後，嘉里 → 豐濱新社或臺東長濱等聚落。',
    steps: [['約 1840 年代起', '部分噶瑪蘭族人先從宜蘭遷到花蓮新城的加禮宛。'],
      ['1878 年', '噶瑪蘭族與撒奇萊雅族聯合反抗清軍。'],
      ['戰役後', '部分噶瑪蘭族人離開嘉里一帶，分散到豐濱新社、臺東長濱等地。']],
    text: '地圖的紫線標示噶瑪蘭族戰役後的遷徙。撒奇萊雅族人也離開原居地，分散到壽豐、瑞穗等地方。',
    sources: ['kavalanBattle', 'kavalan', 'east']
  },
  dazhuang: {
    date: '1888 年', chip: '大庄事件', title: '大庄事件',
    place: 'dazhuang', routes: [], relation: '遷居之後的事件',
    summary: '族人已在富里大庄落腳。1888 年因清廷清丈土地和收費而起衝突。',
    steps: [['約 1845 年前後', '西南部的部分族人已陸續遷入富里大庄一帶。'],
      ['1888 年', '土地丈量、收費與官吏的作為引起當地居民反抗。']],
    text: '事件涉及大武壠族、馬卡道族、阿美族、卑南族與客家居民等。菱形標在事件相關的富里大庄。',
    link: ['settleDazhuang', '回看族人遷入大庄的路線'], sources: ['dazhuangEvent', 'dazhuang']
  },
  zhuchien: {
    date: '1733、1749 年', chip: '竹塹社兩次北移', title: '先因築城搬家，再因洪水北移',
    place: 'hsinchuOld', routes: ['taokasCity', 'taokasZhubei'], relation: '政策與洪水',
    summary: '1733 年搬到竹塹城外，1749 年遇頭前溪洪水再遷竹北。',
    steps: [['1733 年', '清廷築竹塹城，命令竹塹社族人移居北門城外。'],
      ['1749 年', '頭前溪溪水氾濫，族人再往北來到今竹北新社一帶。']],
    text: '同一個社群兩次搬家，兩次的原因不同。第一段起點是竹塹城一帶，第二段從北門城外舊社出發。',
    sources: ['zhuchien']
  },
  lanyangSplit: {
    date: '1806 年械鬥後', chip: '渡過蘭陽溪', title: '五圍族人分往羅東與蘇澳',
    place: 'yilan', routes: ['pazehLuodong', 'taokasMasai'], relation: '衝突後分支遷徙',
    summary: '五圍的部分族人渡過蘭陽溪，落腳羅東或蘇澳馬賽。',
    steps: [['1804 年', '從中部來到蘭陽的各社先在五圍落腳。'],
      ['1806 年起', '漳、泉移民之間的械鬥延燒到宜蘭，也牽動當地部落。'],
      ['械鬥過後', '阿里史等五社部分族人到羅東。大甲、通霄兩社部分族人到蘇澳馬賽。']],
    text: '在圖上找兩條從五圍開始的路線，再比較兩支的落腳地點。',
    sources: ['lanyangSouth', 'luodongBeitou']
  },
  wanjinBranches: {
    date: '約 1851 年', chip: '萬金族人分隊北移', title: '從卑南分往海岸與縱谷',
    place: 'beinan', routes: ['makataoWanjinCoast', 'makataoWanjinFuli'], relation: '分段遷徙',
    summary: '萬金、赤山到卑南。族人停居數年後分往加走灣、富里大庄。',
    steps: [['約 1851 年', '來自屏東萬金、赤山一帶的部分族人翻山到卑南。'],
      ['約八年後', '有一隊往東部海岸，另一隊沿縱谷北移。']],
    text: '這兩支由同一處分開，分別前往不同地區。年代來自對早期調查的整理。',
    sources: ['eastLand']
  },
  makataoFlood: {
    date: '1891–1892 年', chip: '四重溪洪水', title: '恆春半島的馬卡道族人移居池上',
    place: 'checheng', routes: ['makataoChishang'], relation: '水災後遷徙',
    summary: '四重溪洪水｜恆春半島 → 臺東池上。',
    steps: [['水災前', '部分族人已在恆春半島生活。'],
      ['1891–1892 年', '四重溪洪水淹沒田地，族人再到臺東池上一帶落腳。']],
    text: '池上在花東縱谷。這次遷移使搬來的族人與早先移居花東的人會合。',
    sources: ['eastNmp']
  },
  xiaolinMorakot: {
    date: '2009 年', chip: '小林災後重建', title: '小林居民重建家園',
    place: 'xiaolin', routes: ['taivoanShanlin', 'taivoanRebuild'], relation: '風災後遷徙',
    summary: '莫拉克風災後，住戶分批搬到杉林及甲仙的新聚落。',
    steps: [['2009 年 8 月', '莫拉克風災重創小林聚落。'],
      ['2010 年 3 月', '部分住戶搬進杉林月眉的小林專區。'],
      ['2011 年', '五里埔小林社區、日光小林社區陸續安置住戶。']],
    text: '地圖選錄杉林月眉與五里埔小林社區兩處。住戶在新聚落持續傳承小林的文化與生活記憶。',
    sources: ['xiaolin', 'xiaolinRecovery']
  },
  trukuCrossing: {
    scope: 'mountain', year: 1750, date: '約 18 世紀起', chip: '越嶺到立霧溪', title: '太魯閣族先民跨越中央山脈',
    place: 'browan', routes: ['trukuLiwu'], relation: '山區拓居',
    summary: '南投仁愛靜觀一帶 → 越過奇萊山區 → 花蓮立霧溪布洛灣。',
    steps: [['原居區', '祖居地位於南投仁愛的濁水溪上游一帶。'],
      ['約 18 世紀起', '部分族人為尋找耕地與獵區，翻越中央山脈，在立霧溪河谷陸續落腳。']],
    text: '布洛灣是其中一處聚落。地圖用代表地點連出大致方向。',
    sources: ['truku', 'seediq', 'browan']
  },
  trukuWar: {
    scope: 'mountain', date: '1914 年', chip: '太魯閣事件', title: '太魯閣事件與山區移住政策',
    place: 'browan', routes: ['trukuFushi', 'trukuXiulin'], relation: '戰後集團移住', zoom: 11,
    summary: '1914 年事件後，布洛灣舊社族人陸續遷往富世村、秀林村的山麓聚落。',
    steps: [['1914 年', '日本殖民政府進攻立霧溪一帶，太魯閣族人抵抗。'],
      ['事件後數年間', '日本殖民政府開始分批遷移山區部落，布洛灣族人有不同的落腳地。'],
      ['1930 年後', '霧社事件後，殖民政府加速執行集團移住。']],
    text: '兩支箭頭從布洛灣舊社出發，分別指向今富世村、秀林村的山麓聚落。各批移住的時間不同。',
    link: ['trukuCrossing', '看更早的越嶺遷居'], sources: ['browan', 'trukuRelocation', 'trukuEvent']
  },
  wushe: {
    scope: 'mountain', date: '1930–1931 年', chip: '霧社事件與川中島', title: '霧社事件後，倖存者被迫移住清流',
    place: 'wushe', routes: ['seediqQingliu'], relation: '事件後強制移住',
    summary: '1930 年霧社事件 → 1931 年六社倖存者遷到川中島。',
    steps: [['1930 年', '賽德克族德克達雅群的六個部落參與霧社事件。'],
      ['1931 年', '日本殖民政府把六社的倖存者集中移往川中島。'],
      ['今日', '川中島成為清流部落，族人延續社群生活與文化。']],
    text: '箭頭由霧社一帶指向清流，呈現移住的起訖區域。',
    sources: ['wusheDoc', 'qingliu']
  },
  sunmoonDam: {
    scope: 'mountain', date: '1934 年', chip: '日月潭水力發電', title: '日月潭水位上升，邵族人遷居卜吉社',
    place: 'itathao', routes: ['thaoIta'], relation: '工程造成的遷居',
    summary: '日月潭水力發電工程｜石印等舊社 → 卜吉社（伊達邵）。',
    steps: [['工程以前', '邵族部落散布在日月潭周邊，石印社是其中一處。'],
      ['1934 年', '水力發電工程建成，潭面上升。部分族人在卜吉社重建家園。']],
    text: '石印舊社的地點在圖上以日月潭南岸一帶表示。',
    sources: ['shiyin', 'itathao']
  },
  qijiaMove: {
    scope: 'mountain', date: '1961 年', chip: '七佳住屋改善', title: '排灣族七佳部落首次遷村',
    place: 'middleQijia', routes: ['paiwanQijia'], relation: '住屋政策',
    summary: '政府推動住屋改善｜老七佳 → 舊七佳。',
    steps: [['1961 年', '住屋改善計畫推動七佳部落從山區遷出。']],
    text: '沿著七佳部落的下一次遷居，可以比較兩次搬家的原因。',
    link: ['qijiaStorm', '看 1972 年再遷村'], sources: ['qijia']
  },
  qijiaStorm: {
    scope: 'mountain', date: '1972 年', chip: '莉泰颱風遷七佳', title: '莉泰颱風後，七佳族人再度遷村',
    place: 'middleQijia', routes: ['paiwanQijiaStorm'], relation: '風災後遷徙',
    summary: '莉泰颱風｜舊七佳 → 加禮寮。',
    steps: [['1972 年', '舊七佳及其他聚落受到颱風侵襲。'],
      ['災後', '部分受災族人到加禮寮定居，形成今日七佳社區。']],
    text: '今日七佳聚落也包含來自歸崇、力里的部分居民。',
    sources: ['qijia']
  },
  haochaMove: {
    scope: 'mountain', date: '1977–1979 年', chip: '舊好茶遷下山', title: '魯凱族好茶部落遷到河階地',
    place: 'oldHaocha', routes: ['rukaiNewHaocha'], relation: '遷村計畫',
    summary: '遷村計畫｜霧臺舊好茶 → 隘寮南溪北岸新好茶。',
    steps: [['1977 年', '省政府核定好茶遷村案。'],
      ['1977–1979 年', '族人從原來山麓搬到隘寮南溪北岸，形成新好茶。']],
    text: '多年後，莫拉克颱風又改變部落的居住地。',
    link: ['rinariMorakot', '看莫拉克風災後的移居'], sources: ['haocha', 'haochaMap']
  },
  daliMove: {
    scope: 'mountain', date: '1980 年', chip: '大禮部落下山', title: '太魯閣族大禮部落遷居山下',
    place: 'dali', routes: ['trukuDali'], relation: '生活與就學',
    summary: '1980 年，山上大禮 → 山下太魯閣口。',
    steps: [['1980 年', '為方便生活與就學，部落遷居太魯閣口。'],
      ['遷居後', '住在山下的族人仍有人回到山上務農。']],
    text: '從立霧溪山上到河口附近，移動距離短，也能改變就學與生活。',
    sources: ['dali']
  },
  rinariMorakot: {
    scope: 'mountain', date: '2009–2010 年', chip: '風災後遷禮納里', title: '好茶、大社、瑪家在禮納里重建',
    place: 'rinari', routes: ['rukaiRinari', 'paiwanDashe', 'paiwanMajia'], relation: '風災後遷徙',
    summary: '2009 年莫拉克風災 → 2010 年入住禮納里。',
    steps: [['2009 年', '莫拉克風災重創屏東山區，新好茶遭洪水與土石流掩埋。'],
      ['2010 年 12 月', '三個部落的部分住戶遷入原瑪家農場興建的永久屋。']],
    text: '禮納里是三個部落的新家。地圖分別保留好茶、大社、瑪家的起點。',
    sources: ['haocha', 'rinari', 'rinariHistory']
  }
};

const scopes = {
  plains: {
    name: '平埔族群', firstEvent: 'guo', featured: ['taokasZhubei', 'pazehPuli'],
    labels: [['yilan','蘭陽平原'], ['puli','埔里盆地'], ['hsinchuOld','新竹'], ['xincheng','花蓮嘉里'],
      ['dazhuang','富里大庄'], ['changhua','彰化平原'], ['jiali','臺南'], ['fangliao','屏東'], ['changbin','長濱']],
    coverage: '地圖收錄可辨識起點與落腳地的案例。北臺灣的秀朗、雷里等社也有歷史記載，部分遷居說法仍待考證。',
    sources: ['distribution', 'central', 'northHistory']
  },
  mountain: {
    name: '山地原住民族', firstEvent: 'wushe', featured: ['atayalDahan', 'seediqQingliu'],
    labels: [['dahan','大漢溪'], ['daai','五峰'], ['datongYilan','宜蘭大同'], ['browan','立霧溪'],
      ['wushe','霧社'], ['dafen','花蓮大分'], ['tefuye','阿里山'], ['rinari','禮納里'], ['newQijia','七佳']],
    coverage: '收錄原居山區部落的遷徙，也包含日月潭周邊邵族的遷居。虛線表示部落口述的遷徙，年代依各史料的記法標示。',
    sources: ['atayalDahan', 'tsouTerritory', 'itathao']
  }
};
const belongsTo = (record, scope) => (record.scope ?? 'plains') === scope;
const seaLabels = [
  place('臺灣海峽', 119.84, 24.05, '臺灣海峽', 'center'),
  place('太平洋', 121.82, 22.84, '太平洋', 'center')
];
// Small bends spread nearby schematic tracks while keeping their endpoints fixed.
const routeBends = {
  taokasYilan: -24, taokasPuli: -10, pazehPuli: 21, kaxabuPuli: -12,
  taokasDajiaYilan: 16, babuzaYilan: 13, babuzaAshuYilan: -14, hoanyaYilan: 33,
  paporaPuli: -17, babuzaPuli: 7, hoanyaPuli: 13, sirayaEast: 26, taivoanEast: -18,
  kavalanCoast: 12, kavalanChangbin: -16, trukuFushi: -5, trukuXiulin: 4
};

return { places, sources, groups, directions, routes, routeIds, routeReasons, events, scopes, belongsTo, seaLabels, routeBends };
})();
