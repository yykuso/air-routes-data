# 国内線で食い違う区間（2026-12-24）

確かめたら `data/overrides.json` に書く（書いた区間はここから消える）。

## Wikipedia のどれかの表にある（いまは路線として出る）

| ID | 区間 | 英 A→B | 英 B→A | 日 A→B | 日 B→A | VRS |
|---|---|---|---|---|---|---|
| RJAA-RJCH | 成田国際空港（NRT） – 函館空港（HKD） | スプリング・ジャパン | × | スプリング・ジャパン | スプリング・ジャパン | Spring Airlines Japan |
| RJAA-RJCK | 成田国際空港（NRT） – 釧路空港（KUH） | Peach Aviation | Peach Aviation | × | × | Peach |
| RJAA-RJFM | 成田国際空港（NRT） – 宮崎空港（KMI） | ジェットスター・ジャパン・Peach Aviation | ジェットスター・ジャパン・Peach Aviation | ジェットスター・ジャパン | × | Peach・JetStar Japan |
| RJAF-RJCO | 松本空港（MMJ） – 札幌飛行場（OKD） | × | × | 表なし | フジドリームエアラインズ | Fuji Dream Airlines |
| RJAH-ROAH | 百里飛行場（IBR） – 那覇空港（OKA） | スカイマーク | × | スカイマーク | スカイマーク | Skymark Airlines |
| RJBB-RJCM | 関西国際空港（KIX） – 女満別空港（MMB） | Peach Aviation | × | Peach Aviation | Peach Aviation | All Nippon Airways・Peach |
| RJBB-RJSN | 関西国際空港（KIX） – 新潟空港（KIJ） | × | Peach Aviation | × | × | Peach |
| RJBB-ROMY | 関西国際空港（KIX） – 宮古空港（MMY） | 全日本空輸・日本トランスオーシャン航空 | × | 日本トランスオーシャン航空 | 日本トランスオーシャン航空 | All Nippon Airways・Japan Transocean Air |
| RJBE-RJSA | 神戸空港（UKB） – 青森空港（AOJ） | × | × | フジドリームエアラインズ | フジドリームエアラインズ | Fuji Dream Airlines |
| RJBE-RJSI | 神戸空港（UKB） – 花巻空港（HNA） | × | フジドリームエアラインズ | フジドリームエアラインズ | × | Fuji Dream Airlines |
| RJBE-RJSN | 神戸空港（UKB） – 新潟空港（KIJ） | トキエア | トキエア | × | トキエア | Fuji Dream Airlines・Toki Air |
| RJCB-RJGG | 帯広空港（OBO） – 中部国際空港（NGO） | × | 日本航空 | 日本航空 | 日本航空 | Japan Airlines |
| RJCB-RJOO | 帯広空港（OBO） – 大阪国際空港（ITM） | × | × | 日本航空 | 日本航空 | - |
| RJCC-RJNS | 新千歳空港（CTS） – 静岡空港（FSZ） | フジドリームエアラインズ | × | × | フジドリームエアラインズ | All Nippon Airways・Edelweiss Air・Fuji Dream Airlines |
| RJCC-RJOC | 新千歳空港（CTS） – 出雲空港（IZO） | × | × | 日本航空 | 日本航空 | Japan Airlines |
| RJCC-RJOS | 新千歳空港（CTS） – 徳島飛行場（TKS） | × | 日本航空 | 日本航空 | 日本航空 | Japan Airlines |
| RJCK-RJGG | 釧路空港（KUH） – 中部国際空港（NGO） | × | 日本航空 | 日本航空 | 日本航空 | Japan Airlines |
| RJCK-RJOO | 釧路空港（KUH） – 大阪国際空港（ITM） | × | × | 全日本空輸 | 全日本空輸 | All Nippon Airways |
| RJCM-RJGG | 女満別空港（MMB） – 中部国際空港（NGO） | × | ANAウイングス | 全日本空輸 | 全日本空輸 | All Nippon Airways |
| RJCM-RJOO | 女満別空港（MMB） – 大阪国際空港（ITM） | × | × | 日本航空 | 日本航空 | Japan Airlines |
| RJCO-RJEO | 札幌飛行場（OKD） – 奥尻空港（OIR） | 北海道エアシステム | 北海道エアシステム | × | × | Japan Airlines |
| RJCO-RJNS | 札幌飛行場（OKD） – 静岡空港（FSZ） | × | × | フジドリームエアラインズ | フジドリームエアラインズ | Fuji Dream Airlines |
| RJEC-RJGG | 旭川空港（AKJ） – 中部国際空港（NGO） | × | ANAウイングス | 全日本空輸 | 全日本空輸 | All Nippon Airways |
| RJEC-RJOO | 旭川空港（AKJ） – 大阪国際空港（ITM） | × | 日本航空 | 日本航空 | 日本航空 | Japan Airlines |
| RJFF-RJKA | 福岡空港（FUK） – 奄美空港（ASJ） | × | ジェイエア | 日本航空 | 日本航空 | Japan Airlines |
| RJFF-RJNS | 福岡空港（FUK） – 静岡空港（FSZ） | フジドリームエアラインズ | × | フジドリームエアラインズ | フジドリームエアラインズ | Fuji Dream Airlines |
| RJFF-ROMY | 福岡空港（FUK） – 宮古空港（MMY） | × | 全日本空輸 | × | × | All Nippon Airways |
| RJFK-RJNS | 鹿児島空港（KOJ） – 静岡空港（FSZ） | フジドリームエアラインズ | × | フジドリームエアラインズ | フジドリームエアラインズ | Fuji Dream Airlines |
| RJFT-RJNS | 熊本空港（KMJ） – 静岡空港（FSZ） | × | × | フジドリームエアラインズ | フジドリームエアラインズ | Fuji Dream Airlines |
| RJKA-ROAH | 奄美空港（ASJ） – 那覇空港（OKA） | 日本エアコミューター | × | 日本航空 | 日本航空 | Japan Airlines |
| RJKA-RORY | 奄美空港（ASJ） – 与論空港（RNJ） | 日本エアコミューター | × | 日本航空 | 表なし | - |
| RJKB-ROAH | 沖永良部空港（OKE） – 那覇空港（OKA） | 日本エアコミューター | × | 表なし | 日本航空 | Japan Airlines |
| RJKN-RJOO | 徳之島空港（TKN） – 大阪国際空港（ITM） | × | × | 表なし | 日本航空 | - |
| RJNS-RJOC | 静岡空港（FSZ） – 出雲空港（IZO） | × | フジドリームエアラインズ | フジドリームエアラインズ | フジドリームエアラインズ | Fuji Dream Airlines |
| RJOO-RJOW | 大阪国際空港（ITM） – 石見空港（IWJ） | × | 全日本空輸 | 全日本空輸 | 全日本空輸 | All Nippon Airways |
| RJOO-ROIG | 大阪国際空港（ITM） – 石垣空港（ISG） | × | × | 全日本空輸 | 全日本空輸 | All Nippon Airways |
| RJOO-ROMY | 大阪国際空港（ITM） – 宮古空港（MMY） | × | × | 全日本空輸 | 全日本空輸 | All Nippon Airways |
| RJOT-ROAH | 高松空港（TAK） – 那覇空港（OKA） | 全日本空輸 | × | 全日本空輸 | 全日本空輸 | All Nippon Airways |
| RJOW-RJTT | 石見空港（IWJ） – 東京国際空港（HND） | 全日本空輸 | × | 全日本空輸 | 全日本空輸 | All Nippon Airways |
| RJTT-ROKJ | 東京国際空港（HND） – 久米島空港（UEO） | × | 日本航空 | 日本航空 | 表なし | Japan Airlines・Japan Transocean Air |
| RJTT-ROMY | 東京国際空港（HND） – 宮古空港（MMY） | × | 全日本空輸・日本航空 | 日本航空・全日本空輸 | 日本航空・全日本空輸 | All Nippon Airways・Japan Airlines・Japan Transocean Air |
| ROAH-RORS | 那覇空港（OKA） – 下地島空港（SHI） | × | スカイマーク | スカイマーク | スカイマーク | Skymark Airlines |

