#!/usr/bin/env python3
"""austronesian.html「一千多種語言，十個大家族」的資料：assets/austronesian/langs.json

  python3 -I tools/austronesian/build-langs.py <glottolog 的 languoid.csv> <縣市外框 json>      （要 pip install shapely）

來源：Glottolog 5.4（Hammarström、Forkel、Haspelmath、Bank，Max Planck Institute for Evolutionary Anthropology），CC BY 4.0。
下載 https://zenodo.org/records/24104033 的 glottolog_languoid.csv.zip（0.6 MB）。
只取南島語系（aust1307）底下 level＝language 的語言；「大支」是語系下的第一層分支。
縣市外框用 haidian-soundscape 的 data/age-mix/counties.json，合成臺灣與蘭嶼的外框（放大圖用）。
輸出 { v, n, tw: 外框 svg path（單位：經度−119.9、25.4−緯度，各乘 100）, groups: [{ id, zh, n, tw, langs: 名單（只有臺灣的）}], pts: [經度×10, 緯度×10, 大支編號, …], names: [...] }
"""
import collections, csv, json, os, sys

ZH = {  # 第一層分支 → 給學生看的名字
    'atay1246': '泰雅語支', 'bunu1267': '布農語', 'east2493': '東臺灣語支', 'nort2899': '西北臺灣語支', 'paiw1248': '排灣語',
    'puyu1239': '卑南語', 'ruka1240': '魯凱語', 'tsou1250': '鄒語支', 'west2572': '西部平原語支', 'mala1545': '馬來－玻里尼西亞語支',
}
NAME = {  # 臺灣的語言 → 中文
    'Atayal': '泰雅語', 'Seediq': '賽德克語（含太魯閣語）', 'Bunun': '布農語', 'Amis': '阿美語', 'Sakizaya': '撒奇萊雅語', 'Basay': '巴賽語',
    'Kavalan': '噶瑪蘭語', 'Ketangalan': '凱達格蘭語', 'Sirayaic': '西拉雅語', 'Yami': '達悟語', 'Pazeh-Kahabu': '巴宰語、噶哈巫語', 'Kulon': '龜崙語',
    'Saisiyat': '賽夏語', 'Paiwan': '排灣語', 'Puyuma': '卑南語', 'Rukai': '魯凱語', 'Kanakanavu': '卡那卡那富語', 'Saaroa': '拉阿魯哇語',
    'Tsou': '鄒語', 'Babuza': '巴布薩語', 'Papora-Hoanya': '巴布拉語、洪雅語', 'Thao': '邵語',
}


def outline(path):
    from shapely.geometry import shape, box
    from shapely.ops import unary_union
    polys = []

    def walk(x):
        if isinstance(x, dict):
            if x.get('type') in ('Polygon', 'MultiPolygon'):
                polys.append(shape(x).buffer(0)); return
            x = list(x.values())
        if isinstance(x, list):
            if len(x) > 3 and isinstance(x[0], list) and isinstance(x[0][0], (int, float)):
                polys.append(shape({'type': 'Polygon', 'coordinates': [x]}).buffer(0)); return
            for v in x:
                walk(v)
    walk(json.load(open(path)))
    g = unary_union(polys).buffer(.01).buffer(-.01).simplify(.008).intersection(box(119.95, 21.8, 122.2, 25.4))
    d = ''
    for q in getattr(g, 'geoms', [g]):
        if q.area > .0015:
            d += 'M' + 'L'.join('%d %d' % (round((x - 119.9) * 100), round((25.4 - y) * 100)) for x, y in q.exterior.coords[:-1]) + 'Z'
    return d


rows = {r['id']: r for r in csv.DictReader(open(sys.argv[1], encoding='utf-8'))}
kids = collections.defaultdict(list)
for r in rows.values():
    kids[r['parent_id']].append(r['id'])


def langs(i):
    return [i] if rows[i]['level'] == 'language' else [x for k in kids[i] for x in langs(k)]


groups, pts, names = [], [], []
order = sorted(kids['aust1307'], key=lambda i: (i == 'mala1545', -len(langs(i)), i))
assert set(order) == set(ZH), '第一層分支和對照表不同，請更新 ZH：%s' % (set(order) ^ set(ZH))
for g, i in enumerate(order):
    L = langs(i)
    tw = [x for x in L if 'TW' in rows[x]['country_ids'].split()]
    miss = [rows[x]['name'] for x in tw if rows[x]['name'] not in NAME]
    assert not miss, '這些臺灣語言還沒有中文名：%s' % miss
    groups.append({'id': i, 'zh': ZH[i], 'n': len(L), 'tw': len(tw), 'langs': [NAME[rows[x]['name']] for x in sorted(tw, key=lambda x: -float(rows[x]['latitude']))]})
    for x in L:
        lon, lat = float(rows[x]['longitude']), float(rows[x]['latitude'])
        pts += [round((lon + 360 if lon < 0 else lon) * 10), round(lat * 10), g]
        names.append(NAME[rows[x]['name']] if x in tw else rows[x]['name'])
out = {'v': '5.4', 'n': len(names), 'tw': outline(sys.argv[2]), 'groups': groups, 'pts': pts, 'names': names}
p = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'assets', 'austronesian', 'langs.json')
json.dump(out, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(names), [(g['zh'], g['n'], g['tw']) for g in groups], os.path.getsize(p))
off = [(names[k], pts[k * 3] / 10, pts[k * 3 + 1] / 10) for k in range(len(names)) if not (400 <= pts[k * 3] <= 2900 and -500 <= pts[k * 3 + 1] <= 300)]
print('地圖外', off)
