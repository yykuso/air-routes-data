# air-routes-data

世界の空港と、定期旅客便のある路線の GeoJSON です。無料で公開されているデータから作り、月に 1 回更新します。

## データ

| ファイル | 内容 |
|---|---|
| `public/airports.geojson` | 路線のある空港（点） |
| `public/routes.geojson` | 2 空港を結ぶ路線（端の 2 点だけの線。往復で 1 本） |
| `public/meta.json` | 更新日・件数・出典 |

### 空港の項目

- `id`：空港の ID（[OurAirports](https://ourairports.com/data/) の `ident`）
- `iata`・`icao`：コード。ない空港は `null`
- `name`・`nameJa`：英語名・日本語名。日本語名がなければ `null`
- `country`：国コード（ISO 3166-1 の 2 文字）
- `routeCount`：行き先の数

### 路線の項目

- `from`・`to`：両端の空港の `id`
- `airlines`：航空会社の `name`・`nameJa`・`seasonal`（季節運航だけなら `true`）
- `source`：`wikipedia` / `official`（航空会社の公式サイトで確認）/ `vrs`（**未確認**。廃止した路線や貨物便が混ざることがある）

記事に全便運休・閉鎖中とある空港（ウクライナなど）は、相手側の空港の表に残っていても載せません。

貨物便・チャーター便、時刻・便数・運賃は含みません。Wikipedia などの記述をもとにしているため、誤りや古い情報があります。旅行の前に航空会社の案内を確かめてください。

## ライセンス

- データ（`public/`・`reports/`・`data/`）：[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.ja)
- コード：MIT

データを使うときは、次のように出典を書いてください。

> 航空路線データ：[air-routes-data](https://github.com/yykuso/air-routes-data)（[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.ja)）、Wikipedia の執筆者による記事をもとに作成

### 出典

- [Wikipedia](https://en.wikipedia.org/)（英語版・日本語版の空港の記事、CC BY-SA 4.0）：路線・航空会社
- [Virtual Radar Server standing-data](https://github.com/vradarserver/standing-data)（CC0）：Wikipedia に表のない空港どうしの路線
- [OurAirports](https://ourairports.com/data/)（パブリックドメイン）：空港の位置・コード
- [Wikidata](https://www.wikidata.org/)（CC0）：記事と空港の対応

## 作り方

Node.js 24 以上と git が要ります。依存パッケージはありません。

```
node scripts/fetch.mjs    # 元データを cache/ に取る（途中から再開できる。取り直すときは cache/ を消す）
node scripts/build.mjs    # public/ と reports/ を作る
npm test
```

- Wikipedia の API は 1 本ずつ呼びます。環境変数 `WIKIMEDIA_CONTACT` に連絡先（URL など）を入れると User-Agent に載り、[上限](https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits)が上がるので速く終わります。なければ毎分 10 回までに抑えます
- 空港数か区間数が前回から 10% 以上変わると、`public/` を書き換えずに失敗します。確かめて問題なければ `--force` を付けます

### 直し方

誤りは `data/overrides.json` に書きます。取り直しても残ります。`from`・`to` は空港の `id`、`url` は根拠、`checked` は確認日です。

```json
{
  "add": [{ "from": "RJTF", "to": "RJTO", "airlines": [{ "name": "New Central Airservice", "nameJa": "新中央航空" }], "url": "https://…", "checked": "2026-12-24" }],
  "remove": [{ "from": "RJTT", "to": "RJTO", "url": "https://…", "checked": "2026-12-24" }]
}
```

`remove` に `airline`（英語名）を付けると、その会社だけを除きます。`reason` には理由を書けます。

国内線で食い違う区間は `reports/domestic.md`、空港に結び付かなかった行き先などは `reports/latest.md` に出ます。