## VRS だけにある（いまは出ない）

| ID | 区間 | 英 A→B | 英 B→A | 日 A→B | 日 B→A | VRS |
|---|---|---|---|---|---|---|
| RJAA-RJBE | 成田国際空港（NRT） – 神戸空港（UKB） | × | × | × | × | Skymark Airlines |
| RJAA-RJFR | 成田国際空港（NRT） – 北九州空港（KKJ） | × | × | × | × | Nippon Cargo Airlines・Spring Airlines Japan |
| RJAA-RJFS | 成田国際空港（NRT） – 佐賀空港（HSG） | × | × | × | 表なし | Spring Airlines Japan |
| RJAA-RJNK | 成田国際空港（NRT） – 小松飛行場（KMQ） | × | × | × | × | All Nippon Airways・Cargolux |
| RJAA-RJOH | 成田国際空港（NRT） – 美保飛行場（YGJ） | × | × | × | × | Skymark Airlines |
| RJAA-RJSN | 成田国際空港（NRT） – 新潟空港（KIJ） | × | × | × | × | All Nippon Airways |
| RJAA-RJSS | 成田国際空港（NRT） – 仙台空港（SDJ） | × | × | × | × | All Nippon Airways |
| RJAA-RJTT | 成田国際空港（NRT） – 東京国際空港（HND） | × | × | × | × | All Nippon Airways・Japan Airlines |
| RJAF-RJCN | 松本空港（MMJ） – 中標津空港（SHB） | × | × | 表なし | × | Fuji Dream Airlines |
| RJAF-RJCW | 松本空港（MMJ） – 稚内空港（WKJ） | × | × | 表なし | × | Fuji Dream Airlines |
| RJAH-RJGG | 百里飛行場（IBR） – 中部国際空港（NGO） | × | × | × | × | Skymark Airlines |
| RJAH-RJOH | 百里飛行場（IBR） – 美保飛行場（YGJ） | × | × | × | × | Skymark Airlines |
| RJBB-RJCH | 関西国際空港（KIX） – 函館空港（HKD） | × | × | × | × | All Nippon Airways |
| RJBB-RJCN | 関西国際空港（KIX） – 中標津空港（SHB） | × | × | × | × | Fuji Dream Airlines |
| RJBB-RJCW | 関西国際空港（KIX） – 稚内空港（WKJ） | × | × | × | × | All Nippon Airways |
| RJBB-RJEC | 関西国際空港（KIX） – 旭川空港（AKJ） | × | × | × | × | All Nippon Airways・Skymark Airlines |
| RJBB-RJFR | 関西国際空港（KIX） – 北九州空港（KKJ） | × | × | × | × | All Nippon Airways・Spring Airlines Japan・United Parcel Service |
| RJBB-RJOM | 関西国際空港（KIX） – 松山空港（MYJ） | × | × | × | × | Peach |
| RJBB-RJOO | 関西国際空港（KIX） – 大阪国際空港（ITM） | × | × | × | × | Japan Airlines |
| RJBE-RJFF | 神戸空港（UKB） – 福岡空港（FUK） | × | × | × | × | Skymark Airlines |
| RJBE-RJFT | 神戸空港（UKB） – 熊本空港（KMJ） | × | × | × | × | Skymark Airlines |
| RJBE-RJOK | 神戸空港（UKB） – 高知空港（KCZ） | × | × | × | 表なし | Fuji Dream Airlines |
| RJBE-ROIG | 神戸空港（UKB） – 石垣空港（ISG） | × | × | × | × | Japan Transocean Air |
| RJCC-RJEC | 新千歳空港（CTS） – 旭川空港（AKJ） | × | × | × | × | Skymark Airlines |
| RJCC-RJFR | 新千歳空港（CTS） – 北九州空港（KKJ） | × | × | × | × | Spring Airlines Japan |
| RJCN-RJOC | 中標津空港（SHB） – 出雲空港（IZO） | × | × | × | × | Fuji Dream Airlines |
| RJCN-RODN | 中標津空港（SHB） – 嘉手納飛行場（DNA） | × | 表なし | × | 表なし | Continental Airlines |
| RJDT-RJNA | 対馬空港（TSJ） – 名古屋飛行場（NKM） | × | × | × | × | Fuji Dream Airlines |
| RJEC-ROAH | 旭川空港（AKJ） – 那覇空港（OKA） | × | × | × | × | Japan Transocean Air |
| RJFE-RJNA | 福江空港（FUJ） – 名古屋飛行場（NKM） | × | × | 表なし | × | Fuji Dream Airlines |
| RJFR-RJNS | 北九州空港（KKJ） – 静岡空港（FSZ） | × | × | × | × | Fuji Dream Airlines |
| RJFS-RJOO | 佐賀空港（HSG） – 大阪国際空港（ITM） | × | × | 表なし | × | All Nippon Airways |
| RJFU-ROAH | 長崎空港（NGS） – 那覇空港（OKA） | × | × | × | × | All Nippon Airways |
| RJGG-RJOH | 中部国際空港（NGO） – 美保飛行場（YGJ） | × | × | × | × | All Nippon Airways |
| RJGG-RJOS | 中部国際空港（NGO） – 徳島飛行場（TKS） | × | × | × | × | All Nippon Airways |
| RJGG-RJSA | 中部国際空港（NGO） – 青森空港（AOJ） | × | × | × | × | Japan Airlines |
| RJGG-RJSI | 中部国際空港（NGO） – 花巻空港（HNA） | × | × | × | × | Japan Airlines |
| RJNA-RJNT | 名古屋飛行場（NKM） – 富山空港（TOY） | × | × | × | × | Fuji Dream Airlines |
| RJNA-RJTO | 名古屋飛行場（NKM） – 大島空港（OIM） | × | × | × | 表なし | Fuji Dream Airlines |
| RJNK-RJSS | 小松飛行場（KMQ） – 仙台空港（SDJ） | × | × | × | × | All Nippon Airways |
| RJNS-ROAH | 静岡空港（FSZ） – 那覇空港（OKA） | × | × | × | × | All Nippon Airways |
| RJOC-RJSS | 出雲空港（IZO） – 仙台空港（SDJ） | × | × | × | × | Fuji Dream Airlines |
| RJOI-RJTY | 岩国飛行場（IWK） – 横田飛行場（OKO） | × | 表なし | 表なし | 表なし | Atlas Air |
| RJOI-RODN | 岩国飛行場（IWK） – 嘉手納飛行場（DNA） | × | 表なし | 表なし | 表なし | Atlas Air |
| RJSF-RJTT | 福島空港（FKS） – 東京国際空港（HND） | × | × | × | × | All Nippon Airways |
| RJSI-RJTT | 花巻空港（HNA） – 東京国際空港（HND） | × | × | × | × | Japan Airlines |
| RJSN-ROAH | 新潟空港（KIJ） – 那覇空港（OKA） | × | × | × | × | All Nippon Airways |
| RJSS-RJTT | 仙台空港（SDJ） – 東京国際空港（HND） | × | × | × | × | Japan Airlines |
| RJTO-RJTT | 大島空港（OIM） – 東京国際空港（HND） | × | × | 表なし | × | All Nippon Airways |
| RJTQ-RJTT | 三宅島空港（MYE） – 東京国際空港（HND） | × | × | 表なし | × | All Nippon Airways |
