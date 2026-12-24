import test from "node:test";
import assert from "node:assert/strict";
import { createAirportIndex } from "./airports.mjs";

const oa = (o) => ({ ident: "", type: "medium_airport", name: "", latitude_deg: "1.23456", longitude_deg: "2.34567", iso_country: "JP", icao_code: "", iata_code: "", gps_code: "", wikipedia_link: "", ...o });
const index = createAirportIndex({
  ourairports: [
    oa({ ident: "RJTO", icao_code: "RJTO", iata_code: "OIM", name: "Oshima Airport" }),
    oa({ ident: "OLD1", type: "closed", iata_code: "DUP", icao_code: "OLDX" }),
    oa({ ident: "AAAA", icao_code: "AAAA", iata_code: "DUP", name: "Wrong" }),
    oa({ ident: "BBBB", icao_code: "BBBB", iata_code: "DUQ", name: "Right" }),
    oa({ ident: "HJJJ", icao_code: "HJJJ", iata_code: "JUB", name: "Juba International Airport" }),
    oa({ ident: "US-1", name: "Tiny", wikipedia_link: "https://en.wikipedia.org/wiki/Tiny_Field_%28X%29" }),
  ],
  wikidata: [
    { a: "Q1", iata: "OIM", icao: "RJTO", en: "Oshima Airport", ja: "大島空港 (東京都)" },
    { a: "Q2", iata: "DUP", icao: "BBBB", en: "Right Airport", ja: "" },
    { a: "Q4", iata: "JUB", icao: "HSSJ", en: "Juba International Airport", ja: "" },
    { a: "Q3", iata: "DUP", icao: "OLDX", en: "Old Airport", ja: "" },
  ],
  redirects: { en: { "Ōshima Airport": "Oshima Airport" }, ja: {} },
});

test("題名・転送から空港を引き、日本語名の区別のかっこを除く", () => {
  const want = { id: "RJTO", iata: "OIM", icao: "RJTO", name: "Oshima Airport", nameJa: "大島空港", country: "JP", lon: 2.3457, lat: 1.2346 };
  assert.deepEqual(index.byTitle("en", "Ōshima Airport"), want);
  assert.deepEqual(index.byTitle("ja", "大島空港 (東京都)"), want);
  assert.deepEqual(index.byIcao("RJTO"), want);
});

test("IATA コードより ICAO コードの一致を優先する", () => {
  assert.equal(index.byTitle("en", "Right Airport").id, "BBBB");
});

test("ICAO があるのに閉鎖済みの空港しかなければ、IATA の使い回し先には結び付けない", () => {
  assert.equal(index.byTitle("en", "Old Airport"), null);
});

test("ICAO コードが変わった空港は、IATA コードと英語名の両方が同じなら引ける", () => {
  assert.equal(index.byTitle("en", "Juba International Airport").id, "HJJJ");
});

test("コードがなくても OurAirports の Wikipedia のリンクで引ける", () => {
  assert.equal(index.byTitle("en", "Tiny Field (X)").id, "US-1");
});

test("空港でない記事は null", () => {
  assert.equal(index.byTitle("en", "Tokyo"), null);
  assert.equal(index.byTitle("ja", null), null);
});
