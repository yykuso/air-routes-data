import test from "node:test";
import assert from "node:assert/strict";
import { parseDate, parseDestinations } from "./destinations.mjs";

const today = "2026-12-24";
const parse = (cell, airline = "[[Air X]]") => parseDestinations(`==P==\n{{Airport destination list\n| ${airline} | ${cell}\n}}`, { today });
const names = (cell) => parse(cell).rows.map((r) => r.dest.name);

test("日付を読む", () => {
  for (const s of ["1 March 2027", "March 1, 2027", "{{date|2027-3-1}}", "2027年3月1日", "March 2027", "2027年3月"]) assert.equal(parseDate(s), "2027-03-01", s);
  assert.equal(parseDate("1 March"), null);
});

test("開始日の前は除く", () => {
  assert.deepEqual(names("[[A Airport|A]] (begins 1 March 2027), [[B Airport|B]] (begins 1 December 2026), [[C Airport|C]] (resumes March 2, 2027)"), ["B"]);
});

test("終了日の翌日から除く", () => {
  assert.deepEqual(names("[[A Airport|A]] (ends 24 December 2026), [[B Airport|B]] (ends 23 December 2026)"), ["A"]);
});

test("both は直前の 2 件、all は区切りの全件にかかる", () => {
  assert.deepEqual(names("[[A]], [[B]] and [[C]] (both begin 1 March 2027)"), ["A"]);
  assert.deepEqual(names("[[A]], [[B]], [[C]] (all begin 1 March 2027)<br>'''Seasonal:''' [[D]]"), ["D"]);
});

test("運休を除く", () => {
  assert.deepEqual(names("[[A]] (suspended), [[B]] (suspended until {{date|2027-3-1}}), [[C]]（運休中）, [[D]]"), ["D"]);
});

test("航空会社の欄に運休とあれば、行ごと除く", () => {
  assert.deepEqual(parse("[[A]]", "[[Air X]] (all flights suspended)").rows, []);
});

test("季節運航とチャーター", () => {
  const { rows } = parse("[[A]]<br/>'''Seasonal:''' [[B]], [[C]]<br/>'''Seasonal charter:''' [[D]]<br/>'''Charter:''' [[E]]");
  assert.deepEqual(rows.map((r) => [r.dest.name, r.seasonal]), [["A", false], ["B", true], ["C", true]]);
});

test("航空会社の名前", () => {
  assert.deepEqual(parse("[[A]]", "'''{{Flagicon|KOR}}[[大韓航空]] (KE)'''").rows[0].airline, { title: "大韓航空", name: "大韓航空" });
  assert.deepEqual(parse("[[A]]", "[[Delta Air Lines|Delta]]").rows[0].airline, { title: "Delta Air Lines", name: "Delta" });
  assert.deepEqual(parse("[[A]]", "Air Y").rows[0].airline, { title: null, name: "Air Y" });
});

test("日本語版：開始予定・季節・リンクの省略・地方の見出し", () => {
  const { rows } = parseDestinations(`==国内線==
{{Airport-dest-list
|'''[[日本航空]] (JAL)''' | [[新千歳空港|札幌/新千歳]]、[[大阪国際空港|大阪/伊丹]]（2026年10月25日より就航開始予定）、[[女満別空港|女満別]]（2027年2月1日より就航予定）
|[[全日本空輸]] (ANA)
|
;【北海道地方】
: 札幌/新千歳
;【東北地方】
: [[青森空港|青森]]（季節便）、[[花巻空港|花巻]]・未知
}}`, { today });
  assert.deepEqual(rows.map((r) => [r.airline.title, r.dest.title, r.seasonal]), [
    ["日本航空", "新千歳空港", false], ["日本航空", "大阪国際空港", false],
    ["全日本空輸", "新千歳空港", false], ["全日本空輸", "青森空港", true], ["全日本空輸", "花巻空港", false], ["全日本空輸", null, false]]);
  assert.equal(rows.at(-1).dest.name, "未知");
});

test("読めない日付は残して知らせる", () => {
  const { rows, warnings } = parse("[[A]] (begins 1 March)");
  assert.equal(rows.length, 1);
  assert.equal(warnings.length, 1);
});

test("地名のかっこは無視する", () => {
  assert.deepEqual(names("[[Portland International Airport|Portland (OR)]], [[A]] (via [[B]])"), ["Portland (OR)", "A"]);
});

test("太字でない「季節運航：」も区切りとして読む", () => {
  const { rows } = parse("[[A空港|A]]<br />季節運航：[[B空港|B]]、[[C空港|C]]");
  assert.deepEqual(rows.map((r) => [r.dest.name, r.seasonal]), [["A", false], ["B", true], ["C", true]]);
});

test("表が全便運休・閉鎖のものだけなら、運休中の空港として知らせる", () => {
  const page = (text) => parseDestinations(text, { today: "2026-12-24" }).suspended;
  const table = "{{Airport destination list\n| [[X]] | [[Rome Airport|Rome]] }}";
  assert.equal(page(`==Airlines and destinations==\nAll passenger flights were suspended indefinitely.\n${table}`), true);
  assert.equal(page(`==Airlines and destinations==\nThe following airlines operated flights prior to the suspension of airspace:\n${table}`), true);
  assert.equal(page(`==Airlines and destinations at the time of airport closure==\n${table}`), true);
  assert.equal(page(`==Airlines and destinations==\nIn 2014 all flights were suspended. Since then, X has resumed service.\n${table}`), false);
  assert.equal(page(`==Former airlines and destinations==\n${table}`), false);
  assert.equal(page(`==Airlines and destinations==\n${table}\n==Destinations before closure==\n${table}`), false);
});
