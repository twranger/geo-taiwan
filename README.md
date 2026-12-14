# geo-taiwan

海佃地圖（geo.twranger.com）：康軒五上社會的補充互動網頁。純靜態網站，沒有建置步驟。

## 本機執行

```
python3 -m http.server 8000
```

打開 http://localhost:8000/ 。

## 部署

推到 `main` 由 Vercel 自動部署（專案 `geo-taiwan`）。其他分支會產生預覽網址。

## 資料

地震、水庫、台電發電這些定時更新的資料放在公開倉庫 [twranger/geo-taiwan-data](https://github.com/twranger/geo-taiwan-data)，網頁直接從那裡讀。

開發規則見 `CLAUDE.md`、`WEB-STANDARDS.md`、`DESIGN.md`。
