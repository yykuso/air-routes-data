import test from "node:test";
import assert from "node:assert/strict";
import { cleanWikitext, findDestinationTables, isPassengerTable, splitParams } from "./wikitext.mjs";

test("コメント・出典・注釈を除く", () => {
  assert.equal(cleanWikitext('A<!-- x -->B<ref name="a"/>C<ref>{{cite|t=1}}</ref>D{{efn|注[[空港]]}}E'), "ABCDE");
});

test("リンクとテンプレートの中の | では切らない", () => {
  assert.deepEqual(splitParams("a|[[B|b]]|{{date|2026-1-1}} c").map((s) => s.trim()), ["a", "[[B|b]]", "{{date|2026-1-1}} c"]);
});

test("2 列と 3 列の表を切り出す", () => {
  const [a, b] = findDestinationTables(`==Airlines and destinations==
===Passenger===
{{Airport destination list
| [[X]] | [[Y Airport|Y]]
}}
===Cargo===
{{Airport-dest-list | 3rdcoltitle = Refs | 3rdcolunsortable=yes
| [[X]] | [[Z Airport|Z]] | <ref>r</ref>
}}`);
  assert.deepEqual(a.headings, ["Airlines and destinations", "Passenger"]);
  assert.equal(a.columns, 2);
  assert.deepEqual(a.params.map((s) => s.trim()), ["[[X]]", "[[Y Airport|Y]]"]);
  assert.deepEqual(b.headings, ["Airlines and destinations", "Cargo"]);
  assert.equal(b.columns, 3);
  assert.deepEqual(b.params.map((s) => s.trim()), ["[[X]]", "[[Z Airport|Z]]", ""]);
});

test("日本語版の別名の表も拾う", () => {
  assert.equal(findDestinationTables("{{空港就航地\n|[[A]]|[[B]]\n}}").length, 1);
});

test("閉じていない表は印を付け、次の表に影響しない", () => {
  const [t] = findDestinationTables("==A==\n{{Airport destination list\n| [[X]] | [[Y]]\n");
  assert.equal(t.unclosed, true);
});

test("旅客の表だけを選ぶ（上位の見出しも見る）", () => {
  assert.equal(isPassengerTable(["Airlines and destinations", "Passenger"]), true);
  assert.equal(isPassengerTable(["就航路線", "国内線"]), true);
  assert.equal(isPassengerTable([]), true);
  for (const h of [["X", "Cargo"], ["Former airlines and destinations"], ["Private charter"], ["就航路線", "貨物便"],
    ["かつて就航していた路線", "国内線"], ["運休中または廃止となった路線"], ["休廃止路線", "国内線"], ["就航予定"], ["国内線（広島空港時代）"]])
    assert.equal(isPassengerTable(h), false, h.join(">"));
});

test("番号付きの引数は、その番号の位置に入る", () => {
  const [t] = findDestinationTables("{{Airport-dest-list\n|3={{nowrap|[[X]]}}|4=[[A]], [[B]]\n|1=[[Y]]|2=[[C]]\n}}");
  assert.deepEqual(t.params.map((s) => s.trim()), ["[[Y]]", "[[C]]", "{{nowrap|[[X]]}}", "[[A]], [[B]]"]);
});

test("就航制限の表は使わない", () => {
  assert.equal(isPassengerTable(["Operations", "Perimeter restrictions"]), false);
});

test("「〜以前」「閉鎖時点」の表は現在の路線ではない", () => {
  assert.equal(isPassengerTable(["就航路線", "中部国際空港開港以前の定期就航路線"]), false);
  assert.equal(isPassengerTable(["Airlines and destinations at the time of airport closure"]), false);
});

test("閉じ忘れたリンクがあっても、次の行からは正しく区切る", () => {
  assert.deepEqual(splitParams(" [[A]] | [[Tashkent Airport\n| [[B]] | [[Rome]]"), [" [[A]] ", " [[Tashkent Airport\n", " [[B]] ", " [[Rome]]"]);
});

test("表の直前の太字・定義の行と、全便運休の一文も見出しとして読む", () => {
  const usable = (before) => isPassengerTable(findDestinationTables(`== 就航路線 ==\n${before}\n{{空港就航地\n| A | B }}`)[0].headings);
  assert.equal(usable("'''かつて乗り入れていた航空会社'''"), false);
  assert.equal(usable("; 運休・廃止した航空会社・路線"), false);
  assert.equal(usable("Since 2022, all passenger flights have been suspended indefinitely due to the war. Before that date, the following airlines flew."), false);
  assert.equal(usable("Regular and charter flights to Lviv before 24 February 2022."), false);
  assert.equal(usable("'''国内線'''"), true);
  assert.equal(usable("Destinations to the EU are suspended until further notice."), true);
  assert.equal(usable("8 社が運航している（運休中含む）。過去の経緯は歴史を参照。"), true);
});
