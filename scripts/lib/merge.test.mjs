import test from "node:test";
import assert from "node:assert/strict";
import { checkChange, mergeRoutes } from "./merge.mjs";

const air = (name, nameJa = null) => ({ key: name, name, nameJa });
const listing = (airportId, ...rows) => ({ airportId, lang: "en", rows: rows.map(([destId, airline, seasonal = false]) => ({ destId, airline, seasonal })) });
const none = { add: [], remove: [] };

test("往復と重複を 1 本にまとめ、通年が 1 つでもあれば季節運航にしない", () => {
  const { routes } = mergeRoutes({ vrsPairs: [], overrides: none, listings: [
    listing("B", ["A", air("X"), true], ["A", air("Y", "ワイ"), true]), listing("A", ["B", air("X")], ["A", air("X")])] });
  assert.deepEqual(routes, [{ from: "A", to: "B", source: "wikipedia", airlines: [
    { name: "X", nameJa: null, seasonal: false }, { name: "Y", nameJa: "ワイ", seasonal: true }] }]);
});

test("VRS は両端とも表がない区間だけに使う", () => {
  const { routes } = mergeRoutes({ overrides: none, listings: [listing("A", ["B", air("X")])],
    vrsPairs: [{ from: "A", to: "C", airlines: [air("V")] }, { from: "D", to: "C", airlines: [air("V")] }, { from: "D", to: "D", airlines: [] }] });
  assert.deepEqual(routes.map((r) => [r.from, r.to, r.source]), [["A", "B", "wikipedia"], ["C", "D", "vrs"]]);
});

test("全便運休の空港は、相手側の表や VRS にあっても載せない", () => {
  const { routes } = mergeRoutes({ suspended: new Set(["S"]), overrides: none,
    listings: [listing("A", ["S", air("X")], ["B", air("X")])], vrsPairs: [{ from: "S", to: "D", airlines: [air("V")] }] });
  assert.deepEqual(routes.map((r) => [r.from, r.to]), [["A", "B"]]);
});

test("確認済みの追加・除外を最後に当てる", () => {
  const { routes } = mergeRoutes({ vrsPairs: [], listings: [listing("A", ["B", air("X")], ["B", air("Y")], ["C", air("X")])], overrides: {
    remove: [{ from: "B", to: "A", airline: "Y", url: "u", checked: "2026-12-24" }, { from: "A", to: "C", url: "u", checked: "2026-12-24" }],
    add: [{ from: "D", to: "A", airlines: [{ name: "Z", nameJa: "ゼット", seasonal: true }], url: "u", checked: "2026-12-24" }] } });
  assert.deepEqual(routes, [
    { from: "A", to: "B", source: "wikipedia", airlines: [{ name: "X", nameJa: null, seasonal: false }] },
    { from: "A", to: "D", source: "official", airlines: [{ name: "Z", nameJa: "ゼット", seasonal: true }] }]);
});

test("当たらなくなった除外を知らせる", () => {
  const { report } = mergeRoutes({ vrsPairs: [], listings: [], overrides: { add: [], remove: [{ from: "A", to: "B" }] } });
  assert.deepEqual(report.unusedRemovals, ["A-B"]);
});

test("10% 以上の変化は失敗にする", () => {
  const prev = { airports: 1000, routes: 1000 };
  assert.deepEqual(checkChange(prev, { airports: 1000, routes: 910 }), []);
  assert.equal(checkChange(prev, { airports: 1000, routes: 900 }).length, 1);
  assert.equal(checkChange(prev, { airports: 1100, routes: 1000 }).length, 1);
  assert.deepEqual(checkChange(null, { airports: 1, routes: 1 }), []);
});
