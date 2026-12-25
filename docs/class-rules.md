# 全班一起玩：資料庫規則怎麼發布

2026-12-24 資安修正。以前 `nmth_live`（Firestore）和 `cl_live`（Realtime Database）不用登入就能讀寫任何一個座號。
現在學生的平板先匿名登入，`cid` 就是登入編號，只看得到、改得了自己的座號（`assets/class-seat.js`）；老師用 Google 登入看全班。
geo.twranger.com 和 sound.twranger.com 共用同一個 Firebase 專案（orienteering-30fdc），兩邊的網頁都要先上線，才能發布新規則。

## 發布順序

1. 兩個網站的新網頁上線。新網頁在舊規則下照常可用，匿名登入沒開也照常可用。
2. Firebase 主控台 → Authentication → Sign-in method，開啟「匿名」。
3. Firestore → 規則：把 `match /nmth_live/{doc}` 整段換成 `nmth-host.html` 裡 `RULES` 的新版（含 `liveRoom`、`liveValid`、`liveFree` 三個函式），其他段落不動。先把原本的規則存一份。
4. Realtime Database → 規則：把 `cl_live` 整段換成下面這一段，其他段落不動。原本如果有管理者的條件，要一併保留。
5. 用兩台裝置試一次：一台坐 5 號，另一台按 5 號要被擋下；老師畫面看得到兩台。

有問題時把第 3、4 步的舊規則貼回去就會恢復，網頁不用動。

## 老師的 Email（`nmth_owners`，2026-12-24）

`nmth_rooms` 誰都讀得到（學生用代碼找任務），以前每一場都寫著發任務老師的 `ownerEmail`。現在改記在 `nmth_owners/{老師的 uid}`，只有本人和管理者讀得到。

1. 先在 Firestore 規則加上 `nmth-host.html` 的 `RULES` 裡 `match /nmth_owners/{uid}` 那一段，再讓新網頁上線。
2. 管理者登入 nmth-host.html 一次：舊任務的 `ownerEmail` 會先搬到 `nmth_owners`，存好了才從任務上拿掉。
3. 不要再把 Email 寫回 `nmth_rooms` 或 `cl_rooms`；要知道是誰的任務，用 `owner`（uid）查。

## Realtime Database 的 `cl_live`

```json
"cl_live": {
  "$sid": {
    ".read": "auth != null && (auth.uid === 'VcRJHLcZZQQL15WYIXxOcfMlh9b2' || root.child('cl_rooms').child($sid).child('owner').val() === auth.uid)",
    ".write": "!newData.exists() && auth != null && (auth.uid === 'VcRJHLcZZQQL15WYIXxOcfMlh9b2' || root.child('cl_rooms').child($sid).child('owner').val() === auth.uid)",
    "$seat": {
      ".read": "auth != null && (!data.exists() || data.child('cid').val() === auth.uid)",
      ".write": "(auth != null && (auth.uid === 'VcRJHLcZZQQL15WYIXxOcfMlh9b2' || root.child('cl_rooms').child($sid).child('owner').val() === auth.uid)) || (auth != null && newData.exists() && root.child('cl_rooms').child($sid).exists() && ((data.child('cid').val() === auth.uid && (newData.child('cid').val() === auth.uid || newData.child('cid').val() === '~' + auth.uid || newData.child('cid').val() === '')) || (newData.child('cid').val() === auth.uid && root.child('cl_rooms').child($sid).child('ph').val() !== 'closed' && (!data.exists() || data.child('cid').val() === '' || data.child('cid').val().beginsWith('~') || data.child('at').val() < now - 1200000))))",
      ".validate": "$seat.matches(/^([1-9]|[1-3][0-9]|40)$/) && newData.hasChildren(['seat', 'cid', 'd']) && newData.child('cid').isString() && newData.child('cid').val().length < 40 && newData.child('d').isString() && newData.child('d').val().length < 2000"
    }
  }
}
```

## 要注意

- 有期中測驗（`mid`）的任務單，離線 20 分鐘也不會自動放座號，要老師按「放回座號」。
- 同一個網路（學校）每小時能新增的匿名登入有上限；平板登入一次就會記住，不會每節課重新登入。整批新平板第一次用之前，可以到 Authentication → Settings 暫時調高。
